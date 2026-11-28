import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { clearToken, getToken, storeToken, tokenRole } from "../lib/session";

type AuthValue = { token: string | null; role: "ADMIN" | "USER" | null; login: (email: string, password: string) => Promise<void>; logout: () => void; };
const Context = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(getToken);
  const queryClient = useQueryClient();
  const logout = useCallback(() => {
    clearToken(); setToken(null); queryClient.clear();
    sessionStorage.removeItem("corebyte.checkout.requestId");
  }, [queryClient]);
  useEffect(() => {
    window.addEventListener("corebyte:session-expired", logout);
    return () => window.removeEventListener("corebyte:session-expired", logout);
  }, [logout]);
  const login = useCallback(async (email: string, password: string) => {
    const response = await api.login({ email, password });
    queryClient.clear(); storeToken(response.accessToken); setToken(response.accessToken);
  }, [queryClient]);
  const value = useMemo(() => ({ token, role: tokenRole(token), login, logout }), [token, login, logout]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
