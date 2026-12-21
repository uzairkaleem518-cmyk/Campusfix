// Builds the Express application. Kept separate from index.js so the tests can create
// an app with an in-memory database and call it through Supertest without opening a port.
import express from 'express';
import session from 'express-session';
import path from 'node:path';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import complaintRoutes from './routes/complaints.js';
import adminRoutes from './routes/admin.js';

const EIGHT_HOURS = 8 * 60 * 60 * 1000;

/**
 * @param {object} options
 * @param {import('better-sqlite3').Database} options.db  open database
 * @param {string} [options.clientDist]  folder of the built React app; when given, Express serves it
 */
export function createApp({ db, clientDist } = {}) {
  const app = express();
  app.disable('x-powered-by');

  // Parse JSON request bodies (small limit: complaints are short text).
  app.use(express.json({ limit: '20kb' }));

  // Sessions: the session id lives in an httpOnly cookie, so page scripts cannot read it.
  // Sessions are kept in memory, so everyone is logged out when the server restarts.
  app.use(
    session({
      name: 'campusfix.sid',
      secret: process.env.SESSION_SECRET || 'campusfix-local-dev-secret',
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: false, // the demo runs on plain http://localhost
        maxAge: EIGHT_HOURS
      }
    })
  );

  // REST API
  app.use('/api/auth', authRoutes(db));
  app.use('/api/categories', categoryRoutes(db));
  app.use('/api/complaints', complaintRoutes(db));
  app.use('/api/admin', adminRoutes(db));

  // Unknown API paths get a JSON 404 (never the React page).
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Production/demo mode: serve the built React app; any other GET returns index.html
  // so React Router can show the right page (or its own 404 page).
  if (clientDist) {
    app.use(express.static(clientDist));
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  // Central error handler: clear messages for bad JSON, a generic message for anything else.
  // (Express recognises an error handler by its 4 parameters, so "next" must stay.)
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request is too large.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
  });

  return app;
}
