import { useEffect, useState } from 'react';
import { api } from './api.js';
import LangToggle from './components/LangToggle.jsx';
import TabBar from './components/TabBar.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Home from './views/Home.jsx';
import Savings from './views/Savings.jsx';
import History from './views/History.jsx';
import Settings from './views/Settings.jsx';
import Onboarding from './views/Onboarding.jsx';
import Login from './views/Login.jsx';
import { useI18n } from './i18n/index.jsx';

export default function App() {
  const { t } = useI18n();
  const [tab, setTab] = useState('home');
  const [user, setUser] = useState(null);
  const [farm, setFarm] = useState(null);
  const [booting, setBooting] = useState(true);

  // Boot: restore the session if a valid cookie exists.
  useEffect(() => {
    api.auth
      .me()
      .then((r) => {
        if (r) {
          setUser(r.user);
          setFarm(r.farm);
        }
      })
      .catch(() => {})
      .finally(() => setBooting(false));
  }, []);

  const handleAuth = (r) => {
    setUser(r.user);
    setFarm(r.farm);
    setTab('home');
  };

  const handleLogout = async () => {
    await api.auth.logout().catch(() => {});
    setUser(null);
    setFarm(null);
    setTab('home');
  };

  if (booting) {
    return <p className="grid min-h-screen place-items-center text-sm text-leaf-700">{t('loading')}</p>;
  }

  // No valid session -> login screen.
  if (!user) {
    return (
      <ErrorBoundary>
        <Login onAuth={handleAuth} />
      </ErrorBoundary>
    );
  }

  // No farm yet -> onboarding first (demo account has a farm pre-seeded, so
  // judges normally skip straight past this).
  if (!farm) {
    return (
      <ErrorBoundary>
        <Onboarding onDone={setFarm} />
      </ErrorBoundary>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col pb-24">
      <header className="flex items-center justify-between px-4 pb-2 pt-4">
        <div>
          <h1 className="text-xl font-extrabold text-leaf-700">{t('appName')}</h1>
          <p className="text-xs text-soil-700">{t('tagline')}</p>
        </div>
        <LangToggle />
      </header>

      <ErrorBoundary>
        <main className="flex-1 space-y-4 px-4">
          {tab === 'home' && <Home farm={farm} />}
          {tab === 'savings' && <Savings farm={farm} />}
          {tab === 'history' && <History />}
          {tab === 'settings' && <Settings user={user} farm={farm} onFarmChange={setFarm} onLogout={handleLogout} />}
        </main>
      </ErrorBoundary>

      <TabBar tab={tab} onChange={setTab} />
    </div>
  );
}
