import http from './http.js';

export const registerUser = (payload) => http.post('/auth/register', payload).then((res) => res.data.data);

export const loginUser = (payload) => http.post('/auth/login', payload).then((res) => res.data.data);

export const fetchCurrentUser = () => http.get('/auth/me').then((res) => res.data.data.user);
