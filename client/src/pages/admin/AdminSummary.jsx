// /admin/summary - Module 3: complaint summary report.
// Summary cards, CSS bar charts by status and by category, and a table with totals.
// "Print report" uses window.print(); styles/print.css makes the printout clean.
import Button from '../../components/Button.jsx';
import BarRow, { StackedBarRow } from '../../components/BarRow.jsx';
import Card from '../../components/Card.jsx';
import DataState from '../../components/DataState.jsx';
import StatCard from '../../components/StatCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { formatDateTime } from '../../utils/format.js';

const STATUS_TONE = { Pending: 'accent', 'In Progress': 'cyan', Resolved: 'green' };

function percent(count, total) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

export default function AdminSummary() {
  usePageTitle('Complaint summary');
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi('/admin/summary');

  const total = data?.total ?? 0;
  const count = (status) => data?.byStatus.find((s) => s.status === status)?.count ?? 0;
  const maxCategory = Math.max(0, ...(data?.byCategory ?? []).map((c) => c.total));

  return (
    <>
      {/* Printed report heading (hidden on screen) */}
      <div className="print-only print-header">
        <strong>CampusFix · Complaint Summary Report</strong>
        {data && (
          <span>
            Generated {formatDateTime(data.generatedAt)} by {user.fullName}
          </span>
        )}
      </div>

      <header className="page-header">
        <div className="page-header__text">
          <span className="eyebrow">Reports</span>
          <h1 className="page-title">Complaint summary</h1>
          <p className="page-lead">
            Totals by status and by category for every complaint in the system.
            {data && <span className="no-print"> Generated {formatDateTime(data.generatedAt)}.</span>}
          </p>
        </div>
        <div className="page-header__actions no-print">
          <Button variant="outline" onClick={reload}>
            Refresh
          </Button>
          <Button variant="dark" arrow onClick={() => window.print()} disabled={!data}>
            Print report
          </Button>
        </div>
      </header>

      <DataState loading={loading && !data} error={error} onRetry={reload} />

      {data && (
        <>
          <section className="stat-grid" aria-label="Totals by status">
            <StatCard label="Total complaints" value={total} hint="All categories" />
            <StatCard label="Pending" value={count('Pending')} tone="accent" hint={`${percent(count('Pending'), total)}% of total`} />
            <StatCard
              label="In progress"
              value={count('In Progress')}
              tone="cyan"
              hint={`${percent(count('In Progress'), total)}% of total`}
            />
            <StatCard label="Resolved" value={count('Resolved')} tone="green" hint={`${percent(count('Resolved'), total)}% of total`} />
          </section>

          <div className="summary-grid section">
            <Card tag="Chart" title="By status">
              <div className="bars">
                {data.byStatus.map((row) => (
                  <BarRow
                    key={row.status}
                    label={row.status}
                    value={row.count}
                    max={total}
                    tone={STATUS_TONE[row.status]}
                    note={`${percent(row.count, total)}%`}
                  />
                ))}
              </div>
            </Card>

            <Card tag="Chart" title="By category">
              <div className="bars">
                {data.byCategory.map((row) => (
                  <StackedBarRow
                    key={row.id}
                    label={row.name}
                    max={maxCategory}
                    segments={[
                      { label: 'Pending', value: row.pending, tone: 'accent' },
                      { label: 'In Progress', value: row.inProgress, tone: 'cyan' },
                      { label: 'Resolved', value: row.resolved, tone: 'green' }
                    ]}
                  />
                ))}
              </div>
              <ul className="legend" aria-label="Legend">
                <li className="legend__item legend__item--accent">Pending</li>
                <li className="legend__item legend__item--cyan">In progress</li>
                <li className="legend__item legend__item--green">Resolved</li>
              </ul>
            </Card>
          </div>

          <section className="section">
            <h2 className="section__title">Category breakdown</h2>
            <div className="table-wrap">
              <table className="table table--stack">
                <caption className="sr-only">Complaints per category and status</caption>
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col" className="table__num">Total</th>
                    <th scope="col" className="table__num">Pending</th>
                    <th scope="col" className="table__num">In progress</th>
                    <th scope="col" className="table__num">Resolved</th>
                    <th scope="col" className="table__num">Resolved %</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byCategory.map((row) => (
                    <tr key={row.id}>
                      <th scope="row" data-label="Category" className="table__rowhead">
                        {row.name}
                      </th>
                      <td data-label="Total" className="table__num">{row.total}</td>
                      <td data-label="Pending" className="table__num">{row.pending}</td>
                      <td data-label="In progress" className="table__num">{row.inProgress}</td>
                      <td data-label="Resolved" className="table__num">{row.resolved}</td>
                      <td data-label="Resolved %" className="table__num">
                        {row.total > 0 ? `${percent(row.resolved, row.total)}%` : '–'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row" data-label="Category" className="table__rowhead">
                      All categories
                    </th>
                    <td data-label="Total" className="table__num">{total}</td>
                    <td data-label="Pending" className="table__num">{count('Pending')}</td>
                    <td data-label="In progress" className="table__num">{count('In Progress')}</td>
                    <td data-label="Resolved" className="table__num">{count('Resolved')}</td>
                    <td data-label="Resolved %" className="table__num">
                      {total > 0 ? `${percent(count('Resolved'), total)}%` : '–'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
