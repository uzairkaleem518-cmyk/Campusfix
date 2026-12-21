// /admin/complaints - all complaints with search and filters (feature: search/filter),
// and an expandable panel per complaint to update its status with an optional remark
// and see its status history (feature: status history).
// Filters live in the URL (?search=&category=&status=), so the browser Back button works.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import DataState from '../../components/DataState.jsx';
import FormField from '../../components/FormField.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import StatusTimeline from '../../components/StatusTimeline.jsx';
import { api } from '../../api.js';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { complaintNumber, formatDate, formatDateTime } from '../../utils/format.js';
import { LIMITS } from '../../utils/validation.js';

const STATUSES = ['Pending', 'In Progress', 'Resolved'];

// Same rule as the server: status only moves forward; Resolved is final.
const NEXT_STATUSES = {
  Pending: ['In Progress', 'Resolved'],
  'In Progress': ['Resolved'],
  Resolved: []
};

const SEARCH_DELAY_MS = 300;

// Panel under a table row: complaint details, status update form and history.
function UpdatePanel({ complaint, onUpdated }) {
  const history = useApi(`/complaints/${complaint.id}/history`);
  const options = NEXT_STATUSES[complaint.status];

  const [status, setStatus] = useState('');
  const [remark, setRemark] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage(null);

    // Client-side checks
    const found = {};
    if (!status) found.status = 'Please choose the new status.';
    if (remark.trim().length > LIMITS.remark.max) {
      found.remark = `Remark must be at most ${LIMITS.remark.max} characters.`;
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const { complaint: updated } = await api.patch(`/admin/complaints/${complaint.id}/status`, {
        status,
        remark: remark.trim()
      });
      onUpdated(updated);
      history.reload();
      setStatus('');
      setRemark('');
      setMessage({ type: 'success', text: `Status changed to "${updated.status}".` });
    } catch (error) {
      setErrors(error.fields ?? {});
      setMessage({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="update-panel">
      <div className="update-panel__details">
        <span className="eyebrow">Complaint details</span>
        <p className="update-panel__desc">{complaint.description}</p>
        <dl className="complaint__meta">
          <div>
            <dt>Student</dt>
            <dd>
              {complaint.studentName} · {complaint.studentEmail}
            </dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{complaint.location}</dd>
          </div>
          <div>
            <dt>Submitted</dt>
            <dd>{formatDateTime(complaint.createdAt)}</dd>
          </div>
        </dl>

        <div className="update-panel__history">
          <span className="eyebrow">Status history</span>
          <DataState loading={history.loading && !history.data} error={history.error} onRetry={history.reload} />
          {history.data && <StatusTimeline history={history.data.history} />}
        </div>
      </div>

      <div className="update-panel__form">
        <span className="eyebrow">Update status</span>

        {message && (
          <div className={`alert${message.type === 'success' ? ' alert--success' : ''}`} role="status">
            {message.text}
          </div>
        )}

        {options.length === 0 ? (
          <p className="text-muted">
            This complaint is <strong>resolved</strong>. Resolved is the final status, so no further
            changes are possible.
          </p>
        ) : (
          <form className="form" onSubmit={handleSubmit} noValidate>
            <FormField
              as="select"
              label="New status"
              name="status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setErrors((current) => ({ ...current, status: undefined }));
              }}
              error={errors.status}
              hint={`Current status: ${complaint.status}`}
            >
              <option value="">Choose new status</option>
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </FormField>

            <FormField
              as="textarea"
              label="Remark"
              name="remark"
              optional
              rows={3}
              placeholder="e.g. Electrician assigned, visit planned for Monday."
              maxLength={LIMITS.remark.max}
              showCounter
              value={remark}
              onChange={(event) => {
                setRemark(event.target.value);
                setErrors((current) => ({ ...current, remark: undefined }));
              }}
              error={errors.remark}
            />

            <div className="form__actions">
              <Button type="submit" variant="dark" arrow disabled={saving}>
                {saving ? 'Saving' : 'Update status'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AdminComplaints() {
  usePageTitle('All complaints');
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const category = params.get('category') ?? '';
  const status = params.get('status') ?? '';

  const categories = useApi('/categories');

  // Build the API path from the current filters.
  const query = new URLSearchParams();
  if (search) query.set('search', search);
  if (category) query.set('category', category);
  if (status) query.set('status', status);
  const queryString = query.toString();
  const list = useApi(`/admin/complaints${queryString ? `?${queryString}` : ''}`);

  const [searchInput, setSearchInput] = useState(search);
  const [openId, setOpenId] = useState(null);

  // Updates one filter in the URL (an empty value removes it).
  function setFilter(key, value) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );
  }

  // Keep the search box in step with the URL (e.g. after Reset or Back).
  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  // Search as you type, but wait until typing pauses.
  useEffect(() => {
    const value = searchInput.trim();
    if (value === search) return undefined;
    const timer = setTimeout(() => setFilter('search', value), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // (setFilter is not listed: it only uses the functional form of setParams.)
  }, [searchInput, search]);

  function resetFilters() {
    setSearchInput('');
    setParams({}, { replace: true });
  }

  // Replace one complaint in the list after its status changed.
  function handleUpdated(updated) {
    list.setData((current) => ({
      ...current,
      complaints: current.complaints.map((c) => (c.id === updated.id ? updated : c))
    }));
  }

  const complaints = list.data?.complaints ?? [];
  const hasFilters = Boolean(search || category || status);

  return (
    <>
      <header className="page-header">
        <div className="page-header__text">
          <span className="eyebrow">Complaint management</span>
          <h1 className="page-title">All complaints</h1>
          <p className="page-lead">
            Search and filter complaints, then open one to update its status and add a remark.
          </p>
        </div>
        <div className="page-header__actions">
          <Button to="/admin/summary" variant="outline" arrow>
            View summary
          </Button>
        </div>
      </header>

      <form className="filters" role="search" onSubmit={(event) => event.preventDefault()}>
        <FormField
          label="Search"
          name="search"
          type="search"
          placeholder="Title, description, location or student"
          maxLength={100}
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <FormField
          as="select"
          label="Category"
          name="category"
          value={category}
          onChange={(event) => setFilter('category', event.target.value)}
        >
          <option value="">All categories</option>
          {categories.data?.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </FormField>
        <FormField
          as="select"
          label="Status"
          name="status"
          value={status}
          onChange={(event) => setFilter('status', event.target.value)}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </FormField>
        <div className="filters__reset">
          <Button variant="outline" onClick={resetFilters} disabled={!hasFilters && !searchInput}>
            Reset
          </Button>
        </div>
      </form>

      {/* Only show "Loading" on the first load; later filter changes keep the old rows visible. */}
      <DataState loading={list.loading && !list.data} error={list.error} onRetry={list.reload} />

      {list.data && (
        <>
          <p className="results-count" aria-live="polite">
            {complaints.length === 1 ? '1 complaint' : `${complaints.length} complaints`}
            {hasFilters ? ' match your filters' : ' in total'}
            {list.loading && <span className="results-count__busy"> · updating</span>}
          </p>

          {complaints.length > 0 ? (
            <div className="table-wrap">
              <table className="table table--stack">
                <caption className="sr-only">All complaints</caption>
                <thead>
                  <tr>
                    <th scope="col">No.</th>
                    <th scope="col">Complaint</th>
                    <th scope="col">Category</th>
                    <th scope="col">Status</th>
                    <th scope="col">Submitted</th>
                    <th scope="col">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((complaint) => {
                    const open = openId === complaint.id;
                    return [
                      <tr key={complaint.id} className={open ? 'is-open' : ''}>
                        <td data-label="No." className="table__id">
                          {complaintNumber(complaint.id)}
                        </td>
                        <td data-label="Complaint">
                          <div>
                            <span className="table__title">{complaint.title}</span>
                            <span className="table__sub">
                              {complaint.location} · {complaint.studentName}
                            </span>
                          </div>
                        </td>
                        <td data-label="Category">
                          <span className="tag">{complaint.categoryName}</span>
                        </td>
                        <td data-label="Status">
                          <StatusBadge status={complaint.status} />
                        </td>
                        <td data-label="Submitted" className="table__date">
                          {formatDate(complaint.createdAt)}
                        </td>
                        <td data-label="Action" className="table__action">
                          <Button
                            variant={open ? 'dark' : 'outline'}
                            size="sm"
                            aria-expanded={open}
                            aria-controls={`panel-${complaint.id}`}
                            onClick={() => setOpenId(open ? null : complaint.id)}
                          >
                            {open ? 'Close' : complaint.status === 'Resolved' ? 'View' : 'Update'}
                          </Button>
                        </td>
                      </tr>,
                      open && (
                        <tr key={`panel-${complaint.id}`} className="table__panel-row">
                          <td colSpan={6} id={`panel-${complaint.id}`} className="table__panel">
                            <UpdatePanel complaint={complaint} onUpdated={handleUpdated} />
                          </td>
                        </tr>
                      )
                    ];
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Card className="empty">
              <span className="eyebrow">No results</span>
              <p className="empty__text">
                {hasFilters
                  ? 'No complaints match these filters. Try another search or reset the filters.'
                  : 'No complaints have been submitted yet.'}
              </p>
              {hasFilters && (
                <Button variant="outline" onClick={resetFilters}>
                  Reset filters
                </Button>
              )}
            </Card>
          )}
        </>
      )}
    </>
  );
}
