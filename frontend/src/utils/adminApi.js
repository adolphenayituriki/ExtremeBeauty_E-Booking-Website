import { API_URL } from './apiConfig';

const TOKEN_KEY = 'eb_admin_token';
const ADMIN_KEY = 'eb_admin_user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getAdmin = () => {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_KEY) || 'null');
  } catch {
    return null;
  }
};
export const setAuth = (token, admin) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));
};
export const clearAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADMIN_KEY);
};

async function parseJson(response, context = 'request') {
  const contentType = response.headers.get('content-type');
  const text = await response.text();

  if (!contentType || !contentType.includes('application/json')) {
    console.error(`[api] Expected JSON but received content-type "${contentType}". Body (first 300 chars):`, text.slice(0, 300));
    throw new Error('Server returned an invalid response. Please check the API endpoint and try again.');
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    console.error(`[api] Could not parse JSON for '${response.url}'. Body:`, text.slice(0, 300));
    throw new Error('Server returned an invalid response. Please check the API endpoint and try again.');
  }
}

export async function fetchJson(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });

  const json = await parseJson(response, path);

  if (response.status === 401) {
    clearAuth();
    throw new Error((json && json.message) || 'Session expired. Please log in again.');
  }

  if (!response.ok) {
    const error = new Error(json.message || 'Request failed');
    error.status = response.status;
    error.code = json.code;
    throw error;
  }

  return json.data !== undefined ? json.data : json;
}

export const requestJson = async (path, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const json = await parseJson(response, path);
  if (!response.ok) {
    const error = new Error(json.message || 'Request failed');
    error.status = response.status;
    error.code = json.code;
    throw error;
  }
  return json;
};

export const adminFetch = fetchJson;

// Resolve an asset path (e.g. "/uploads/abc.jpg") to an absolute URL that
// points at the API origin. Plain "/images/..." and full URLs pass through.
// Without this, admin-uploaded files (stored on the backend host) would be
// requested from the frontend origin and fail to load in split deployments.
export function resolveAssetUrl(src) {
  if (!src) return src;
  if (typeof src !== 'string') return src;
  if (src.startsWith('/uploads/')) return `${API_URL}${src}`;
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  return src;
}

export default API_URL;
