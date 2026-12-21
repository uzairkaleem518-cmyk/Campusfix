// /admin - admin dashboard: overall complaint totals and the latest complaints.
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import ComplaintTable from '../../components/ComplaintTable.jsx';
import DataState from '../../components/DataState.jsx';
import StatCard from '../../components/StatCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';

const RECENT_COUNT = 6;

function percentOf(count, total) {
  return total > 0 ? `${Math.round((count / total) * 100)}% of all complaints` : 'No complaints yet';
}

export default function AdminDashboard() {
  usePageTitle('Admin dashboard');
  const { user } = useAuth();
  const summary = useApi('/admin/summary');
  const list = useApi('/admin/complaints');

  const loading = summary.loading || list.loading;
  const error = summary.error || list.error;
  const ready = summary.data && list.data;

  function reloadAll() {
    summary.reload();
    list.reload();
  }

  const total = summary.data?.total ?? 0;
  const count = (status) => summary.data?.byStatus.find((s) => s.status === status)?.count ?? 0;
  const complaints = list.data?.complaints ?? [];

  return (
    <>
      <header className="page-header">
        <div className="page-header__text">
          <span className="eyebrow">Admin dashboard</span>
          <h1 className="page-title">Welcome, {user.fullName}</h1>
          <p className="page-lead">
            All complaints across campus at a glance. Open the complaints list to review and update
            them.
          </p>
        </div>
        <div className="page-header__actions">
          <Button to="/admin/complaints" arrow>
            Manage complaints
          </Button>
          <Button to="/admin/summary" variant="outline">
            View summary
          </Button>
        </div>
      </header>

      <DataState loading={loading} error={error} onRetry={reloadAll} />

      {ready && (
        <>
          <section className="stat-grid" aria-label="Complaint totals">
            <StatCard label="Total complaints" value={total} hint="Across all categories" />
            <StatCard label="Pending" value={count('Pending')} tone="accent" hint={percentOf(count('Pending'), total)} />
            <StatCard
              label="In progress"
              value={count('In Progress')}
              tone="cyan"
              hint={percentOf(count('In Progress'), total)}
            />
            <StatCard label="Resolved" value={count('Resolved')} tone="green" hint={percentOf(count('Resolved'), total)} />
          </section>

          <section className="section">
            <div className="section__head">
              <h2 className="section__title">Latest complaints</h2>
              {complaints.length > 0 && (
                <Button to="/admin/complaints" variant="outline" size="sm" arrow>
                  View all
                </Button>
              )}
            </div>

            {complaints.length > 0 ? (
              <ComplaintTable
                complaints={complaints.slice(0, RECENT_COUNT)}
                showStudent
                caption="Latest complaints"
              />
            ) : (
              <Card className="empty">
                <span className="eyebrow">No complaints yet</span>
                <p className="empty__text">New complaints from students will appear here.</p>
              </Card>
            )}
          </section>
        </>
      )}
    </>
  );
}
