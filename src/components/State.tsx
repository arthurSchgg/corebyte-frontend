import { Link } from "react-router-dom";
export function Loading({ label = "Loading..." }: { label?: string }) { return <p className="status-text" role="status">{label}</p>; }
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : "Something went wrong. Try again.";
  return <div className="empty-state" role="alert"><h2>Couldn't load this information</h2><p>{message}</p>{onRetry && <button className="button button-outline" onClick={onRetry}>Try again</button>}</div>;
}
export function Empty({ title, message, href, action }: { title: string; message: string; href?: string; action?: string }) {
  return <div className="empty-state"><h2>{title}</h2><p>{message}</p>{href && <Link to={href}>{action || "Browse products"}</Link>}</div>;
}
