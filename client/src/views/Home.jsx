import { useEffect, useState } from 'react';
import {
  Droplets, CloudRain, Volume2, ChevronDown, ChevronUp,
  Sprout, MapPin, Database
} from 'lucide-react';
import { api } from '../api.js';
import { useI18n } from '../i18n/index.jsx';

const fmt = (n) =>
  Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '—';

export default function Home({ farm }) {
  const { t, lang } = useI18n();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const [logged, setLogged] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState(() => window.speechSynthesis?.getVoices() || []);

  // Voices load asynchronously in some browsers — refresh them when ready.
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const refresh = () => setVoices(synth.getVoices());
    refresh();
    synth.addEventListener?.('voiceschanged', refresh);
    return () => synth.removeEventListener?.('voiceschanged', refresh);
  }, []);

  const load = () => {
    setErr(false);
    api
      .recommendation()
      .then((d) => {
        setData(d);
        // read today's follow state from history
        return api.history().then((h) => {
          const row = h.days.find((x) => x.date === d.recommendation.today.date);
          setLogged(row ? row.followed : null);
        });
      })
      .catch(() => setErr(true));
  };

  useEffect(() => { load(); }, []);

  const mark = async (followed) => {
    await api.log(data.recommendation.today.date, followed);
    setLogged(followed);
  };

  // --- Text-to-speech -----------------------------------------------------
  const hasUrduVoice = voices.some((v) => v.lang?.toLowerCase().startsWith('ur'));

  // Native browser voice (works offline when the OS has the language pack).
  const speakWeb = (text, langCode) => {
    setSpeaking(true);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langCode;
    const want = langCode.toLowerCase().startsWith('ur') ? 'ur' : 'en';
    const voice = voices.find((v) => v.lang?.toLowerCase().startsWith(want));
    if (voice) u.voice = voice;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  };

  // Urdu: use a native Urdu voice if present; otherwise stream genuine Urdu
  // audio from the backend TTS proxy (keyless Google Translate TTS).
  const speak = () => {
    if (!data || speaking) return;
    const r = data.recommendation;
    const text =
      r.action === 'irrigate'
        ? t('tts_irrigate', { mm: r.amountMm, liters: r.volumeLiters })
        : t('tts_skip', { mm: r.rain3 });

    if (lang === 'en' || hasUrduVoice) {
      speakWeb(text, lang === 'ur' ? 'ur-PK' : 'en-US');
      return;
    }

    // No native Urdu voice -> backend TTS (genuine Urdu audio).
    setSpeaking(true);
    const audio = new Audio(`/api/tts?lang=ur&text=${encodeURIComponent(text)}`);
    audio.onended = () => setSpeaking(false);
    audio.onerror = () => {
      setSpeaking(false);
      speakWeb(text, 'ur-PK'); // last resort — device voice decides
    };
    audio.play().catch(() => setSpeaking(false));
  };

  if (err) {
    return (
      <div className="card text-center">
        <p className="mb-3 text-sm">{t('error')}</p>
        <button type="button" className="btn-outline" onClick={load}>{t('retry')}</button>
      </div>
    );
  }
  if (!data) return <p className="py-10 text-center text-sm">{t('loading')}</p>;

  const r = data.recommendation;
  const irrigate = r.action === 'irrigate';

  return (
    <div className="space-y-4">
      {/* Farm chip */}
      <div className="card flex flex-wrap items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-leaf-100 text-leaf-700">
          <Sprout size={20} />
        </span>
        <div className="text-sm">
          <p className="font-bold text-soil-800">{farm.name}</p>
          <p className="flex items-center gap-1 text-xs text-gray-500">
            <MapPin size={12} />
            {farm.city} · {t(`crop_${farm.crop.toLowerCase()}`)} · {t(`stage_${farm.stage}`)} · {farm.acres} {t('acres')}
          </p>
        </div>
        <span
          className={`ms-auto inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
            data.source === 'live' ? 'bg-water-100 text-water-700' : 'bg-amber-100 text-amber-800'
          }`}
        >
          <Database size={11} />
          {data.source === 'live' ? t('liveData') : t('offlineData')}
        </span>
      </div>

      {/* Main recommendation */}
      <div
        className={`rounded-3xl p-5 text-white shadow-md ${
          irrigate ? 'bg-gradient-to-br from-water-600 to-water-700' : 'bg-gradient-to-br from-leaf-600 to-leaf-800'
        }`}
      >
        <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{t('rec_title')}</p>

        <div className="mt-3 flex items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15">
            {irrigate ? <Droplets size={36} /> : <CloudRain size={36} />}
          </span>
          <div>
            <h2 className="text-2xl font-extrabold leading-snug">
              {irrigate
                ? t('irrigateToday', { mm: r.amountMm })
                : t('skipIrrigation', { mm: r.rain3 })}
            </h2>
            {irrigate && (
              <p className="mt-1 text-sm opacity-90">
                {t('volumeLine', { liters: fmt(r.volumeLiters), acres: farm.acres })}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={speak}
          disabled={speaking}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-semibold disabled:opacity-70"
        >
          <Volume2 size={18} /> {speaking ? t('speaking') : t('speak')}
        </button>
      </div>

      {/* 3-day outlook */}
      <div className="card">
        <p className="mb-2 text-sm font-bold text-soil-800">{t('outlook')}</p>
        <div className="grid grid-cols-3 gap-2">
          {r.outlook.map((d, i) => (
            <div key={d.date} className="rounded-xl bg-soil-100 p-2 text-center text-xs">
              <p className="font-bold text-soil-800">
                {i === 0 ? t('today') : new Date(`${d.date}T00:00:00`).toLocaleDateString(
                  lang === 'ur' ? 'ur-PK' : 'en-PK', { weekday: 'short' }
                )}
              </p>
              <p className="mt-1 flex items-center justify-center gap-1 text-water-700">
                <CloudRain size={13} /> {d.rain} {t('mm')}
              </p>
              <p className="flex items-center justify-center gap-1 text-amber-700">
                <Droplets size={13} /> {d.etc} {t('mm')}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Transparent "why" section for judge credibility */}
      <div className="card">
        <button
          type="button"
          onClick={() => setShowWhy((s) => !s)}
          className="flex min-h-[44px] w-full items-center justify-between text-sm font-bold text-soil-800"
        >
          {t('whyThis')}
          {showWhy ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
        {showWhy && (
          <div className="mt-2 space-y-2 text-xs">
            <p className="text-gray-600">{t('formulaNote')}</p>
            <table className="w-full border-collapse text-center">
              <thead>
                <tr className="bg-soil-100 font-bold text-soil-800">
                  <th className="rounded-s-lg py-2 px-1">{t('date')}</th>
                  <th className="py-2">{t('eto')}</th>
                  <th className="py-2">{t('kc')}</th>
                  <th className="py-2">{t('etc_')}</th>
                  <th className="rounded-e-lg py-2">{t('rain')}</th>
                </tr>
              </thead>
              <tbody>
                {r.outlook.map((d) => (
                  <tr key={d.date} className="border-b border-soil-100">
                    <td className="py-2 font-semibold">{d.date.slice(5)}</td>
                    <td>{d.eto}</td>
                    <td>{d.kc}</td>
                    <td className="font-bold text-water-700">{d.etc}</td>
                    <td className="text-leaf-700">{d.rain}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="rounded-xl bg-soil-100 p-2 text-gray-600">
              {t('dataSource')}: {data.source === 'live' ? 'Open-Meteo (live)' : t('offlineData')}
            </p>
          </div>
        )}
      </div>

      {/* Follow-up log */}
      <div className="card">
        {logged == null ? (
          <>
            <p className="mb-3 text-sm font-bold text-soil-800">{t('followQ')}</p>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn-outline" onClick={() => mark(true)}>
                {t('yes')} · {t('markFollowed')}
              </button>
              <button type="button" className="btn-outline" onClick={() => mark(false)}>
                {t('no')} · {t('markSkipped')}
              </button>
            </div>
          </>
        ) : (
          <p className="text-center text-sm font-bold text-leaf-700">✓ {t('loggedThanks')}</p>
        )}
      </div>
    </div>
  );
}
