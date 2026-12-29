import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, X } from 'lucide-react';
import type { Shop } from '../types';
import type { Translations } from '../i18n/translations';
import { formatINR } from '../services/supabaseService';

interface UpiModalProps {
  isOpen: boolean;
  shop: Shop;
  amount: number;
  upiLink: string;
  isDemo?: boolean;
  t: Translations;
  onClose: () => void;
  onCopyLink: () => void;
  onRecordDemoPayment: (amount: number) => void;
}

export const UpiModal: React.FC<UpiModalProps> = ({
  isOpen,
  shop,
  amount,
  upiLink,
  isDemo = true,
  t,
  onClose,
  onCopyLink,
  onRecordDemoPayment,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(upiLink);
    } catch {
      // ignore clipboard restrictions in sandbox
    }
    setCopied(true);
    onCopyLink();
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.upiModalTitle}
        onClick={(e) => e.stopPropagation()}
        className="sheet-enter w-full max-w-[430px] bg-white rounded-t-3xl sm:rounded-3xl px-5 pt-4 pb-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-[18px] font-bold text-ink">{t.upiModalTitle}</h2>
            <p className="text-[12px] text-ink-muted leading-snug">
              {t.upiModalSub}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-w-[40px] min-h-[40px] rounded-full bg-canvas hover:bg-[#e5ece8] flex items-center justify-center text-ink-muted shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-canvas rounded-2xl p-4 space-y-2.5 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-ink-muted">{t.amountLabel}</span>
            <span className="text-[20px] font-bold text-ink tabular-nums">
              {formatINR(amount)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-hairline">
            <span className="text-ink-muted">{t.upiIdLabel}</span>
            <span className="font-semibold text-ink tabular-nums truncate">
              {shop.upi_id}
            </span>
          </div>
          <div className="pt-2 border-t border-hairline space-y-1">
            <span className="text-[11px] font-medium text-ink-soft">
              {t.upiLinkLabel}
            </span>
            <p className="text-[11px] font-mono text-ink-muted break-all bg-white rounded-xl px-3 py-2 border border-hairline">
              {upiLink}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="h-[46px] rounded-xl bg-canvas hover:bg-[#e5ece8] border border-hairline text-ink text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            {copied ? (
              <Check className="w-4 h-4 text-brand-700" />
            ) : (
              <Copy className="w-4 h-4 text-ink-muted" />
            )}
            <span>{copied ? t.copied : t.copyLink}</span>
          </button>

          <a
            href={upiLink}
            className="h-[46px] rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>{t.openUpiApp}</span>
          </a>
        </div>

        {isDemo && (
          <button
            type="button"
            onClick={() => {
              onRecordDemoPayment(amount);
              onClose();
            }}
            className="w-full h-[46px] rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{t.recordDemoPayment}</span>
          </button>
        )}
      </div>
    </div>
  );
};
