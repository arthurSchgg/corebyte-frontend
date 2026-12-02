const KEY = "corebyte.accessToken";

interface TokenClaims {
  exp?: number;
  role?: unknown;
}

function claims(token: string): TokenClaims | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const encoded = payload.replace(/-/g, "+").replace(/_/g, "/");
    const parsed: unknown = JSON.parse(atob(encoded));
    return parsed !== null && typeof parsed === "object" ? parsed as TokenClaims : null;
  } catch { return null; }
}

export function getToken(): string | null {
  const token = sessionStorage.getItem(KEY);
  if (!token) return null;
  const data = claims(token);
  // The browser check is UX only. The Spring Boot server still validates the JWT.
  if (!data || typeof data.exp !== "number" || data.exp * 1000 <= Date.now()) {
    clearToken();
    window.dispatchEvent(new Event("corebyte:session-expired"));
    return null;
  }
  return token;
}

export function storeToken(value: string): void {
  sessionStorage.setItem(KEY, value);
}

export function clearToken(): void {
  sessionStorage.removeItem(KEY);
}

export function tokenRole(token: string | null): "ADMIN" | "USER" | null {
  if (!token) return null;
  const role = claims(token)?.role;
  return role === "ADMIN" || role === "USER" ? role : null;
}
