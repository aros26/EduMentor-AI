import { useEffect, useState, useCallback } from 'react';

export const API = localStorage.getItem('edumentor.apiBase') || 'http://127.0.0.1:8000';

export async function request(path, opts = {}) {
  const token = localStorage.getItem('edumentor.token');
  const isForm = opts.body instanceof FormData;
  const headers = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opts.headers,
  };
  const r = await fetch(API + path, { ...opts, headers });
  const d = await r.json().catch(() => ({ detail: 'Server error' }));
  if (!r.ok) throw new Error(d.detail || 'Request failed');
  return d;
}

export function useData(path, refresh = 0) {
  const [data, setData] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    request(path)
      .then(res => { setData(res); setErr(''); })
      .catch(e => setErr(e.message))
      .finally(() => setLoading(false));
  }, [path]);

  useEffect(() => { load(); }, [load, refresh]);
  return [data, setData, err, load, loading];
}

// MongoDB-backed document features. These helpers use the same JWT session as
// the relational Supabase/PostgreSQL APIs; MongoDB credentials stay server-side.
export const mongoApi = {
  conversations: {
    list: (limit = 20) => request(`/api/mongo/conversations?limit=${limit}`),
    save: (payload) => request('/api/mongo/conversations', { method: 'POST', body: JSON.stringify(payload) }),
    remove: (id) => request(`/api/mongo/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },
  meetingNotes: {
    list: (limit = 20) => request(`/api/mongo/meeting-notes?limit=${limit}`),
    create: (payload) => request('/api/mongo/meeting-notes', { method: 'POST', body: JSON.stringify(payload) }),
    remove: (id) => request(`/api/mongo/meeting-notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },
  knowledgeDocuments: {
    list: (limit = 20) => request(`/api/mongo/knowledge-documents?limit=${limit}`),
    create: (payload) => request('/api/mongo/knowledge-documents', { method: 'POST', body: JSON.stringify(payload) }),
    remove: (id) => request(`/api/mongo/knowledge-documents/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },
};
