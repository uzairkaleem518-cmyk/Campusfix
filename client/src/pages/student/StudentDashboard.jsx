// /student - student dashboard: my complaint counts and my most recent complaints.
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import ComplaintTable from '../../components/ComplaintTable.jsx';
import DataState from '../../components/DataState.jsx';
import StatCard from '../../components/StatCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { countByStatus } from '../../utils/format.js';

const RECENT_COUNT = 5;

export default function StudentDashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi('/complaints/mine');

  const complaints = data?.complaints ?? [];
  const counts = countByStatus(complaints);
  const firstName = user.fullName.split(' ')[0];

  return (
    <>
      <header className="page-header">
        <div className="page-header__text">
          <span className="eyebrow">Student dashboard</span>
          <h1 className="page-title">Hello, {firstName}</h1>
          <p className="page-lead">
            Here is an overview of the complaints you have reported and where each one stands.
          </p>
        </div>
        <div className="page-header__actions">
          <Button to="/student/new" arrow>
            New complaint
          </Button>
        </div>
      </header>

      <DataState loading={loading} error={error} onRetry={reload} />

      {data && (
        <>
          <section className="stat-grid" aria-label="My complaint totals">
            <StatCard label="Total complaints" value={counts.total} hint="Everything you reported" />
            <StatCard label="Pending" value={counts.Pending} tone="accent" hint="Waiting for review" />
            <StatCard
              label="In progress"
              value={counts['In Progress']}
              tone="cyan"
              hint="Being worked on"
            />
            <StatCard label="Resolved" value={counts.Resolved} tone="green" hint="Fixed and closed" />
          </section>

          <section className="section">
            <div className="section__head">
              <h2 className="section__title">Recent complaints</h2>
              {complaints.length > 0 && (
                <Button to="/student/complaints" variant="outline" size="sm" arrow>
                  View all
                </Button>
              )}
            </div>

            {complaints.length > 0 ? (
              <ComplaintTable
                complaints={complaints.slice(0, RECENT_COUNT)}
                caption="My most recent complaints"
              />
            ) : (
              <Card className="empty">
                <span className="eyebrow">Nothing reported yet</span>
                <p className="empty__text">
                  Noticed a broken projector, a faulty socket or slow Wi-Fi? Report it and track
                  it here.
                </p>
                <Button to="/student/new" arrow>
                  Submit your first complaint
                </Button>
              </Card>
            )}
          </section>
        </>
      )}
    </>
  );
}
