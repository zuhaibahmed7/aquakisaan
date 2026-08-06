import { useState } from 'react';
import { Sprout } from 'lucide-react';
import FarmForm from '../components/FarmForm.jsx';
import LangToggle from '../components/LangToggle.jsx';
import { api } from '../api.js';
import { useI18n } from '../i18n/index.jsx';

export default function Onboarding({ onDone }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);

  const submit = async (farm) => {
    setBusy(true);
    try {
      const r = await api.saveFarm(farm);
      onDone(r.farm);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-leaf-700 text-white">
          <Sprout size={24} />
        </span>
        <LangToggle />
      </div>

      <h1 className="text-2xl font-extrabold text-leaf-700">{t('appName')}</h1>
      <p className="mb-6 mt-1 text-sm text-soil-700">{t('onboarding_title')}</p>

      <div className="card">
        <FarmForm submitLabel={t('submit')} onSubmit={submit} />
        {busy && <p className="mt-3 text-center text-sm">{t('loading')}</p>}
      </div>
    </div>
  );
}
