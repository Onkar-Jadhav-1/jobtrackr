import http from './http.js';

// Drops empty filters so the API does not receive e.g. status="".
const cleanParams = (params) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null));

export const listApplications = (params = {}, { signal } = {}) =>
  http.get('/applications', { params: cleanParams(params), signal }).then((res) => res.data);

export const getApplicationStats = () => http.get('/applications/stats').then((res) => res.data.data);

export const getApplication = (id) => http.get(`/applications/${id}`).then((res) => res.data.data);

export const createApplication = (payload) => http.post('/applications', payload).then((res) => res.data.data);

export const updateApplication = (id, payload) => http.patch(`/applications/${id}`, payload).then((res) => res.data.data);

export const deleteApplication = (id) => http.delete(`/applications/${id}`);
