import axios from 'axios';

export const TOKEN_KEY = 'jobtrackr_token';
export const UNAUTHORIZED_EVENT = 'jobtrackr:unauthorized';

const http = axios.create({ baseURL: '/api', timeout: 10000 });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** Turns an axios error into a message that is safe to show to the user. */
export function getErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (error.request && !error.response) return 'Cannot reach the server. Is the API running?';
  return 'Something went wrong. Please try again.';
}

/** Maps the API's validation `details` array to { field: message }. */
export function getFieldErrors(error) {
  const details = error.response?.data?.details ?? [];
  return Object.fromEntries(details.map((d) => [d.field, d.message]));
}

export default http;
