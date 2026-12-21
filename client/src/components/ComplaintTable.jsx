// Compact complaints table used on the dashboards (recent complaints).
// showStudent adds the "Student" column for the admin view.
// On small screens each row becomes a stacked block (labels come from data-label).
import StatusBadge from './StatusBadge.jsx';
import { complaintNumber, formatDate } from '../utils/format.js';

export default function ComplaintTable({ complaints, showStudent = false, caption }) {
  return (
    <div className="table-wrap">
      <table className="table table--stack">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            <th scope="col">No.</th>
            <th scope="col">Complaint</th>
            {showStudent && <th scope="col">Student</th>}
            <th scope="col">Category</th>
            <th scope="col">Status</th>
            <th scope="col">Updated</th>
          </tr>
        </thead>
        <tbody>
          {complaints.map((complaint) => (
            <tr key={complaint.id}>
              <td data-label="No." className="table__id">
                {complaintNumber(complaint.id)}
              </td>
              <td data-label="Complaint">
                <div>
                  <span className="table__title">{complaint.title}</span>
                  <span className="table__sub">{complaint.location}</span>
                </div>
              </td>
              {showStudent && <td data-label="Student">{complaint.studentName}</td>}
              <td data-label="Category">
                <span className="tag">{complaint.categoryName}</span>
              </td>
              <td data-label="Status">
                <StatusBadge status={complaint.status} />
              </td>
              <td data-label="Updated" className="table__date">
                {formatDate(complaint.updatedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
