// /student/complaints - all of my complaints with current status, latest admin remark
// and the full status history timeline (feature: complaint status history).
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import DataState from '../../components/DataState.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import StatusTimeline from '../../components/StatusTimeline.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { complaintNumber, formatDateTime } from '../../utils/format.js';

function ComplaintItem({ complaint, isNew }) {
  // The history of a just-submitted complaint starts open.
  const [open, setOpen] = useState(isNew);
  const historyId = `history-${complaint.id}`;

  return (
    <Card as="article" hover className={`complaint${isNew ? ' complaint--new' : ''}`}>
      <div className="complaint__top">
        <div className="complaint__tags">
          <span className="tag">{complaint.categoryName}</span>
          <span className="complaint__no">{complaintNumber(complaint.id)}</span>
          {isNew && <span className="complaint__new">New</span>}
        </div>
        <StatusBadge status={complaint.status} />
      </div>

      <h2 className="complaint__title">{complaint.title}</h2>
      <p className="complaint__location">{complaint.location}</p>
      <p className="complaint__desc">{complaint.description}</p>

      <dl className="complaint__meta">
        <div>
          <dt>Submitted</dt>
          <dd>{formatDateTime(complaint.createdAt)}</dd>
        </div>
        <div>
          <dt>Last update</dt>
          <dd>{formatDateTime(complaint.updatedAt)}</dd>
        </div>
      </dl>

      {complaint.adminRemark && (
        <div className="remark">
          <span className="remark__label">Admin remark</span>
          <p>{complaint.adminRemark}</p>
        </div>
      )}

      <div className="complaint__history">
        <Button
          variant="outline"
          size="sm"
          aria-expanded={open}
          aria-controls={historyId}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Hide status history' : `Show status history (${complaint.history.length})`}
        </Button>
        {open && (
          <div id={historyId} className="complaint__timeline">
            <StatusTimeline history={complaint.history} />
          </div>
        )}
      </div>
    </Card>
  );
}

export default function MyComplaints() {
  usePageTitle('My complaints');
  const location = useLocation();
  const createdId = location.state?.createdId;
  const { data, error, loading, reload } = useApi('/complaints/mine');
  const complaints = data?.complaints ?? [];

  return (
    <>
      <header className="page-header">
        <div className="page-header__text">
          <span className="eyebrow">My complaints</span>
          <h1 className="page-title">Track your complaints</h1>
          <p className="page-lead">
            Newest first. Open the status history to see every update from the maintenance team.
          </p>
        </div>
        <div className="page-header__actions">
          <Button to="/student/new" arrow>
            New complaint
          </Button>
        </div>
      </header>

      {createdId && data && (
        <div className="alert alert--success page-alert" role="status">
          Complaint {complaintNumber(createdId)} was submitted. Its status is now{' '}
          <strong>Pending</strong>.
        </div>
      )}

      <DataState loading={loading} error={error} onRetry={reload} />

      {data &&
        (complaints.length > 0 ? (
          <div className="complaint-list">
            {complaints.map((complaint) => (
              <ComplaintItem
                key={complaint.id}
                complaint={complaint}
                isNew={complaint.id === createdId}
              />
            ))}
          </div>
        ) : (
          <Card className="empty">
            <span className="eyebrow">No complaints yet</span>
            <p className="empty__text">Complaints you submit will appear here with their status.</p>
            <Button to="/student/new" arrow>
              Submit a complaint
            </Button>
          </Card>
        ))}
    </>
  );
}
