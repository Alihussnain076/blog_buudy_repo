import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { LazyMotion, domAnimation } from "motion/react";
import { AuthProvider, useAuth } from "./auth.jsx";
import { EffectsProvider } from "./hooks/useEffects.jsx";
import { ToastProvider, Spinner } from "./components/ui/index.js";
import AppShell from "./components/layout/AppShell.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Projects from "./pages/Projects.jsx";
import ProjectPage from "./pages/ProjectPage.jsx";
import NewPost from "./pages/NewPost.jsx";
import PostPage from "./pages/PostPage.jsx";
import History from "./pages/History.jsx";
import Alerts from "./pages/Alerts.jsx";
import Settings from "./pages/Settings.jsx";

function Protected({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="grid min-h-dvh place-items-center bg-canvas"><Spinner label="Loading..." /></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <BrowserRouter>
      <EffectsProvider>
      <LazyMotion features={domAnimation} strict>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/" element={<Protected><Dashboard /></Protected>} />
            <Route path="/projects" element={<Protected><Projects /></Protected>} />
            <Route path="/projects/:id" element={<Protected><ProjectPage /></Protected>} />
            <Route path="/projects/:id/new" element={<Protected><NewPost /></Protected>} />
            <Route path="/posts/:id" element={<Protected><PostPage /></Protected>} />
            <Route path="/history" element={<Protected><History /></Protected>} />
            <Route path="/alerts" element={<Protected><Alerts /></Protected>} />
            <Route path="/settings" element={<Protected><Settings /></Protected>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
      </LazyMotion>
      </EffectsProvider>
    </BrowserRouter>
  );
}
