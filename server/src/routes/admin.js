// Admin-only routes: Module 2 (view, search/filter and update complaints)
// and Module 3 (Reports/Summary). Every route here requires the 'admin' role.
import { Router } from 'express';
import { requireRole } from '../middleware/auth.js';
import {
  STATUSES,
  checkTransition,
  parsePositiveInt,
  sendValidationError,
  validateComplaintFilters,
  validateStatusUpdate
} from '../validation.js';
import { COMPLAINT_SELECT, getComplaintById, getHistory, nowIso } from '../queries.js';

// Escapes the LIKE wildcards % and _ so a search for "50%" matches the text "50%" literally.
function escapeLike(text) {
  return text.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export default function adminRoutes(db) {
  const router = Router();

  // Every route below is admin-only: students get 403, logged-out users get 401.
  router.use(requireRole('admin'));

  // Updates the status and adds a history entry in one transaction.
  const updateStatus = db.transaction((complaint, status, remark, adminId) => {
    const now = nowIso();
    db.prepare(
      `UPDATE complaints
       SET status = ?, admin_remark = COALESCE(?, admin_remark), updated_at = ?
       WHERE id = ?`
    ).run(status, remark, now, complaint.id);

    db.prepare(
      `INSERT INTO complaint_status_history (complaint_id, old_status, new_status, remark, changed_by, changed_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(complaint.id, complaint.status, status, remark, adminId, now);
  });

  // GET /api/admin/complaints?search=&category=&status= - all complaints with optional filters.
  router.get('/complaints', (req, res) => {
    const { value, errors } = validateComplaintFilters(req.query);
    if (errors) return sendValidationError(res, errors);

    // Only fixed SQL fragments are added; the user's values go in as named parameters.
    const where = [];
    const params = {};
    if (value.search) {
      where.push(`(c.title LIKE @search ESCAPE '\\'
                 OR c.description LIKE @search ESCAPE '\\'
                 OR c.location LIKE @search ESCAPE '\\'
                 OR u.full_name LIKE @search ESCAPE '\\'
                 OR u.email LIKE @search ESCAPE '\\')`);
      params.search = `%${escapeLike(value.search)}%`;
    }
    if (value.categoryId) {
      where.push('c.category_id = @categoryId');
      params.categoryId = value.categoryId;
    }
    if (value.status) {
      where.push('c.status = @status');
      params.status = value.status;
    }

    const sql = `${COMPLAINT_SELECT}
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY c.created_at DESC, c.id DESC`;

    res.json({ complaints: db.prepare(sql).all(params) });
  });

  // PATCH /api/admin/complaints/:id/status - change status (forward only) with an optional remark.
  router.patch('/complaints/:id/status', (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Complaint id must be a positive number.' });

    const { value, errors } = validateStatusUpdate(req.body ?? {});
    if (errors) return sendValidationError(res, errors);

    const complaint = getComplaintById(db, id);
    if (!complaint) return res.status(404).json({ error: 'Complaint not found.' });

    const transitionError = checkTransition(complaint.status, value.status);
    if (transitionError) return sendValidationError(res, { status: transitionError });

    updateStatus(complaint, value.status, value.remark, req.session.user.id);

    res.json({ complaint: { ...getComplaintById(db, id), history: getHistory(db, id) } });
  });

  // GET /api/admin/summary - Module 3: totals by status and by category.
  router.get('/summary', (req, res) => {
    const total = db.prepare('SELECT COUNT(*) AS count FROM complaints').get().count;

    // Always return all three statuses, even when a count is 0.
    const statusRows = db
      .prepare('SELECT status, COUNT(*) AS count FROM complaints GROUP BY status')
      .all();
    const byStatus = STATUSES.map((status) => ({
      status,
      count: statusRows.find((row) => row.status === status)?.count ?? 0
    }));

    // LEFT JOIN keeps categories that have no complaints yet.
    const byCategory = db
      .prepare(
        `SELECT cat.id,
                cat.name,
                COUNT(c.id) AS total,
                SUM(CASE WHEN c.status = 'Pending'     THEN 1 ELSE 0 END) AS pending,
                SUM(CASE WHEN c.status = 'In Progress' THEN 1 ELSE 0 END) AS inProgress,
                SUM(CASE WHEN c.status = 'Resolved'    THEN 1 ELSE 0 END) AS resolved
         FROM categories cat
         LEFT JOIN complaints c ON c.category_id = cat.id
         GROUP BY cat.id
         ORDER BY cat.id`
      )
      .all();

    res.json({ total, byStatus, byCategory, generatedAt: nowIso() });
  });

  return router;
}
