import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { PiggyBank, Droplets, Wallet } from 'lucide-react';
import { api } from '../api.js';
import { useI18n } from '../i18n/index.jsx';

const fmt = (n) => (Number.isFinite(n) ? n.toLocaleString() : '—');

export default function Savings({ farm }) {
  const { t } = useI18n();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    api.savings().then(setData).catch(() => setErr(true));
  }, []);

  if (err) return <p className="py-10 text-center text-sm">{t('error')}</p>;
  if (!data) return <p className="py-10 text-center text-sm">{t('loading')}</p>;

  const chartData = [
    { name: t('aiUse'), liters: data.ai.volumeL, fill: '#2b7fc3' },
    { name: t('traditionalUse'), liters: data.traditional.volumeL, fill: '#6b4f2a' }
  ];

  return (
    <div className="space-y-4">
      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-2">
        <div className="card !p-3 text-center">
          <PiggyBank size={20} className="mx-auto text-leaf-600" />
          <p className="mt-1 text-2xl font-extrabold text-leaf-700">{data.saved.percent}%</p>
          <p className="text-[11px] text-gray-500">{t('waterSaved')}</p>
        </div>
        <div className="card !p-3 text-center">
          <Droplets size={20} className="mx-auto text-water-600" />
          <p className="mt-1 text-2xl font-extrabold text-water-700">{fmt(data.saved.volumeL)}</p>
          <p className="text-[11px] text-gray-500">{t('liters')}</p>
        </div>
        <div className="card !p-3 text-center">
          <Wallet size={20} className="mx-auto text-amber-700" />
          <p className="mt-1 text-2xl font-extrabold text-amber-800">{fmt(data.saved.costPkr)}</p>
          <p className="text-[11px] text-gray-500">{t('costSaved')}</p>
        </div>
      </div>

      {/* Comparison chart */}
      <div className="card">
        <p className="mb-1 text-sm font-bold text-soil-800">{t('weeklyView')}</p>
        <p className="mb-3 text-[11px] text-gray-500">{t('last30')}</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip formatter={(v) => `${fmt(v)} ${t('liters')}`} />
            <Bar dataKey="liters" radius={[8, 8, 0, 0]}>
              {chartData.map((d) => <Cell key={d.name} fill={d.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Baseline explanation */}
      <div className="card text-xs text-gray-600">
        <p className="mb-1 font-bold text-soil-800">{t('tradBaseline')}</p>
        <p>
          {t('baselineNote', {
            days: data.settings.baseline_interval_days,
            depth: data.settings.baseline_depth_mm
          })}
        </p>
        <p className="mt-2 text-gray-500">* {t('estNote')}</p>
      </div>
    </div>
  );
}
