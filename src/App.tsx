import { useCallback, useEffect, useRef, useState } from 'react';
import { WifiOff, X } from 'lucide-react';
import type {
  Customer,
  CustomerDashboardData,
  Language,
  MilkItem,
  PauseAppliesTo,
  TabId,
} from './types';
import { TRANSLATIONS } from './i18n/translations';
import {
  formatINR,
  formatShortDate,
  supabaseService,
  type SavedSession,
} from './services/supabaseService';
import { addDays, getTodayISO } from './services/seedData';
import { TopBar, getPersonaLabel } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { LoginScreen } from './components/LoginScreen';
import { HomeTab } from './components/HomeTab';
import { ScheduleTab } from './components/ScheduleTab';
import { BillTab } from './components/BillTab';
import { PauseQuickSheet } from './components/PauseQuickSheet';
import { MilkRequestSheet } from './components/MilkRequestSheet';
import { UpiModal } from './components/UpiModal';
import { Toast, type ToastMessage } from './components/Toast';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useOnlineStatus } from './hooks/useOnlineStatus';

const LANG_KEY = 'karpi_daily_lang';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });

  const [demoCustomers, setDemoCustomers] = useState<Customer[]>(() =>
    supabaseService.getAllDemoCustomers()
  );

  const [session, setSession] = useState<SavedSession | null>(() => {
    const saved = supabaseService.getSavedSession();
    if (saved) return saved;
    const customers = supabaseService.getAllDemoCustomers();
    return customers[0] ? { customerId: customers[0].id, source: 'demo' } : null;
  });

  const [dashboard, setDashboard] = useState<CustomerDashboardData | null>(() => {
    const saved = supabaseService.getSavedSession();
    if (saved && saved.source === 'demo') {
      return supabaseService.getDemoDashboardSync(saved.customerId);
    }
    if (!saved) {
      const first = supabaseService.getAllDemoCustomers()[0];
      return first ? supabaseService.getDemoDashboardSync(first.id) : null;
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [billingMonth, setBillingMonth] = useState<string>(() =>
    getTodayISO().slice(0, 7)
  );
  const [quickPauseItem, setQuickPauseItem] = useState<
    'milk' | 'water_can' | null
  >(null);
  const [milkSheetOpen, setMilkSheetOpen] = useState(false);
  const [upiModalState, setUpiModalState] = useState<{
    open: boolean;
    amount: number;
    link: string;
  }>({ open: false, amount: 0, link: '' });
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const pwa = usePWAInstall();
  const isOnline = useOnlineStatus();

  const t = TRANSLATIONS[lang];

  const showToast = useCallback(
    (text: string, tone: 'success' | 'info' | 'error' = 'success') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, tone === 'error' ? 3800 : 2800);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'ta' ? 'ta' : 'en';
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const refreshDashboard = useCallback(
    async (target: SavedSession | null) => {
      setDemoCustomers(supabaseService.getAllDemoCustomers());
      if (!target) {
        setDashboard(null);
        return;
      }
      const next = await supabaseService.getCustomerDashboardData(
        target.customerId,
        target.source
      );
      if (next) {
        setDashboard(next);
      } else if (target.source === 'supabase') {
        // Fallback cleanly to demo login if the live customer row no longer exists
        setSession(null);
        setDashboard(null);
        supabaseService.setSavedSession(null);
      }
    },
    []
  );

  // Hydrate live Supabase session on mount & subscribe to realtime updates
  useEffect(() => {
    if (!session) return;
    let active = true;
    void supabaseService
      .getCustomerDashboardData(session.customerId, session.source)
      .then((next) => {
        if (!active) return;
        if (next) setDashboard(next);
      });

    if (session.source === 'supabase') {
      const unsubscribe = supabaseService.subscribeToCustomerChanges(
        session.customerId,
        () => {
          void refreshDashboard(session);
        }
      );

      const handleRefreshWhenVisible = () => {
        if (document.visibilityState === 'visible') {
          void refreshDashboard(session);
        }
      };

      window.addEventListener('focus', handleRefreshWhenVisible);
      document.addEventListener('visibilitychange', handleRefreshWhenVisible);
      const pollId = window.setInterval(handleRefreshWhenVisible, 30000);

      return () => {
        active = false;
        unsubscribe();
        window.removeEventListener('focus', handleRefreshWhenVisible);
        document.removeEventListener('visibilitychange', handleRefreshWhenVisible);
        window.clearInterval(pollId);
      };
    }

    return () => {
      active = false;
    };
  }, [session, refreshDashboard]);

  // If the live Supabase DB has an active customer and no explicit saved session exists,
  // auto-connect to the first live household so real data appears immediately once added.
  useEffect(() => {
    const saved = supabaseService.getSavedSession();
    if (saved) return;
    let active = true;
    void supabaseService.fetchLiveCustomers().then((liveList) => {
      if (!active || liveList.length === 0) return;
      const firstLive: SavedSession = {
        customerId: liveList[0].id,
        source: 'supabase',
      };
      setSession(firstLive);
      supabaseService.setSavedSession(firstLive);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectSession = useCallback(
    async (nextSession: SavedSession, notify = false) => {
      setSession(nextSession);
      supabaseService.setSavedSession(nextSession);
      const next = await supabaseService.getCustomerDashboardData(
        nextSession.customerId,
        nextSession.source
      );
      setDashboard(next);
      setActiveTab('home');
      if (notify && next) {
        showToast(
          t.toastPersonaSwitched
            .replace('{name}', next.customer.name)
            .replace('{label}', getPersonaLabel(next.customer, t)),
          'info'
        );
      }
    },
    [showToast, t]
  );

  const handleLoginByPhone = async (phone: string): Promise<boolean> => {
    const found = await supabaseService.lookupCustomerByPhone(phone);
    if (!found) return false;
    await selectSession(found, false);
    return true;
  };

  const handleLoginByDoor = async (
    shopCode: string,
    doorNo: string
  ): Promise<boolean> => {
    const found = await supabaseService.lookupCustomerByShopAndDoor(
      shopCode,
      doorNo
    );
    if (!found) return false;
    await selectSession(found, false);
    return true;
  };

  const handleSignOut = () => {
    setSession(null);
    setDashboard(null);
    supabaseService.setSavedSession(null);
  };

  const handleResetDemo = () => {
    supabaseService.resetDemoData();
    const list = supabaseService.getAllDemoCustomers();
    setDemoCustomers(list);
    const fallbackId =
      session?.source === 'demo' &&
      list.some((c) => c.id === session.customerId)
        ? session.customerId
        : list[0]?.id ?? null;
    if (fallbackId) {
      const nextSession: SavedSession = { customerId: fallbackId, source: 'demo' };
      setSession(nextSession);
      supabaseService.setSavedSession(nextSession);
      setDashboard(supabaseService.getDemoDashboardSync(fallbackId));
      setBillingMonth(getTodayISO().slice(0, 7));
    }
    showToast(
      lang === 'ta' ? 'மாதிரி தரவு மீட்டமைக்கப்பட்டது.' : 'Demo data reset.',
      'info'
    );
  };

  const handleSaveTomorrowMilk = async (items: MilkItem[]) => {
    if (!dashboard || !session) return;
    const tomorrowISO = addDays(getTodayISO(), 1);
    const res = await supabaseService.saveTomorrowMilkOrder(
      dashboard,
      tomorrowISO,
      items
    );
    if (!res.ok) {
      showToast(res.error ?? "Could not update tomorrow's milk.", 'error');
      return;
    }
    await refreshDashboard(session);
    const total = items.reduce((sum, i) => sum + i.line_total, 0);
    showToast(t.toastMilkUpdated.replace('{total}', formatINR(total)));
  };

  const handleRequestWaterCan = async () => {
    if (!dashboard || !session) return;
    const res = await supabaseService.requestWaterCan(dashboard, 1);
    if (!res.ok) {
      showToast(res.error ?? 'Could not request water can.', 'error');
      return;
    }
    await refreshDashboard(session);
    showToast(t.toastCanRequested.replace('{shop}', dashboard.shop.shop_name));
  };

  const handleCreatePause = async (input: {
    startDate: string;
    endDate: string;
    appliesTo: PauseAppliesTo;
    reason: string;
  }) => {
    if (!dashboard || !session) return;
    const res = await supabaseService.createPause(dashboard, input);
    if (!res.ok) {
      showToast(res.error ?? 'Could not save pause.', 'error');
      return;
    }
    await refreshDashboard(session);
    const range =
      input.startDate === input.endDate
        ? formatShortDate(input.startDate, lang)
        : `${formatShortDate(input.startDate, lang)} – ${formatShortDate(
            input.endDate,
            lang
          )}`;
    showToast(t.toastPauseAdded.replace('{range}', range));
  };

  const handleDeletePause = async (pauseId: string) => {
    if (!dashboard || !session) return;
    const res = await supabaseService.deletePause(dashboard, pauseId);
    if (!res.ok) {
      showToast(res.error ?? 'Could not cancel pause.', 'error');
      return;
    }
    await refreshDashboard(session);
    showToast(t.toastPauseCancelled);
  };

  const handleResumeItemToday = async (item: 'milk' | 'water_can') => {
    if (!dashboard || !session) return;
    const res = await supabaseService.resumeItemToday(dashboard, item);
    if (!res.ok) {
      showToast(res.error ?? 'Could not resume delivery.', 'error');
      return;
    }
    await refreshDashboard(session);
    showToast(t.toastResumed);
  };

  const handleRecordDemoPayment = async (amount: number) => {
    if (!dashboard || !session) return;
    const res = await supabaseService.recordPayment(dashboard, {
      amount,
      method: 'upi',
      billingMonth,
    });
    if (!res.ok) {
      showToast(res.error ?? 'Could not record payment.', 'error');
      return;
    }
    await refreshDashboard(session);
    showToast(
      t.toastPaymentRecorded.replace('{amount}', String(Math.round(amount)))
    );
  };

  const handleInstallClick = async () => {
    if (pwa.isInstallable) {
      await pwa.install();
    } else if (pwa.isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <div className="min-h-dvh bg-backdrop flex justify-center">
      {/* Centered mobile shell (strictly 390px-430px wide) */}
      <div className="w-full max-w-[430px] min-h-dvh bg-canvas flex flex-col relative sm:shadow-[0_0_40px_rgba(19,32,28,0.08)] sm:border-x sm:border-hairline">
        <TopBar
          t={t}
          lang={lang}
          onLanguageChange={setLang}
          activeCustomer={dashboard?.customer ?? null}
          isLive={dashboard?.source === 'supabase'}
          demoCustomers={demoCustomers}
          onSwitchPersona={(id) =>
            void selectSession({ customerId: id, source: 'demo' }, true)
          }
          onSignOut={dashboard ? handleSignOut : undefined}
          onResetDemo={dashboard?.source === 'demo' ? handleResetDemo : undefined}
        />

        {!isOnline && (
          <div className="px-4 py-2 bg-[#FEF6E7] border-b border-[#F1D49B] text-[#6F4100] text-[12px] font-medium flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        {!dashboard ? (
          <LoginScreen
            t={t}
            demoCustomers={demoCustomers}
            onLoginByPhone={handleLoginByPhone}
            onLoginByDoor={handleLoginByDoor}
            onQuickDemoLogin={(id) =>
              void selectSession({ customerId: id, source: 'demo' }, false)
            }
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeTab
                data={dashboard}
                lang={lang}
                t={t}
                onPauseItemClick={(item) => setQuickPauseItem(item)}
                onEditTomorrowMilk={() => setMilkSheetOpen(true)}
                onResumeItemToday={(item) => void handleResumeItemToday(item)}
                onCancelPause={(id) => void handleDeletePause(id)}
                onRequestWaterCan={() => void handleRequestWaterCan()}
                pwaInstall={{
                  isInstallable: pwa.isInstallable,
                  isInstalled: pwa.isInstalled,
                  isIOS: pwa.isIOS,
                  onInstall: handleInstallClick,
                }}
              />
            )}

            {activeTab === 'schedule' && (
              <ScheduleTab
                data={dashboard}
                lang={lang}
                t={t}
                onCreatePause={(input) => void handleCreatePause(input)}
                onDeletePause={(id) => void handleDeletePause(id)}
              />
            )}

            {activeTab === 'bill' && (
              <BillTab
                data={dashboard}
                lang={lang}
                t={t}
                billingMonth={billingMonth}
                onChangeMonth={setBillingMonth}
                onOpenUpiModal={(amount, link) =>
                  setUpiModalState({ open: true, amount, link })
                }
              />
            )}

            <BottomNav
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              t={t}
            />

            <PauseQuickSheet
              item={quickPauseItem}
              t={t}
              onClose={() => setQuickPauseItem(null)}
              onConfirm={(input) => void handleCreatePause(input)}
            />

            <MilkRequestSheet
              isOpen={milkSheetOpen}
              customer={dashboard.customer}
              milkProducts={dashboard.milk_products}
              tomorrowDateISO={addDays(getTodayISO(), 1)}
              existingTomorrowItems={
                dashboard.deliveries.find(
                  (d) =>
                    d.delivery_date === addDays(getTodayISO(), 1) &&
                    d.item_type === 'milk'
                )?.milk_items
              }
              lang={lang}
              t={t}
              onClose={() => setMilkSheetOpen(false)}
              onSave={(items) => void handleSaveTomorrowMilk(items)}
            />

            <UpiModal
              isOpen={upiModalState.open}
              shop={dashboard.shop}
              amount={upiModalState.amount}
              upiLink={upiModalState.link}
              isDemo={dashboard.source === 'demo'}
              t={t}
              onClose={() =>
                setUpiModalState((prev) => ({ ...prev, open: false }))
              }
              onCopyLink={() => showToast(t.toastLinkCopied, 'info')}
              onRecordDemoPayment={(amount) =>
                void handleRecordDemoPayment(amount)
              }
            />
          </>
        )}

        {/* iOS Safari Add to Home Screen guide */}
        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[360px] bg-white rounded-3xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-[17px] font-bold text-ink">
                  {t.iosGuideTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t.close}
                  className="min-w-[36px] min-h-[36px] rounded-full bg-canvas flex items-center justify-center text-ink-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-[14px] text-ink-muted list-decimal list-inside">
                <li>{t.iosGuideStep1}</li>
                <li>{t.iosGuideStep2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full h-[46px] rounded-xl bg-brand-700 text-white text-[14px] font-semibold"
              >
                {t.close}
              </button>
            </div>
          </div>
        )}

        <Toast toast={toast} />
      </div>
    </div>
  );
}
