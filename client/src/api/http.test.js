import { describe, expect, it } from 'vitest';
import { getErrorMessage, getFieldErrors } from './http.js';

describe('getErrorMessage', () => {
  it('prefers the message sent by the API', () => {
    expect(getErrorMessage({ response: { data: { message: 'Application not found' } } })).toBe('Application not found');
  });

  it('explains network failures', () => {
    expect(getErrorMessage({ request: {} })).toMatch(/Cannot reach the server/);
  });

  it('explains timeouts', () => {
    expect(getErrorMessage({ code: 'ECONNABORTED', request: {} })).toMatch(/too long/);
  });
});

describe('getFieldErrors', () => {
  it('maps validation details to a field lookup', () => {
    const error = { response: { data: { details: [{ field: 'company', message: 'Company is required' }] } } };
    expect(getFieldErrors(error)).toEqual({ company: 'Company is required' });
  });

  it('returns an empty object when there are no details', () => {
    expect(getFieldErrors({})).toEqual({});
  });
});
