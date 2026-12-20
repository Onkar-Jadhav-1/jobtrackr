import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteApplication } from '../api/applications.js';
import { getErrorMessage } from '../api/http.js';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import useApplication from '../hooks/useApplication.js';
import { WORK_MODE_LABELS } from '../utils/constants.js';
import { formatDate, formatDateTime } from '../utils/format.js';

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { application, error, notFound, reload } = useApplication(id);
  const [deleteError, setDeleteError] = useState('');

  if (notFound) {
    return (
      <div className="empty-state card">
        <h2>Application not found</h2>
        <p className="muted">It may have been deleted.</p>
        <Link to="/applications" className="btn btn-primary">
          Back to applications
        </Link>
      </div>
    );
  }
  if (error) return <Alert onRetry={reload}>{error}</Alert>;
  if (!application) return <Spinner />;

  const handleDelete = async () => {
    if (!window.confirm(`Delete your application to ${application.company}? This cannot be undone.`)) return;
    try {
      await deleteApplication(application._id);
      navigate('/applications', { replace: true });
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    }
  };

  return (
    <div className="stack-lg">
      <Link to="/applications" className="back-link">
        ← All applications
      </Link>

      <div className="page-header">
        <div>
          <h1>{application.company}</h1>
          <p className="muted">{application.role}</p>
        </div>
        <div className="row-actions">
          <Link to={`/applications/${application._id}/edit`} className="btn btn-primary">
            Edit
          </Link>
          <button type="button" className="btn btn-danger-ghost" onClick={handleDelete}>
            Delete
          </button>
        </div>
      </div>

      <Alert>{deleteError}</Alert>

      <div className="two-col">
        <section className="card">
          <h2>Details</h2>
          <dl className="details">
            <dt>Status</dt>
            <dd>
              <StatusBadge status={application.status} />
            </dd>
            <dt>Location</dt>
            <dd>
              {application.location || '—'} · {WORK_MODE_LABELS[application.workMode]}
            </dd>
            <dt>Applied on</dt>
            <dd>{formatDate(application.appliedOn)}</dd>
            <dt>Follow up on</dt>
            <dd>{formatDate(application.followUpOn)}</dd>
            <dt>Job posting</dt>
            <dd>
              {application.jobUrl ? (
                <a href={application.jobUrl} target="_blank" rel="noreferrer noopener">
                  Open posting ↗
                </a>
              ) : (
                '—'
              )}
            </dd>
          </dl>
          <h3>Notes</h3>
          <p className="notes">{application.notes || <span className="muted">No notes yet.</span>}</p>
        </section>

        <section className="card">
          <h2>Status history</h2>
          <ol className="timeline">
            {[...application.statusHistory].reverse().map((entry, index) => (
              <li key={`${entry.status}-${entry.changedAt}-${index}`}>
                <StatusBadge status={entry.status} />
                <small className="muted">{formatDateTime(entry.changedAt)}</small>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
