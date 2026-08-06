import { useState } from 'react';
import { Sprout, LogIn, UserPlus, KeyRound } from 'lucide-react';
import { api } from '../api.js';
import { useI18n } from '../i18n/index.jsx';
import LangToggle from '../components/LangToggle.jsx';

// Login / registration screen. Shown until a valid session exists.
// The demo account (demo / demo123) is pre-seeded and one tap away.
export default function Login({ onAuth }) {
  const { t } = useI18n();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!username || !password) {
      setErr(t('error'));
      return;
    }
    setErr('');
    setBusy(true);
    try {
      const res = mode === 'login'
        ? await api.auth.login(username, password)
        : await api.auth.register(username, password);
      onAuth(res);
    } catch (e) {
      if (e.status === 401) setErr(t('invalidCredentials'));
      else if (e.status === 409) setErr(t('usernameTaken'));
      else if (e.status === 400) setErr(t('invalidCredentials'));
      else setErr(t('error'));
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = () => {
    setMode('login');
    setUsername('demo');
    setPassword('demo123');
    setErr('');
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-leaf-700 text-white">
          <Sprout size={26} />
        </span>
        <LangToggle />
      </div>

      <h1 className="text-2xl font-extrabold text-leaf-700">{t('appName')}</h1>
      <p className="mb-6 mt-1 text-sm text-soil-700">{t('auth_subtitle')}</p>

      <div className="card space-y-3">
        <div>
          <label className="label">{t('username')}</label>
          <input
            className="input"
            value={username}
            autoComplete="username"
            placeholder="demo"
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div>
          <label className="label">{t('password')}</label>
          <input
            className="input"
            type="password"
            value={password}
            autoComplete="current-password"
            placeholder="••••••••"
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </div>

        {err && <p className="text-sm font-semibold text-red-600">{err}</p>}

        <button type="button" className="btn-primary w-full" onClick={submit} disabled={busy}>
          {mode === 'login' ? <span className="inline-flex items-center justify-center gap-2"><LogIn size={18} /> {t('login')}</span> : <span className="inline-flex items-center justify-center gap-2"><UserPlus size={18} /> {t('register')}</span>}
        </button>

        <div className="rounded-xl bg-soil-100 p-3">
          <p className="flex items-center gap-1 text-xs font-bold text-soil-800">
            <KeyRound size={13} /> {t('demoHint')}
          </p>
          <button type="button" onClick={fillDemo} className="mt-2 w-full rounded-lg bg-leaf-700/10 px-3 py-2 text-xs font-semibold text-leaf-700 active:bg-leaf-700/20">
            {t('useDemo')}
          </button>
        </div>

        <button
          type="button"
          onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}
          className="w-full text-center text-xs font-semibold text-water-700"
        >
          {mode === 'login' ? t('needAccount') : t('haveAccount')}
        </button>
      </div>
    </div>
  );
}
