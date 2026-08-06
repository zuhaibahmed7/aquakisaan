import { useEffect, useState } from 'react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts';
import { Droplets, CloudRain, Check, X, Minus } from 'lucide-react';
import { api } from '../api.js';
import { useI18n } from '../i18n/index.jsx';

export default function History() {
  const { t, lang } = useI18n();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(false);

  const load = () => api.history().then(setData).catch(() => setErr(true));
  useEffect(() => { load(); }, []);

  const setFollow = async (date, followed) => {
    await api.log(date, followed);
    load();
  };

  if (err) return <p className="py-10 text-center text-sm">{t('error')}</p>;
  if (!data) return <p className="py-10 text-center text-sm">{t('loading')}</p>;

  const chartData = data.days.map((d) => ({
    label: new Date(`${d.date}T00:00:00`).toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-PK', { day: 'numeric', month: 'short' }),
    eto: d.eto,
    rain: d.rain
  }));

  return (
    <div className="space-y-4">
      {/* Trend chart */}
      <div className="card">
        <p className="mb-3 text-sm font-bold text-soil-800">{t('trend')}</p>
        <ResponsiveContainer width="100%" height={180}>
          <ComposedChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey="label" tick={{ fontSize: 9 }} />
            <YAxis tick={{ fontSize: 9 }} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="rain" name={t('rainLabel')} fill="#2b7fc3" radius={[4, 4, 0, 0]} />
            <Line type="monotone" dataKey="eto" name={t('etoLabel')} stroke="#6b4f2a" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Day-by-day list */}
      <div className="space-y-2">
        <p className="text-sm font-bold text-soil-800">{t('history_title')}</p>
        {[...data.days].reverse().map((d) => (
          <div key={d.date} className="card flex items-center gap-3 !py-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-soil-100">
              {d.action === 'irrigate' ? (
                <Droplets size={18} className="text-water-600" />
              ) : (
                <CloudRain size={18} className="text-leaf-600" />
              )}
            </span>
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-bold text-soil-800">
                {new Date(`${d.date}T00:00:00`).toLocaleDateString(
                  lang === 'ur' ? 'ur-PK' : 'en-PK', { weekday: 'long', day: 'numeric', month: 'short' }
                )}
              </p>
              <p className="text-gray-500">
                {d.action === 'irrigate'
                  ? `${t('irrigateToday', { mm: d.amountMm })} · ${t('etc_')} ${d.etc} ${t('mm')}`
                  : `${t('skipIrrigation', { mm: d.rain })}`}
              </p>
            </div>
            {d.followed === null ? (
              <span className="flex flex-col items-end gap-1">
                <span className="flex text-gray-400"><Minus size={14} /> <span className="text-[10px]">{t('notLogged')}</span></span>
                <span className="flex gap-1">
                  <button type="button" onClick={() => setFollow(d.date, true)}
                    className="grid h-8 w-8 place-items-center rounded-lg bg-leaf-100 text-leaf-700">
                    <Check size={16} />
                  </button>
                  <button type="button" onClick={() => setFollow(d.date, false)}
                    className="grid h-8 w-8 place-items-center rounded-lg bg-red-100 text-red-600">
                    <X size={16} />
                  </button>
                </span>
              </span>
            ) : d.followed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-leaf-100 px-2 py-1 text-[10px] font-bold text-leaf-700">
                <Check size={12} /> {t('followed')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold text-red-600">
                <X size={12} /> {t('notFollowed')}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
