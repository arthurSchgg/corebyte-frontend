const KEY = "corebyte.accessToken";
export function getToken(): string | null { return sessionStorage.getItem(KEY); }
export function storeToken(value: string): void { sessionStorage.setItem(KEY, value); }
export function clearToken(): void { sessionStorage.removeItem(KEY); }
export function tokenRole(token: string | null): "ADMIN" | "USER" | null {
  if (!token) return null;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims: unknown = JSON.parse(atob(base64));
    if (typeof claims !== "object" || !claims) return null;
    const value = (claims as Record<string, unknown>).role;
    return value === "ADMIN" || value === "USER" ? value : null;
  } catch { return null; }
}
// Role extraction is for UI only. Server-side Spring Security makes all authorization decisions.
