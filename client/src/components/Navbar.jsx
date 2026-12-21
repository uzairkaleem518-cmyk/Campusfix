// Dark top navigation bar: brand on the left, role-based links, user name + logout on the right.
// On small screens the links fold into a panel opened with the "Menu" button.
import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, HOME_BY_ROLE } from '../context/AuthContext.jsx';
import Brand from './Brand.jsx';
import Button from './Button.jsx';

// Links shown for each role ("end" = only active on the exact path).
const LINKS = {
  student: [
    { to: '/student', label: 'Dashboard', end: true },
    { to: '/student/new', label: 'New complaint' },
    { to: '/student/complaints', label: 'My complaints' }
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/complaints', label: 'Complaints' },
    { to: '/admin/summary', label: 'Summary' }
  ]
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // Close the mobile menu whenever the page changes.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const links = user ? LINKS[user.role] ?? [] : [];

  return (
    <header className="navbar">
      <nav className="container navbar__inner" aria-label="Main">
        <Brand to={user ? HOME_BY_ROLE[user.role] : '/login'} />

        {user && (
          <>
            <button
              type="button"
              className="navbar__toggle"
              aria-expanded={open}
              aria-controls="navbar-menu"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? 'Close' : 'Menu'}
            </button>

            <div id="navbar-menu" className={`navbar__menu${open ? ' navbar__menu--open' : ''}`}>
              <ul className="navbar__links">
                {links.map((link) => (
                  <li key={link.to}>
                    <NavLink to={link.to} end={link.end} className="navbar__link">
                      {link.label}
                    </NavLink>
                  </li>
                ))}
              </ul>

              <div className="navbar__user">
                <div className="navbar__who">
                  <span className="navbar__name">{user.fullName}</span>
                  <span className="navbar__role">{user.role}</span>
                </div>
                <Button variant="outline-light" size="sm" onClick={handleLogout}>
                  Log out
                </Button>
              </div>
            </div>
          </>
        )}
      </nav>
    </header>
  );
}
