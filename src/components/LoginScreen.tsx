import React, { useState } from 'react';
import { ArrowRight, Phone, Store } from 'lucide-react';
import type { Customer } from '../types';
import type { Translations } from '../i18n/translations';
import { getPersonaLabel } from './TopBar';

interface LoginScreenProps {
  t: Translations;
  demoCustomers: Customer[];
  onLoginByPhone: (phone: string) => Promise<boolean>;
  onLoginByDoor: (shopCode: string, doorNo: string) => Promise<boolean>;
  onQuickDemoLogin: (customerId: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  t,
  demoCustomers,
  onLoginByPhone,
  onLoginByDoor,
  onQuickDemoLogin,
}) => {
  const [mode, setMode] = useState<'phone' | 'door'>('phone');
  const [phone, setPhone] = useState('9840212345');
  const [shopCode, setShopCode] = useState('SKS');
  const [doorNo, setDoorNo] = useState('12A');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'phone') {
        const ok = await onLoginByPhone(phone);
        if (!ok) setError(t.loginNotFoundPhone);
      } else {
        const ok = await onLoginByDoor(shopCode, doorNo);
        if (!ok) setError(t.loginNotFoundDoor);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="px-4 py-8 flex-1 flex flex-col justify-between gap-8">
      <div className="space-y-6">
        <div className="flex flex-col items-center text-center space-y-2.5 pt-1">
          <img
            src="/assets/aistudio/karpi-daily-home_42a9ace5.png"
            alt={t.brandName}
            referrerPolicy="no-referrer"
            className="w-24 h-24 rounded-3xl object-cover shadow-sm border border-hairline bg-white"
          />
          <h1 className="text-[24px] leading-[1.2] font-bold tracking-tight text-ink text-balance">
            {t.loginHeading}
          </h1>
          <p className="text-[14px] leading-relaxed text-ink-muted max-w-[320px]">
            {t.loginSubheading}
          </p>
        </div>

        {/* Lookup mode segmented toggle */}
        <div className="bg-white rounded-3xl border border-hairline p-5 space-y-5">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-canvas">
            <button
              type="button"
              onClick={() => {
                setMode('phone');
                setError('');
              }}
              className={`min-h-[42px] px-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
                mode === 'phone'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              {t.lookupByPhone}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('door');
                setError('');
              }}
              className={`min-h-[42px] px-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap ${
                mode === 'door'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              {t.lookupByDoor}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'phone' ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="login-phone"
                  className="block text-[13px] font-medium text-ink"
                >
                  {t.mobileLabel}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-ink-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-phone"
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={t.mobilePlaceholder}
                    className="w-full h-[48px] pl-10 pr-4 rounded-xl bg-canvas border border-hairline text-[15px] text-ink tabular-nums placeholder:text-ink-soft/70 focus:bg-white transition-colors"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-shop"
                    className="block text-[13px] font-medium text-ink"
                  >
                    {t.shopCodeLabel}
                  </label>
                  <div className="relative">
                    <Store className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-shop"
                      type="text"
                      value={shopCode}
                      onChange={(e) => {
                        setShopCode(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder={t.shopCodePlaceholder}
                      className="w-full h-[48px] pl-9 pr-3 rounded-xl bg-canvas border border-hairline text-[15px] uppercase text-ink placeholder:normal-case placeholder:text-ink-soft/70 focus:bg-white transition-colors"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-door"
                    className="block text-[13px] font-medium text-ink"
                  >
                    {t.doorNoLabel}
                  </label>
                  <input
                    id="login-door"
                    type="text"
                    value={doorNo}
                    onChange={(e) => {
                      setDoorNo(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={t.doorNoPlaceholder}
                    className="w-full h-[48px] px-3.5 rounded-xl bg-canvas border border-hairline text-[15px] text-ink tabular-nums placeholder:text-ink-soft/70 focus:bg-white transition-colors"
                  />
                </div>
              </div>
            )}

            {error && (
              <p className="text-[13px] text-[#9A3412] bg-[#FEF2EE] rounded-xl px-3.5 py-2.5 leading-snug">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-[48px] rounded-xl bg-brand-700 hover:bg-brand-800 active:scale-[0.99] disabled:opacity-65 text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-all"
            >
              <span>{t.continueBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* One-tap demo households */}
        <section className="space-y-2.5">
          <h2 className="text-[13px] font-medium text-ink-soft px-1">
            {t.quickDemoTitle}
          </h2>
          <div className="bg-white rounded-3xl border border-hairline divide-y divide-hairline overflow-hidden">
            {demoCustomers.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onQuickDemoLogin(c.id)}
                className="w-full px-4 py-3.5 min-h-[58px] text-left flex items-center justify-between gap-3 hover:bg-canvas active:bg-brand-50 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-ink truncate">
                    {c.name}
                  </div>
                  <div className="text-[12px] text-ink-muted truncate tabular-nums">
                    {getPersonaLabel(c, t)} · {t.doorPrefix} {c.door_no}, {c.street}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-ink-soft shrink-0" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};
