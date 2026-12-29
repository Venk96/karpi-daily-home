import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check, LogOut, RotateCcw } from 'lucide-react';
import type { Customer, Language } from '../types';
import type { Translations } from '../i18n/translations';
import { KarpiLogoMark } from './DomainIcons';

interface TopBarProps {
  t: Translations;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  activeCustomer?: Customer | null;
  isLive?: boolean;
  demoCustomers?: Customer[];
  onSwitchPersona?: (customerId: string) => void;
  onSignOut?: () => void;
  onResetDemo?: () => void;
}

export function getPersonaLabel(customer: Customer, t: Translations): string {
  const hasMilk = customer.milk_slot !== 'none';
  const hasCan = customer.can_mode !== 'none';
  if (hasMilk && hasCan) return t.personaMilkWater;
  if (hasMilk) return t.personaMilkOnly;
  return t.personaWaterOnly;
}

export const TopBar: React.FC<TopBarProps> = ({
  t,
  lang,
  onLanguageChange,
  activeCustomer,
  isLive = false,
  demoCustomers = [],
  onSwitchPersona,
  onSignOut,
  onResetDemo,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 h-[56px] px-4 bg-white/95 backdrop-blur-md border-b border-hairline flex items-center justify-between gap-2">
      {/* Brand mark */}
      <div className="flex items-center gap-2 min-w-0">
        <KarpiLogoMark className="w-7 h-7 shrink-0" />
        <span className="text-[14px] sm:text-[15px] font-bold tracking-tight text-ink whitespace-nowrap truncate">
          {t.brandName}
        </span>
      </div>

      {/* Right actions: direct Log Out (live) or Demo View switcher (demo) + EN | தமிழ் toggle */}
      <div className="flex items-center gap-1.5 shrink-0">
        {activeCustomer && isLive && onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            aria-label={t.signOut}
            title={t.signOut}
            className="min-h-[38px] px-2.5 rounded-lg border border-hairline bg-canvas text-[12px] font-semibold text-ink-muted hover:text-[#9A3412] hover:border-[#e6c4b8] hover:bg-[#FEF2EE] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{t.signOut}</span>
          </button>
        )}

        {activeCustomer && !isLive && demoCustomers.length > 0 && onSwitchPersona && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="min-h-[38px] px-2.5 rounded-lg border border-hairline bg-canvas text-[12px] font-medium text-ink-muted hover:text-ink hover:border-[#cfd8d3] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t.switchPersona}</span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="fade-enter absolute right-0 mt-1.5 w-[248px] bg-white rounded-2xl border border-hairline shadow-lg shadow-black/8 py-1.5 z-50"
              >
                <p className="px-3.5 pt-1.5 pb-1 text-[11px] font-medium text-ink-soft">
                  {t.quickDemoTitle}
                </p>
                {demoCustomers.map((c) => {
                  const selected = c.id === activeCustomer.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSwitchPersona(c.id);
                        setMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                        selected ? 'bg-brand-50 text-brand-800' : 'hover:bg-canvas text-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold truncate">
                          {c.name}
                        </div>
                        <div className="text-[11px] text-ink-soft truncate">
                          {getPersonaLabel(c, t)} · {c.door_no}
                        </div>
                      </div>
                      {selected && (
                        <Check className="w-4 h-4 text-brand-700 shrink-0" />
                      )}
                    </button>
                  );
                })}

                <div className="my-1 border-t border-hairline" />

                {onResetDemo && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onResetDemo();
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-[13px] text-ink-muted hover:bg-canvas hover:text-ink flex items-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'ta' ? 'மாதிரி தரவை மீட்டமை' : 'Reset Demo Data'}</span>
                  </button>
                )}

                {onSignOut && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSignOut();
                      setMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-[13px] text-ink-muted hover:bg-canvas hover:text-ink flex items-center gap-2 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.signOut}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Language segmented control */}
        <div
          className="inline-flex items-center p-0.5 rounded-lg bg-canvas border border-hairline shrink-0"
          role="group"
          aria-label="Language toggle"
        >
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            aria-pressed={lang === 'en'}
            className={`min-h-[34px] px-2.5 rounded-md text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              lang === 'en'
                ? 'bg-white text-brand-700 shadow-xs'
                : 'text-ink-soft hover:text-ink'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('ta')}
            aria-pressed={lang === 'ta'}
            className={`min-h-[34px] px-2.5 rounded-md text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              lang === 'ta'
                ? 'bg-white text-brand-700 shadow-xs'
                : 'text-ink-soft hover:text-ink'
            }`}
          >
            தமிழ்
          </button>
        </div>
      </div>
    </header>
  );
};
