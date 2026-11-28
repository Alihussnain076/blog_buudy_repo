import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { Alert, Button, Card, Field, Input, PageHeader, PageSkeleton, Select, Textarea, useToast } from "../components/ui/index.js";

const TONES = ["friendly and informative", "formal and professional", "conversational", "persuasive", "technical and precise"];

export default function NewPost() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [project, setProject] = useState(null);
  const [f, setF] = useState({ topic: "", keyword: "", secondaryKeywords: "", audience: "", tone: TONES[0], maxSources: 6, extraUrls: "", excludeUrls: "" });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { api(`/projects/${id}`).then((d) => setProject(d.project)); }, [id]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr({});
    try {
      const d = await api(`/projects/${id}/posts`, { method: "POST", body: f });
      toast("Research started");
      nav(`/posts/${d.post._id}`);
    } catch (x) {
      setErr({ [x.data?.field || "form"]: x.message });
      if (x.data?.postId) nav(`/posts/${x.data.postId}`);
    } finally { setBusy(false); }
  }
  if (!project) return <PageSkeleton />;
  return (
    <>
      <PageHeader title="New blog post" description={<>Project: <Link to={`/projects/${id}`} className="text-accent-text hover:underline">{project.name}</Link></>} />
      <Card className="max-w-3xl">
        <form onSubmit={submit} noValidate>
          {err.form && <Alert tone="error" className="mb-4">{err.form}</Alert>}
          <Field label="Topic" error={err.topic} hint="For example: AI in Education"><Input data-autofocus value={f.topic} onChange={set("topic")} maxLength={200} /></Field>
          <div className="grid gap-x-4 md:grid-cols-2">
            <Field label="Target keyword (SEO)" hint="Leave empty and BlogBuddy picks the best phrase"><Input value={f.keyword} onChange={set("keyword")} placeholder="ai in education" /></Field>
            <Field label="Secondary keywords" hint="Comma separated, optional"><Input value={f.secondaryKeywords} onChange={set("secondaryKeywords")} /></Field>
            <Field label="Target audience"><Input value={f.audience} onChange={set("audience")} placeholder="teachers and students" /></Field>
            <Field label="Writing style" hint={project.style && project.styleEnabled !== false ? "The style profile of your site is active and will also be applied." : ""}>
              <Select value={f.tone} onChange={set("tone")}>{TONES.map((t) => <option key={t}>{t}</option>)}</Select>
            </Field>
          </div>
          <div className="grid gap-x-4 md:grid-cols-2">
            <Field label="Destination website"><Input disabled value={project.connection ? `${project.connection.platform} - ${project.connection.baseUrl}` : "Not connected yet (connect it in the project's Website tab before publishing)"} /></Field>
            <Field label="Number of sources" hint="3 to 10"><Input type="number" min="3" max="10" value={f.maxSources} onChange={set("maxSources")} /></Field>
          </div>
          <Field label="Your own source URLs (optional)" hint="One per line. They are researched together with the web results." error={err.extraUrls}><Textarea rows={3} value={f.extraUrls} onChange={set("extraUrls")} /></Field>
          <Field label="Exclude these sources (optional)" hint="One URL per line"><Textarea rows={2} value={f.excludeUrls} onChange={set("excludeUrls")} /></Field>
          <Alert tone="info" className="mb-4">BlogBuddy writes on your computer with a local AI model. A draft usually takes several minutes. You can leave this page; progress is saved.</Alert>
          <Button type="submit" variant="primary" loading={busy}>Start research &amp; writing</Button>
        </form>
      </Card>
    </>
  );
}
