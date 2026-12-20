import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { updateApplication } from '../api/applications.js';
import { getErrorMessage, getFieldErrors } from '../api/http.js';
import Alert from '../components/Alert.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import Spinner from '../components/Spinner.jsx';
import useApplication from '../hooks/useApplication.js';

export default function EditApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { application, error: loadError, notFound, reload } = useApplication(id);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  if (notFound) {
    return (
      <div className="empty-state card">
        <h2>Application not found</h2>
        <Link to="/applications" className="btn btn-primary">
          Back to applications
        </Link>
      </div>
    );
  }
  if (loadError) return <Alert onRetry={reload}>{loadError}</Alert>;
  if (!application) return <Spinner />;

  const handleSubmit = async (values) => {
    setError('');
    setFieldErrors({});
    try {
      await updateApplication(id, values);
      navigate(`/applications/${id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    }
  };

  return (
    <div className="stack-lg narrow">
      <Link to={`/applications/${id}`} className="back-link">
        ← Back to {application.company}
      </Link>
      <h1>Edit application</h1>
      <Alert>{error}</Alert>
      <ApplicationForm
        initialValues={application}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        serverErrors={fieldErrors}
      />
    </div>
  );
}
