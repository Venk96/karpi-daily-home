import React, { useEffect, useState } from 'react';
import { CalendarOff, X } from 'lucide-react';
import type { PauseAppliesTo } from '../types';
import type { Translations } from '../i18n/translations';
import { addDays, getTodayISO } from '../services/seedData';

interface PauseQuickSheetProps {
  item: 'milk' | 'water_can' | null;
  t: Translations;
  onClose: () => void;
  onConfirm: (input: {
    startDate: string;
    endDate: string;
    appliesTo: PauseAppliesTo;
    reason: string;
  }) => void;
}

type QuickOption = 'today' | 'tomorrow' | '2days' | '3days';

export const PauseQuickSheet: React.FC<PauseQuickSheetProps> = ({
  item,
  t,
  onClose,
  onConfirm,
}) => {
  const [choice, setChoice] = useState<QuickOption>('today');
  const [reason, setReason] = useState<string>('');

  useEffect(() => {
    if (item) {
      setChoice('today');
      setReason('');
    }
  }, [item]);

  if (!item) return null;

  const todayISO = getTodayISO();
  const tomorrowISO = addDays(todayISO, 1);

  const handleConfirm = () => {
    let startDate = todayISO;
    let endDate = todayISO;
    if (choice === 'tomorrow') {
      startDate = tomorrowISO;
      endDate = tomorrowISO;
    } else if (choice === '2days') {
      startDate = tomorrowISO;
      endDate = addDays(tomorrowISO, 1);
    } else if (choice === '3days') {
      startDate = tomorrowISO;
      endDate = addDays(tomorrowISO, 2);
    }

    onConfirm({
      startDate,
      endDate,
      appliesTo: item,
      reason,
    });
    onClose();
  };

  const title = item === 'milk' ? t.quickPauseMilkTitle : t.quickPauseWaterTitle;

  const options: Array<{ key: QuickOption; label: string }> = [
    { key: 'today', label: t.tabHome === 'Home' ? 'Today Only' : 'இன்று மட்டும்' },
    { key: 'tomorrow', label: t.tomorrowOnly },
    { key: '2days', label: t.next2Days },
    { key: '3days', label: t.next3Days },
  ];

  const reasons = [
    { value: 'Going to Native', label: t.reasonNative },
    { value: 'Stock Available', label: t.reasonStock },
    { value: 'Festival', label: t.reasonFestival },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="sheet-enter w-full max-w-[430px] bg-white rounded-t-3xl px-5 pt-3 pb-7 space-y-5"
      >
        <div
          aria-hidden="true"
          className="w-10 h-1.5 rounded-full bg-[#d4dcd8] mx-auto"
        />

        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-bold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.sheetClose}
            className="min-w-[40px] min-h-[40px] rounded-full bg-canvas hover:bg-[#e5ece8] flex items-center justify-center text-ink-muted"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {options.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setChoice(opt.key)}
              className={`min-h-[48px] px-3 rounded-xl border text-[13px] font-semibold transition-colors whitespace-nowrap ${
                choice === opt.key
                  ? 'bg-brand-50 border-brand-700 text-brand-800'
                  : 'bg-canvas border-hairline text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <span className="block text-[13px] font-medium text-ink-muted">
            {t.reasonOptional}
          </span>
          <div className="flex flex-wrap gap-2">
            {reasons.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() =>
                  setReason((prev) => (prev === r.value ? '' : r.value))
                }
                className={`min-h-[38px] px-3.5 rounded-xl text-[12px] font-medium border transition-colors whitespace-nowrap ${
                  reason === r.value
                    ? 'bg-[#FEF6E7] border-[#E5C17B] text-[#6F4100]'
                    : 'bg-canvas border-hairline text-ink-muted hover:text-ink'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          className="w-full h-[50px] rounded-xl bg-brand-700 hover:bg-brand-800 active:scale-[0.99] text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-all"
        >
          <CalendarOff className="w-[18px] h-[18px]" />
          <span>{t.confirmPause}</span>
        </button>
      </div>
    </div>
  );
};
