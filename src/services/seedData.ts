import type { DailyDelivery, KarpiDatabase } from '../types';

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  return `${yy}-${mm}`;
}

function buildRecentDeliveries(
  shopId: string,
  customerId: string,
  todayISO: string,
  options: {
    hasMilk: boolean;
    milkQty: number;
    milkPrice: number;
    milkSlot: 'morning' | 'evening' | 'none';
    hasRegularCan: boolean;
    canPrice: number;
    canMode: 'regular' | 'alternate' | 'on_demand' | 'none';
    skippedDates?: string[];
    pausedDates?: string[];
    onDemandCanDates?: string[];
  }
): DailyDelivery[] {
  const records: DailyDelivery[] = [];
  const monthStart = `${todayISO.slice(0, 7)}-01`;
  const [ty, tm, td] = todayISO.split('-').map(Number);

  // Build from the start of the previous month's last few days or 1st of current month (at least 16 days back)
  const earliestFromToday = addDays(todayISO, -15);
  const startDate = earliestFromToday < monthStart ? earliestFromToday : monthStart;

  let cursor = startDate;
  let dayIndex = 0;

  while (cursor < todayISO) {
    const isPaused = options.pausedDates?.includes(cursor) ?? false;
    const isSkipped = options.skippedDates?.includes(cursor) ?? false;

    if (options.hasMilk && options.milkSlot !== 'none' && !isPaused) {
      records.push({
        id: `del_${customerId}_m_${cursor}`,
        shop_id: shopId,
        customer_id: customerId,
        delivery_date: cursor,
        slot: options.milkSlot,
        item_type: 'milk',
        quantity: options.milkQty,
        unit_price: options.milkPrice,
        status: isSkipped ? 'skipped' : 'delivered',
        empty_returned: 0,
      });
    }

    if (options.hasRegularCan && !isPaused) {
      const shouldDeliver =
        options.canMode === 'regular'
          ? dayIndex % 2 === 0
          : options.canMode === 'alternate'
            ? dayIndex % 3 === 0
            : false;

      if (shouldDeliver) {
        records.push({
          id: `del_${customerId}_w_${cursor}`,
          shop_id: shopId,
          customer_id: customerId,
          delivery_date: cursor,
          slot: 'morning',
          item_type: 'water_can',
          quantity: 1,
          unit_price: options.canPrice,
          status: 'delivered',
          empty_returned: 1,
        });
      }
    }

    if (options.onDemandCanDates?.includes(cursor)) {
      records.push({
        id: `del_${customerId}_od_${cursor}`,
        shop_id: shopId,
        customer_id: customerId,
        delivery_date: cursor,
        slot: 'on_demand',
        item_type: 'water_can',
        quantity: 1,
        unit_price: options.canPrice,
        status: 'delivered',
        empty_returned: 1,
      });
    }

    cursor = addDays(cursor, 1);
    dayIndex += 1;
  }

  // Ensure a clean previous-month sample exists for month switcher realism
  const prevMonthDate = toISODate(new Date(ty, tm - 2, Math.min(td, 24)));
  if (options.hasMilk && options.milkSlot !== 'none') {
    records.push({
      id: `del_${customerId}_prev_m1`,
      shop_id: shopId,
      customer_id: customerId,
      delivery_date: prevMonthDate,
      slot: options.milkSlot,
      item_type: 'milk',
      quantity: options.milkQty,
      unit_price: options.milkPrice,
      status: 'delivered',
      empty_returned: 0,
    });
  }
  if (options.canMode !== 'none') {
    records.push({
      id: `del_${customerId}_prev_w1`,
      shop_id: shopId,
      customer_id: customerId,
      delivery_date: prevMonthDate,
      slot: options.canMode === 'on_demand' ? 'on_demand' : 'morning',
      item_type: 'water_can',
      quantity: 1,
      unit_price: options.canPrice,
      status: 'delivered',
      empty_returned: 1,
    });
  }

  return records;
}

