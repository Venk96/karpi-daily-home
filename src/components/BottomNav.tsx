import React from 'react';
import { CalendarDays, Home, ReceiptText } from 'lucide-react';
import type { TabId } from '../types';
import type { Translations } from '../i18n/translations';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  t: Translations;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  t,
}) => {
  const tabs: Array<{ id: TabId; label: string; Icon: React.FC<{ className?: string; strokeWidth?: number }> }> = [
    { id: 'home', label: t.tabHome, Icon: Home },
    { id: 'schedule', label: t.tabSchedule, Icon: CalendarDays },
    { id: 'bill', label: t.tabBill, Icon: ReceiptText },
  ];

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-white/95 backdrop-blur-md border-t border-hairline pb-safe"
    >
      <div className="grid grid-cols-3 h-[62px]">
        {tabs.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors ${
                active
                  ? 'text-brand-700'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 w-10 h-[2.5px] rounded-b-full bg-brand-700"
                />
              )}
              <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.3 : 1.8} />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
