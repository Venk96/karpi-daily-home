import React from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  Wallet,
} from 'lucide-react';
import type { CustomerDashboardData, Language } from '../types';
import type { Translations } from '../i18n/translations';
import {
  formatINR,
  formatMonthLabel,
  formatShortDate,
  supabaseService,
} from '../services/supabaseService';
import { getTodayISO, shiftMonth } from '../services/seedData';

interface BillTabProps {
  data: CustomerDashboardData;
  lang: Language;
  t: Translations;
  billingMonth: string;
  onChangeMonth: (monthKey: string) => void;
  onOpenUpiModal: (amountDue: number, upiLink: string) => void;
}

export const BillTab: React.FC<BillTabProps> = ({
  data,
  lang,
  t,
  billingMonth,
  onChangeMonth,
  onOpenUpiModal,
}) => {
  const { shop, customer, payments } = data;
  const currentMonth = getTodayISO().slice(0, 7);
  const canGoNext = billingMonth < currentMonth;

  const bill = supabaseService.computeMonthlyBill(data, billingMonth);

  const upiLink = `upi://pay?pa=${encodeURIComponent(
    shop.upi_id
  )}&pn=${encodeURIComponent(shop.shop_name)}&am=${bill.totalDue.toFixed(
    2
  )}&cu=INR`;

  const hasMilkHistory =
    customer.milk_slot !== 'none' || bill.milkDeliveriesCount > 0;
  const hasWaterHistory =
    customer.can_mode !== 'none' || bill.waterCansCount > 0;

  return (
    <main className="px-4 pt-4 pb-24 space-y-5">
      {/* Header + Month Selector */}
      <div className="space-y-3">
        <h1 className="text-[22px] font-bold tracking-tight text-ink px-1">
          {t.billTitle}
        </h1>

        <div className="bg-white rounded-2xl border border-hairline px-2 h-[52px] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(billingMonth, -1))}
            aria-label={t.prevMonth}
            className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-canvas flex items-center justify-center text-ink transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <span className="text-[15px] font-semibold text-ink tabular-nums">
            {formatMonthLabel(billingMonth, lang)}
          </span>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => onChangeMonth(shiftMonth(billingMonth, 1))}
            aria-label={t.nextMonth}
            className="min-w-[44px] min-h-[44px] rounded-xl hover:bg-canvas flex items-center justify-center text-ink disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Itemized Breakdown Card */}
      <section className="bg-white rounded-3xl border border-hairline p-5 space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-bold text-ink">{t.monthlySummary}</h2>
          <span className="text-[12px] text-ink-soft">{shop.shop_name}</span>
        </div>

        <div className="divide-y divide-hairline">
          {hasMilkHistory && (
            <div className="py-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-ink">
                  {t.milkTotalLabel}
                </p>
                <p className="text-[12px] text-ink-muted tabular-nums mt-0.5">
                  {bill.milkDeliveriesCount} {t.daysWord} × {customer.milk_qty || 1}
                  {t.litresShort} × {formatINR(bill.milkUnitPrice)}
                </p>
              </div>
              <span className="text-[15px] font-semibold text-ink tabular-nums shrink-0">
                {formatINR(bill.milkTotal)}
              </span>
            </div>
          )}

          {hasWaterHistory && (
            <div className="py-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-ink">
                  {t.waterTotalLabel}
                </p>
                <p className="text-[12px] text-ink-muted tabular-nums mt-0.5">
                  {bill.waterCansCount} {t.cansWord} ×{' '}
                  {formatINR(bill.waterUnitPrice)}
                </p>
              </div>
              <span className="text-[15px] font-semibold text-ink tabular-nums shrink-0">
                {formatINR(bill.waterTotal)}
              </span>
            </div>
          )}

          {/* Grocery add-ons */}
          <div className="py-3 space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[14px] font-semibold text-ink">
                {t.groceryAddonsLabel}
              </p>
              <span className="text-[15px] font-semibold text-ink tabular-nums shrink-0">
                {formatINR(bill.groceryTotal)}
              </span>
            </div>

            {bill.groceryAddons.length === 0 ? (
              <p className="text-[12px] text-ink-soft">{t.noGroceryAddons}</p>
            ) : (
              <ul className="space-y-1.5">
                {bill.groceryAddons.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-baseline justify-between gap-3 text-[12px] text-ink-muted tabular-nums"
                  >
                    <span className="truncate">
                      {formatShortDate(item.entry_date, lang)} · {item.item_note}
                    </span>
                    <span className="shrink-0">{formatINR(item.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {bill.openingBalance > 0 && (
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-[14px] text-ink-muted">
                {t.openingBalanceLabel}
              </span>
              <span className="text-[14px] font-medium text-ink tabular-nums shrink-0">
                {formatINR(bill.openingBalance)}
              </span>
            </div>
          )}

          {bill.paidTotal > 0 && (
            <div className="py-3 flex items-center justify-between gap-3">
              <span className="text-[14px] text-brand-700 font-medium">
                {t.paymentsAppliedLabel}
              </span>
              <span className="text-[14px] font-semibold text-brand-700 tabular-nums shrink-0">
                −{formatINR(bill.paidTotal)}
              </span>
            </div>
          )}
        </div>

        {/* High-contrast Total Due */}
        <div className="pt-4 border-t-2 border-ink/10 flex items-baseline justify-between gap-3">
          <div>
            <p className="text-[14px] font-semibold text-ink">
              {t.totalAmountDue}
            </p>
            {bill.totalDue === 0 && (
              <p className="text-[12px] text-brand-700 flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t.allPaidLabel}</span>
              </p>
            )}
          </div>
          <span className="text-[28px] font-bold tracking-tight text-ink tabular-nums">
            {formatINR(bill.totalDue)}
          </span>
        </div>

        {/* Pay via UPI Button */}
        {bill.totalDue > 0 && shop.upi_id.trim() !== '' && (
          <button
            type="button"
            onClick={() => onOpenUpiModal(bill.totalDue, upiLink)}
            className="w-full h-[50px] rounded-xl bg-brand-700 hover:bg-brand-800 active:scale-[0.99] text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-all"
          >
            <IndianRupee className="w-[18px] h-[18px] shrink-0" />
            <span>
              {t.payViaUpi} ({formatINR(bill.totalDue)})
            </span>
          </button>
        )}
      </section>

      {/* Payment History */}
      <section className="space-y-2.5">
        <h2 className="text-[14px] font-semibold text-ink-muted px-1">
          {t.paymentHistory}
        </h2>

        {payments.length === 0 ? (
          <div className="bg-white rounded-3xl border border-hairline p-4 flex items-center gap-3 text-[13px] text-ink-muted">
            <Wallet className="w-5 h-5 text-ink-soft shrink-0" />
            <span>{t.noPayments}</span>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-hairline divide-y divide-hairline overflow-hidden">
            {payments.map((p) => (
              <div
                key={p.id}
                className="px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-ink tabular-nums">
                    {formatShortDate(p.payment_date, lang)}
                  </p>
                  <p className="text-[12px] text-ink-muted mt-0.5 tabular-nums">
                    {p.method === 'upi' ? t.methodUpi : t.methodCash} ·{' '}
                    {formatMonthLabel(p.billing_month, lang)}
                  </p>
                </div>
                <span className="text-[15px] font-bold text-brand-700 tabular-nums shrink-0">
                  {formatINR(p.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
