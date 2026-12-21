// Shared, read-only queries used by several routes. Every query is a prepared statement
// with ? or @named parameters, so user input is never pasted into SQL text.

// Columns returned for a complaint, renamed to camelCase for the React client.
export const COMPLAINT_SELECT = `
  SELECT c.id,
         c.title,
         c.location,
         c.description,
         c.status,
         c.admin_remark AS adminRemark,
         c.created_at   AS createdAt,
         c.updated_at   AS updatedAt,
         c.category_id  AS categoryId,
         cat.name       AS categoryName,
         c.user_id      AS studentId,
         u.full_name    AS studentName,
         u.email        AS studentEmail
  FROM complaints c
  JOIN categories cat ON cat.id = c.category_id
  JOIN users u        ON u.id   = c.user_id
`;

const HISTORY_SELECT = `
  SELECT h.id,
         h.complaint_id AS complaintId,
         h.old_status   AS oldStatus,
         h.new_status   AS newStatus,
         h.remark,
         h.changed_at   AS changedAt,
         u.full_name    AS changedByName,
         u.role         AS changedByRole
  FROM complaint_status_history h
  JOIN users u ON u.id = h.changed_by
`;

// One complaint by id (or undefined).
export function getComplaintById(db, id) {
  return db.prepare(`${COMPLAINT_SELECT} WHERE c.id = ?`).get(id);
}

// Full status timeline of one complaint, oldest first.
export function getHistory(db, complaintId) {
  return db
    .prepare(`${HISTORY_SELECT} WHERE h.complaint_id = ? ORDER BY h.changed_at, h.id`)
    .all(complaintId);
}

// Timelines for every complaint of one student, grouped by complaint id.
export function getHistoryForStudent(db, userId) {
  const rows = db
    .prepare(
      `${HISTORY_SELECT}
       WHERE h.complaint_id IN (SELECT id FROM complaints WHERE user_id = ?)
       ORDER BY h.changed_at, h.id`
    )
    .all(userId);

  const byComplaint = new Map();
  for (const row of rows) {
    if (!byComplaint.has(row.complaintId)) byComplaint.set(row.complaintId, []);
    byComplaint.get(row.complaintId).push(row);
  }
  return byComplaint;
}

// Current time as an ISO string, matching the format of the SQLite defaults.
export function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}
