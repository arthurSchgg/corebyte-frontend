import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { dateLabel } from "../lib/format";
import { ErrorState, Loading } from "../components/State";
export default function Profile() {
  const user = useQuery({ queryKey: ["profile"], queryFn: ({ signal }) => api.profile(signal) });
  const client = useQueryClient(); const { logout } = useAuth(); const navigate = useNavigate(); const toast = useToast();
  const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState(""); const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { if (user.data) { setName(user.data.name); setEmail(user.data.email); } }, [user.data]);
  const update = useMutation({ mutationFn: api.updateProfile, onSuccess: data => { client.setQueryData(["profile"], data); toast("Profile updated."); } });
  const passwordMutation = useMutation({ mutationFn: api.updatePassword, onSuccess: () => { logout(); navigate("/login", { replace: true }); } });
  const deactivate = useMutation({ mutationFn: api.deactivate, onSuccess: () => { logout(); navigate("/", { replace: true }); } });
  async function save(e: FormEvent<HTMLFormElement>) { e.preventDefault(); setError(""); try { await update.mutateAsync({ name: name.trim(), email: email.trim() }); } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save profile."); } }
  async function change(e: FormEvent<HTMLFormElement>) { e.preventDefault(); setError(""); try { await passwordMutation.mutateAsync({ currentPassword, newPassword }); } catch (cause) { setError(cause instanceof Error ? cause.message : "Password change failed."); } }
  async function removeAccount() { if (!window.confirm("Deactivate this account? This will block access to Corebyte.")) return; try { await deactivate.mutateAsync(); } catch (cause) { toast(cause instanceof Error ? cause.message : "Unable to deactivate account."); } }
  return <><section className="page-head"><div className="container"><span className="eyebrow">COREBYTE ACCOUNT</span><h1>My account</h1><p>Manage your details and account security.</p></div></section>
    <div className="container page-content"><div className="account-shortcuts"><Link className="button button-outline" to="/orders">My orders</Link><button className="button button-outline" type="button" onClick={() => { logout(); navigate("/", { replace: true }); }}>Sign out</button></div>
      {user.isPending ? <Loading label="Loading your profile..." /> : user.isError ? <ErrorState error={user.error} onRetry={() => void user.refetch()} /> : <>
        <p className="field-note">Member since {dateLabel(user.data.createdAt)}</p>
        <div className="account-layout"><section className="panel"><h2>Personal details</h2><form className="form-stack" onSubmit={e => void save(e)}>
          <label htmlFor="profile-name">Name</label><input id="profile-name" required maxLength={300} value={name} onChange={e => setName(e.target.value)} />
          <label htmlFor="profile-email">Email</label><input id="profile-email" type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} />
          <button className="button button-primary" type="submit" disabled={update.isPending}>{update.isPending ? "Saving..." : "Save changes"}</button>
        </form></section>
        <section className="panel"><h2>Account security</h2><form className="form-stack" onSubmit={e => void change(e)}>
          <label htmlFor="current-password">Current password</label><input id="current-password" type="password" autoComplete="current-password" required value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
          <label htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={newPassword} onChange={e => setNewPassword(e.target.value)} />
          <button className="button button-outline" type="submit" disabled={passwordMutation.isPending}>{passwordMutation.isPending ? "Updating..." : "Change password"}</button>
        </form><p className="field-note">Changing your password signs you out of all existing sessions.</p></section></div>
        {error && <p className="form-feedback" role="alert">{error}</p>}
        <section className="danger-zone"><h3>Deactivate account</h3><p>This action disables future access. Contact an administrator if you need to reactivate your account.</p><button className="button button-danger" type="button" disabled={deactivate.isPending} onClick={() => void removeAccount()}>Deactivate my account</button></section>
      </>}
    </div>
  </>;
}
