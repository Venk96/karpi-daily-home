import React, { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import type {
  Customer,
  Language,
  MilkItem,
  MilkProduct,
} from '../types';
import type { Translations } from '../i18n/translations';
import { formatINR, formatShortDate } from '../services/supabaseService';

interface MilkRequestSheetProps {
  isOpen: boolean;
  customer: Customer;
  milkProducts: MilkProduct[];
  tomorrowDateISO: string;
  existingTomorrowItems?: MilkItem[];
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSave: (items: MilkItem[]) => void;
}

interface EditableRow {
  key: string;
  product_id?: string;
  name: string;
  packet_size_ml: number;
  price_per_liter: number;
  packet_price: number;
  packets: number;
}

export const MilkRequestSheet: React.FC<MilkRequestSheetProps> = ({
  isOpen,
  customer,
  milkProducts,
  tomorrowDateISO,
  existingTomorrowItems,
  lang,
  t,
  onClose,
  onSave,
}) => {
  const [rows, setRows] = useState<EditableRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    const sourceItems =
      existingTomorrowItems && existingTomorrowItems.length > 0
        ? existingTomorrowItems
        : customer.milk_items;

    const map = new Map<string, EditableRow>();

    // Seed rows with customer's current/tomorrow items first
    for (const item of sourceItems) {
      const sizeMl = item.packet_size_ml ?? 500;
      const packetPrice =
        item.packets > 0
          ? Number((item.line_total / item.packets).toFixed(2))
          : Number(((item.price_per_liter * sizeMl) / 1000).toFixed(2));
      const key = item.product_id || item.name.toLowerCase();
      map.set(key, {
        key,
        product_id: item.product_id,
        name: item.name,
        packet_size_ml: sizeMl,
        price_per_liter: item.price_per_liter,
        packet_price: packetPrice,
        packets: item.packets,
      });
    }

    // Merge all other active shop milk_products so customer can request another variant
    for (const mp of milkProducts) {
      if (!mp.is_active) continue;
      const key = mp.id || mp.name.toLowerCase();
      if (map.has(key) || map.has(mp.name.toLowerCase())) continue;

      const sizeMl = /1\s*(l|ltr|litre|liter)|1000\s*ml/i.test(mp.name)
        ? 1000
        : /250\s*ml/i.test(mp.name)
          ? 250
          : 500;
      const packetPrice = Number(((mp.price_per_liter * sizeMl) / 1000).toFixed(2));
      map.set(key, {
        key,
        product_id: mp.id,
        name: mp.name,
        packet_size_ml: sizeMl,
        price_per_liter: mp.price_per_liter,
        packet_price: packetPrice,
        packets: 0,
      });
    }

    // If neither milk_items nor milk_products exist, fall back to a generic milk row
    if (map.size === 0 && customer.milk_qty > 0) {
      const sizeMl = 500;
      const packets = Math.max(1, Math.round((customer.milk_qty * 1000) / sizeMl));
      const ppl = customer.milk_price || 60;
      map.set('default_milk', {
        key: 'default_milk',
        name: t.milkTitle,
        packet_size_ml: sizeMl,
        price_per_liter: ppl,
        packet_price: Number(((ppl * sizeMl) / 1000).toFixed(2)),
        packets,
      });
    }

    setRows(Array.from(map.values()));
  }, [isOpen, customer, milkProducts, existingTomorrowItems, t.milkTitle]);

  const regularTotal = useMemo(() => {
    if (customer.milk_items.length > 0) {
      return customer.milk_items.reduce((sum, i) => sum + i.line_total, 0);
    }
    return customer.milk_qty * customer.milk_price;
  }, [customer]);

  const newTotal = useMemo(
    () => rows.reduce((sum, r) => sum + r.packets * r.packet_price, 0),
    [rows]
  );

  const totalPackets = useMemo(
    () => rows.reduce((sum, r) => sum + r.packets, 0),
    [rows]
  );

  if (!isOpen) return null;

  const adjust = (key: string, delta: number) => {
    setError('');
    setRows((prev) =>
      prev.map((row) =>
        row.key === key
          ? { ...row, packets: Math.max(0, Math.min(20, row.packets + delta)) }
          : row
      )
    );
  };

  const handleSubmit = () => {
    const selected = rows.filter((r) => r.packets > 0);
    if (selected.length === 0) {
      setError(t.minOnePacketError);
      return;
    }

    const items: MilkItem[] = selected.map((r) => ({
      product_id: r.product_id,
      name: r.name,
      packet_size_ml: r.packet_size_ml,
      packets: r.packets,
      qty_liters: Number(((r.packets * r.packet_size_ml) / 1000).toFixed(2)),
      price_per_liter: r.price_per_liter,
      line_total: Number((r.packets * r.packet_price).toFixed(2)),
    }));

    onSave(items);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.tomorrowSheetTitle}
        onClick={(e) => e.stopPropagation()}
        className="sheet-enter w-full max-w-[430px] max-h-[85dvh] flex flex-col bg-white rounded-t-3xl px-5 pt-3 pb-6"
      >
        <div
          aria-hidden="true"
          className="w-10 h-1.5 rounded-full bg-[#d4dcd8] mx-auto shrink-0 mb-3"
        />

        <div className="flex items-start justify-between gap-2 pb-3 border-b border-hairline shrink-0">
          <div className="space-y-0.5">
            <h2 className="text-[18px] font-bold text-ink">
              {t.tomorrowSheetTitle}
            </h2>
            <p className="text-[12px] text-ink-muted leading-snug">
              {t.tomorrowSheetSub.replace(
                '{date}',
                formatShortDate(tomorrowDateISO, lang)
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.sheetClose}
            className="min-w-[40px] min-h-[40px] rounded-full bg-canvas hover:bg-[#e5ece8] flex items-center justify-center text-ink-muted shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto divide-y divide-hairline py-1 -mx-1 px-1">
          {rows.map((row) => (
            <div
              key={row.key}
              className="py-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-ink truncate">
                  {row.name}
                </p>
                <p className="text-[12px] text-ink-muted tabular-nums mt-0.5">
                  {formatINR(row.packet_price)} / {t.packetsShort} · {row.packet_size_ml}ml
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => adjust(row.key, -1)}
                  disabled={row.packets === 0}
                  aria-label={`Decrease ${row.name}`}
                  className="w-[40px] h-[40px] rounded-xl bg-canvas border border-hairline hover:bg-[#e8eeeb] disabled:opacity-35 flex items-center justify-center text-ink transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-7 text-center text-[15px] font-bold text-ink tabular-nums">
                  {row.packets}
                </span>
                <button
                  type="button"
                  onClick={() => adjust(row.key, 1)}
                  aria-label={`Increase ${row.name}`}
                  className="w-[40px] h-[40px] rounded-xl bg-brand-50 border border-brand-100 hover:bg-brand-100 flex items-center justify-center text-brand-800 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {error && (
          <p className="mt-2 text-[12px] text-[#9A3412] bg-[#FEF2EE] rounded-xl px-3.5 py-2 shrink-0">
            {error}
          </p>
        )}

        <div className="pt-3.5 mt-2 border-t border-hairline space-y-3 shrink-0">
          <div className="flex items-baseline justify-between text-[13px] tabular-nums">
            <span className="text-ink-muted">
              {t.regularTotalLabel}: {formatINR(regularTotal)}
            </span>
            <span className="text-[16px] font-bold text-ink">
              {t.tomorrowTotalLabel}: {formatINR(newTotal)}
              <span className="text-[12px] font-medium text-ink-soft ml-1">
                ({totalPackets} {t.packetsShort})
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="w-full h-[50px] rounded-xl bg-brand-700 hover:bg-brand-800 active:scale-[0.99] text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-all"
          >
            <Check className="w-[18px] h-[18px]" />
            <span>{t.saveTomorrowOrder}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
