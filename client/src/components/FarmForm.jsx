import { useEffect, useMemo, useState } from 'react';
import { Search, MapPin } from 'lucide-react';
import { api } from '../api.js';
import { useI18n } from '../i18n/index.jsx';

const CROPS = ['Wheat', 'Cotton', 'Sugarcane', 'Rice', 'Maize'];
const STAGES = ['Seedling', 'Vegetative', 'Flowering', 'Maturity'];

// Shared farm setup form used by the onboarding screen and Settings.
export default function FarmForm({ initial, submitLabel, onSubmit }) {
  const { t } = useI18n();
  const [form, setForm] = useState({
    name: '',
    city: '',
    lat: null,
    lng: null,
    crop: 'Wheat',
    acres: 5,
    stage: 'Vegetative',
    ...(initial || {})
  });
  const [query, setQuery] = useState(initial?.city || '');
  const [matches, setMatches] = useState([]);
  const [showList, setShowList] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    api.cities(query)
      .then((r) => alive && setMatches(r.cities))
      .catch(() => alive && setMatches([]));
    return () => { alive = false; };
  }, [query]);

  const selectCity = (c) => {
    setForm((f) => ({ ...f, city: c.city, lat: c.lat, lng: c.lng }));
    setQuery(c.city);
    setShowList(false);
  };

  const canSubmit = useMemo(
    () => form.name.trim() && form.lat != null && form.lng != null && form.acres > 0,
    [form]
  );

  const submit = () => {
    if (!canSubmit) {
      setErr(t('farmFormError'));
      return;
    }
    onSubmit(form);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="label">{t('farmerName')}</label>
        <input
          className="input"
          value={form.name}
          placeholder={t('farmerName_ph')}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        />
      </div>

      <div>
        <label className="label">{t('location')}</label>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute start-3 top-3.5 text-gray-400" />
          <input
            className="input ps-10"
            value={query}
            placeholder={t('searchCity')}
            onFocus={() => setShowList(true)}
            onChange={(e) => { setQuery(e.target.value); setShowList(true); }}
          />
          {showList && matches.length > 0 && (
            <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-soil-200 bg-white shadow-lg">
              {matches.map((c) => (
                <li key={c.city}>
                  <button
                    type="button"
                    onClick={() => selectCity(c)}
                    className="flex w-full min-h-[44px] items-center gap-2 px-3 py-2 text-start text-sm hover:bg-leaf-50"
                  >
                    <MapPin size={16} className="text-leaf-600" />
                    {c.city}
                    {form.city === c.city && (
                      <span className="ms-auto text-xs font-bold text-leaf-600">✓</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">{t('crop')}</label>
          <select
            className="input"
            value={form.crop}
            onChange={(e) => setForm((f) => ({ ...f, crop: e.target.value }))}
          >
            {CROPS.map((c) => (
              <option key={c} value={c}>{t(`crop_${c.toLowerCase()}`)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{t('growthStage')}</label>
          <select
            className="input"
            value={form.stage}
            onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value }))}
          >
            {STAGES.map((s) => (
              <option key={s} value={s}>{t(`stage_${s}`)}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label">{t('fieldSize')} ({t('fieldSizeUnit')})</label>
        <input
          className="input"
          type="number"
          min="0.5"
          step="0.5"
          value={form.acres}
          onChange={(e) => setForm((f) => ({ ...f, acres: parseFloat(e.target.value) || 0 }))}
        />
      </div>

      {err && <p className="text-sm font-semibold text-red-600">{err}</p>}

      <button type="button" className="btn-primary w-full" onClick={submit}>
        {submitLabel}
      </button>
    </div>
  );
}
