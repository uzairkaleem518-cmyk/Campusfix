// Coloured status label: Pending = orange, In Progress = cyan, Resolved = green.
const STATUS_CLASS = {
  Pending: 'badge--pending',
  'In Progress': 'badge--in-progress',
  Resolved: 'badge--resolved'
};

export default function StatusBadge({ status }) {
  return <span className={`badge ${STATUS_CLASS[status] ?? ''}`}>{status}</span>;
}
