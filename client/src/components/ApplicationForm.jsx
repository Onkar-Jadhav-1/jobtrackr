import { useState } from 'react';
import { STATUS_LABELS, STATUSES, WORK_MODE_LABELS, WORK_MODES } from '../utils/constants.js';
import { toInputDate } from '../utils/format.js';
import FormField from './FormField.jsx';

const EMPTY = {
  company: '',
  role: '',
  status: 'applied',
  location: '',
  workMode: 'onsite',
  jobUrl: '',
  appliedOn: '',
  followUpOn: '',
  notes: '',
};

const toFormValues = (application) => {
  if (!application) return EMPTY;
  const values = Object.fromEntries(Object.keys(EMPTY).map((key) => [key, application[key] ?? EMPTY[key]]));
  return { ...values, appliedOn: toInputDate(application.appliedOn), followUpOn: toInputDate(application.followUpOn) };
};

const isValidUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

/** Client-side checks mirror the API rules so users get instant feedback. */
export function validateApplication(values) {
  const errors = {};
  if (!values.company.trim()) errors.company = 'Company is required';
  if (!values.role.trim()) errors.role = 'Role is required';
  if (values.jobUrl.trim() && !isValidUrl(values.jobUrl.trim())) errors.jobUrl = 'Enter a full URL, e.g. https://…';
  if (values.appliedOn && values.followUpOn && values.followUpOn < values.appliedOn) {
    errors.followUpOn = 'Follow-up date cannot be before the applied date';
  }
  if (values.notes.length > 2000) errors.notes = 'Notes must be at most 2000 characters';
  return errors;
}

export default function ApplicationForm({ initialValues, onSubmit, submitLabel = 'Save', serverErrors = {} }) {
  const [values, setValues] = useState(() => toFormValues(initialValues));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const allErrors = { ...serverErrors, ...errors };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validateApplication(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        ...values,
        appliedOn: values.appliedOn || null,
        followUpOn: values.followUpOn || null,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const inputProps = (name) => ({ name, value: values[name], onChange: handleChange });

  return (
    <form className="card form-grid" onSubmit={handleSubmit} noValidate>
      <FormField label="Company" error={allErrors.company} required>
        {(a11y) => <input {...a11y} {...inputProps('company')} placeholder="e.g. Frigga Cloud Labs" maxLength={100} />}
      </FormField>
      <FormField label="Role" error={allErrors.role} required>
        {(a11y) => <input {...a11y} {...inputProps('role')} placeholder="e.g. Software Developer Intern" maxLength={100} />}
      </FormField>

      <FormField label="Status" error={allErrors.status}>
        {(a11y) => (
          <select {...a11y} {...inputProps('status')}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <FormField label="Work mode" error={allErrors.workMode}>
        {(a11y) => (
          <select {...a11y} {...inputProps('workMode')}>
            {WORK_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {WORK_MODE_LABELS[mode]}
              </option>
            ))}
          </select>
        )}
      </FormField>

      <FormField label="Location" error={allErrors.location}>
        {(a11y) => <input {...a11y} {...inputProps('location')} placeholder="e.g. Bengaluru" maxLength={100} />}
      </FormField>
      <FormField label="Job posting URL" error={allErrors.jobUrl}>
        {(a11y) => <input {...a11y} {...inputProps('jobUrl')} type="url" placeholder="https://…" />}
      </FormField>

      <FormField label="Applied on" error={allErrors.appliedOn}>
        {(a11y) => <input {...a11y} {...inputProps('appliedOn')} type="date" />}
      </FormField>
      <FormField label="Follow up on" error={allErrors.followUpOn} hint="We'll remind you on the dashboard.">
        {(a11y) => <input {...a11y} {...inputProps('followUpOn')} type="date" />}
      </FormField>

      <div className="span-2">
        <FormField label="Notes" error={allErrors.notes} hint={`${values.notes.length}/2000`}>
          {(a11y) => (
            <textarea {...a11y} {...inputProps('notes')} rows={5} placeholder="Recruiter name, interview prep, salary discussion…" />
          )}
        </FormField>
      </div>

      <div className="span-2 form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
