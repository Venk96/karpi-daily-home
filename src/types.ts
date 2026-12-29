export type Language = 'en' | 'ta';
export type TabId = 'home' | 'schedule' | 'bill';

export type MilkSlot = 'morning' | 'evening' | 'none';
export type MilkFreq = 'daily' | 'alternate' | 'none';
export type CanMode = 'regular' | 'alternate' | 'on_demand' | 'none';
export type PauseAppliesTo = 'all' | 'milk' | 'water_can';
export type DeliverySlot = 'morning' | 'evening' | 'on_demand';
export type ItemType = 'milk' | 'water_can';
export type DeliveryStatus = 'delivered' | 'skipped';
export type PaymentMethod = 'cash' | 'upi';

/** Supabase table: shops */
export interface Shop {
  id: string;
  shop_name: string;
  owner_name: string;
  phone: string;
  upi_id: string;
  shop_code?: string; // optional helper for local lookup screen
}

/** Supabase table: milk_products */
export interface MilkProduct {
  id: string;
  shop_id: string;
  name: string;
  price_per_liter: number;
  is_active: boolean;
}

/** Normalized item inside customers.milk_items / daily_deliveries.milk_items jsonb */
export interface MilkItem {
  product_id?: string;
  name: string;
  packet_size_ml?: number; // e.g. 500 or 1000
  packets: number; // packet count (e.g. 2)
  qty_liters: number; // total litres for this line (e.g. 1.0)
  price_per_liter: number;
  line_total: number; // e.g. 42
}

/** Supabase table: customers */
export interface Customer {
  id: string;
  shop_id: string;
  name: string;
  door_no: string;
  street: string;
  phone: string;
  milk_qty: number; // litres per delivery (e.g. 0.5, 1, 1.5)
  milk_price: number; // blended price per litre
  milk_slot: MilkSlot;
  milk_freq: MilkFreq;
  milk_items: MilkItem[];
  can_qty: number; // cans per regular delivery
  can_price: number; // price per 20L can
  can_mode: CanMode;
  empty_cans_held: number;
  opening_balance: number;
  is_active: boolean;
}

/** Supabase table: customer_pauses */
export interface CustomerPause {
  id: string;
  shop_id: string;
  customer_id: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  applies_to: PauseAppliesTo;
  reason: string;
}

/** Supabase table: daily_deliveries */
export interface DailyDelivery {
  id: string;
  shop_id: string;
  customer_id: string;
  delivery_date: string; // YYYY-MM-DD
  slot: DeliverySlot;
  item_type: ItemType;
  quantity: number;
  unit_price: number;
  status: DeliveryStatus;
  empty_returned: number;
  milk_items?: MilkItem[];
}

/** Supabase table: grocery_addons */
export interface GroceryAddon {
  id: string;
  shop_id: string;
  customer_id: string;
  entry_date: string; // YYYY-MM-DD
  item_note: string;
  amount: number;
}

/** Supabase table: payments */
export interface Payment {
  id: string;
  shop_id: string;
  customer_id: string;
  payment_date: string; // YYYY-MM-DD
  amount: number;
  method: PaymentMethod;
  billing_month: string; // YYYY-MM
}

/** Local-only pending on-demand water can request queued for vendor Run Sheet */
export interface OnDemandCanOrder {
  id: string;
  shop_id: string;
  customer_id: string;
  delivery_date: string; // YYYY-MM-DD
  quantity: number;
  requested_at: string; // ISO timestamp
}

export interface KarpiDatabase {
  shops: Shop[];
  milk_products: MilkProduct[];
  customers: Customer[];
  customer_pauses: CustomerPause[];
  daily_deliveries: DailyDelivery[];
  grocery_addons: GroceryAddon[];
  payments: Payment[];
  on_demand_requests: OnDemandCanOrder[];
}

export interface CustomerDashboardData {
  shop: Shop;
  customer: Customer;
  milk_products: MilkProduct[];
  pauses: CustomerPause[];
  deliveries: DailyDelivery[];
  grocery_addons: GroceryAddon[];
  payments: Payment[];
  on_demand_requests: OnDemandCanOrder[];
  source?: 'supabase' | 'demo';
}

export interface MonthlyBillSummary {
  billingMonth: string; // YYYY-MM
  milkDeliveriesCount: number;
  milkTotalLitres: number;
  milkUnitPrice: number;
  milkTotal: number;
  waterCansCount: number;
  waterUnitPrice: number;
  waterTotal: number;
  groceryAddons: GroceryAddon[];
  groceryTotal: number;
  openingBalance: number;
  grossTotal: number;
  paymentsThisMonth: Payment[];
  paidTotal: number;
  totalDue: number;
}
