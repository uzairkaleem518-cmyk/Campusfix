// Date and number formatting helpers (dates are stored as ISO strings in UTC
// and shown in the visitor's local time).

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric'
});

const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

// "20 Dec 2026"
export function formatDate(iso) {
  return iso ? dateFormat.format(new Date(iso)) : '';
}

// "20 Dec 2026, 14:05"
export function formatDateTime(iso) {
  return iso ? dateTimeFormat.format(new Date(iso)) : '';
}

// Complaint number shown to users, e.g. "#007"
export function complaintNumber(id) {
  return `#${String(id).padStart(3, '0')}`;
}

// Counts complaints per status: { total, Pending, 'In Progress', Resolved }
export function countByStatus(complaints) {
  const counts = { total: complaints.length, Pending: 0, 'In Progress': 0, Resolved: 0 };
  for (const complaint of complaints) counts[complaint.status] += 1;
  return counts;
}
