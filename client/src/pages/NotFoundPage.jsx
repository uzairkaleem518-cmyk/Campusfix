// Shown for any unknown URL.
import Button from '../components/Button.jsx';
import Navbar from '../components/Navbar.jsx';
import { useAuth, HOME_BY_ROLE } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

export default function NotFoundPage() {
  usePageTitle('Page not found');
  const { user } = useAuth();
  const home = user ? HOME_BY_ROLE[user.role] : '/login';

  return (
    <>
      <Navbar />
      <main className="container">
        <div className="not-found">
          <span className="eyebrow">Error 404</span>
          <p className="not-found__code" aria-hidden="true">
            4<span>/</span>04
          </p>
          <h1 className="page-title">Page not found</h1>
          <p className="page-lead">The page you are looking for does not exist or has been moved.</p>
          <Button to={home} variant="dark" arrow>
            {user ? 'Back to dashboard' : 'Go to login'}
          </Button>
        </div>
      </main>
    </>
  );
}
