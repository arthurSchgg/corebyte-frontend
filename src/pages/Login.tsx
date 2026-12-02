import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function Login() {
  const navigate = useNavigate(); const [search] = useSearchParams(); const { login } = useAuth();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const registered = search.get("registered") === "1";
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const raw = search.get("next") || "/profile";
  const next = raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\") ? raw : "/profile";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    try { await login(email.trim(), password); navigate(next, { replace: true }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Login failed."); }
    finally { setBusy(false); }
  }
  return <div className="container auth-layout"><section className="auth-card"><span className="eyebrow">COREBYTE ACCOUNT</span><h1>Welcome back.</h1><p className="muted">Sign in to manage your cart and orders.</p>
    {registered && <p className="notice">Account created. Sign in with your new credentials.</p>}
    <form className="form-stack" onSubmit={e => void submit(e)}>
      <label htmlFor="login-email">Email</label><input id="login-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      <label htmlFor="login-password">Password</label><input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
      {error && <p className="form-feedback" role="alert">{error}</p>}
      <button className="button button-primary full" type="submit" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
    </form><p className="form-switch">New to Corebyte? <Link to="/register">Create an account</Link></p></section></div>;
}
