import type {
  Customer,
  CustomerDashboardData,
  CustomerPause,
  DailyDelivery,
  GroceryAddon,
  KarpiDatabase,
  MilkItem,
  MilkProduct,
  MonthlyBillSummary,
  OnDemandCanOrder,
  PauseAppliesTo,
  Payment,
  PaymentMethod,
  Shop,
} from '../types';
import { addDays, createSeedDatabase, getTodayISO } from './seedData';
import { isSupabaseConfigured, supabase } from './supabaseClient';

export { isSupabaseConfigured };

const STORAGE_KEY = 'karpi_daily_customer_db_v2';
const SESSION_KEY = 'karpi_daily_active_session_v1';

const SHOP_COLS = 'id, shop_name, owner_name, phone, upi_id';
const CUSTOMER_COLS =
  'id, shop_id, name, door_no, street, phone, milk_qty, milk_price, milk_slot, milk_freq, milk_items, can_qty, can_price, can_mode, empty_cans_held, opening_balance, is_active';
const MILK_PRODUCT_COLS = 'id, shop_id, name, price_per_liter, is_active';
const PAUSE_COLS = 'id, shop_id, customer_id, start_date, end_date, applies_to, reason';
const DELIVERY_COLS =
  'id, shop_id, customer_id, delivery_date, slot, item_type, quantity, unit_price, status, empty_returned, milk_items';
const GROCERY_COLS = 'id, shop_id, customer_id, entry_date, item_note, amount';
const PAYMENT_COLS = 'id, shop_id, customer_id, payment_date, amount, method, billing_month';

export interface SavedSession {
  customerId: string;
  source: 'supabase' | 'demo';
  phoneLast10?: string;
}

function loadDatabase(): KarpiDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KarpiDatabase;
      if (parsed && Array.isArray(parsed.customers) && Array.isArray(parsed.shops)) {
        if (!Array.isArray(parsed.on_demand_requests)) parsed.on_demand_requests = [];
        if (!Array.isArray(parsed.milk_products)) parsed.milk_products = [];
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh seed data if localStorage is unavailable or corrupted.
  }
  const seed = createSeedDatabase(getTodayISO());
  saveDatabase(seed);
  return seed;
}

function saveDatabase(db: KarpiDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in preview environments.
  }
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

function normalizeShopMatch(shop: Shop, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  if (shop.id.toLowerCase() === q) return true;
  if (shop.shop_name.toLowerCase().includes(q)) return true;
  if ((shop.shop_code ?? '').toLowerCase() === q) return true;
  const initials = shop.shop_name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toLowerCase())
    .join('');
  return initials === q;
}

export function isDateInRange(dateISO: string, startISO: string, endISO: string): boolean {
  return dateISO >= startISO && dateISO <= endISO;
}

export function pauseAffectsItem(
  pause: CustomerPause,
  item: 'milk' | 'water_can'
): boolean {
  return pause.applies_to === 'all' || pause.applies_to === item;
}

function coerceMilkProduct(row: Record<string, unknown>): MilkProduct {
  return {
    id: String(row.id),
    shop_id: String(row.shop_id),
    name: String(row.name ?? 'Milk'),
    price_per_liter: Number(row.price_per_liter ?? 0),
    is_active: Boolean(row.is_active ?? true),
  };
}

/**
 * Flexibly normalizes Vendor App `milk_items` JSONB entries regardless of exact
 * key naming (`product_id`/`id`, `name`/`product_name`/`label`, `packets`/`count`/`qty`/`quantity`,
 * `packet_size_ml`/`size_ml`/`unit_qty`, `price_per_liter`/`unit_price`/`price`/`line_total`).
 */
