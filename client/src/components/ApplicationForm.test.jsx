import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ApplicationForm, { validateApplication } from './ApplicationForm.jsx';

const base = {
  company: 'Acme',
  role: 'Intern',
  status: 'applied',
  location: '',
  workMode: 'onsite',
  jobUrl: '',
  appliedOn: '',
  followUpOn: '',
  notes: '',
};

describe('validateApplication', () => {
  it('accepts a minimal valid application', () => {
    expect(validateApplication(base)).toEqual({});
  });

  it('requires company and role', () => {
    expect(validateApplication({ ...base, company: '  ', role: '' })).toMatchObject({
      company: expect.any(String),
      role: expect.any(String),
    });
  });

  it('rejects non-http URLs and out-of-order dates', () => {
    const errors = validateApplication({
      ...base,
      jobUrl: 'javascript:alert(1)',
      appliedOn: '2026-12-10',
      followUpOn: '2026-12-01',
    });
    expect(errors.jobUrl).toBeDefined();
    expect(errors.followUpOn).toBeDefined();
  });
});

describe('<ApplicationForm />', () => {
  it('shows errors and does not submit when required fields are empty', async () => {
    const onSubmit = vi.fn();
    render(<ApplicationForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Company is required')).toBeInTheDocument();
    expect(screen.getByText('Role is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits cleaned values, sending empty dates as null', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ApplicationForm onSubmit={onSubmit} submitLabel="Add" />);

    await userEvent.type(screen.getByLabelText(/Company/), 'Frigga Cloud');
    await userEvent.type(screen.getByLabelText(/Role/), 'SDE Intern');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'interview');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        company: 'Frigga Cloud',
        role: 'SDE Intern',
        status: 'interview',
        appliedOn: null,
        followUpOn: null,
      }),
    );
  });

  it('pre-fills values when editing', () => {
    render(
      <ApplicationForm
        initialValues={{ ...base, company: 'Existing Co', appliedOn: '2026-12-01T00:00:00.000Z' }}
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.getByLabelText(/Company/)).toHaveValue('Existing Co');
    expect(screen.getByLabelText('Applied on')).toHaveValue('2026-12-01');
  });

  it('displays errors returned by the server', () => {
    render(<ApplicationForm onSubmit={vi.fn()} serverErrors={{ jobUrl: 'Job URL must be a valid URL' }} />);
    expect(screen.getByText('Job URL must be a valid URL')).toBeInTheDocument();
  });
});
