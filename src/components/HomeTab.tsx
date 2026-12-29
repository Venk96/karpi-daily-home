import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Droplets,
  PauseCircle,
  Pencil,
  Phone,
  PlayCircle,
  Plus,
  Store,
  XCircle,
} from 'lucide-react';
import type {
  CustomerDashboardData,
  CustomerPause,
  Language,
} from '../types';
import { translateReason, type Translations } from '../i18n/translations';
import {
  formatINR,
  formatShortDate,
  isDateInRange,
  pauseAffectsItem,
} from '../services/supabaseService';
import { addDays, getTodayISO } from '../services/seedData';
import { MilkBottleIcon, WaterCanIcon } from './DomainIcons';

interface HomeTabProps {
  data: CustomerDashboardData;
  lang: Language;
  t: Translations;
  onPauseItemClick: (item: 'milk' | 'water_can') => void;
  onEditTomorrowMilk: () => void;
  onResumeItemToday: (item: 'milk' | 'water_can') => void;
  onCancelPause: (pauseId: string) => void;
  onRequestWaterCan: () => void;
  pwaInstall?: {
    isInstallable: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    onInstall: () => void;
  };
}

function getAppliesLabel(pause: CustomerPause, t: Translations): string {
  if (pause.applies_to === 'all') return t.appliesAll;
  if (pause.applies_to === 'milk') return t.appliesMilk;
  return t.appliesWater;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  data,
  lang,
  t,
  onPauseItemClick,
  onEditTomorrowMilk,
  onResumeItemToday,
  onCancelPause,
  onRequestWaterCan,
  pwaInstall,
}) => {
  const { shop, customer, pauses, deliveries, on_demand_requests } = data;
  const todayISO = getTodayISO();
  const tomorrowISO = addDays(todayISO, 1);

  const hasMilk = customer.milk_slot !== 'none';
  const hasWaterCan = customer.can_mode !== 'none';

  // Active/upcoming pauses covering today or future
  const relevantPauses = pauses.filter((p) => p.end_date >= todayISO);
  const bannerPause = relevantPauses[0] ?? null;
  const bannerIsToday = bannerPause
    ? isDateInRange(todayISO, bannerPause.start_date, bannerPause.end_date)
    : false;

  const isMilkPausedToday =
    hasMilk &&
    pauses.some(
      (p) =>
        isDateInRange(todayISO, p.start_date, p.end_date) &&
        pauseAffectsItem(p, 'milk')
    );

  const isWaterPausedToday =
    hasWaterCan &&
    pauses.some(
      (p) =>
        isDateInRange(todayISO, p.start_date, p.end_date) &&
        pauseAffectsItem(p, 'water_can')
    );

  const todayOnDemandCans = on_demand_requests
    .filter((r) => r.delivery_date === todayISO)
    .reduce((sum, r) => sum + r.quantity, 0);

  const todayMilkRows = deliveries.filter(
    (d) => d.delivery_date === todayISO && d.item_type === 'milk'
  );
  const todayMilkDelivered = todayMilkRows.some((d) => d.status === 'delivered');
  const todayMilkSkipped =
    !todayMilkDelivered && todayMilkRows.some((d) => d.status === 'skipped');

  const todayMilkOverride = todayMilkRows.find(
    (d) => d.milk_items && d.milk_items.length > 0
  );
  const todayMilkItems = todayMilkOverride?.milk_items ?? customer.milk_items;
  const milkDailyTotal =
    todayMilkItems.length > 0
      ? todayMilkItems.reduce((sum, i) => sum + i.line_total, 0)
      : customer.milk_qty * customer.milk_price;

  const todayWaterRows = deliveries.filter(
    (d) => d.delivery_date === todayISO && d.item_type === 'water_can'
  );
  const todayWaterDelivered = todayWaterRows.some(
    (d) => d.slot !== 'on_demand' && d.status === 'delivered'
  );
  const todayWaterSkipped =
    !todayWaterDelivered &&
    todayOnDemandCans === 0 &&
    todayWaterRows.some((d) => d.status === 'skipped');

  const tomorrowMilkOverride = deliveries.find(
    (d) =>
      d.delivery_date === tomorrowISO &&
      d.item_type === 'milk' &&
      d.milk_items &&
      d.milk_items.length > 0
  );

  const hasShopPhone = Boolean(shop.phone && shop.phone.trim());
  const phoneHref = hasShopPhone ? `tel:${shop.phone.replace(/[^\d+]/g, '')}` : '';

  const emptyCanText =
    customer.empty_cans_held === 0
      ? t.noEmptyCans
      : customer.empty_cans_held === 1
        ? t.holdingEmptyCanSingular
        : t.holdingEmptyCans.replace('{n}', String(customer.empty_cans_held));

  const milkScheduleText = [
    `${customer.milk_qty}${t.litresShort} ${
      customer.milk_freq === 'alternate' ? t.alternateDays : t.daily
    }`,
    customer.milk_slot === 'morning' ? t.morning : t.evening,
  ].join(' · ');

  const canModeText =
    customer.can_mode === 'on_demand'
      ? t.onDemand
      : customer.can_mode === 'alternate'
        ? `${t.regular} · ${t.alternateDays}`
        : t.regular;

  const formatPauseRange = (p: CustomerPause) =>
    p.start_date === p.end_date
      ? formatShortDate(p.start_date, lang)
      : `${formatShortDate(p.start_date, lang)} – ${formatShortDate(p.end_date, lang)}`;

  const showInstallBtn =
    pwaInstall &&
    !pwaInstall.isInstalled &&
    (pwaInstall.isInstallable || pwaInstall.isIOS);

  return (
    <main className="px-4 pt-4 pb-24 space-y-4">
      {/* Enrolled Shop Header Card */}
      <section className="bg-white rounded-3xl border border-hairline p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-[12px] font-medium text-ink-soft">
              {t.helloPrefix}, {customer.name.split(' ')[0]}
            </p>
            <h1 className="text-[19px] font-bold tracking-tight text-ink leading-tight truncate">
              {shop.shop_name}
            </h1>
            <p className="text-[13px] text-ink-muted tabular-nums flex items-center gap-1.5 pt-0.5">
              <Store className="w-3.5 h-3.5 text-brand-700 shrink-0" />
              <span className="truncate">
                {t.doorPrefix} {customer.door_no}, {customer.street}
              </span>
            </p>
          </div>
          {hasShopPhone && (
            <a
              href={phoneHref}
              className="min-h-[44px] px-3.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-[13px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>{t.callShop}</span>
            </a>
          )}
        </div>

        {showInstallBtn && pwaInstall && (
          <div className="pt-3 border-t border-hairline flex items-center justify-between gap-3">
            <span className="text-[12px] text-ink-muted">
              {t.customerPortal} · {t.brandName}
            </span>
            <button
              type="button"
              onClick={pwaInstall.onInstall}
              className="min-h-[38px] px-3 rounded-lg border border-hairline bg-canvas hover:bg-white text-[12px] font-semibold text-ink flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-brand-700" />
              <span>
                {pwaInstall.isInstallable ? t.installApp : t.installOnIOS}
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Active / Upcoming Pause Alert Banner */}
      {bannerPause && (
        <section
          role="region"
          aria-label={bannerIsToday ? t.pausedBannerTitle : t.pausedUpcomingTitle}
          className="bg-[#FEF6E7] border border-[#F1D49B] rounded-3xl p-4 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#9A5B04] shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <p className="text-[14px] font-semibold text-[#6F4100] leading-snug">
                {bannerIsToday ? t.pausedBannerTitle : t.pausedUpcomingTitle}
              </p>
              <p className="text-[13px] text-[#7C4A03] tabular-nums leading-snug">
                {formatPauseRange(bannerPause)} · {getAppliesLabel(bannerPause, t)}
                {bannerPause.reason
                  ? ` · ${translateReason(bannerPause.reason, lang)}`
                  : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onCancelPause(bannerPause.id)}
            className="w-full min-h-[44px] px-4 rounded-xl bg-white border border-[#E5C17B] hover:bg-[#FFFBF2] text-[#6F4100] text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <PlayCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.cancelPauseResume}</span>
          </button>
        </section>
      )}

      {/* Active Subscriptions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[14px] font-semibold text-ink-muted">
            {t.mySubscriptions}
          </h2>
          <span className="text-[12px] text-ink-soft tabular-nums">
            {formatShortDate(todayISO, lang)}
          </span>
        </div>

        {/* Milk Card */}
        {hasMilk && (
          <article className="bg-white rounded-3xl border border-hairline p-4 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center shrink-0">
                <MilkBottleIcon className="w-7 h-7" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[17px] font-bold text-ink truncate">
                    {t.milkTitle}
                  </h3>
                  <span className="text-[16px] font-bold text-ink tabular-nums whitespace-nowrap shrink-0">
                    {formatINR(milkDailyTotal)}
                    <span className="text-[12px] font-normal text-ink-soft">
                      {t.perDay}
                    </span>
                  </span>
                </div>
                <p className="text-[13px] text-ink-muted tabular-nums mt-0.5">
                  {milkScheduleText}
                </p>
                <div
                  className={`mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold ${
                    todayMilkDelivered
                      ? 'text-brand-700'
                      : todayMilkSkipped
                        ? 'text-[#9A3412]'
                        : isMilkPausedToday
                          ? 'text-[#9A5B04]'
                          : 'text-brand-700'
                  }`}
                >
                  {todayMilkDelivered ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : todayMilkSkipped ? (
                    <XCircle className="w-4 h-4 shrink-0" />
                  ) : isMilkPausedToday ? (
                    <PauseCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {todayMilkDelivered
                      ? t.deliveredToday
                      : todayMilkSkipped
                        ? t.skippedToday
                        : isMilkPausedToday
                          ? t.pausedStatus
                          : t.deliveringToday}
                  </span>
                </div>
              </div>
            </div>

            {/* Today's exact packet breakdown */}
            {todayMilkItems.length > 0 && (
              <div className="pt-3 border-t border-hairline space-y-1.5">
                <p className="text-[12px] font-medium text-ink-soft">
                  {t.todayPacketsTitle}
                </p>
                <ul className="divide-y divide-hairline/70">
                  {todayMilkItems.map((item, idx) => (
                    <li
                      key={`${item.product_id ?? item.name}_${idx}`}
                      className="py-1.5 flex items-baseline justify-between gap-3 text-[13px]"
                    >
                      <span className="text-ink font-medium truncate">
                        <span className="font-bold tabular-nums">
                          {item.packets}×
                        </span>{' '}
                        {item.name}
                        {item.packet_size_ml && !/ml|l\b/i.test(item.name) && (
                          <span className="text-ink-soft font-normal tabular-nums">
                            {' '}· {item.packet_size_ml >= 1000 ? `${item.packet_size_ml / 1000}L` : `${item.packet_size_ml}ml`}
                          </span>
                        )}
                      </span>
                      <span className="text-ink-muted font-semibold tabular-nums shrink-0">
                        {formatINR(item.line_total)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tomorrow override confirmation notice */}
            {tomorrowMilkOverride?.milk_items && (
              <p className="text-[12px] text-brand-800 bg-brand-50 rounded-xl px-3.5 py-2 leading-snug tabular-nums">
                {t.tomorrowUpdatedNote
                  .replace('{date}', formatShortDate(tomorrowISO, lang))
                  .replace(
                    '{summary}',
                    tomorrowMilkOverride.milk_items
                      .map((i) => `${i.packets}× ${i.name}`)
                      .join(', ')
                  )}
              </p>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={onEditTomorrowMilk}
                className="w-full h-[46px] rounded-xl bg-brand-50 hover:bg-brand-100 active:scale-[0.99] text-brand-800 text-[14px] font-semibold flex items-center justify-center gap-2 transition-all"
              >
                <Pencil className="w-[16px] h-[16px] shrink-0" />
                <span>{t.editTomorrowMilk}</span>
              </button>

              {isMilkPausedToday ? (
                <button
                  type="button"
                  onClick={() => onResumeItemToday('milk')}
                  className="w-full h-[48px] rounded-xl bg-brand-700 hover:bg-brand-800 active:scale-[0.99] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-all"
                >
                  <PlayCircle className="w-[18px] h-[18px] shrink-0" />
                  <span>{t.resumeMilk}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onPauseItemClick('milk')}
                  className="w-full h-[46px] rounded-xl bg-canvas hover:bg-[#eaf0ed] active:scale-[0.99] border border-hairline text-ink text-[14px] font-semibold flex items-center justify-center gap-2 transition-all"
                >
                  <PauseCircle className="w-[18px] h-[18px] text-ink-muted shrink-0" />
                  <span>{t.pauseMilk}</span>
                </button>
              )}
            </div>
          </article>
        )}

        {/* Water Can Card */}
        {hasWaterCan && (
          <article className="bg-white rounded-3xl border border-hairline p-4 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-2xl bg-water-50 flex items-center justify-center shrink-0">
                <WaterCanIcon className="w-7 h-7" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[17px] font-bold text-ink truncate">
                    {t.waterCanTitle}
                  </h3>
                  <span className="text-[15px] font-bold text-ink tabular-nums whitespace-nowrap shrink-0">
                    {formatINR(customer.can_price)}
                    <span className="text-[12px] font-normal text-ink-soft">
                      {t.perCan}
                    </span>
                  </span>
                </div>
                <p className="text-[13px] text-ink-muted mt-0.5 tabular-nums">
                  {canModeText} · {emptyCanText}
                </p>

                <div
                  className={`mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold ${
                    todayWaterDelivered
                      ? 'text-brand-700'
                      : todayWaterSkipped
                        ? 'text-[#9A3412]'
                        : isWaterPausedToday
                          ? 'text-[#9A5B04]'
                          : todayOnDemandCans > 0
                            ? 'text-water-700'
                            : customer.can_mode === 'on_demand'
                              ? 'text-ink-muted'
                              : 'text-brand-700'
                  }`}
                >
                  {todayWaterDelivered ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : todayWaterSkipped ? (
                    <XCircle className="w-4 h-4 shrink-0" />
                  ) : isWaterPausedToday ? (
                    <PauseCircle className="w-4 h-4 shrink-0" />
                  ) : todayOnDemandCans > 0 ? (
                    <Droplets className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {todayWaterDelivered
                      ? t.deliveredToday
                      : todayWaterSkipped
                        ? t.skippedToday
                        : isWaterPausedToday
                          ? t.pausedStatus
                          : todayOnDemandCans > 0
                            ? `${t.requestedToday} (${todayOnDemandCans} ${t.canCountLabel})`
                            : customer.can_mode === 'on_demand'
                              ? t.onDemandReady
                              : t.deliveringToday}
                  </span>
                </div>
              </div>
            </div>

            {todayOnDemandCans > 0 && (
              <p className="text-[12px] text-water-700 bg-water-50 rounded-xl px-3.5 py-2 leading-snug">
                {t.todayOrderQueued}
              </p>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={onRequestWaterCan}
                className="w-full h-[48px] rounded-xl bg-water-700 hover:bg-[#114e7d] active:scale-[0.99] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-all"
              >
                <Plus className="w-[18px] h-[18px] shrink-0" />
                <span>
                  {todayOnDemandCans > 0
                    ? t.requestAnotherCan
                    : t.requestWaterCan}
                </span>
              </button>

              {customer.can_mode !== 'on_demand' && (
                isWaterPausedToday ? (
                  <button
                    type="button"
                    onClick={() => onResumeItemToday('water_can')}
                    className="w-full h-[46px] rounded-xl bg-brand-50 hover:bg-brand-100 active:scale-[0.99] text-brand-800 text-[14px] font-semibold flex items-center justify-center gap-2 transition-all"
                  >
                    <PlayCircle className="w-[18px] h-[18px] shrink-0" />
                    <span>{t.resumeWaterCan}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPauseItemClick('water_can')}
                    className="w-full h-[46px] rounded-xl bg-canvas hover:bg-[#eaf0ed] active:scale-[0.99] border border-hairline text-ink text-[14px] font-semibold flex items-center justify-center gap-2 transition-all"
                  >
                    <PauseCircle className="w-[18px] h-[18px] text-ink-muted shrink-0" />
                    <span>{t.pauseWaterCan}</span>
                  </button>
                )
              )}
            </div>
          </article>
        )}
      </section>
    </main>
  );
};
