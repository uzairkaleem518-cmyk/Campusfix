// Module 1 - User Authentication: register (students only), login, logout, current user.
import { Router } from 'express';
import bcrypt from 'bcrypt';
import { requireLogin } from '../middleware/auth.js';
import { validateLogin, validateRegister, sendValidationError } from '../validation.js';

const BCRYPT_ROUNDS = 10;

// Compared against when an email is unknown, so a wrong email takes as long as a wrong password
// (stops attackers from discovering which emails are registered by timing the response).
const DUMMY_HASH = bcrypt.hashSync('campusfix-dummy-password', BCRYPT_ROUNDS);

// The user details kept in the session and sent to the client (never the password hash).
function publicUser(row) {
  return { id: row.id, fullName: row.full_name, email: row.email, role: row.role };
}

// Starts a fresh session for the user. Regenerating the session id on login prevents
// session-fixation attacks.
function startSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.user = user;
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

export default function authRoutes(db) {
  const router = Router();

  // POST /api/auth/register - create a STUDENT account and log it in.
  router.post('/register', async (req, res) => {
    const { value, errors } = validateRegister(req.body ?? {});
    if (errors) return sendValidationError(res, errors);

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(value.email);
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
        fields: { email: 'An account with this email already exists.' }
      });
    }

    const passwordHash = await bcrypt.hash(value.password, BCRYPT_ROUNDS);
    const info = db
      .prepare(
        "INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'student')"
      )
      .run(value.fullName, value.email, passwordHash);

    const user = publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid));
    await startSession(req, user);
    res.status(201).json({ user });
  });

  // POST /api/auth/login - check email + password and start a session.
  router.post('/login', async (req, res) => {
    const { value, errors } = validateLogin(req.body ?? {});
    if (errors) return sendValidationError(res, errors);

    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(value.email);
    const passwordOk = await bcrypt.compare(value.password, row ? row.password_hash : DUMMY_HASH);
    if (!row || !passwordOk) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = publicUser(row);
    await startSession(req, user);
    res.json({ user });
  });

  // POST /api/auth/logout - end the session (safe to call even when already logged out).
  router.post('/logout', (req, res, next) => {
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie('campusfix.sid');
      res.json({ message: 'You have been logged out.' });
    });
  });

  // GET /api/auth/me - the logged-in user (used by React after a page refresh).
  router.get('/me', requireLogin, (req, res) => {
    res.json({ user: req.session.user });
  });

  return router;
}
