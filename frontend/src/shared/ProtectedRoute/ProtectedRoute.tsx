import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({
  children,
  requireAdmin = false,
}: {
  children: ReactNode;
  requireAdmin?: boolean;
}) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (requireAdmin && user.rol !== 'admin') return <Navigate to="/" replace />;
  return children;
}
