// Module 2 - Complaint Management (student side): submit complaints, list my complaints,
// and read a complaint's status history.
import { Router } from 'express';
import { requireLogin, requireRole } from '../middleware/auth.js';
import { parsePositiveInt, sendValidationError, validateComplaint } from '../validation.js';
import {
  COMPLAINT_SELECT,
  getComplaintById,
  getHistory,
  getHistoryForStudent,
  nowIso
} from '../queries.js';

export default function complaintRoutes(db) {
  const router = Router();

  // Inserts the complaint and its first history entry (none -> Pending) in one transaction,
  // so a complaint can never exist without the start of its timeline.
  const createComplaint = db.transaction((userId, data) => {
    const now = nowIso();
    const info = db
      .prepare(
        `INSERT INTO complaints (user_id, category_id, title, location, description, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 'Pending', ?, ?)`
      )
      .run(userId, data.categoryId, data.title, data.location, data.description, now, now);

    db.prepare(
      `INSERT INTO complaint_status_history (complaint_id, old_status, new_status, remark, changed_by, changed_at)
       VALUES (?, NULL, 'Pending', NULL, ?, ?)`
    ).run(info.lastInsertRowid, userId, now);

    return info.lastInsertRowid;
  });

  // POST /api/complaints - a student submits a new complaint.
  router.post('/', requireRole('student'), (req, res) => {
    const { value, errors } = validateComplaint(req.body ?? {});
    if (errors) return sendValidationError(res, errors);

    const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(value.categoryId);
    if (!category) return sendValidationError(res, { categoryId: 'Please choose a valid category.' });

    const id = createComplaint(req.session.user.id, value);
    const complaint = getComplaintById(db, id);
    res.status(201).json({ complaint: { ...complaint, history: getHistory(db, id) } });
  });

  // GET /api/complaints/mine - the logged-in student's complaints, newest first, with history.
  router.get('/mine', requireRole('student'), (req, res) => {
    const userId = req.session.user.id;
    const complaints = db
      .prepare(`${COMPLAINT_SELECT} WHERE c.user_id = ? ORDER BY c.created_at DESC, c.id DESC`)
      .all(userId);
    const history = getHistoryForStudent(db, userId);

    res.json({
      complaints: complaints.map((c) => ({ ...c, history: history.get(c.id) ?? [] }))
    });
  });

  // GET /api/complaints/:id/history - timeline of one complaint.
  // Admins can read any complaint; a student only their own.
  router.get('/:id/history', requireLogin, (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Complaint id must be a positive number.' });

    const complaint = getComplaintById(db, id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const user = req.session.user;
    if (user.role !== 'admin' && complaint.studentId !== user.id) {
      return res.status(403).json({ error: 'You do not have permission to do this.' });
    }

    res.json({ complaintId: id, history: getHistory(db, id) });
  });

  return router;
}
