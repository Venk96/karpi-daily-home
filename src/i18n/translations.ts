import type { Language } from '../types';

export interface Translations {
  // Brand & Topbar
  brandName: string;
  customerPortal: string;
  switchPersona: string;
  signOut: string;
  demoMode: string;
  offlineBanner: string;
  installApp: string;
  installOnIOS: string;
  iosGuideTitle: string;
  iosGuideStep1: string;
  iosGuideStep2: string;
  close: string;

  // Navigation
  tabHome: string;
  tabSchedule: string;
  tabBill: string;

  // Login
  loginHeading: string;
  loginSubheading: string;
  lookupByPhone: string;
  lookupByDoor: string;
  mobileLabel: string;
  mobilePlaceholder: string;
  shopCodeLabel: string;
  shopCodePlaceholder: string;
  doorNoLabel: string;
  doorNoPlaceholder: string;
  continueBtn: string;
  quickDemoTitle: string;
  loginNotFoundPhone: string;
  loginNotFoundDoor: string;
  personaMilkWater: string;
  personaMilkOnly: string;
  personaWaterOnly: string;

  // Shop card
  enrolledShop: string;
  doorPrefix: string;
  callShop: string;
  helloPrefix: string;

  // Alerts
  pausedBannerTitle: string;
  pausedUpcomingTitle: string;
  cancelPauseResume: string;
  cancelPauseShort: string;
  appliesAll: string;
  appliesMilk: string;
  appliesWater: string;

  // Subscriptions
  mySubscriptions: string;
  milkTitle: string;
  waterCanTitle: string;
  daily: string;
  alternateDays: string;
  morning: string;
  evening: string;
  regular: string;
  onDemand: string;
  deliveringToday: string;
  deliveredToday: string;
  skippedToday: string;
  pausedStatus: string;
  onDemandReady: string;
  requestedToday: string;
  notScheduledToday: string;
  pauseMilk: string;
  resumeMilk: string;
  pauseWaterCan: string;
  resumeWaterCan: string;
  requestWaterCan: string;
  requestAnotherCan: string;
  holdingEmptyCans: string;
  holdingEmptyCanSingular: string;
  noEmptyCans: string;
  perLitre: string;
  perCan: string;
  canCountLabel: string;
  todayOrderQueued: string;

  // Schedule tab
  scheduleTitle: string;
  pauseFormTitle: string;
  pauseFormSub: string;
  whatToPause: string;
  milkOnlyOption: string;
  waterOnlyOption: string;
  bothOption: string;
  durationLabel: string;
  tomorrowOnly: string;
  next2Days: string;
  next3Days: string;
  customDates: string;
  startDate: string;
  endDate: string;
  reasonOptional: string;
  reasonNative: string;
  reasonStock: string;
  reasonFestival: string;
  reasonOther: string;
  confirmPause: string;
  upcomingPauses: string;
  noUpcomingPauses: string;
  recentDeliveries: string;
  last14Days: string;
  legendDelivered: string;
  legendPaused: string;
  legendSkipped: string;
  legendOnDemand: string;
  tapDateHint: string;
  emptyReturned: string;
  noDeliveryRecord: string;
  dateValidationError: string;
  cancelAction: string;

  // Bill tab
  billTitle: string;
  monthlySummary: string;
  milkTotalLabel: string;
  waterTotalLabel: string;
  groceryAddonsLabel: string;
  noGroceryAddons: string;
  openingBalanceLabel: string;
  paymentsAppliedLabel: string;
  totalAmountDue: string;
  allPaidLabel: string;
  payViaUpi: string;
  upiModalTitle: string;
  upiModalSub: string;
  upiIdLabel: string;
  amountLabel: string;
  upiLinkLabel: string;
  copyLink: string;
  copied: string;
  openUpiApp: string;
  recordDemoPayment: string;
  paymentHistory: string;
  noPayments: string;
  methodCash: string;
  methodUpi: string;
  daysWord: string;
  cansWord: string;
  litresShort: string;
  prevMonth: string;
  nextMonth: string;

