import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken, setUnauthorizedHandler } from "./api.js";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);

  const logout = (isExpired = false) => {
    setToken(null);
    setUser(null);
    setExpired(isExpired);
  };

  useEffect(() => {
    setUnauthorizedHandler(() => logout(true));
    if (!getToken()) return setReady(true);
    api("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  const login = async (email, password) => {
    const d = await api("/auth/login", { method: "POST", body: { email, password } });
    setToken(d.token);
    setUser(d.user);
    setExpired(false);
  };
  const register = async (form) => {
    const d = await api("/auth/register", { method: "POST", body: form });
    setToken(d.token);
    setUser(d.user);
  };

  return <AuthCtx.Provider value={{ user, setUser, ready, expired, login, register, logout }}>{children}</AuthCtx.Provider>;
}
