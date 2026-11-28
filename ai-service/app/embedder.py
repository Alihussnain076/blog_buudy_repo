"""BGE-small embeddings and in-memory vector search."""
import numpy as np

from . import config  # noqa: F401  (sets HF_HOME first)
from .config import EMBED_MODEL

_model = None
QUERY_PREFIX = "Represent this sentence for searching relevant passages: "


def model():
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer
        _model = SentenceTransformer(EMBED_MODEL, device="cpu")
    return _model


def embed(texts, query=False):
    if query:
        texts = [QUERY_PREFIX + t for t in texts]
    return model().encode(texts, normalize_embeddings=True, batch_size=32)


class EvidenceIndex:
    """Holds chunk embeddings for one blog job. (Moves to MongoDB Atlas Vector Search later.)"""

    def __init__(self, chunks, vectors=None):
        self.chunks = chunks
        self.vectors = np.asarray(vectors, dtype="float32") if vectors is not None             else embed([c["text"] for c in chunks])

    @classmethod
    def from_stored(cls, chunks):
        """Rebuild an index from chunks that already carry their stored 'vector'."""
        vecs = [c["vector"] for c in chunks]
        clean = [{k: v for k, v in c.items() if k != "vector"} for c in chunks]
        return cls(clean, vecs)

    def export(self):
        """Chunks with their vectors, ready to be saved in the database."""
        return [c | {"vector": [round(float(x), 5) for x in v]} for c, v in zip(self.chunks, self.vectors)]

    def search(self, query, k=4, source_ids=None):
        scores = self.vectors @ embed([query], query=True)[0]
        order = np.argsort(-scores)
        hits = []
        for i in order:
            if source_ids is not None and self.chunks[i]["source_id"] not in source_ids:
                continue
            hits.append(self.chunks[i] | {"score": float(scores[i])})
            if len(hits) == k:
                break
        return hits
