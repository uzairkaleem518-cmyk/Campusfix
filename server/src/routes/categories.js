// Complaint categories (Classroom, Laboratory, Furniture, Electricity, Internet).
import { Router } from 'express';
import { requireLogin } from '../middleware/auth.js';

export default function categoryRoutes(db) {
  const router = Router();

  // GET /api/categories - list used by the complaint form and the admin filters.
  router.get('/', requireLogin, (req, res) => {
    const categories = db.prepare('SELECT id, name FROM categories ORDER BY id').all();
    res.json({ categories });
  });

  return router;
}
