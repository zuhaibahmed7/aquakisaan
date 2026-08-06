// Thin fetch wrapper for the AquaKisaan API. In dev, Vite proxies /api to :3001.
// Cookies are httpOnly, so the browser sends the session automatically.
async function req(path, opts) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    ...opts
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`${res.status} ${body}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export const api = {
  auth: {
    me: async () => {
      try {
        return await req('/auth/me');
      } catch (e) {
        if (e.status === 401) return null;
        throw e;
      }
    },
    login: (username, password) => req('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    register: (username, password) => req('/auth/register', { method: 'POST', body: JSON.stringify({ username, password }) }),
    logout: () => req('/auth/logout', { method: 'POST' })
  },
  farm: () => req('/farm'),
  saveFarm: (farm) => req('/farm', { method: 'POST', body: JSON.stringify(farm) }),
  cities: (q) => req(`/cities?q=${encodeURIComponent(q || '')}`),
  recommendation: () => req('/recommendation'),
  history: () => req('/history'),
  log: (date, followed) => req('/log', { method: 'POST', body: JSON.stringify({ date, followed }) }),
  savings: () => req('/savings'),
  settings: () => req('/settings'),
  saveSettings: (s) => req('/settings', { method: 'POST', body: JSON.stringify(s) })
};
