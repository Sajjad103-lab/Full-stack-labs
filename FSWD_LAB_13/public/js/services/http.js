import axios from 'axios';
import { session } from './session.service.js';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const http = axios.create({
  baseURL: window.KK_API_BASE || import.meta.env.VITE_API_URL,
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const token = session.token();
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});

http.interceptors.response.use(
  ({ data, status }) => {
    if (typeof data === 'string' && data) {
      throw new ApiError(status, 'Expected JSON. Check the API URL.');
    }
    return data;
  },
  ({ response, config, code }) => {
    const status = response?.status || 0;
    const token = session.token();
    if (status === 401 && token && config?.headers.Authorization === 'Bearer ' + token) {
      session.clear();
    }
    const fallback = status ? 'Request failed (' + status + ')' :
      code === 'ECONNABORTED' ? 'The request timed out.' : 'Cannot reach the server.';
    throw new ApiError(status, response?.data?.error || fallback);
  },
);
