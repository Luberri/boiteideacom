import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAdminSession } from '@/lib/adminSession';

/** Protège le back-office : redirige vers /login si la session est absente ou expirée. */
export function RequireAdmin() {
  const { chargement, admin, community } = useAdminSession();
  const location = useLocation();

  if (chargement) {
    return <p className="p-8 text-sm text-brand-primary/70">Chargement...</p>;
  }
  if (!admin || !community) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

export default RequireAdmin;