  // Toasts
  toastCanRequested: string;
  toastPauseAdded: string;
  toastPauseCancelled: string;
  toastResumed: string;
  toastPaymentRecorded: string;
  toastLinkCopied: string;
  toastPersonaSwitched: string;

  // Quick Pause Sheet
  quickPauseMilkTitle: string;
  quickPauseWaterTitle: string;
  sheetClose: string;

  // Milk packets & tomorrow edit
  perDay: string;
  todayPacketsTitle: string;
  editTomorrowMilk: string;
  tomorrowSheetTitle: string;
  tomorrowSheetSub: string;
  tomorrowUpdatedNote: string;
  saveTomorrowOrder: string;
  packetsShort: string;
  regularTotalLabel: string;
  tomorrowTotalLabel: string;
  minOnePacketError: string;
  toastMilkUpdated: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brandName: 'Karpi Daily Home',
    customerPortal: 'Customer Portal',
    switchPersona: 'Demo View',
    signOut: 'Log Out',
    demoMode: 'Demo',
    offlineBanner: 'You are offline. Showing saved data.',
    installApp: 'Install App',
    installOnIOS: 'Add to Home',
    iosGuideTitle: 'Add Karpi Daily Home to Home Screen',
    iosGuideStep1: 'Tap the Share button in Safari.',
    iosGuideStep2: 'Scroll down and tap "Add to Home Screen".',
    close: 'Close',

    tabHome: 'Home',
    tabSchedule: 'Schedule',
    tabBill: 'Bill',

    loginHeading: 'Check your daily delivery',
    loginSubheading: 'Pause milk when traveling, request a water can, or view your monthly bill.',
    lookupByPhone: 'Mobile Number',
    lookupByDoor: 'Shop & Door No.',
    mobileLabel: 'Registered mobile number',
    mobilePlaceholder: 'e.g. 9840212345',
    shopCodeLabel: 'Shop code',
    shopCodePlaceholder: 'e.g. SKS',
    doorNoLabel: 'Door number',
    doorNoPlaceholder: 'e.g. 12A',
    continueBtn: 'Continue',
    quickDemoTitle: 'Or try a demo household',
    loginNotFoundPhone: 'No household found with this mobile number. Try a demo household below.',
    loginNotFoundDoor: 'Shop code or door number not found. Try SKS with 12A, 7B, or 24.',
    personaMilkWater: 'Milk + Water Can',
    personaMilkOnly: 'Milk Only',
    personaWaterOnly: 'Water Can Only',

    enrolledShop: 'Your Shop',
    doorPrefix: 'Door',
    callShop: 'Call Shop',
    helloPrefix: 'Hello',

    pausedBannerTitle: 'Delivery paused today',
    pausedUpcomingTitle: 'Upcoming pause scheduled',
    cancelPauseResume: 'Cancel Pause / Resume Now',
    cancelPauseShort: 'Cancel Pause',
    appliesAll: 'Milk & Water Can',
    appliesMilk: 'Milk only',
    appliesWater: 'Water Can only',

    mySubscriptions: 'Active subscriptions',
    milkTitle: 'Fresh Milk',
    waterCanTitle: '20L Water Can',
    daily: 'Daily',
    alternateDays: 'Alternate days',
    morning: 'Morning',
    evening: 'Evening',
    regular: 'Regular',
    onDemand: 'On-Demand',
    deliveringToday: 'Delivering Today',
    deliveredToday: 'Delivered Today',
    skippedToday: 'Not Delivered Today',
    pausedStatus: 'Paused',
    onDemandReady: 'Available on request',
    requestedToday: 'Ordered for Today',
    notScheduledToday: 'Rest day (next tomorrow)',
    pauseMilk: 'Pause Milk',
    resumeMilk: 'Resume Milk',
    pauseWaterCan: 'Pause Water Can',
    resumeWaterCan: 'Resume Water Can',
    requestWaterCan: 'Request Water Can',
    requestAnotherCan: 'Order Another Can',
    holdingEmptyCans: 'Holding {n} Empty Cans',
    holdingEmptyCanSingular: 'Holding 1 Empty Can',
    noEmptyCans: 'No empty cans at home',
    perLitre: '/L',
    perCan: '/can',
    canCountLabel: 'can',
    todayOrderQueued: 'Added to shop Run Sheet for today',

