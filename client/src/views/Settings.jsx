import { useEffect, useState } from 'react';
import { Info, LogOut, User } from 'lucide-react';
import { api } from '../api.js';
import { useI18n } from '../i18n/index.jsx';
import FarmForm from '../components/FarmForm.jsx';

export default function Settings({ user, farm, onFarmChange, onLogout }) {
  const { t } = useI18n();
  const [settings, setSettings] = useState(null);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    api.settings().then((r) => setSettings(r.settings));
  }, []);

  const saveFarm = async (f) => {
    const r = await api.saveFarm(f);
    onFarmChange(r.farm);
    flash();
  };

  const saveSettings = async () => {
    if (!settings) return;
    await api.saveSettings(settings);
    flash();
  };

  const flash = () => {
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2000);
  };

  if (!settings) return <p className="py-10 text-center text-sm">{t('loading')}</p>;

  return (
    <div className="space-y-4">
      {savedFlag && (
        <p className="rounded-xl bg-leaf-100 px-4 py-2 text-sm font-bold text-leaf-700">
          ✓ {t('saved')}
        </p>
      )}

      {/* Account */}
      <div className="card flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-water-100 text-water-700">
          <User size={20} />
        </span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="truncate font-bold text-soil-800">{t('signedInAs')}: {user?.username}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-red-200 px-3 text-xs font-bold text-red-600 active:bg-red-50"
        >
          <LogOut size={14} /> {t('logout')}
        </button>
      </div>

      <div className="card">
        <p className="mb-3 text-sm font-bold text-soil-800">{t('farmDetails')}</p>
        <FarmForm initial={farm} submitLabel={t('save')} onSubmit={saveFarm} />
      </div>

      <div className="card space-y-3">
        <p className="text-sm font-bold text-soil-800">{t('irrigationBaseline')}</p>
        <div>
          <label className="label">{t('baselineDays')}</label>
          <input
            className="input"
            type="number"
            min="1"
            value={settings.baseline_interval_days}
            onChange={(e) => setSettings((s) => ({ ...s, baseline_interval_days: +e.target.value || 1 }))}
          />
        </div>
        <div>
          <label className="label">{t('baselineDepth')}</label>
          <input
            className="input"
            type="number"
            min="1"
            value={settings.baseline_depth_mm}
            onChange={(e) => setSettings((s) => ({ ...s, baseline_depth_mm: +e.target.value || 1 }))}
          />
        </div>
        <div>
          <label className="label">{t('waterCost')}</label>
          <input
            className="input"
            type="number"
            min="0"
            value={settings.water_cost_per_1000l}
            onChange={(e) => setSettings((s) => ({ ...s, water_cost_per_1000l: +e.target.value || 0 }))}
          />
        </div>
        <button type="button" className="btn-primary w-full" onClick={saveSettings}>
          {t('save')}
        </button>
      </div>

      <div className="card text-xs text-gray-600">
        <p className="mb-1 flex items-center gap-1 font-bold text-soil-800">
          <Info size={14} /> {t('about')}
        </p>
        <p>{t('aboutText')}</p>
        <p className="mt-2 text-gray-500">{t('futureWork')}</p>
      </div>
    </div>
  );
}
