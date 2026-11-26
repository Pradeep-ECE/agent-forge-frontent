import { createContext, useContext, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const saved = localStorage.getItem("agentforge_token");
    return saved && saved !== "undefined" && saved !== "null" ? saved : null;
  });

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("agentforge_user");
      return saved && saved !== "undefined" ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const saveSession = (jwt, userData) => {
    if (!jwt) {
      throw new Error("Token missing in server response");
    }
    localStorage.setItem("agentforge_token", jwt);
    localStorage.setItem("agentforge_user", JSON.stringify(userData || {}));
    setToken(jwt);
    setUser(userData || {});
  };

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    const payload = res.data?.data || res.data;
    const jwt = payload?.token || payload?.accessToken || res.data?.token || res.data?.accessToken;
    saveSession(jwt, payload?.user || { email });
  };

  const register = async (name, email, password) => {
    const res = await api.post("/auth/register", { name, email, password });
    const payload = res.data?.data || res.data;
    const jwt = payload?.token || payload?.accessToken || res.data?.token || res.data?.accessToken;
    if (jwt) {
      saveSession(jwt, payload?.user || { name, email });
    } else {
      await login(email, password);
    }
  };

  const logout = () => {
    localStorage.removeItem("agentforge_token");
    localStorage.removeItem("agentforge_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, isAuthenticated: Boolean(token), login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);