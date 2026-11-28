import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/*
 * Login hero scene (loaded lazily, only on /login): the BlogBuddy "B" in extruded glossy 3D, an orbiting pen nib,
 * a graph of glowing "evidence nodes" (some verified in green) with signals travelling along the links,
 * soft particles, and cursor parallax. Built from the logo geometry.
 *
 * Budget / safety: about 5k triangles, one render pass (no post-processing), pixel ratio capped at 1.5,
 * rendering pauses when the tab is hidden or the canvas is off screen, quality drops automatically if frames are slow
 * and the component calls onFail() if the device really cannot keep up (the page then shows the CSS fallback).
 */

const S = 62; // svg units per scene unit

function bShape() {
  const X = (x) => (x - 279) / S, Y = (y) => -(y - 244) / S;
  const s = new THREE.Shape();
  s.moveTo(X(180), Y(112)); s.lineTo(X(272), Y(112));
  s.bezierCurveTo(X(334), Y(112), X(364), Y(140), X(364), Y(184));
  s.bezierCurveTo(X(364), Y(212), X(350), Y(230), X(326), Y(240));
  s.bezierCurveTo(X(358), Y(248), X(378), Y(272), X(378), Y(306));
  s.bezierCurveTo(X(378), Y(356), X(340), Y(376), X(278), Y(376));
  s.lineTo(X(180), Y(376)); s.closePath();
  const h1 = new THREE.Path();
  h1.moveTo(X(228), Y(152)); h1.lineTo(X(228), Y(218)); h1.lineTo(X(266), Y(218));
  h1.bezierCurveTo(X(294), Y(218), X(312), Y(208), X(312), Y(186));
  h1.bezierCurveTo(X(312), Y(164), X(296), Y(152), X(268), Y(152)); h1.closePath();
  const h2 = new THREE.Path();
  h2.moveTo(X(228), Y(262)); h2.lineTo(X(228), Y(336)); h2.lineTo(X(274), Y(336));
  h2.bezierCurveTo(X(308), Y(336), X(326), Y(326), X(326), Y(300));
  h2.bezierCurveTo(X(326), Y(274), X(308), Y(262), X(274), Y(262)); h2.closePath();
  s.holes.push(h1, h2);
  return s;
}

function nibShape() {
  const X = (x) => (x - 232) / 74, Y = (y) => -(y - 180) / 74;
  const s = new THREE.Shape();
  s.moveTo(X(193), Y(92)); s.lineTo(X(271), Y(92));
  s.bezierCurveTo(X(281), Y(128), X(283), Y(158), X(270), Y(186));
  s.bezierCurveTo(X(260), Y(210), X(245), Y(232), X(232), Y(266));
  s.bezierCurveTo(X(219), Y(232), X(204), Y(210), X(194), Y(186));
  s.bezierCurveTo(X(181), Y(158), X(183), Y(128), X(193), Y(92)); s.closePath();
  const hole = new THREE.Path(); hole.absarc(X(232), Y(152), 13 / 74, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const slit = new THREE.Path();
  slit.moveTo(X(230), Y(160)); slit.lineTo(X(234), Y(160)); slit.lineTo(X(233), Y(250)); slit.lineTo(X(231), Y(250)); slit.closePath();
  s.holes.push(slit);
  return s;
}

function glowTexture(inner, outer) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner); grad.addColorStop(0.35, outer); grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// small seeded random so the node layout is the same on every visit
function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * @param {{ onReady?: () => void, onFail?: () => void }} props
 */
