import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { ReactNode } from "react";

export default function ProtectedRoute({
  children,
  role,
}: {
  children: ReactNode;
  role?: string;
}) {
  const { user, loading } = useAuth();

  if (loading)
    return (
      <div className="grid min-h-[50vh] place-items-center text-muted">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-line border-t-brand-500" />
      </div>
    );

  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;

  return <>{children}</>;
}
