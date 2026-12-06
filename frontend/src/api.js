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
