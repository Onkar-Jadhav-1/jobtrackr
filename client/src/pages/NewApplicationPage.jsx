import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createApplication } from '../api/applications.js';
import { getErrorMessage, getFieldErrors } from '../api/http.js';
import Alert from '../components/Alert.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';

export default function NewApplicationPage() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (values) => {
    setError('');
    setFieldErrors({});
    try {
      const created = await createApplication(values);
      navigate(`/applications/${created._id}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    }
  };

  return (
    <div className="stack-lg narrow">
      <Link to="/applications" className="back-link">
        ← All applications
      </Link>
      <h1>Add application</h1>
      <Alert>{error}</Alert>
      <ApplicationForm onSubmit={handleSubmit} submitLabel="Add application" serverErrors={fieldErrors} />
    </div>
  );
}
