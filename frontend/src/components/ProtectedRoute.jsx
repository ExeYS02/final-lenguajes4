import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { getDefaultRouteByRole } from '../services/authService';

function ProtectedRoute({ allowedRoles }) {
  const { session, user, perfil, loading, isRecoveryFlow } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center gap-3 px-6">
        <Loader2
          className="w-7 h-7 text-secondary animate-spin"
          aria-hidden="true"
        />
        <p className="text-xs uppercase tracking-[0.2em] font-semibold text-on-surface-variant">
          Verificando sesión...
        </p>
      </div>
    );
  }

  if (!session || !user || !perfil || isRecoveryFlow) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(perfil.rol)
  ) {
    return <Navigate to={getDefaultRouteByRole(perfil.rol)} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
