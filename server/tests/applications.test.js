import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import JobApplication from '../src/models/JobApplication.js';
import { app, authed, registerUser } from './helpers.js';

const sample = (overrides = {}) => ({
  company: 'Frigga Cloud',
  role: 'Software Developer Intern',
  location: 'Bengaluru',
  appliedOn: '2026-12-01',
  ...overrides,
});

describe('Job applications API', () => {
  let api;

  beforeEach(async () => {
    const { token } = await registerUser();
    api = authed(token);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);
  });

  it('creates an application with default status and an initial history entry', async () => {
    const res = await api.post('/api/applications').send(sample());

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ company: 'Frigga Cloud', status: 'applied', workMode: 'onsite' });
    expect(res.body.data.statusHistory).toHaveLength(1);
    expect(await JobApplication.countDocuments()).toBe(1);
  });

  it('ignores fields the client is not allowed to set', async () => {
    const res = await api.post('/api/applications').send(sample({ user: '507f1f77bcf86cd799439011' }));
    const stored = await JobApplication.findById(res.body.data._id);
    expect(stored.user.toString()).not.toBe('507f1f77bcf86cd799439011');
  });

  it('validates required fields, URLs and dates', async () => {
    const res = await api
      .post('/api/applications')
      .send({ company: '', jobUrl: 'not a url', appliedOn: 'yesterday', status: 'ghosted' });

    expect(res.status).toBe(400);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'role', 'jobUrl', 'appliedOn', 'status']));
  });

  it('rejects a follow-up date before the applied date, including on partial updates', async () => {
    const created = await api.post('/api/applications').send(sample({ followUpOn: '2026-12-10' }));
    expect(created.status).toBe(201);

    const res = await api.patch(`/api/applications/${created.body.data._id}`).send({ appliedOn: '2026-12-15' });
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('followUpOn');
  });

  it('lists with search, status filter and pagination', async () => {
    await api.post('/api/applications').send(sample({ company: 'Alpha Corp', status: 'interview' }));
    await api.post('/api/applications').send(sample({ company: 'Beta Labs' }));
    await api.post('/api/applications').send(sample({ company: 'Gamma Alpha' }));

    const search = await api.get('/api/applications?search=alpha');
    expect(search.body.data.map((a) => a.company).sort()).toEqual(['Alpha Corp', 'Gamma Alpha']);

    const filtered = await api.get('/api/applications?status=interview');
    expect(filtered.body.data).toHaveLength(1);

    const paged = await api.get('/api/applications?limit=2&page=2&sort=company');
    expect(paged.body.data.map((a) => a.company)).toEqual(['Gamma Alpha']);
    expect(paged.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it('filters overdue follow-ups for active applications only', async () => {
    const past = (days) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    await api.post('/api/applications').send(sample({ company: 'Overdue Co', appliedOn: past(10), followUpOn: past(2) }));
    await api.post('/api/applications').send(sample({ company: 'Closed Co', status: 'rejected', appliedOn: past(10), followUpOn: past(2) }));
    await api.post('/api/applications').send(sample({ company: 'Future Co', followUpOn: '2099-01-01' }));

    const res = await api.get('/api/applications?followUp=overdue');
    expect(res.body.data.map((a) => a.company)).toEqual(['Overdue Co']);
  });

  it('treats regex characters in search as plain text', async () => {
    await api.post('/api/applications').send(sample({ company: 'C++ Shop' }));
    const res = await api.get('/api/applications?search=c%2B%2B');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('records status changes in the history', async () => {
    const created = await api.post('/api/applications').send(sample());
    const id = created.body.data._id;

    await api.patch(`/api/applications/${id}`).send({ status: 'interview' });
    const res = await api.patch(`/api/applications/${id}`).send({ status: 'offer', notes: 'Offer received' });

    expect(res.status).toBe(200);
    expect(res.body.data.statusHistory.map((h) => h.status)).toEqual(['applied', 'interview', 'offer']);
  });

  it("does not let one user see or change another user's applications", async () => {
    const created = await api.post('/api/applications').send(sample());
    const id = created.body.data._id;

    const { token } = await registerUser();
    const intruder = authed(token);

    expect((await intruder.get(`/api/applications/${id}`)).status).toBe(404);
    expect((await intruder.patch(`/api/applications/${id}`).send({ status: 'rejected' })).status).toBe(404);
    expect((await intruder.delete(`/api/applications/${id}`)).status).toBe(404);
    expect((await intruder.get('/api/applications')).body.data).toHaveLength(0);
  });

  it('returns 400 for a malformed id and 404 for a missing one', async () => {
    expect((await api.get('/api/applications/123')).status).toBe(400);
    expect((await api.get('/api/applications/507f1f77bcf86cd799439011')).status).toBe(404);
  });

  it('deletes an application', async () => {
    const created = await api.post('/api/applications').send(sample());
    const id = created.body.data._id;

    expect((await api.delete(`/api/applications/${id}`)).status).toBe(204);
    expect((await api.get(`/api/applications/${id}`)).status).toBe(404);
  });

  it('computes dashboard stats', async () => {
    await api.post('/api/applications').send(sample({ status: 'wishlist' }));
    await api.post('/api/applications').send(sample({ status: 'applied' }));
    await api.post('/api/applications').send(sample({ status: 'interview' }));
    await api.post('/api/applications').send(sample({ status: 'offer' }));

    const res = await api.get('/api/applications/stats');

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(4);
    expect(res.body.data.byStatus).toEqual({ wishlist: 1, applied: 1, interview: 1, offer: 1, rejected: 0 });
    // 2 of the 3 submitted applications reached interview or offer.
    expect(res.body.data.interviewRate).toBe(67);
  });

  it('returns JSON errors for malformed bodies and unknown routes', async () => {
    const badJson = await api.post('/api/applications').set('Content-Type', 'application/json').send('{"company":');
    expect(badJson.status).toBe(400);
    expect(badJson.body.message).toMatch(/not valid JSON/);

    const missing = await api.get('/api/does-not-exist');
    expect(missing.status).toBe(404);
  });
});