export function normalizeMilkItems(
  raw: unknown,
  milkProducts: MilkProduct[]
): MilkItem[] {
  if (!raw) return [];
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      return [];
    }
  } else {
    return [];
  }

  const productMap = new Map(milkProducts.map((p) => [p.id, p]));

  return list
    .map((entry): MilkItem | null => {
      if (!entry || typeof entry !== 'object') return null;
      const obj = entry as Record<string, unknown>;

      const productId =
        obj.product_id != null
          ? String(obj.product_id)
          : obj.milk_product_id != null
            ? String(obj.milk_product_id)
            : obj.productId != null
              ? String(obj.productId)
              : undefined;

      const matchedProduct = productId ? productMap.get(productId) : undefined;

      const name = String(
        obj.name ??
          obj.product_name ??
          obj.productName ??
          obj.label ??
          obj.variant ??
          matchedProduct?.name ??
          'Milk'
      );

      // Parse packet size (Vendor App uses `packetSize` in litres, e.g. 0.5 or 1)
      let packetSizeMl: number | undefined;
      if (obj.packetSize != null) {
        const ps = Number(obj.packetSize);
        packetSizeMl = ps > 0 && ps <= 5 ? Math.round(ps * 1000) : ps;
      } else if (obj.packet_size_ml != null) packetSizeMl = Number(obj.packet_size_ml);
      else if (obj.size_ml != null) packetSizeMl = Number(obj.size_ml);
      else if (obj.ml != null) packetSizeMl = Number(obj.ml);
      else if (obj.packet_size != null) {
        const ps = Number(obj.packet_size);
        packetSizeMl = ps > 0 && ps <= 5 ? Math.round(ps * 1000) : ps;
      } else if (/1\s*(l|ltr|litre|liter)|1000\s*ml/i.test(name)) {
        packetSizeMl = 1000;
      } else if (/250\s*ml/i.test(name)) {
        packetSizeMl = 250;
      } else if (/500\s*ml/i.test(name)) {
        packetSizeMl = 500;
      }

      // Raw qty/count
      const explicitPackets =
        obj.packets ?? obj.packet_count ?? obj.count ?? obj.packetQty;
      const explicitLiters =
        obj.qty_liters ?? obj.liters ?? obj.litres ?? obj.qty_l;
      const genericQty = obj.qty ?? obj.quantity ?? 0;

      let packets = Number(explicitPackets ?? 0);
      let qtyLiters = Number(explicitLiters ?? 0);

      if (!packets && !qtyLiters && Number(genericQty) > 0) {
        const gq = Number(genericQty);
        // Heuristic: if packetSizeMl is set or integer count >= 1 with name hinting packet
        if (packetSizeMl && Number.isInteger(gq)) {
          packets = gq;
          qtyLiters = (gq * packetSizeMl) / 1000;
        } else if (Number.isInteger(gq) && gq >= 1 && /500|packet|pkt|blue|orange|green|full|toned/i.test(name)) {
          packets = gq;
          qtyLiters = gq * ((packetSizeMl ?? 500) / 1000);
        } else {
          qtyLiters = gq;
          packets = packetSizeMl ? Math.max(1, Math.round((gq * 1000) / packetSizeMl)) : Math.max(1, Math.round(gq / 0.5));
        }
      } else if (packets > 0 && !qtyLiters) {
        qtyLiters = packets * ((packetSizeMl ?? 500) / 1000);
      } else if (qtyLiters > 0 && !packets) {
        packets = packetSizeMl
          ? Math.max(1, Math.round((qtyLiters * 1000) / packetSizeMl))
          : Math.max(1, Math.round(qtyLiters / 0.5));
      }

      if (packets <= 0 && qtyLiters <= 0) return null;

      const pricePerLiter = Number(
        obj.price_per_liter ??
          obj.pricePerLiter ??
          obj.rate_per_liter ??
          obj.price ??
          matchedProduct?.price_per_liter ??
          0
      );

      let lineTotal = Number(obj.line_total ?? obj.total ?? obj.amount ?? 0);
      if (!lineTotal) {
        if (obj.unit_price != null) {
          const up = Number(obj.unit_price);
          // Compare unit_price against matchedProduct price_per_liter to detect packet price vs litre price
          if (matchedProduct && Math.abs(up - matchedProduct.price_per_liter) < 1) {
            lineTotal = qtyLiters * up;
          } else {
            lineTotal = packets * up;
          }
        } else if (obj.price_per_packet != null) {
          lineTotal = packets * Number(obj.price_per_packet);
        } else {
          lineTotal = qtyLiters * pricePerLiter;
        }
      }

      return {
        product_id: productId ?? matchedProduct?.id,
        name,
        packet_size_ml: packetSizeMl,
        packets,
        qty_liters: Number(qtyLiters.toFixed(2)),
        price_per_liter: pricePerLiter || (qtyLiters > 0 ? lineTotal / qtyLiters : 0),
        line_total: Number(lineTotal.toFixed(2)),
      };
    })
    .filter((item): item is MilkItem => item !== null);
}

function coerceCustomer(
  row: Record<string, unknown>,
  milkProducts: MilkProduct[]
): Customer {
  return {
    id: String(row.id),
    shop_id: String(row.shop_id),
    name: String(row.name ?? ''),
    door_no: String(row.door_no ?? ''),
    street: String(row.street ?? ''),
    phone: String(row.phone ?? ''),
    milk_qty: Number(row.milk_qty ?? 0),
    milk_price: Number(row.milk_price ?? 0),
    milk_slot: (row.milk_slot as Customer['milk_slot']) ?? 'none',
    milk_freq: (row.milk_freq as Customer['milk_freq']) ?? 'none',
    milk_items: normalizeMilkItems(row.milk_items, milkProducts),
    can_qty: Number(row.can_qty ?? 0),
    can_price: Number(row.can_price ?? 0),
    can_mode: (row.can_mode as Customer['can_mode']) ?? 'none',
    empty_cans_held: Number(row.empty_cans_held ?? 0),
    opening_balance: Number(row.opening_balance ?? 0),
    is_active: Boolean(row.is_active ?? true),
  };
}

