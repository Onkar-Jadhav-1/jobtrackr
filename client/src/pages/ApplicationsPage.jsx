import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { deleteApplication, listApplications, updateApplication } from '../api/applications.js';
import { getErrorMessage } from '../api/http.js';
import Alert from '../components/Alert.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { STATUS_LABELS, STATUSES, WORK_MODE_LABELS } from '../utils/constants.js';
import { daysUntil, formatDate } from '../utils/format.js';

const PAGE_SIZE = 10;

export default function ApplicationsPage() {
  // Filters live in the URL so they survive refreshes and the back button.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const page = Number(searchParams.get('page')) || 1;
  const search = searchParams.get('search') ?? '';
  const followUp = searchParams.get('followUp') ?? '';

  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput.trim(), 350);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const updateParams = useCallback(
    (changes) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          if (!('page' in changes)) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    if (debouncedSearch !== search) updateParams({ search: debouncedSearch });
  }, [debouncedSearch, search, updateParams]);

  const load = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        setResult(await listApplications({ search, status, followUp, sort, page, limit: PAGE_SIZE }, { signal }));
      } catch (err) {
        if (err.name !== 'CanceledError') setError(getErrorMessage(err));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [search, status, followUp, sort, page],
  );

  useEffect(() => {
    // Abort the previous request so a slow response can't overwrite newer results.
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const handleStatusChange = async (id, nextStatus) => {
    setActionError('');
    try {
      const updated = await updateApplication(id, { status: nextStatus });
      setResult((prev) => ({
        ...prev,
        data: prev.data.map((item) => (item._id === id ? { ...item, status: updated.status } : item)),
      }));
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleDelete = async (application) => {
    if (!window.confirm(`Delete your application to ${application.company}? This cannot be undone.`)) return;
    setActionError('');
    try {
      await deleteApplication(application._id);
      const isLastOnPage = result.data.length === 1 && page > 1;
      if (isLastOnPage) updateParams({ page: String(page - 1) });
      else load();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const hasFilters = Boolean(search || status || followUp);

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Applications</h1>
          <p className="muted">{result ? `${result.pagination.total} total` : ' '}</p>
        </div>
        <Link to="/applications/new" className="btn btn-primary">
          + Add application
        </Link>
      </div>

      <div className="card filters">
        <input
          type="search"
          placeholder="Search company, role or location…"
          aria-label="Search applications"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <select aria-label="Filter by status" value={status} onChange={(event) => updateParams({ status: event.target.value })}>
          <option value="">All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
        <select aria-label="Sort" value={sort} onChange={(event) => updateParams({ sort: event.target.value })}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="company">Company A–Z</option>
          <option value="updated">Recently updated</option>
        </select>
        {followUp === 'overdue' && (
          <button type="button" className="chip" onClick={() => updateParams({ followUp: '' })}>
            Overdue follow-ups only ✕
          </button>
        )}
      </div>

      <Alert>{actionError}</Alert>

      {error ? (
        <Alert onRetry={() => load()}>{error}</Alert>
      ) : loading && !result ? (
        <Spinner />
      ) : result.data.length === 0 ? (
        <div className="empty-state card">
          <h2>{hasFilters ? 'No matching applications' : 'No applications yet'}</h2>
          <p className="muted">{hasFilters ? 'Try a different search or status filter.' : 'Add your first application to get started.'}</p>
        </div>
      ) : (
        <div className={loading ? 'card table-card is-loading' : 'card table-card'}>
          <table>
            <thead>
              <tr>
                <th>Company &amp; role</th>
                <th>Status</th>
                <th>Location</th>
                <th>Applied</th>
                <th>Follow up</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {result.data.map((application) => {
                const overdue =
                  application.followUpOn &&
                  ['wishlist', 'applied', 'interview'].includes(application.status) &&
                  daysUntil(application.followUpOn) < 0;
                return (
                  <tr key={application._id}>
                    <td>
                      <Link to={`/applications/${application._id}`} className="cell-title">
                        {application.company}
                      </Link>
                      <div className="muted">{application.role}</div>
                    </td>
                    <td>
                      <select
                        className={`status-select badge-${application.status}`}
                        aria-label={`Status for ${application.company}`}
                        value={application.status}
                        onChange={(event) => handleStatusChange(application._id, event.target.value)}
                      >
                        {STATUSES.map((value) => (
                          <option key={value} value={value}>
                            {STATUS_LABELS[value]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {application.location || '—'}
                      <div className="muted">{WORK_MODE_LABELS[application.workMode]}</div>
                    </td>
                    <td>{formatDate(application.appliedOn)}</td>
                    <td className={overdue ? 'text-danger' : undefined}>
                      {formatDate(application.followUpOn)}
                      {overdue && <div className="muted">Overdue</div>}
                    </td>
                    <td className="row-actions">
                      <Link to={`/applications/${application._id}/edit`} className="btn btn-ghost btn-sm">
                        Edit
                      </Link>
                      <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => handleDelete(application)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {result && (
        <Pagination
          page={result.pagination.page}
          totalPages={result.pagination.totalPages}
          onChange={(next) => updateParams({ page: String(next) })}
        />
      )}
    </div>
  );
}