    scheduleTitle: 'Pause & Schedule',
    pauseFormTitle: 'Pause deliveries',
    pauseFormSub: 'Going out of town? Let the shop know in one tap.',
    whatToPause: 'What to pause',
    milkOnlyOption: 'Milk Only',
    waterOnlyOption: 'Water Can Only',
    bothOption: 'Both',
    durationLabel: 'How long',
    tomorrowOnly: 'Tomorrow Only',
    next2Days: 'Next 2 Days',
    next3Days: 'Next 3 Days',
    customDates: 'Custom Dates',
    startDate: 'Start Date',
    endDate: 'End Date',
    reasonOptional: 'Reason (optional)',
    reasonNative: 'Going to Native',
    reasonStock: 'Stock Available',
    reasonFestival: 'Festival',
    reasonOther: 'Out of town',
    confirmPause: 'Confirm Pause',
    upcomingPauses: 'Scheduled pauses',
    noUpcomingPauses: 'No upcoming pauses scheduled. Deliveries will run as usual.',
    recentDeliveries: 'Recent deliveries',
    last14Days: 'Last 14 days',
    legendDelivered: 'Delivered',
    legendPaused: 'Paused',
    legendSkipped: 'Skipped',
    legendOnDemand: 'On-Demand',
    tapDateHint: 'Tap a day to see details.',
    emptyReturned: 'empty returned',
    noDeliveryRecord: 'No delivery recorded',
    dateValidationError: 'End date must be on or after the start date.',
    cancelAction: 'Cancel',

    billTitle: 'Monthly Bill',
    monthlySummary: 'Itemized summary',
    milkTotalLabel: 'Milk',
    waterTotalLabel: 'Water Cans',
    groceryAddonsLabel: 'Grocery add-ons',
    noGroceryAddons: 'No grocery add-ons this month',
    openingBalanceLabel: 'Previous pending balance',
    paymentsAppliedLabel: 'Payments received',
    totalAmountDue: 'Total Amount Due',
    allPaidLabel: 'All settled for this month',
    payViaUpi: 'Pay via UPI',
    upiModalTitle: 'Pay via GPay / PhonePe / UPI',
    upiModalSub: 'Demo preview of the payment link generated for your shop.',
    upiIdLabel: 'Shop UPI ID',
    amountLabel: 'Amount',
    upiLinkLabel: 'UPI Deep Link',
    copyLink: 'Copy Link',
    copied: 'Copied',
    openUpiApp: 'Open UPI App',
    recordDemoPayment: 'Mark Paid (Demo)',
    paymentHistory: 'Payment history',
    noPayments: 'No payments recorded yet.',
    methodCash: 'Cash',
    methodUpi: 'UPI',
    daysWord: 'days',
    cansWord: 'cans',
    litresShort: 'L',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',

    toastCanRequested: 'Water can requested for today. Added to {shop} Run Sheet.',
    toastPauseAdded: 'Pause saved ({range}). Shop Run Sheet updated.',
    toastPauseCancelled: 'Pause cancelled. Deliveries restored.',
    toastResumed: 'Delivery resumed for today.',
    toastPaymentRecorded: 'Payment of ₹{amount} recorded.',
    toastLinkCopied: 'UPI link copied.',
    toastPersonaSwitched: 'Viewing {name} ({label})',

    quickPauseMilkTitle: 'Pause Milk',
    quickPauseWaterTitle: 'Pause Water Can',
    sheetClose: 'Close',

