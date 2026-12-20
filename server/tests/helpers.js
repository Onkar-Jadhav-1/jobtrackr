import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

let counter = 0;

export async function registerUser(overrides = {}) {
  counter += 1;
  const payload = {
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'secret123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { token: res.body.data.token, user: res.body.data.user, payload };
}

export const authed = (token) => ({
  get: (url) => request(app).get(url).set('Authorization', `Bearer ${token}`),
  post: (url) => request(app).post(url).set('Authorization', `Bearer ${token}`),
  patch: (url) => request(app).patch(url).set('Authorization', `Bearer ${token}`),
  delete: (url) => request(app).delete(url).set('Authorization', `Bearer ${token}`),
});
