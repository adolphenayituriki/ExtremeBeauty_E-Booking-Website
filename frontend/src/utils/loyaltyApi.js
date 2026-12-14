import { adminFetch } from './adminApi';
import { API_URL } from './apiConfig';

async function request(path, options = {}) {
  const token = localStorage.getItem('eb_loyalty_token');
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { throw new Error('Server returned an invalid response'); }
  if (res.status === 401) {
    localStorage.removeItem('eb_loyalty_token');
    localStorage.removeItem('eb_loyalty_member');
  }
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json.data !== undefined ? json.data : json;
}

async function adminRequest(path, options = {}) {
  const data = await adminFetch(path, options);
  return data;
}

export const loyaltyApi = {
  getProfile: () => request('/api/loyalty/me'),
  getCard: () => request('/api/loyalty/me/card'),
  getVisits: () => request('/api/loyalty/me/visits'),
};

export const adminLoyaltyApi = {
  getDashboard: () => adminRequest('/api/admin/loyalty/dashboard'),
  getMembers: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return adminRequest(`/api/admin/loyalty/members${q ? `?${q}` : ''}`);
  },
  getMember: (id) => adminRequest(`/api/admin/loyalty/members/${id}`),
  updateMemberStatus: (id, status) => adminRequest(`/api/admin/loyalty/members/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
  deleteMember: (id) => adminRequest(`/api/admin/loyalty/members/${id}`, { method: 'DELETE' }),
  scanQR: (data) => adminRequest('/api/admin/loyalty/scan', { method: 'POST', body: JSON.stringify(data) }),
  confirmVisit: (data) => adminRequest('/api/admin/loyalty/visits', { method: 'POST', body: JSON.stringify(data) }),
  redeemReward: (id, service) => adminRequest(`/api/admin/loyalty/members/${id}/redeem`, { method: 'POST', body: JSON.stringify({ service }) }),
};
