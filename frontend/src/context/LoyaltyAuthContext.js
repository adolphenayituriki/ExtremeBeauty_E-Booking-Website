import React, { createContext, useContext, useState, useEffect } from 'react';
import { API_URL } from '../utils/apiConfig';

const TOKEN_KEY = 'eb_loyalty_token';
const MEMBER_KEY = 'eb_loyalty_member';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getMember = () => {
  try { return JSON.parse(localStorage.getItem(MEMBER_KEY) || 'null'); } catch { return null; }
};
export const setAuth = (token, member) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(MEMBER_KEY, JSON.stringify(member));
};
export const clearAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(MEMBER_KEY);
};

async function parseJson(response) {
  const text = await response.text();
  try { return JSON.parse(text); } catch { throw new Error('Server returned an invalid response'); }
}

export async function fetchJson(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const json = await parseJson(response);
  if (response.status === 401) { clearAuth(); throw new Error(json.message || 'Session expired. Please log in again.'); }
  if (!response.ok) throw new Error(json.message || 'Request failed');
  return json.data !== undefined ? json.data : json;
}

export async function requestJson(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const json = await parseJson(response);
  if (!response.ok) throw new Error(json.message || 'Request failed');
  return json;
}

const LoyaltyAuthContext = createContext(null);
export const useLoyaltyAuth = () => useContext(LoyaltyAuthContext);

export const LoyaltyAuthProvider = ({ children }) => {
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    const stored = getMember();
    if (token && stored) setMember(stored);
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const body = { email };
    if (password) body.password = password;
    const json = await requestJson('/api/loyalty/login', { method: 'POST', body: JSON.stringify(body) });
    setAuth(json.data.token, json.data);
    setMember(json.data);
    return json.data;
  };

  const register = async (data) => {
    console.log('[LoyaltyAuth] Register request:', data);
    const json = await requestJson('/api/loyalty/register', { method: 'POST', body: JSON.stringify(data) });
    console.log('[LoyaltyAuth] Register response:', json);
    setAuth(json.data.token, json.data);
    setMember(json.data);
    return json.data;
  };

  const logout = () => { clearAuth(); setMember(null); };

  const refreshMember = async () => {
    const data = await fetchJson('/api/loyalty/me');
    const m = data.member || data;
    setMember(m);
    localStorage.setItem(MEMBER_KEY, JSON.stringify(m));
    return data;
  };

  return (
    <LoyaltyAuthContext.Provider value={{ member, setMember, login, register, logout, loading, refreshMember }}>
      {children}
    </LoyaltyAuthContext.Provider>
  );
};