export function createSeedDatabase(todayISO: string = getTodayISO()): KarpiDatabase {
  const shopId = 'shop_sks_001';
  const currentMonth = getMonthKey(todayISO);
  const prevMonth = shiftMonth(currentMonth, -1);

  const rajeshPausedPast = [addDays(todayISO, -6), addDays(todayISO, -5)];
  const rajeshOnDemand = [addDays(todayISO, -3)];

  const meenakshiSkipped = [addDays(todayISO, -4)];

  const karthikOnDemand = [
    addDays(todayISO, -10),
    addDays(todayISO, -6),
    addDays(todayISO, -2),
  ];

  const deliveries: DailyDelivery[] = [
    // Rajesh Kumar: Milk + Water Can (2 Blue + 1 Orange = 1.5L = Rs 76/day)
    ...buildRecentDeliveries(shopId, 'cust_rajesh', todayISO, {
      hasMilk: true,
      milkQty: 1.5,
      milkPrice: 50.67,
      milkSlot: 'morning',
      hasRegularCan: true,
      canPrice: 40,
      canMode: 'regular',
      pausedDates: rajeshPausedPast,
      skippedDates: [addDays(todayISO, -9)],
      onDemandCanDates: rajeshOnDemand,
    }),
    // Meenakshi Sundaram: Milk Only (1 Green = 0.5L = Rs 26/day)
    ...buildRecentDeliveries(shopId, 'cust_meenakshi', todayISO, {
      hasMilk: true,
      milkQty: 0.5,
      milkPrice: 52,
      milkSlot: 'morning',
      hasRegularCan: false,
      canPrice: 0,
      canMode: 'none',
      skippedDates: meenakshiSkipped,
    }),
    // Karthik Vel: Water Can Only (On-Demand)
    ...buildRecentDeliveries(shopId, 'cust_karthik', todayISO, {
      hasMilk: false,
      milkQty: 0,
      milkPrice: 0,
      milkSlot: 'none',
      hasRegularCan: false,
      canPrice: 45,
      canMode: 'on_demand',
      onDemandCanDates: karthikOnDemand,
    }),
  ];

  return {
    shops: [
      {
        id: shopId,
        shop_name: 'Sathishkumar Stores',
        owner_name: 'Sathishkumar',
        phone: '+91 98401 44512',
        upi_id: 'sathishkumarstores@okicici',
        shop_code: 'SKS',
      },
    ],
    milk_products: [
      {
        id: 'mp_blue',
        shop_id: shopId,
        name: 'Aavin Blue',
        price_per_liter: 44,
        is_active: true,
      },
      {
        id: 'mp_orange',
        shop_id: shopId,
        name: 'Aavin Orange',
        price_per_liter: 64,
        is_active: true,
      },
      {
        id: 'mp_green',
        shop_id: shopId,
        name: 'Aavin Green',
        price_per_liter: 52,
        is_active: true,
      },
    ],
    customers: [
      {
        id: 'cust_rajesh',
        shop_id: shopId,
        name: 'Rajesh Kumar',
        door_no: '12A',
        street: 'Gandhi Street',
        phone: '9840212345',
        milk_qty: 1.5,
        milk_price: 50.67,
        milk_slot: 'morning',
        milk_freq: 'daily',
        milk_items: [
          {
            product_id: 'mp_blue',
            name: 'Aavin Blue',
            packet_size_ml: 500,
            packets: 2,
            qty_liters: 1,
            price_per_liter: 44,
            line_total: 44,
          },
          {
            product_id: 'mp_orange',
            name: 'Aavin Orange',
            packet_size_ml: 500,
            packets: 1,
            qty_liters: 0.5,
            price_per_liter: 64,
            line_total: 32,
          },
        ],
        can_qty: 1,
        can_price: 40,
        can_mode: 'regular',
        empty_cans_held: 2,
        opening_balance: 120,
        is_active: true,
      },
      {
        id: 'cust_meenakshi',
        shop_id: shopId,
        name: 'Meenakshi Sundaram',
        door_no: '7B',
        street: 'Bharathi Nagar',
        phone: '9840354321',
        milk_qty: 0.5,
        milk_price: 52,
        milk_slot: 'morning',
        milk_freq: 'daily',
        milk_items: [
          {
            product_id: 'mp_green',
            name: 'Aavin Green (500ml)',
            packet_size_ml: 500,
            packets: 1,
            qty_liters: 0.5,
            price_per_liter: 52,
            line_total: 26,
          },
        ],
        can_qty: 0,
        can_price: 0,
        can_mode: 'none',
        empty_cans_held: 0,
        opening_balance: 0,
        is_active: true,
      },
      {
        id: 'cust_karthik',
        shop_id: shopId,
        name: 'Karthik Vel',
        door_no: '24',
        street: 'Anna Salai East',
        phone: '9840499887',
        milk_qty: 0,
        milk_price: 0,
        milk_slot: 'none',
        milk_freq: 'none',
        milk_items: [],
        can_qty: 1,
        can_price: 45,
        can_mode: 'on_demand',
        empty_cans_held: 1,
        opening_balance: 45,
        is_active: true,
      },
    ],
    customer_pauses: [
      // Historical pause for Rajesh (shows in 14-day calendar)
      {
        id: 'pause_rajesh_past',
        shop_id: shopId,
        customer_id: 'cust_rajesh',
        start_date: addDays(todayISO, -6),
        end_date: addDays(todayISO, -5),
        applies_to: 'all',
        reason: 'Going to Native',
      },
      // Upcoming pause for Rajesh so alert banner is visible immediately
      {
        id: 'pause_rajesh_upcoming',
        shop_id: shopId,
        customer_id: 'cust_rajesh',
        start_date: addDays(todayISO, 2),
        end_date: addDays(todayISO, 4),
        applies_to: 'all',
        reason: 'Going to Native',
      },
      // Active pause today for Meenakshi (Milk Only persona)
      {
        id: 'pause_meenakshi_active',
        shop_id: shopId,
        customer_id: 'cust_meenakshi',
        start_date: todayISO,
        end_date: addDays(todayISO, 2),
        applies_to: 'milk',
        reason: 'Festival',
      },
    ],
    daily_deliveries: deliveries,
    grocery_addons: [
      {
        id: 'groc_r_1',
        shop_id: shopId,
        customer_id: 'cust_rajesh',
        entry_date: `${currentMonth}-08`,
        item_note: 'Idli Batter (1 kg)',
        amount: 55,
      },
      {
        id: 'groc_r_2',
        shop_id: shopId,
        customer_id: 'cust_rajesh',
        entry_date: `${currentMonth}-14`,
        item_note: 'Fresh Curd (500 ml)',
        amount: 35,
      },
      {
        id: 'groc_m_1',
        shop_id: shopId,
        customer_id: 'cust_meenakshi',
        entry_date: `${currentMonth}-11`,
        item_note: 'Cow Ghee (200 ml)',
        amount: 145,
      },
      {
        id: 'groc_k_1',
        shop_id: shopId,
        customer_id: 'cust_karthik',
        entry_date: `${currentMonth}-09`,
        item_note: 'Sugar (1 kg)',
        amount: 46,
      },
    ],
    payments: [
      {
        id: 'pay_r_prev',
        shop_id: shopId,
        customer_id: 'cust_rajesh',
        payment_date: `${prevMonth}-04`,
        amount: 1850,
        method: 'upi',
        billing_month: prevMonth,
      },
      {
        id: 'pay_r_part',
        shop_id: shopId,
        customer_id: 'cust_rajesh',
        payment_date: `${currentMonth}-05`,
        amount: 500,
        method: 'cash',
        billing_month: currentMonth,
      },
      {
        id: 'pay_m_prev',
        shop_id: shopId,
        customer_id: 'cust_meenakshi',
        payment_date: `${prevMonth}-03`,
        amount: 920,
        method: 'cash',
        billing_month: prevMonth,
      },
      {
        id: 'pay_k_prev',
        shop_id: shopId,
        customer_id: 'cust_karthik',
        payment_date: `${prevMonth}-06`,
        amount: 315,
        method: 'upi',
        billing_month: prevMonth,
      },
    ],
    on_demand_requests: [],
  };
}
