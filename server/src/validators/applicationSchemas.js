import { z } from 'zod';
import { STATUSES, WORK_MODES } from '../constants.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

// Accepts "YYYY-MM-DD" / ISO strings; empty string or null clears the date.
const optionalDate = z.preprocess(
  (value) => (value === '' ? null : value),
  z.coerce.date({ invalid_type_error: 'Invalid date' }).nullable(),
);

const fields = {
  company: z.string().trim().min(1, 'Company is required').max(100, 'Company name is too long'),
  role: z.string().trim().min(1, 'Role is required').max(100, 'Role is too long'),
  status: z.enum(STATUSES, { errorMap: () => ({ message: `Status must be one of: ${STATUSES.join(', ')}` }) }),
  location: z.string().trim().max(100, 'Location is too long'),
  workMode: z.enum(WORK_MODES, { errorMap: () => ({ message: `Work mode must be one of: ${WORK_MODES.join(', ')}` }) }),
  jobUrl: z.union([z.literal(''), z.string().trim().url('Job URL must be a valid URL')]),
  appliedOn: optionalDate,
  followUpOn: optionalDate,
  notes: z.string().trim().max(2000, 'Notes must be at most 2000 characters'),
};

export const idParamSchema = z.object({ id: objectId });

export const createApplicationSchema = z.object(fields).partial().required({ company: true, role: true });

export const updateApplicationSchema = z
  .object(fields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one field to update' });

export const listQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  followUp: z.enum(['overdue']).optional(),
  sort: z.enum(['newest', 'oldest', 'company', 'updated']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
