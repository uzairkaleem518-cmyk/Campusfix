// Status history of one complaint as a vertical timeline (oldest first):
// "Submitted" -> "Moved to In Progress" -> "Moved to Resolved", with date, who and remark.
import { formatDateTime } from '../utils/format.js';

const MARKER_CLASS = {
  Pending: 'timeline__item--pending',
  'In Progress': 'timeline__item--in-progress',
  Resolved: 'timeline__item--resolved'
};

export default function StatusTimeline({ history }) {
  if (!history || history.length === 0) {
    return <p className="text-muted">No status history yet.</p>;
  }

  return (
    <ol className="timeline">
      {history.map((entry) => (
        <li key={entry.id} className={`timeline__item ${MARKER_CLASS[entry.newStatus] ?? ''}`}>
          <div className="timeline__head">
            <span className="timeline__title">
              {entry.oldStatus ? `Moved to ${entry.newStatus}` : 'Complaint submitted'}
            </span>
            <time className="timeline__time" dateTime={entry.changedAt}>
              {formatDateTime(entry.changedAt)}
            </time>
          </div>
          <span className="timeline__by">
            {entry.oldStatus ? `${entry.oldStatus} → ${entry.newStatus}` : 'Status: Pending'} · by{' '}
            {entry.changedByName}
            {entry.changedByRole === 'admin' ? ' (Admin)' : ''}
          </span>
          {entry.remark && <p className="timeline__remark">{entry.remark}</p>}
        </li>
      ))}
    </ol>
  );
}
