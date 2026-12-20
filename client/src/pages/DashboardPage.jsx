import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApplicationStats } from '../api/applications.js';
import { getErrorMessage } from '../api/http.js';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { STATUS_LABELS, STATUSES } from '../utils/constants.js';
import { daysUntil, formatDate } from '../utils/format.js';

const describeDue = (date) => {
  const days = daysUntil(date);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
};

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setStats(await getApplicationStats());
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <Alert onRetry={load}>{error}</Alert>;
  if (!stats) return <Spinner label="Loading your dashboard…" />;

  if (stats.total === 0) {
    return (
      <div className="empty-state card">
        <h2>Start tracking your job search</h2>
        <p className="muted">Add the roles you have applied for (or want to) and JobTrackr will keep the pipeline organised.</p>
        <Link to="/applications/new" className="btn btn-primary">
          Add your first application
        </Link>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">An overview of your job search.</p>
        </div>
        <Link to="/applications/new" className="btn btn-primary">
          + Add application
        </Link>
      </div>

      {stats.overdueFollowUps > 0 && (
        <Alert variant="warning">
          You have {stats.overdueFollowUps} overdue follow-up{stats.overdueFollowUps > 1 ? 's' : ''}.{' '}
          <Link to="/applications?followUp=overdue">Review them</Link>
        </Alert>
      )}

      <div className="stat-grid">
        <div className="card stat-card">
          <span className="muted">Total applications</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Interview rate</span>
          <strong>{stats.interviewRate}%</strong>
          <small className="muted">of submitted applications</small>
        </div>
        <div className="card stat-card">
          <span className="muted">Active interviews</span>
          <strong>{stats.byStatus.interview}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Offers</span>
          <strong>{stats.byStatus.offer}</strong>
        </div>
      </div>

      <div className="two-col">
        <section className="card">
          <h2>Pipeline</h2>
          <ul className="pipeline">
            {STATUSES.map((status) => {
              const count = stats.byStatus[status];
              const width = stats.total ? (count / stats.total) * 100 : 0;
              return (
                <li key={status}>
                  <Link to={`/applications?status=${status}`} className="pipeline-row">
                    <span className="pipeline-label">{STATUS_LABELS[status]}</span>
                    <span className="pipeline-track">
                      <span className={`pipeline-bar bar-${status}`} style={{ width: `${width}%` }} />
                    </span>
                    <span className="pipeline-count">{count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <h2>Upcoming follow-ups</h2>
          {stats.upcomingFollowUps.length === 0 ? (
            <p className="muted">Nothing due in the next two weeks.</p>
          ) : (
            <ul className="list">
              {stats.upcomingFollowUps.map((item) => (
                <li key={item._id}>
                  <Link to={`/applications/${item._id}`} className="list-row">
                    <div>
                      <strong>{item.company}</strong>
                      <div className="muted">{item.role}</div>
                    </div>
                    <div className="list-meta">
                      <StatusBadge status={item.status} />
                      <small title={formatDate(item.followUpOn)}>{describeDue(item.followUpOn)}</small>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
