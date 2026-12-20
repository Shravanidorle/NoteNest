import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Shared Axios instance configured for the NoteNest backend REST API.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Extracts a clean, user-friendly error message from any Axios error.
 */
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data) {
    const { message, errors } = error.response.data;
    if (Array.isArray(errors) && errors.length > 0) {
      return errors.join(' ');
    }
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.';
  }

  if (error?.message === 'Network Error') {
    return 'Cannot reach the NoteNest server. Make sure the backend is running on port 5000.';
  }

  return fallback;
}

export default api;