    perDay: '/day',
    todayPacketsTitle: "Today's packets",
    editTomorrowMilk: 'Edit / Extra for Tomorrow',
    tomorrowSheetTitle: "Tomorrow's Milk Order",
    tomorrowSheetSub: 'Adjust packet counts for {date}. Your regular subscription stays the same.',
    tomorrowUpdatedNote: 'Tomorrow updated ({date}): {summary}',
    saveTomorrowOrder: "Save Tomorrow's Order",
    packetsShort: 'pkt',
    regularTotalLabel: 'Regular',
    tomorrowTotalLabel: 'Tomorrow',
    minOnePacketError: 'Add at least 1 packet, or use Pause Milk instead.',
    toastMilkUpdated: "Tomorrow's milk order updated ({total}).",
  },
  ta: {
    brandName: 'கற்பி டெய்லி ஹோம்',
    customerPortal: 'வாடிக்கையாளர் பக்கம்',
    switchPersona: 'மாதிரி',
    signOut: 'வெளியேறு',
    demoMode: 'மாதிரி',
    offlineBanner: 'இணையம் இல்லை. சேமித்த விவரங்கள் காட்டப்படுகின்றன.',
    installApp: 'செயலி நிறுவு',
    installOnIOS: 'முகப்பில் சேர்',
    iosGuideTitle: 'கற்பி டெய்லி ஹோமை முகப்பில் சேர்க்க',
    iosGuideStep1: 'Safari-ல் Share பட்டனை அழுத்தவும்.',
    iosGuideStep2: 'கீழே சென்று "Add to Home Screen" அழுத்தவும்.',
    close: 'மூடு',

    tabHome: 'முகப்பு',
    tabSchedule: 'அட்டவணை',
    tabBill: 'பில்',

    loginHeading: 'உங்கள் தினசரி டெலிவரி',
    loginSubheading: 'ஊருக்குப் போகும்போது நிறுத்தவும், தண்ணீர் கேன் கேட்கவும், மாத பில் பார்க்கவும்.',
    lookupByPhone: 'மொபைல் எண்',
    lookupByDoor: 'கடை & வீட்டு எண்',
    mobileLabel: 'பதிவு செய்த மொபைல் எண்',
    mobilePlaceholder: 'எ.கா. 9840212345',
    shopCodeLabel: 'கடை குறியீடு',
    shopCodePlaceholder: 'எ.கா. SKS',
    doorNoLabel: 'வீட்டு எண்',
    doorNoPlaceholder: 'எ.கா. 12A',
    continueBtn: 'தொடரவும்',
    quickDemoTitle: 'அல்லது மாதிரி வீட்டைத் தேர்ந்தெடுக்கவும்',
    loginNotFoundPhone: 'இந்த மொபைல் எண்ணில் கணக்கு இல்லை. கீழே உள்ள மாதிரியை முயற்சிக்கவும்.',
    loginNotFoundDoor: 'கடை குறியீடு அல்லது வீட்டு எண் கிடைக்கவில்லை. SKS உடன் 12A, 7B, அல்லது 24 முயற்சிக்கவும்.',
    personaMilkWater: 'பால் + தண்ணீர் கேன்',
    personaMilkOnly: 'பால் மட்டும்',
    personaWaterOnly: 'தண்ணீர் கேன் மட்டும்',

    enrolledShop: 'உங்கள் கடை',
    doorPrefix: 'வீடு',
    callShop: 'கடையை அழைக்க',
    helloPrefix: 'வணக்கம்',

    pausedBannerTitle: 'இன்று டெலிவரி நிறுத்தப்பட்டுள்ளது',
    pausedUpcomingTitle: 'வரவிருக்கும் விடுமுறை பதிவு',
    cancelPauseResume: 'நிறுத்தத்தை ரத்து செய் / தொடங்கு',
    cancelPauseShort: 'ரத்து செய்',
    appliesAll: 'பால் & தண்ணீர் கேன்',
    appliesMilk: 'பால் மட்டும்',
    appliesWater: 'தண்ணீர் கேன் மட்டும்',

    mySubscriptions: 'உங்கள் சேவைகள்',
    milkTitle: 'பால்',
    waterCanTitle: '20L தண்ணீர் கேன்',
    daily: 'தினமும்',
    alternateDays: 'ஒரு நாள் விட்டு',
    morning: 'காலை',
    evening: 'மாலை',
    regular: 'வழக்கம்',
    onDemand: 'தேவைக்கு மட்டும்',
    deliveringToday: 'வருகிறது',
    deliveredToday: 'இன்று வழங்கப்பட்டது',
    skippedToday: 'இன்று வழங்கப்படவில்லை',
    pausedStatus: 'நிறுத்தம்',
    onDemandReady: 'தேவைப்படும்போது கேட்கலாம்',
    requestedToday: 'இன்று ஆர்டர் செய்யப்பட்டது',
    notScheduledToday: 'இன்று இல்லை (நாளை)',
    pauseMilk: 'பாலை நிறுத்து',
    resumeMilk: 'பாலை தொடங்கு',
    pauseWaterCan: 'கேனை நிறுத்து',
    resumeWaterCan: 'கேனை தொடங்கு',
    requestWaterCan: 'கேன் வேண்டும்',
    requestAnotherCan: 'மேலும் கேன் வேண்டும்',
    holdingEmptyCans: 'வீட்டில் {n} காலி கேன்கள்',
    holdingEmptyCanSingular: 'வீட்டில் 1 காலி கேன்',
    noEmptyCans: 'காலி கேன் இல்லை',
    perLitre: '/லி',
    perCan: '/கேன்',
    canCountLabel: 'கேன்',
    todayOrderQueued: 'இன்றைய கடை பட்டியலில் சேர்க்கப்பட்டது',

    scheduleTitle: 'நிறுத்தம் & அட்டவணை',
    pauseFormTitle: 'டெலிவரி நிறுத்து',
    pauseFormSub: 'வெளியூர் செல்கிறீர்களா? ஒரே கிளிக்கில் கடைக்குத் தெரிவிக்கவும்.',
    whatToPause: 'எதை நிறுத்த வேண்டும்',
    milkOnlyOption: 'பால் மட்டும்',
    waterOnlyOption: 'கேன் மட்டும்',
    bothOption: 'இரண்டும்',
    durationLabel: 'எத்தனை நாள்',
    tomorrowOnly: 'நாளை மட்டும்',
    next2Days: 'அடுத்த 2 நாட்கள்',
    next3Days: 'அடுத்த 3 நாட்கள்',
    customDates: 'தேதி தேர்வு',
    startDate: 'தொடங்கும் தேதி',
    endDate: 'முடியும் தேதி',
    reasonOptional: 'காரணம் (விருப்பம்)',
    reasonNative: 'ஊருக்குப் போகிறேன்',
    reasonStock: 'ஸ்டாக் உள்ளது',
    reasonFestival: 'பண்டிகை',
    reasonOther: 'வெளியூர் பயணம்',
    confirmPause: 'நிறுத்தத்தை உறுதி செய்',
    upcomingPauses: 'பதிவு செய்த நிறுத்தங்கள்',
    noUpcomingPauses: 'நிறுத்தம் எதுவும் இல்லை. டெலிவரி வழக்கம் போல் வரும்.',
    recentDeliveries: 'கடந்த டெலிவரி',
    last14Days: 'கடந்த 14 நாட்கள்',
    legendDelivered: 'வந்தது',
    legendPaused: 'நிறுத்தம்',
    legendSkipped: 'தவிர்ப்பு',
    legendOnDemand: 'கூடுதல் கேன்',
    tapDateHint: 'விவரம் பார்க்க தேதியைத் தொடவும்.',
    emptyReturned: 'காலி கேன் திருப்பப்பட்டது',
    noDeliveryRecord: 'டெலிவரி பதிவு இல்லை',
    dateValidationError: 'முடியும் தேதி தொடங்கும் தேதியைப் போலவோ அதற்குப் பிறகோ இருக்க வேண்டும்.',
    cancelAction: 'வேண்டாம்',

    billTitle: 'மாத பில்',
    monthlySummary: 'விரிவான கணக்கு',
    milkTotalLabel: 'பால்',
    waterTotalLabel: 'தண்ணீர் கேன்கள்',
    groceryAddonsLabel: 'மளிகை கடன்',
    noGroceryAddons: 'இந்த மாதம் மளிகை சேர்க்கை இல்லை',
    openingBalanceLabel: 'முந்தைய பாக்கி',
    paymentsAppliedLabel: 'செலுத்திய தொகை',
    totalAmountDue: 'செலுத்த வேண்டிய மொத்தம்',
    allPaidLabel: 'இந்த மாதக் கணக்கு முடிந்தது',
    payViaUpi: 'UPI மூலம் செலுத்து',
    upiModalTitle: 'GPay / PhonePe / UPI மூலம் செலுத்த',
    upiModalSub: 'உங்கள் கடைக்காக உருவாக்கப்பட்ட UPI இணைப்பின் மாதிரி.',
    upiIdLabel: 'கடை UPI ID',
    amountLabel: 'தொகை',
    upiLinkLabel: 'UPI இணைப்பு',
    copyLink: 'நகலெடு',
    copied: 'நகலானது',
    openUpiApp: 'UPI செயலியைத் திற',
    recordDemoPayment: 'செலுத்தியதாக குறி (மாதிரி)',
    paymentHistory: 'கட்டண வரலாறு',
    noPayments: 'இன்னும் கட்டணம் பதிவு இல்லை.',
    methodCash: 'பணம்',
    methodUpi: 'UPI',
    daysWord: 'நாள்',
    cansWord: 'கேன்',
    litresShort: 'லி',
    prevMonth: 'முந்தைய மாதம்',
    nextMonth: 'அடுத்த மாதம்',

    toastCanRequested: 'இன்றைக்கு தண்ணீர் கேன் கேட்கப்பட்டது. {shop} பட்டியலில் சேர்க்கப்பட்டது.',
    toastPauseAdded: 'நிறுத்தம் சேமிக்கப்பட்டது ({range}).',
    toastPauseCancelled: 'நிறுத்தம் ரத்து செய்யப்பட்டது.',
    toastResumed: 'இன்று டெலிவரி மீண்டும் தொடங்கியது.',
    toastPaymentRecorded: '₹{amount} கட்டணம் பதிவு செய்யப்பட்டது.',
    toastLinkCopied: 'UPI இணைப்பு நகலெடுக்கப்பட்டது.',
    toastPersonaSwitched: '{name} ({label})',

    quickPauseMilkTitle: 'பாலை நிறுத்து',
    quickPauseWaterTitle: 'கேனை நிறுத்து',
    sheetClose: 'மூடு',

    perDay: '/நாள்',
    todayPacketsTitle: 'இன்றைய பாக்கெட்டுகள்',
    editTomorrowMilk: 'நாளை மாற்றம் / கூடுதல் பால்',
    tomorrowSheetTitle: 'நாளைய பால் ஆர்டர்',
    tomorrowSheetSub: '{date} அன்றைக்கு பாக்கெட் எண்ணிக்கையை மாற்றவும். வழக்கமான சந்தா மாறாது.',
    tomorrowUpdatedNote: 'நாளை மாற்றப்பட்டது ({date}): {summary}',
    saveTomorrowOrder: 'நாளைய ஆர்டரைச் சேமி',
    packetsShort: 'பாக்',
    regularTotalLabel: 'வழக்கம்',
    tomorrowTotalLabel: 'நாளை',
    minOnePacketError: 'குறைந்தது 1 பாக்கெட் சேர்க்கவும், அல்லது பாலை நிறுத்தவும்.',
    toastMilkUpdated: 'நாளைய பால் ஆர்டர் சேமிக்கப்பட்டது ({total}).',
  },
};

export function translateReason(reason: string, lang: Language): string {
  if (!reason) return '';
  if (lang === 'en') return reason;
  const map: Record<string, string> = {
    'Going to Native': 'ஊருக்குப் போகிறேன்',
    'Stock Available': 'ஸ்டாக் உள்ளது',
    Festival: 'பண்டிகை',
    'Out of town': 'வெளியூர் பயணம்',
    'Paused by customer': 'வாடிக்கையாளர் நிறுத்தம்',
  };
  return map[reason] || reason;
}
