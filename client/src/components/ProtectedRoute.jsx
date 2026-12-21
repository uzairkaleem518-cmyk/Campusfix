// Route guards for React Router.
// NOTE: these only decide which page is shown. The real protection is on the server,
// which checks the session and role on every API request (401 / 403).
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, HOME_BY_ROLE } from '../context/AuthContext.jsx';

function LoadingScreen() {
  return (
    <div className="loading loading--screen" role="status">
      Loading
    </div>
  );
}

// Only lets in a logged-in user with the given role ('student' or 'admin').
// Not logged in -> /login (remembering the page they wanted).
// Wrong role   -> their own dashboard.
export default function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (role && user.role !== role) return <Navigate to={HOME_BY_ROLE[user.role]} replace />;
  return children;
}

// For /login and /register: a user who is already logged in goes to their dashboard.
export function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to={HOME_BY_ROLE[user.role]} replace />;
  return children;
}

// For "/": send the visitor to the right place.
export function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  return <Navigate to={user ? HOME_BY_ROLE[user.role] : '/login'} replace />;
}
