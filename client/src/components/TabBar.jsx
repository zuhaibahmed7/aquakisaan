import { Home as HomeIcon, PiggyBank, History, Settings } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';

const TABS = [
  { key: 'home', icon: HomeIcon, labelKey: 'nav_home' },
  { key: 'savings', icon: PiggyBank, labelKey: 'nav_savings' },
  { key: 'history', icon: History, labelKey: 'nav_history' },
  { key: 'settings', icon: Settings, labelKey: 'nav_settings' }
];

// Single bottom tab bar: large tap targets, icon + short label.
export default function TabBar({ tab, onChange }) {
  const { t } = useI18n();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-md border-t border-soil-200 bg-white/95 backdrop-blur">
      <div className="flex">
        {TABS.map(({ key, icon: Icon, labelKey }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              className={`flex min-h-[60px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                active ? 'text-leaf-700' : 'text-gray-400'
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2.4 : 2} />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
