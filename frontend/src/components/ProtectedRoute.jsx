import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Guard route check that redirects to login if unauthenticated
 * and restricts access based on user role.
 */
export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect unauthorized role to their respective landing dashboard
    const fallbackPath = user.role === 'ADMIN' 
      ? '/admin/dashboard' 
      : (user.role === 'REVIEWER' ? '/reviewer/dashboard' : '/provider/dashboard');
    return <Navigate to={fallbackPath} replace />;
  }

  return <Outlet />;
}
