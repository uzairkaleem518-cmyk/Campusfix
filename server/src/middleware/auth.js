// Access-control middleware. These checks run on the SERVER for every protected route,
// so hiding a page in React is never the only protection.

// Blocks requests that are not logged in (401).
export function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  next();
}

// Blocks requests that are not logged in (401) or have the wrong role (403).
export function requireRole(role) {
  return (req, res, next) => {
    if (!req.session.user) {
      return res.status(401).json({ error: 'Please log in to continue.' });
    }
    if (req.session.user.role !== role) {
      return res.status(403).json({ error: 'You do not have permission to do this.' });
    }
    next();
  };
}
