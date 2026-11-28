import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
export default function Register() {
  const navigate = useNavigate(); const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    if (password.length < 8 || password.length > 72) return setError("Password must have between 8 and 72 characters.");
    if (password !== confirmation) return setError("Passwords do not match.");
    setBusy(true);
    try { await api.register({ name: name.trim(), email: email.trim(), password }); navigate("/login?registered=1", { replace: true }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Registration failed."); }
    finally { setBusy(false); }
  }
  return <div className="container auth-layout"><section className="auth-card"><span className="eyebrow">CREATE ACCOUNT</span><h1>Join Corebyte.</h1><p className="muted">Create an account to build your cart and place orders.</p>
    <form className="form-stack" onSubmit={e => void submit(e)}>
      <label htmlFor="signup-name">Full name</label><input id="signup-name" required maxLength={300} value={name} onChange={e => setName(e.target.value)} autoComplete="name" />
      <label htmlFor="signup-email">Email address</label><input id="signup-email" type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
      <label htmlFor="signup-password">Password</label><input id="signup-password" type="password" minLength={8} maxLength={72} required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
      <label htmlFor="signup-confirm">Confirm password</label><input id="signup-confirm" type="password" required autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} />
      {error && <p className="form-feedback" role="alert">{error}</p>}
      <button type="submit" className="button button-primary full" disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
    </form><p className="form-switch">Already registered? <Link to="/login">Sign in</Link></p></section></div>;
}