function coerceShop(row: Record<string, unknown> | null, fallbackId: string): Shop {
  if (!row) {
    return {
      id: fallbackId,
      shop_name: 'Karpi Daily Home',
      owner_name: '',
      phone: '',
      upi_id: '',
    };
  }
  return {
    id: String(row.id),
    shop_name: String(row.shop_name ?? 'Karpi Daily Home'),
    owner_name: String(row.owner_name ?? ''),
    phone: String(row.phone ?? ''),
    upi_id: String(row.upi_id ?? ''),
  };
}

function coerceDelivery(
  row: Record<string, unknown>,
  milkProducts: MilkProduct[]
): DailyDelivery {
  const parsedItems = normalizeMilkItems(row.milk_items, milkProducts);
  return {
    id: String(row.id),
    shop_id: String(row.shop_id),
    customer_id: String(row.customer_id),
    delivery_date: String(row.delivery_date),
    slot: (row.slot as DailyDelivery['slot']) ?? 'morning',
    item_type: (row.item_type as DailyDelivery['item_type']) ?? 'milk',
    quantity: Number(row.quantity ?? 0),
    unit_price: Number(row.unit_price ?? 0),
    status: (row.status as DailyDelivery['status']) ?? 'delivered',
    empty_returned: Number(row.empty_returned ?? 0),
    milk_items: parsedItems.length > 0 ? parsedItems : undefined,
  };
}

function coerceGrocery(row: Record<string, unknown>): GroceryAddon {
  return {
    id: String(row.id),
    shop_id: String(row.shop_id),
    customer_id: String(row.customer_id),
    entry_date: String(row.entry_date),
    item_note: String(row.item_note ?? ''),
    amount: Number(row.amount ?? 0),
  };
}

function coercePayment(row: Record<string, unknown>): Payment {
  return {
    id: String(row.id),
    shop_id: String(row.shop_id),
    customer_id: String(row.customer_id),
    payment_date: String(row.payment_date),
    amount: Number(row.amount ?? 0),
    method: (row.method as PaymentMethod) ?? 'cash',
    billing_month: String(row.billing_month ?? ''),
  };
}

function coercePause(row: Record<string, unknown>): CustomerPause {
  return {
    id: String(row.id),
    shop_id: String(row.shop_id),
    customer_id: String(row.customer_id),
    start_date: String(row.start_date),
    end_date: String(row.end_date),
    applies_to: (row.applies_to as PauseAppliesTo) ?? 'all',
    reason: String(row.reason ?? ''),
  };
}

function isRpcMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST202' ||
    error.code === '42883' ||
    (error.message ?? '').includes('Could not find the function')
  );
}

function getDemoDashboard(customerId: string): CustomerDashboardData | null {
  const db = loadDatabase();
  const customer = db.customers.find((c) => c.id === customerId);
  if (!customer) return null;
  const shop = db.shops.find((s) => s.id === customer.shop_id);
  if (!shop) return null;

  return {
    shop,
    customer,
    milk_products: db.milk_products.filter(
      (mp) => mp.shop_id === customer.shop_id && mp.is_active
    ),
    pauses: db.customer_pauses
      .filter((p) => p.customer_id === customerId)
      .sort((a, b) => a.start_date.localeCompare(b.start_date)),
    deliveries: db.daily_deliveries
      .filter((d) => d.customer_id === customerId)
      .sort((a, b) => b.delivery_date.localeCompare(a.delivery_date)),
    grocery_addons: db.grocery_addons
      .filter((g) => g.customer_id === customerId)
      .sort((a, b) => b.entry_date.localeCompare(a.entry_date)),
    payments: db.payments
      .filter((p) => p.customer_id === customerId)
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date)),
    on_demand_requests: db.on_demand_requests
      .filter((r) => r.customer_id === customerId)
      .sort((a, b) => b.requested_at.localeCompare(a.requested_at)),
    source: 'demo',
  };
}

function getPhoneKey(customer: Customer): string {
  const saved = supabaseService.getSavedSession();
  return normalizePhone(customer.phone) || saved?.phoneLast10 || '';
}

