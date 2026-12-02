import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export function ProtectedRoute({ admin = false }: { admin?: boolean }) {
  const { token, role } = useAuth();
  const location = useLocation();
  if (!token) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (admin && role !== "ADMIN") return <div className="container page-content"><div className="empty-state"><h2>Access denied</h2><p>Administrator permissions are required to view this page.</p></div></div>;
  return <Outlet />;
}
