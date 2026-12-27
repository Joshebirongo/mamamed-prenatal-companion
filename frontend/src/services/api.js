import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:7599/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

export default api;