function mapDashboardPayload(
  customerRow: Record<string, unknown>,
  shopRow: Record<string, unknown> | null,
  milkProductRows: Array<Record<string, unknown>>,
  pauseRows: Array<Record<string, unknown>>,
  deliveryRows: Array<Record<string, unknown>>,
  groceryRows: Array<Record<string, unknown>>,
  paymentRows: Array<Record<string, unknown>>
): CustomerDashboardData {
  const milk_products = milkProductRows.map(coerceMilkProduct);
  const customer = coerceCustomer(customerRow, milk_products);
  const deliveries = deliveryRows.map((r) => coerceDelivery(r, milk_products));
  const on_demand_requests: OnDemandCanOrder[] = deliveries
    .filter((d) => d.slot === 'on_demand' && d.item_type === 'water_can')
    .map((d) => ({
      id: d.id,
      shop_id: d.shop_id,
      customer_id: d.customer_id,
      delivery_date: d.delivery_date,
      quantity: d.quantity,
      requested_at: d.delivery_date,
    }));

  return {
    shop: coerceShop(shopRow, customer.shop_id),
    customer,
    milk_products,
    pauses: pauseRows.map(coercePause),
    deliveries,
    grocery_addons: groceryRows.map(coerceGrocery),
    payments: paymentRows.map(coercePayment),
    on_demand_requests,
    source: 'supabase',
  };
}