export default function AuthScene3D({ onReady, onFail }) {
  const host = useRef(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch (err) {
      console.info("[BlogBuddy] 3D scene unavailable, showing the CSS version:", err?.message || err);
      onFail?.();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.32;

    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight(0xffffff, 2.8); key.position.set(3, 4, 6); scene.add(key);
    const cyan = new THREE.PointLight(0x22d3ee, 70, 18); cyan.position.set(-5, -1, 4); scene.add(cyan);
    const pink = new THREE.PointLight(0xd946ef, 64, 18); pink.position.set(5, -3, 3); scene.add(pink);

    const disposables = [envTex];
    const track = (o) => { disposables.push(o); return o; };

    // ---- hero "B"
    const hero = new THREE.Group(); scene.add(hero);
    const bGeo = track(new THREE.ExtrudeGeometry(bShape(), { depth: 0.55, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 3, curveSegments: 20 }));
    bGeo.center();
    const bMat = track(new THREE.MeshPhysicalMaterial({ color: 0x6d28d9, metalness: 0.12, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1, emissive: 0x4c1d95, emissiveIntensity: 0.9 }));
    const bMesh = new THREE.Mesh(bGeo, bMat); hero.add(bMesh);
    const glow1 = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: track(glowTexture("rgba(168,85,247,0.85)", "rgba(124,58,237,0.28)")), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
    glow1.scale.set(9, 9, 1); glow1.position.z = -1.2; hero.add(glow1);
    const glow2 = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: track(glowTexture("rgba(34,211,238,0.5)", "rgba(34,211,238,0.12)")), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
    glow2.scale.set(6, 6, 1); glow2.position.set(-1.5, -1, -1.6); hero.add(glow2);

    // ---- pen nib (orbits the B)
    const nibGeo = track(new THREE.ExtrudeGeometry(nibShape(), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2, curveSegments: 16 }));
    nibGeo.center();
    const nib = new THREE.Mesh(nibGeo, track(new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.12, roughness: 0.3, clearcoat: 0.9, emissive: 0xb9aefc, emissiveIntensity: 0.55 })));
    nib.scale.setScalar(0.62); scene.add(nib);

    // ---- evidence-node network
    const net = new THREE.Group(); scene.add(net);
    const rand = rng(7);
    const N = 38;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const r = 3.4 + rand() * 2.4, th = rand() * Math.PI * 2, ph = Math.acos(2 * rand() - 1);
      pts.push(new THREE.Vector3(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.8, r * Math.sin(ph) * Math.sin(th) - 1));
    }
    const nodeGeo = track(new THREE.IcosahedronGeometry(0.075, 1));
    const nodeMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, N); net.add(nodes);
    const col = new THREE.Color();
    const palette = [0x22d3ee, 0xa78bfa, 0xf472b6];
    const dummy = new THREE.Object3D();
    const verified = new Set([3, 11, 19, 27, 33]);
    pts.forEach((p, i) => {
      dummy.position.copy(p); dummy.scale.setScalar(verified.has(i) ? 1.9 : 0.8 + rand() * 0.9); dummy.updateMatrix();
      nodes.setMatrixAt(i, dummy.matrix);
      nodes.setColorAt(i, col.set(verified.has(i) ? 0x4ade80 : palette[i % 3]));
    });
    // links: each node to its two nearest
    const edges = [], linePos = [], lineCol = [];
    pts.forEach((p, i) => {
      const near = pts.map((q, j) => [j, p.distanceToSquared(q)]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 2);
      near.forEach(([j]) => {
        if (edges.some(([a, b]) => (a === i && b === j) || (a === j && b === i))) return;
        edges.push([i, j]);
        linePos.push(p.x, p.y, p.z, pts[j].x, pts[j].y, pts[j].z);
        const c1 = col.set(0x818cf8).clone(), c2 = col.set(0x22d3ee).clone();
        lineCol.push(c1.r, c1.g, c1.b, c2.r, c2.g, c2.b);
      });
    });
    const lineGeo = track(new THREE.BufferGeometry());
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
    lineGeo.setAttribute("color", new THREE.Float32BufferAttribute(lineCol, 3));
    const lines = new THREE.LineSegments(lineGeo, track(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })));
    net.add(lines);
    // signals travelling along links
    const SIG = 7;
    const sigGeo = track(new THREE.BufferGeometry());
    sigGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(SIG * 3), 3));
    const signals = new THREE.Points(sigGeo, track(new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })));
    net.add(signals);
    const sig = Array.from({ length: SIG }, (_, i) => ({ e: Math.floor(rand() * edges.length), t: rand(), v: 0.004 + rand() * 0.006 }));

    // ---- dust
    const DUST = 240;
    const dp = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) { dp[i * 3] = (rand() - 0.5) * 18; dp[i * 3 + 1] = (rand() - 0.5) * 10; dp[i * 3 + 2] = (rand() - 0.5) * 10 - 2; }
    const dustGeo = track(new THREE.BufferGeometry()); dustGeo.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3));
    const dust = new THREE.Points(dustGeo, track(new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.035, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })));
    scene.add(dust);

    // ---- layout / resize
    let aspect = 1;
    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      aspect = w / h;
      camera.aspect = aspect; camera.position.z = aspect < 1 ? 13 : 9.5; camera.updateProjectionMatrix();
      // keep the text column (left) clear: push the B to the right on wide screens
      hero.position.x = aspect > 1.1 ? 1.9 : 0.8; hero.position.y = aspect > 1.1 ? -0.2 : -1.9;
      hero.scale.setScalar(aspect > 1.1 ? 1 : 0.8);
    };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();

    // ---- input
    const pointer = { x: 0, y: 0 };
    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // ---- loop with pause + adaptive quality
    let raf = 0, running = false, visible = true, last = 0, frames = 0, acc = 0, degraded = false, ready = false;
    const tmp = new THREE.Vector3();
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(now - (last || now), 100); last = now;
      const t = now;

      hero.rotation.y += ((Math.sin(t * 0.00045) * 0.55 + pointer.x * 0.45) - hero.rotation.y) * 0.06;
      hero.rotation.x += ((pointer.y * 0.22 - 0.05) - hero.rotation.x) * 0.06;
      bMesh.position.y = Math.sin(t * 0.0009) * 0.14;
      const a = t * 0.00035;
      nib.position.set(hero.position.x + Math.cos(a) * 2.3, hero.position.y + Math.sin(a * 1.3) * 0.7 + 1.5, Math.sin(a) * 0.7 + 0.4);
      nib.rotation.set(0.15 + Math.sin(a * 1.7) * 0.12, Math.sin(a * 1.2) * 0.75, 0.55 + Math.sin(a * 1.4) * 0.25);
      net.rotation.y = t * 0.00005; net.rotation.x = Math.sin(t * 0.00011) * 0.12;
      net.position.x = hero.position.x * 0.5;
      dust.rotation.y = -t * 0.00002;
      camera.position.x += (pointer.x * 0.7 - camera.position.x) * 0.04;
      camera.position.y += (-pointer.y * 0.4 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);

      // pulsing verified nodes
      for (const i of verified) {
        nodes.getMatrixAt(i, dummy.matrix); dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
        dummy.scale.setScalar(1.9 + Math.sin(t * 0.004 + i) * 0.35); dummy.updateMatrix(); nodes.setMatrixAt(i, dummy.matrix);
      }
      nodes.instanceMatrix.needsUpdate = true;
      // signals
      const sp = sigGeo.attributes.position;
      sig.forEach((s, i) => {
        s.t += s.v * (dt / 16);
        if (s.t > 1) { s.t = 0; s.e = Math.floor(Math.random() * edges.length); }
        const [ia, ib] = edges[s.e];
        tmp.lerpVectors(pts[ia], pts[ib], s.t);
        sp.setXYZ(i, tmp.x, tmp.y, tmp.z);
      });
      sp.needsUpdate = true;

      renderer.render(scene, camera);

      if (!ready && ++frames === 3) { ready = true; frames = 0; onReady?.(); }
      // adaptive quality: judge after a short warm-up
      if (ready && frames < 120) { frames++; if (frames > 20) acc += dt; }
      if (ready && frames === 120) {
        frames++;
        const avg = acc / 100;
        if (avg > 48) { console.info(`[BlogBuddy] 3D scene too slow (${avg.toFixed(0)} ms/frame), showing the CSS version`); onFail?.(); }
        else if (avg > 28 && !degraded) { degraded = true; renderer.setPixelRatio(1); renderer.setSize(el.clientWidth, el.clientHeight, false); dust.visible = false; }
      }
    };
    const start = () => { if (!running && visible && !document.hidden) { running = true; last = 0; raf = requestAnimationFrame(tick); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); });
    io.observe(el);
    start();

    return () => {
      stop(); io.disconnect(); ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      disposables.forEach((d) => d.dispose && d.dispose());
      nodes.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={host} className="absolute inset-0" aria-hidden="true" />;
}
