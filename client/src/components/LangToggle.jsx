import { useI18n } from '../i18n/index.jsx';

export default function LangToggle() {
  const { lang, setLang } = useI18n();
  return (
    <div className="flex items-center rounded-full border border-soil-200 bg-white p-0.5 text-xs font-bold">
      <button
        type="button"
        onClick={() => setLang('ur')}
        className={`rounded-full px-3 py-1.5 ${lang === 'ur' ? 'bg-leaf-700 text-white' : 'text-soil-700'}`}
      >
        اردو
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`rounded-full px-3 py-1.5 ${lang === 'en' ? 'bg-leaf-700 text-white' : 'text-soil-700'}`}
      >
        EN
      </button>
    </div>
  );
}