export const supabaseService = {
  getAllDemoCustomers(): Customer[] {
    return loadDatabase().customers;
  },

  getSavedSession(): SavedSession | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedSession;
      if (parsed?.customerId && (parsed.source === 'supabase' || parsed.source === 'demo')) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },

  setSavedSession(session: SavedSession | null): void {
    try {
      if (session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore
    }
  },

  async fetchLiveCustomers(): Promise<Customer[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('customers')
      .select(CUSTOMER_COLS)
      .eq('is_active', true)
      .limit(20);
    if (error || !data) return [];
    return data.map((row) => coerceCustomer(row as Record<string, unknown>, []));
  },

  async lookupCustomerByPhone(phoneInput: string): Promise<SavedSession | null> {
    const target = normalizePhone(phoneInput);
    if (target.length < 6) return null;

    if (supabase) {
      const rpcRes = await supabase.rpc('customer_lookup_by_phone', {
        p_phone: target,
      });

      if (!rpcRes.error && rpcRes.data) {
        const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
        if (row && typeof row === 'object' && 'id' in row) {
          return {
            customerId: String((row as Record<string, unknown>).id),
            source: 'supabase',
            phoneLast10: normalizePhone(String((row as Record<string, unknown>).phone ?? target)),
          };
        }
      } else if (isRpcMissing(rpcRes.error)) {
        const { data, error } = await supabase
          .from('customers')
          .select(CUSTOMER_COLS)
          .eq('is_active', true);

        if (!error && data) {
          const match = data.find((row) =>
            normalizePhone(String(row.phone ?? '')).endsWith(target)
          );
          if (match) {
            return {
              customerId: String(match.id),
              source: 'supabase',
              phoneLast10: normalizePhone(String(match.phone ?? target)),
            };
          }
        }
      }
    }

    const demoDb = loadDatabase();
    const demoMatch = demoDb.customers.find(
      (c) => c.is_active && normalizePhone(c.phone).endsWith(target)
    );
    return demoMatch ? { customerId: demoMatch.id, source: 'demo' } : null;
  },

  async lookupCustomerByShopAndDoor(
    shopQuery: string,
    doorNo: string
  ): Promise<SavedSession | null> {
    const door = doorNo.trim().toUpperCase();
    if (!shopQuery.trim() || !door) return null;

    if (supabase) {
      const rpcRes = await supabase.rpc('customer_lookup_by_shop_door', {
        p_shop_query: shopQuery.trim(),
        p_door_no: door,
      });

      if (!rpcRes.error && rpcRes.data) {
        const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
        if (row && typeof row === 'object' && 'id' in row) {
          return {
            customerId: String((row as Record<string, unknown>).id),
            source: 'supabase',
            phoneLast10: normalizePhone(String((row as Record<string, unknown>).phone ?? '')),
          };
        }
      } else if (isRpcMissing(rpcRes.error)) {
        const { data: shops, error: shopErr } = await supabase
          .from('shops')
          .select(SHOP_COLS);

        if (!shopErr && shops && shops.length > 0) {
          const matchedShop = shops.find((s) =>
            normalizeShopMatch(s as Shop, shopQuery)
          );
          if (matchedShop) {
            const { data: customers, error: custErr } = await supabase
              .from('customers')
              .select(CUSTOMER_COLS)
              .eq('shop_id', matchedShop.id)
              .eq('is_active', true);

            if (!custErr && customers) {
              const match = customers.find(
                (c) => String(c.door_no ?? '').trim().toUpperCase() === door
              );
              if (match) {
                return {
                  customerId: String(match.id),
                  source: 'supabase',
                  phoneLast10: normalizePhone(String(match.phone ?? '')),
                };
              }
            }
          }
        }
      }
    }

    const demoDb = loadDatabase();
    const demoShop = demoDb.shops.find((s) => normalizeShopMatch(s, shopQuery));
    if (!demoShop) return null;
    const demoMatch = demoDb.customers.find(
      (c) =>
        c.shop_id === demoShop.id &&
        c.is_active &&
        c.door_no.trim().toUpperCase() === door
    );
    return demoMatch ? { customerId: demoMatch.id, source: 'demo' } : null;
  },

  async getCustomerDashboardData(
    customerId: string,
    source: 'supabase' | 'demo'
  ): Promise<CustomerDashboardData | null> {
    if (source === 'demo' || !supabase) {
      return getDemoDashboard(customerId);
    }

    const saved = supabaseService.getSavedSession();
    const phoneLast10 = saved?.customerId === customerId ? saved.phoneLast10 ?? '' : '';

    const rpcRes = await supabase.rpc('customer_get_dashboard', {
      p_customer_id: customerId,
      p_phone_last10: phoneLast10,
    });

    if (!rpcRes.error && rpcRes.data && typeof rpcRes.data === 'object') {
      const payload = rpcRes.data as {
        customer?: Record<string, unknown> | null;
        shop?: Record<string, unknown> | null;
        milk_products?: Array<Record<string, unknown>>;
        pauses?: Array<Record<string, unknown>>;
        deliveries?: Array<Record<string, unknown>>;
        grocery_addons?: Array<Record<string, unknown>>;
        payments?: Array<Record<string, unknown>>;
      };
      if (payload.customer) {
        return mapDashboardPayload(
          payload.customer,
          payload.shop ?? null,
          payload.milk_products ?? [],
          payload.pauses ?? [],
          payload.deliveries ?? [],
          payload.grocery_addons ?? [],
          payload.payments ?? []
        );
      }
      return null;
    }

    if (!isRpcMissing(rpcRes.error)) {
      return null;
    }

    const { data: customerRow, error: customerErr } = await supabase
      .from('customers')
      .select(CUSTOMER_COLS)
      .eq('id', customerId)
      .maybeSingle();

    if (customerErr || !customerRow) {
      return null;
    }

    const shopId = String(customerRow.shop_id);

    const [shopRes, productsRes, pausesRes, deliveriesRes, groceriesRes, paymentsRes] =
      await Promise.all([
        supabase.from('shops').select(SHOP_COLS).eq('id', shopId).maybeSingle(),
        supabase.from('milk_products').select(MILK_PRODUCT_COLS).eq('shop_id', shopId).eq('is_active', true),
        supabase
          .from('customer_pauses')
          .select(PAUSE_COLS)
          .eq('customer_id', customerId)
          .order('start_date', { ascending: true }),
        supabase
          .from('daily_deliveries')
          .select(DELIVERY_COLS)
          .eq('customer_id', customerId)
          .order('delivery_date', { ascending: false }),
        supabase
          .from('grocery_addons')
          .select(GROCERY_COLS)
          .eq('customer_id', customerId)
          .order('entry_date', { ascending: false }),
        supabase
          .from('payments')
          .select(PAYMENT_COLS)
          .eq('customer_id', customerId)
          .order('payment_date', { ascending: false }),
      ]);

    return mapDashboardPayload(
      customerRow as Record<string, unknown>,
      (shopRes.data as Record<string, unknown> | null) ?? null,
      (productsRes.data ?? []) as Array<Record<string, unknown>>,
      (pausesRes.data ?? []) as Array<Record<string, unknown>>,
      (deliveriesRes.data ?? []) as Array<Record<string, unknown>>,
      (groceriesRes.data ?? []) as Array<Record<string, unknown>>,
      (paymentsRes.data ?? []) as Array<Record<string, unknown>>
    );
  },

  getDemoDashboardSync(customerId: string): CustomerDashboardData | null {
    return getDemoDashboard(customerId);
  },

  subscribeToCustomerChanges(
    customerId: string,
    onChange: () => void
  ): () => void {
    const client = supabase;
    if (!client) return () => {};

    const channel = client
      .channel(`karpi-customer-${customerId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'customer_pauses', filter: `customer_id=eq.${customerId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'daily_deliveries', filter: `customer_id=eq.${customerId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'grocery_addons', filter: `customer_id=eq.${customerId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payments', filter: `customer_id=eq.${customerId}` },
        onChange
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'customers', filter: `id=eq.${customerId}` },
        onChange
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  },

  /** Save edited/extra milk packets for tomorrow into `daily_deliveries`. */
  async saveTomorrowMilkOrder(
    data: CustomerDashboardData,
    targetDate: string,
    items: MilkItem[]
  ): Promise<{ ok: boolean; error?: string }> {
    const totalLiters = Number(
      items.reduce((sum, item) => sum + item.qty_liters, 0).toFixed(2)
    );
    const totalAmount = items.reduce((sum, item) => sum + item.line_total, 0);
    const blendedPrice =
      totalLiters > 0 ? Number((totalAmount / totalLiters).toFixed(2)) : 0;
    const slot = data.customer.milk_slot === 'evening' ? 'evening' : 'morning';

    // Exact JSON shape expected by the Karpi Daily Vendor App
    const serializedForDb = items.map((item) => ({
      packets: item.packets,
      productId: item.product_id ?? '',
      packetSize: Number(((item.packet_size_ml ?? 500) / 1000).toFixed(3)),
      productName: item.name,
      pricePerLiter: item.price_per_liter,
    }));

    if (data.source === 'supabase' && supabase) {
      const rpcRes = await supabase.rpc('customer_set_milk_override', {
        p_customer_id: data.customer.id,
        p_phone_last10: getPhoneKey(data.customer),
        p_delivery_date: targetDate,
        p_quantity: totalLiters,
        p_unit_price: blendedPrice,
        p_milk_items: serializedForDb,
      });

      if (!rpcRes.error) return { ok: true };
      if (!isRpcMissing(rpcRes.error)) {
        return { ok: false, error: rpcRes.error.message };
      }

      // Direct table fallback if RPC isn't installed yet
      await supabase
        .from('daily_deliveries')
        .delete()
        .eq('customer_id', data.customer.id)
        .eq('delivery_date', targetDate)
        .eq('item_type', 'milk');

      const { error } = await supabase.from('daily_deliveries').insert({
        shop_id: data.customer.shop_id,
        customer_id: data.customer.id,
        delivery_date: targetDate,
        slot,
        item_type: 'milk',
        quantity: totalLiters,
        unit_price: blendedPrice,
        status: 'delivered',
        empty_returned: 0,
        milk_items: serializedForDb,
      });

      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const db = loadDatabase();
    db.daily_deliveries = db.daily_deliveries.filter(
      (d) =>
        !(
          d.customer_id === data.customer.id &&
          d.delivery_date === targetDate &&
          d.item_type === 'milk'
        )
    );
    db.daily_deliveries.push({
      id: `del_milk_ov_${Date.now()}`,
      shop_id: data.customer.shop_id,
      customer_id: data.customer.id,
      delivery_date: targetDate,
      slot,
      item_type: 'milk',
      quantity: totalLiters,
      unit_price: blendedPrice,
      status: 'delivered',
      empty_returned: 0,
      milk_items: items.map((item) => ({
        product_id: item.product_id,
        name: item.name,
        packet_size_ml: item.packet_size_ml ?? 500,
        packets: item.packets,
        qty_liters: item.qty_liters,
        price_per_liter: item.price_per_liter,
        line_total: item.line_total,
      })),
    });
    saveDatabase(db);
    return { ok: true };
  },

  async requestWaterCan(
    data: CustomerDashboardData,
    quantity = 1
  ): Promise<{ ok: boolean; error?: string }> {
    const todayISO = getTodayISO();

    if (data.source === 'supabase' && supabase) {
      const rpcRes = await supabase.rpc('customer_request_water_can', {
        p_customer_id: data.customer.id,
        p_phone_last10: getPhoneKey(data.customer),
        p_qty: quantity,
      });

      if (!rpcRes.error) return { ok: true };
      if (!isRpcMissing(rpcRes.error)) {
        return { ok: false, error: rpcRes.error.message };
      }

      const { error } = await supabase.from('daily_deliveries').insert({
        shop_id: data.customer.shop_id,
        customer_id: data.customer.id,
        delivery_date: todayISO,
        slot: 'on_demand',
        item_type: 'water_can',
        quantity,
        unit_price: data.customer.can_price || 40,
        status: 'delivered',
        empty_returned: 0,
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const db = loadDatabase();
    db.on_demand_requests.push({
      id: `od_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      shop_id: data.customer.shop_id,
      customer_id: data.customer.id,
      delivery_date: todayISO,
      quantity,
      requested_at: new Date().toISOString(),
    });
    db.daily_deliveries.push({
      id: `del_od_${Date.now()}`,
      shop_id: data.customer.shop_id,
      customer_id: data.customer.id,
      delivery_date: todayISO,
      slot: 'on_demand',
      item_type: 'water_can',
      quantity,
      unit_price: data.customer.can_price || 40,
      status: 'delivered',
      empty_returned: 0,
    });
    saveDatabase(db);
    return { ok: true };
  },

  async createPause(
    data: CustomerDashboardData,
    input: {
      startDate: string;
      endDate: string;
      appliesTo: PauseAppliesTo;
      reason: string;
    }
  ): Promise<{ ok: boolean; error?: string }> {
    if (data.source === 'supabase' && supabase) {
      const rpcRes = await supabase.rpc('customer_create_pause', {
        p_customer_id: data.customer.id,
        p_phone_last10: getPhoneKey(data.customer),
        p_start_date: input.startDate,
        p_end_date: input.endDate,
        p_applies_to: input.appliesTo,
        p_reason: input.reason.trim() || null,
      });

      if (!rpcRes.error) return { ok: true };
      if (!isRpcMissing(rpcRes.error)) {
        return { ok: false, error: rpcRes.error.message };
      }

      const { error } = await supabase.from('customer_pauses').insert({
        shop_id: data.customer.shop_id,
        customer_id: data.customer.id,
        start_date: input.startDate,
        end_date: input.endDate,
        applies_to: input.appliesTo,
        reason: input.reason.trim() || null,
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const db = loadDatabase();
    db.customer_pauses.push({
      id: `pause_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      shop_id: data.customer.shop_id,
      customer_id: data.customer.id,
      start_date: input.startDate,
      end_date: input.endDate,
      applies_to: input.appliesTo,
      reason: input.reason.trim(),
    });
    saveDatabase(db);
    return { ok: true };
  },

  async deletePause(
    data: CustomerDashboardData,
    pauseId: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (data.source === 'supabase' && supabase) {
      const rpcRes = await supabase.rpc('customer_delete_pause', {
        p_customer_id: data.customer.id,
        p_phone_last10: getPhoneKey(data.customer),
        p_pause_id: pauseId,
      });

      if (!rpcRes.error) return { ok: true };
      if (!isRpcMissing(rpcRes.error)) {
        return { ok: false, error: rpcRes.error.message };
      }

      const { error } = await supabase
        .from('customer_pauses')
        .delete()
        .eq('id', pauseId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const db = loadDatabase();
    db.customer_pauses = db.customer_pauses.filter((p) => p.id !== pauseId);
    saveDatabase(db);
    return { ok: true };
  },

  async resumeItemToday(
    data: CustomerDashboardData,
    item: 'milk' | 'water_can'
  ): Promise<{ ok: boolean; error?: string }> {
    const todayISO = getTodayISO();
    const otherItem: 'milk' | 'water_can' = item === 'milk' ? 'water_can' : 'milk';
    const hasOther =
      otherItem === 'milk'
        ? data.customer.milk_slot !== 'none'
        : data.customer.can_mode !== 'none';

    const affected = data.pauses.filter(
      (p) =>
        isDateInRange(todayISO, p.start_date, p.end_date) &&
        pauseAffectsItem(p, item)
    );

    if (data.source === 'supabase' && supabase) {
      const rpcRes = await supabase.rpc('customer_resume_today', {
        p_customer_id: data.customer.id,
        p_phone_last10: getPhoneKey(data.customer),
        p_item: item,
      });

      if (!rpcRes.error) return { ok: true };
      if (!isRpcMissing(rpcRes.error)) {
        return { ok: false, error: rpcRes.error.message };
      }

      for (const p of affected) {
        const { error: delErr } = await supabase
          .from('customer_pauses')
          .delete()
          .eq('id', p.id);
        if (delErr) return { ok: false, error: delErr.message };

        if (p.applies_to === 'all' && hasOther) {
          const { error: insOther } = await supabase
            .from('customer_pauses')
            .insert({
              shop_id: p.shop_id,
              customer_id: p.customer_id,
              start_date: todayISO,
              end_date: todayISO,
              applies_to: otherItem,
              reason: p.reason || null,
            });
          if (insOther) return { ok: false, error: insOther.message };
        }

        if (p.end_date > todayISO) {
          const { error: insRem } = await supabase
            .from('customer_pauses')
            .insert({
              shop_id: p.shop_id,
              customer_id: p.customer_id,
              start_date: addDays(todayISO, 1),
              end_date: p.end_date,
              applies_to: p.applies_to,
              reason: p.reason || null,
            });
          if (insRem) return { ok: false, error: insRem.message };
        }
      }
      return { ok: true };
    }

    const db = loadDatabase();
    const nextPauses: CustomerPause[] = [];
    for (const p of db.customer_pauses) {
      const isAffected = affected.some((a) => a.id === p.id);
      if (!isAffected) {
        nextPauses.push(p);
        continue;
      }
      if (p.applies_to === 'all' && hasOther) {
        nextPauses.push({
          ...p,
          id: `${p.id}_${otherItem}`,
          applies_to: otherItem,
          start_date: todayISO,
          end_date: todayISO,
        });
      }
      if (p.end_date > todayISO) {
        nextPauses.push({
          ...p,
          id: `${p.id}_rem`,
          start_date: addDays(todayISO, 1),
        });
      }
    }
    db.customer_pauses = nextPauses;
    saveDatabase(db);
    return { ok: true };
  },

  async recordPayment(
    data: CustomerDashboardData,
    input: {
      amount: number;
      method: PaymentMethod;
      billingMonth: string;
    }
  ): Promise<{ ok: boolean; error?: string }> {
    const todayISO = getTodayISO();
    const amount = Math.round(input.amount);

    if (data.source === 'supabase') {
      return {
        ok: false,
        error: 'Payments are recorded by your shop owner after confirmation.',
      };
    }

    const db = loadDatabase();
    db.payments.push({
      id: `pay_${Date.now()}`,
      shop_id: data.customer.shop_id,
      customer_id: data.customer.id,
      payment_date: todayISO,
      amount,
      method: input.method,
      billing_month: input.billingMonth,
    });
    saveDatabase(db);
    return { ok: true };
  },

  computeMonthlyBill(
    data: CustomerDashboardData,
    billingMonth: string
  ): MonthlyBillSummary {
    const todayISO = getTodayISO();
    // Exclude future-dated tomorrow milk overrides from current month billed total
    const monthDeliveries = data.deliveries.filter(
      (d) =>
        d.delivery_date.startsWith(billingMonth) &&
        d.delivery_date <= todayISO &&
        d.status === 'delivered'
    );

    const milkRows = monthDeliveries.filter((d) => d.item_type === 'milk');
    const milkDeliveriesCount = milkRows.length;
    const milkTotalLitres = milkRows.reduce((sum, d) => sum + d.quantity, 0);
    const milkTotal = milkRows.reduce((sum, d) => {
      if (d.milk_items && d.milk_items.length > 0) {
        return sum + d.milk_items.reduce((s, mi) => s + mi.line_total, 0);
      }
      return sum + d.quantity * d.unit_price;
    }, 0);

    const waterRows = monthDeliveries.filter((d) => d.item_type === 'water_can');
    const waterCansCount = waterRows.reduce((sum, d) => sum + d.quantity, 0);
    const waterTotal = waterRows.reduce(
      (sum, d) => sum + d.quantity * d.unit_price,
      0
    );

    const groceryAddons = data.grocery_addons.filter((g) =>
      g.entry_date.startsWith(billingMonth)
    );
    const groceryTotal = groceryAddons.reduce((sum, g) => sum + g.amount, 0);

    const currentMonth = todayISO.slice(0, 7);
    const openingBalance =
      billingMonth === currentMonth ? data.customer.opening_balance : 0;

    const grossTotal = Math.round(
      milkTotal + waterTotal + groceryTotal + openingBalance
    );

    const paymentsThisMonth = data.payments.filter(
      (p) => p.billing_month === billingMonth
    );
    const paidTotal = paymentsThisMonth.reduce((sum, p) => sum + p.amount, 0);
    const totalDue = Math.max(0, grossTotal - paidTotal);

    return {
      billingMonth,
      milkDeliveriesCount,
      milkTotalLitres,
      milkUnitPrice: data.customer.milk_price,
      milkTotal: Math.round(milkTotal),
      waterCansCount,
      waterUnitPrice: data.customer.can_price,
      waterTotal: Math.round(waterTotal),
      groceryAddons,
      groceryTotal: Math.round(groceryTotal),
      openingBalance: Math.round(openingBalance),
      grossTotal,
      paymentsThisMonth,
      paidTotal: Math.round(paidTotal),
      totalDue: Math.round(totalDue),
    };
  },

  resetDemoData(): void {
    const seed = createSeedDatabase(getTodayISO());
    saveDatabase(seed);
  },
};

export function formatShortDate(isoDate: string, lang: 'en' | 'ta'): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const locale = lang === 'ta' ? 'ta-IN' : 'en-IN';
  return dt.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

export function formatDayName(isoDate: string, lang: 'en' | 'ta'): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const locale = lang === 'ta' ? 'ta-IN' : 'en-IN';
  return dt.toLocaleDateString(locale, { weekday: 'short' });
}

export function formatMonthLabel(monthKey: string, lang: 'en' | 'ta'): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  const locale = lang === 'ta' ? 'ta-IN' : 'en-IN';
  return dt.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
