import { api } from "./api.js";

const TOKEN_KEY = "corebyte.accessToken";

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function isLoggedIn() {
  return Boolean(getToken());
}

export function logout() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem("corebyte.checkout");
}

export async function login(email, password) {
  const result = await api.login({ email, password });
  if (!result?.accessToken) throw new Error("No access token received.");
  sessionStorage.setItem(TOKEN_KEY, result.accessToken);
  return result;
}

// This is only for presentation; Spring Security remains the authorization authority.
export function tokenRole() {
  const token = getToken();
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(normalized));
    if (decoded.exp && decoded.exp * 1000 <= Date.now()) return null;
    return decoded.role || null;
  } catch {
    return null;
  }
}

export function requireLogin() {
  if (isLoggedIn()) return true;
  const here = location.pathname + location.search;
  location.href = `login.html?next=${encodeURIComponent(here)}`;
  return false;
}

export function safeNext() {
  const path = new URLSearchParams(location.search).get("next") || "../index.html";
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "../index.html";
  return path;
}
