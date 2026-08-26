import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ apenasAdmin = false }: { apenasAdmin?: boolean }) {
  const { usuario, carregando, isAdmin } = useAuth();

  if (carregando) return null;
  if (!usuario) return <Navigate to="/login" replace />;
  if (apenasAdmin && !isAdmin) return <Navigate to="/" replace />;

  return <Outlet />;
}
