import axios, { AxiosError } from 'axios';

const rawApiUrl = process.env.REACT_APP_API_URL?.trim();
const baseURL = rawApiUrl && rawApiUrl !== 'undefined' && rawApiUrl !== 'null'
  ? rawApiUrl
  : '';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.response.use(
  response => response,
  (error: AxiosError) => {
    const apiError = {
      message: error.response?.data || error.message,
      status: error.response?.status || 500,
      details: error.response?.data
    };

    console.error('API Error:', apiError);
    return Promise.reject(apiError);
  }
);

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
