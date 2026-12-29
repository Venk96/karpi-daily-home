import React, { useEffect, useMemo, useState } from 'react';
import { CalendarOff, CheckCircle2, Trash2 } from 'lucide-react';
import type {
  CustomerDashboardData,
  CustomerPause,
  DailyDelivery,
  Language,
  PauseAppliesTo,
} from '../types';
import { translateReason, type Translations } from '../i18n/translations';
import {
  formatDayName,
  formatINR,
  formatShortDate,
  isDateInRange,
} from '../services/supabaseService';
import { addDays, getTodayISO } from '../services/seedData';

interface ScheduleTabProps {
  data: CustomerDashboardData;
  lang: Language;
  t: Translations;
  onCreatePause: (input: {
    startDate: string;
    endDate: string;
    appliesTo: PauseAppliesTo;
    reason: string;
  }) => void;
  onDeletePause: (pauseId: string) => void;
}

type DurationPreset = 'tomorrow' | '2days' | '3days' | 'custom';

export const ScheduleTab: React.FC<ScheduleTabProps> = ({
  data,
  lang,
  t,
  onCreatePause,
  onDeletePause,
}) => {
  const { customer, pauses, deliveries } = data;
  const todayISO = getTodayISO();
  const tomorrowISO = addDays(todayISO, 1);

  const hasMilk = customer.milk_slot !== 'none';
  const hasWaterCan = customer.can_mode !== 'none';

  const defaultTarget: PauseAppliesTo =
    hasMilk && hasWaterCan ? 'all' : hasMilk ? 'milk' : 'water_can';

  const [appliesTo, setAppliesTo] = useState<PauseAppliesTo>(defaultTarget);
  const [preset, setPreset] = useState<DurationPreset>('tomorrow');
  const [startDate, setStartDate] = useState(tomorrowISO);
  const [endDate, setEndDate] = useState(tomorrowISO);
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [formError, setFormError] = useState('');
  const [selectedDayISO, setSelectedDayISO] = useState<string | null>(null);

  // Sync default pause target when demo persona switches
  useEffect(() => {
    setAppliesTo(
      hasMilk && hasWaterCan ? 'all' : hasMilk ? 'milk' : 'water_can'
    );
    setFormError('');
  }, [customer.id, hasMilk, hasWaterCan]);

  const handlePresetChange = (next: DurationPreset) => {
    setPreset(next);
    setFormError('');
    if (next === 'tomorrow') {
      setStartDate(tomorrowISO);
      setEndDate(tomorrowISO);
    } else if (next === '2days') {
      setStartDate(tomorrowISO);
      setEndDate(addDays(tomorrowISO, 1));
    } else if (next === '3days') {
      setStartDate(tomorrowISO);
      setEndDate(addDays(tomorrowISO, 2));
    }
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate || endDate < startDate) {
      setFormError(t.dateValidationError);
      return;
    }
    setFormError('');
    onCreatePause({
      startDate,
      endDate,
      appliesTo,
      reason: selectedReason,
    });
    setSelectedReason('');
    setPreset('tomorrow');
    setStartDate(tomorrowISO);
    setEndDate(tomorrowISO);
  };

  const upcomingPauses = useMemo(
    () =>
      pauses
        .filter((p) => p.end_date >= todayISO)
        .sort((a, b) => a.start_date.localeCompare(b.start_date)),
    [pauses, todayISO]
  );

  // Build last 14 days strip (ending yesterday or today)
  const last14Days = useMemo(() => {
    const days: Array<{
      dateISO: string;
      dayNum: number;
      weekday: string;
      status: 'delivered' | 'paused' | 'skipped' | 'on_demand' | 'none';
      items: DailyDelivery[];
      pause?: CustomerPause;
    }> = [];

    for (let offset = -13; offset <= 0; offset += 1) {
      const dateISO = addDays(todayISO, offset);
      const dayItems = deliveries.filter((d) => d.delivery_date === dateISO);
      const dayPause = pauses.find((p) =>
        isDateInRange(dateISO, p.start_date, p.end_date)
      );

      let status: 'delivered' | 'paused' | 'skipped' | 'on_demand' | 'none' =
        'none';
      if (dayItems.some((d) => d.slot === 'on_demand' && d.status === 'delivered')) {
        status = 'on_demand';
      } else if (dayPause && dayItems.length === 0) {
        status = 'paused';
      } else if (dayItems.some((d) => d.status === 'delivered')) {
        status = 'delivered';
      } else if (dayItems.some((d) => d.status === 'skipped')) {
        status = 'skipped';
      } else if (dayPause) {
        status = 'paused';
      }

      days.push({
        dateISO,
        dayNum: Number(dateISO.slice(8, 10)),
        weekday: formatDayName(dateISO, lang).slice(0, lang === 'ta' ? 2 : 3),
        status,
        items: dayItems,
        pause: dayPause,
      });
    }

    return days;
  }, [todayISO, deliveries, pauses, lang]);

  const selectedDay = last14Days.find((d) => d.dateISO === selectedDayISO) ?? null;

  const targetOptions: Array<{ value: PauseAppliesTo; label: string }> = [];
  if (hasMilk) targetOptions.push({ value: 'milk', label: t.milkOnlyOption });
  if (hasWaterCan)
    targetOptions.push({ value: 'water_can', label: t.waterOnlyOption });
  if (hasMilk && hasWaterCan)
    targetOptions.push({ value: 'all', label: t.bothOption });

  const reasonOptions = [
    { value: 'Going to Native', label: t.reasonNative },
    { value: 'Stock Available', label: t.reasonStock },
    { value: 'Festival', label: t.reasonFestival },
  ];

  const getAppliesText = (value: PauseAppliesTo) => {
    if (value === 'all') return t.appliesAll;
    if (value === 'milk') return t.appliesMilk;
    return t.appliesWater;
  };

  const formatRange = (p: CustomerPause) =>
    p.start_date === p.end_date
      ? formatShortDate(p.start_date, lang)
      : `${formatShortDate(p.start_date, lang)} – ${formatShortDate(p.end_date, lang)}`;

  const statusDotClass = (
    status: 'delivered' | 'paused' | 'skipped' | 'on_demand' | 'none'
  ) => {
    switch (status) {
      case 'delivered':
        return 'bg-brand-700';
      case 'paused':
        return 'bg-[#D97706]';
      case 'skipped':
        return 'bg-[#B91C1C]';
      case 'on_demand':
        return 'bg-water-700';
      default:
        return 'bg-[#CBD5D0]';
    }
  };

  return (
    <main className="px-4 pt-4 pb-24 space-y-5">
      <div className="px-1">
        <h1 className="text-[22px] font-bold tracking-tight text-ink">
          {t.scheduleTitle}
        </h1>
      </div>

      {/* One-Tap Pause Form Card */}
      <form
        onSubmit={handleConfirm}
        className="bg-white rounded-3xl border border-hairline p-4 space-y-5"
      >
        <div className="space-y-0.5">
          <h2 className="text-[16px] font-bold text-ink">{t.pauseFormTitle}</h2>
          <p className="text-[13px] text-ink-muted">{t.pauseFormSub}</p>
        </div>

        {/* What to pause (only shown if customer has >1 option) */}
        {targetOptions.length > 1 && (
          <div className="space-y-2">
            <span className="block text-[13px] font-semibold text-ink">
              {t.whatToPause}
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-canvas">
              {targetOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAppliesTo(opt.value)}
                  className={`min-h-[40px] px-1.5 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap truncate ${
                    appliesTo === opt.value
                      ? 'bg-white text-brand-800 shadow-xs'
                      : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick duration chips */}
        <div className="space-y-2">
          <span className="block text-[13px] font-semibold text-ink">
            {t.durationLabel}
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['tomorrow', t.tomorrowOnly],
                ['2days', t.next2Days],
                ['3days', t.next3Days],
                ['custom', t.customDates],
              ] as Array<[DurationPreset, string]>
            ).map(([key, label]) => {
              const active = preset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePresetChange(key)}
                  className={`min-h-[44px] px-3 rounded-xl text-[13px] font-semibold border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-brand-50 border-brand-700 text-brand-800'
                      : 'bg-canvas border-hairline text-ink-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {preset === 'custom' && (
            <div className="grid grid-cols-2 gap-2.5 pt-1.5">
              <div className="space-y-1">
                <label
                  htmlFor="pause-start"
                  className="block text-[12px] font-medium text-ink-muted"
                >
                  {t.startDate}
                </label>
                <input
                  id="pause-start"
                  type="date"
                  value={startDate}
                  min={todayISO}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setStartDate(nextStart);
                    if (endDate < nextStart) setEndDate(nextStart);
                    setFormError('');
                  }}
                  className="w-full h-[44px] px-2.5 rounded-xl bg-canvas border border-hairline text-[13px] text-ink tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="pause-end"
                  className="block text-[12px] font-medium text-ink-muted"
                >
                  {t.endDate}
                </label>
                <input
                  id="pause-end"
                  type="date"
                  value={endDate}
                  min={startDate || todayISO}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setFormError('');
                  }}
                  className="w-full h-[44px] px-2.5 rounded-xl bg-canvas border border-hairline text-[13px] text-ink tabular-nums"
                />
              </div>
            </div>
          )}
        </div>

        {/* Optional Reason Chips */}
        <div className="space-y-2">
          <span className="block text-[13px] font-semibold text-ink">
            {t.reasonOptional}
          </span>
          <div className="flex flex-wrap gap-2">
            {reasonOptions.map((r) => {
              const active = selectedReason === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() =>
                    setSelectedReason((prev) => (prev === r.value ? '' : r.value))
                  }
                  className={`min-h-[38px] px-3.5 rounded-xl text-[12px] font-medium border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#FEF6E7] border-[#E5C17B] text-[#6F4100]'
                      : 'bg-canvas border-hairline text-ink-muted hover:text-ink'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>

        {formError && (
          <p className="text-[13px] text-[#9A3412] bg-[#FEF2EE] rounded-xl px-3.5 py-2.5">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="w-full h-[48px] rounded-xl bg-brand-700 hover:bg-brand-800 active:scale-[0.99] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-all"
        >
          <CalendarOff className="w-[18px] h-[18px] shrink-0" />
          <span>{t.confirmPause}</span>
        </button>
      </form>

      {/* Upcoming Pauses List */}
      <section className="space-y-2.5">
        <h2 className="text-[14px] font-semibold text-ink-muted px-1">
          {t.upcomingPauses}
        </h2>

        {upcomingPauses.length === 0 ? (
          <div className="bg-white rounded-3xl border border-hairline p-4 flex items-center gap-3 text-[13px] text-ink-muted">
            <CheckCircle2 className="w-5 h-5 text-brand-700 shrink-0" />
            <span>{t.noUpcomingPauses}</span>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-hairline divide-y divide-hairline overflow-hidden">
            {upcomingPauses.map((p) => (
              <div
                key={p.id}
                className="px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-ink tabular-nums">
                    {formatRange(p)}
                  </p>
                  <p className="text-[12px] text-ink-muted truncate mt-0.5">
                    {getAppliesText(p.applies_to)}
                    {p.reason ? ` · ${translateReason(p.reason, lang)}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeletePause(p.id)}
                  aria-label={`${t.cancelPauseShort} ${formatRange(p)}`}
                  className="min-h-[44px] min-w-[44px] rounded-xl text-[#9A3412] hover:bg-[#FEF2EE] flex items-center justify-center shrink-0 transition-colors"
                >
                  <Trash2 className="w-[18px] h-[18px]" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent 14-day Delivery Strip */}
      <section className="bg-white rounded-3xl border border-hairline p-4 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-bold text-ink">
            {t.recentDeliveries}
          </h2>
          <span className="text-[12px] text-ink-soft">{t.last14Days}</span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {last14Days.map((day) => {
            const isSelected = selectedDayISO === day.dateISO;
            const isToday = day.dateISO === todayISO;
            return (
              <button
                key={day.dateISO}
                type="button"
                onClick={() =>
                  setSelectedDayISO((prev) =>
                    prev === day.dateISO ? null : day.dateISO
                  )
                }
                aria-label={`${formatShortDate(day.dateISO, lang)} ${day.status}`}
                className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 border transition-colors ${
                  isSelected
                    ? 'bg-brand-50 border-brand-700 text-brand-800'
                    : isToday
                      ? 'bg-canvas border-[#b8c6c0] text-ink'
                      : 'bg-canvas/70 border-transparent hover:border-hairline text-ink'
                }`}
              >
                <span className="text-[10px] font-medium text-ink-soft leading-none">
                  {day.weekday}
                </span>
                <span className="text-[13px] font-bold tabular-nums leading-none">
                  {day.dayNum}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${statusDotClass(day.status)}`}
                />
              </button>
            );
          })}
        </div>

        {/* Status legend (unboxed text + small dot markers matching the calendar) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-ink-muted pt-1 border-t border-hairline">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-brand-700" />
            {t.legendDelivered}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#D97706]" />
            {t.legendPaused}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#B91C1C]" />
            {t.legendSkipped}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-water-700" />
            {t.legendOnDemand}
          </span>
        </div>

        {/* Selected day detail panel */}
        {selectedDay ? (
          <div className="pt-3 border-t border-hairline space-y-1.5 text-[13px]">
            <p className="font-semibold text-ink tabular-nums">
              {formatShortDate(selectedDay.dateISO, lang)} ·{' '}
              {formatDayName(selectedDay.dateISO, lang)}
            </p>
            {selectedDay.pause && (
              <p className="text-[#7C4A03]">
                {t.legendPaused}: {getAppliesText(selectedDay.pause.applies_to)}
                {selectedDay.pause.reason
                  ? ` · ${translateReason(selectedDay.pause.reason, lang)}`
                  : ''}
              </p>
            )}
            {selectedDay.items.length > 0 ? (
              <ul className="space-y-1">
                {selectedDay.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-ink-muted tabular-nums"
                  >
                    <span>
                      {item.item_type === 'milk'
                        ? `${t.milkTitle} (${item.quantity}${t.litresShort})`
                        : `${t.waterCanTitle} (${item.quantity})`}
                      {item.slot === 'on_demand' ? ` · ${t.onDemand}` : ''}
                      {item.empty_returned > 0
                        ? ` · ${item.empty_returned} ${t.emptyReturned}`
                        : ''}
                    </span>
                    <span
                      className={`font-semibold ${
                        item.status === 'skipped'
                          ? 'text-[#9A3412]'
                          : 'text-ink'
                      }`}
                    >
                      {item.status === 'skipped'
                        ? t.legendSkipped
                        : formatINR(item.quantity * item.unit_price)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : !selectedDay.pause ? (
              <p className="text-ink-soft">{t.noDeliveryRecord}</p>
            ) : null}
          </div>
        ) : (
          <p className="text-[12px] text-ink-soft">{t.tapDateHint}</p>
        )}
      </section>
    </main>
  );
};
