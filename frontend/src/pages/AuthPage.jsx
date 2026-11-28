import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAnimate } from "motion/react";
import { Check } from "lucide-react";
import { useAuth } from "../auth.jsx";
import { useEffects } from "../hooks/useEffects.jsx";
import { Alert, Button, Checkbox, Field, Input } from "../components/ui/index.js";
import { Aurora, AuthHeroFallback, Magnetic, Tilt } from "../components/fx/index.js";

// three.js is only downloaded on this page, and only when the 3D scene will actually be shown
const AuthScene3D = lazy(() => import("../components/fx/AuthScene3D.jsx"));

const POINTS = [
  "Researches trustworthy sources and cites only verified claims",
  "Runs on your own computer: no paid AI API, your content stays with you",
  "You review and approve everything before it goes live",
  "Living Content re-checks published posts and alerts you when facts change",
];

export default function AuthPage() {
  const { user, login, register, expired } = useAuth();
  const { level, webgl } = useEffects();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", acceptTerms: false });
  const [error, setError] = useState(expired ? "Your session expired after 30 minutes of inactivity. Please log in again." : "");
  const [field, setField] = useState("");
  const [busy, setBusy] = useState(false);
  const [hold, setHold] = useState(false);          // keeps the page for the short "lift away" after a successful sign-in
  const [skip, setSkip] = useState(false);          // any click or key skips the intro choreography
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [wide, setWide] = useState(() => matchMedia("(min-width: 1024px)").matches);
  const [flipRef, animate] = useAnimate();
  const cardRef = useRef(null);

  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    const stop = () => setSkip(true);
    window.addEventListener("pointerdown", stop, { once: true });
    window.addEventListener("keydown", stop, { once: true });
    return () => { mq.removeEventListener("change", on); window.removeEventListener("pointerdown", stop); window.removeEventListener("keydown", stop); };
  }, []);

  if (user && !hold) return <Navigate to="/" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const use3D = level === "full" && webgl && wide && !sceneFailed;

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(""); setField(""); setHold(true);
    try {
      if (mode === "login") await login(form.email, form.password);
      else await register(form);
      if (level === "full" && cardRef.current) await animate(cardRef.current, { y: -48, scale: 0.95, opacity: 0 }, { duration: 0.45, ease: [0.4, 0, 1, 1] });
    } catch (err) {
      setError(err.message); setField(err.data?.field || "");
    } finally { setBusy(false); setHold(false); }
  }

  // login <-> register: the card turns around its vertical axis, content swaps at the edge-on moment
  async function switchMode() {
    const next = mode === "login" ? "register" : "login";
    if (level !== "full" || !flipRef.current) { setMode(next); setError(""); return; }
    await animate(flipRef.current, { rotateY: 90, opacity: 0.25 }, { duration: 0.16, ease: "easeIn" });
    setMode(next); setError("");
    await animate(flipRef.current, { rotateY: [-90, 0], opacity: 1 }, { type: "spring", stiffness: 230, damping: 22 });
  }

  return (
    <div data-skip={skip} className="relative grid min-h-dvh overflow-hidden bg-canvas lg:grid-cols-[1.1fr_1fr]">
      {/* ------------------------------------------------ hero (desktop) */}
      <section className="relative hidden overflow-hidden bg-hero text-white lg:block">
        <Aurora variant="auth" />
        {use3D ? (
          <Suspense fallback={null}>
            <div className={`absolute inset-0 transition-opacity duration-700 ${sceneReady ? "opacity-100" : "opacity-0"}`}>
              <AuthScene3D onReady={() => setSceneReady(true)} onFail={() => setSceneFailed(true)} />
            </div>
          </Suspense>
        ) : null}
        {!(use3D && sceneReady) && <AuthHeroFallback />}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-hero/90 via-hero/55 to-transparent" aria-hidden="true" />
        <div className="relative z-10 flex h-full flex-col justify-start px-14 pb-16 pt-20">
          <div className="max-w-md">
            <img src="/logo.svg" alt="" className="intro mb-8 size-20 animate-drop-in rounded-2xl shadow-3" />
            <h1 aria-label="BlogBuddy" className="text-[clamp(2.25rem,1.4rem+2.6vw,3.5rem)] leading-[1.05] font-semibold tracking-tight">
              <span aria-hidden="true" className="intro inline-block animate-word-in [animation-delay:150ms]">Blog</span>
              <span aria-hidden="true" className="intro inline-block animate-word-in bg-gradient-to-r from-[#c4b5fd] to-[#22d3ee] bg-clip-text text-transparent [animation-delay:250ms]">Buddy</span>
            </h1>
            <p className="intro mt-3 animate-word-in text-base text-white/90 [animation-delay:350ms]">Evidence-grounded AI blogging: write from real sources, verify every claim, optimise for SEO and keep posts fresh.</p>
            <ul className="mt-8 space-y-3">
              {POINTS.map((p, i) => (
                <li key={p} className="intro flex animate-word-in items-start gap-3 text-sm text-white/90" style={{ animationDelay: `${480 + i * 80}ms` }}>
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/20"><Check className="size-3" aria-hidden="true" /></span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ form side */}
      <main className="relative grid place-items-center px-4 py-10 sm:px-8">
        <Aurora variant="auth" className="lg:opacity-60" />
        <div ref={cardRef} className="relative w-full max-w-sm">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <img src="/logo.svg" alt="" className="intro size-12 animate-drop-in rounded-xl shadow-2" />
            <span className="font-display text-xl font-semibold tracking-tight text-fg">BlogBuddy</span>
          </div>
          <Tilt max={5} depth={false} className="intro animate-spring-in rounded-2xl [animation-delay:200ms] [perspective:1200px]">
            <div ref={flipRef} className="fx-glass fx-border fx-always rounded-2xl p-6 sm:p-8">
              <form onSubmit={submit} noValidate>
                <h2 className="text-2xl font-semibold tracking-tight text-fg">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
                <p className="mb-6 mt-1 text-sm text-muted">{mode === "login" ? "Sign in to continue." : "It takes a minute."}</p>
                {error && <Alert tone={expired && !field ? "warn" : "error"} className="mb-4">{error}</Alert>}
                {mode === "register" && <Field label="Name" error={field === "name" && " "}><Input value={form.name} onChange={set("name")} autoComplete="name" /></Field>}
                <Field label="Email"><Input type="email" value={form.email} onChange={set("email")} autoComplete="email" /></Field>
                <Field label="Password" hint={mode === "register" ? "At least 8 characters" : ""}><Input type="password" value={form.password} onChange={set("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} /></Field>
                {mode === "register" && (
                  <Checkbox className="mb-4" checked={form.acceptTerms} onChange={set("acceptTerms")} label="I understand BlogBuddy's labels (Verified / Conflicted / Unverified) are aids: I stay responsible for reviewing every article before it is published." />
                )}
                <Magnetic className="w-full">
                  <Button type="submit" variant="primary" size="lg" block loading={busy} className="fx-shimmer">{mode === "login" ? "Sign in" : "Create account"}</Button>
                </Magnetic>
                <p className="mt-6 text-center text-sm text-muted">
                  {mode === "login" ? "New here? " : "Already have an account? "}
                  <button type="button" className="font-medium text-accent-text underline-offset-2 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-accent" onClick={switchMode}>
                    {mode === "login" ? "Create an account" : "Sign in"}
                  </button>
                </p>
              </form>
            </div>
          </Tilt>
        </div>
      </main>
    </div>
  );
}
