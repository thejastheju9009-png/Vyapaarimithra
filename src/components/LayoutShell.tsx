import React, { useState } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bot,
  Calculator,
  Clock,
  FileText,
  Landmark,
  LayoutDashboard,
  LogOut,
  MailCheck,
  Menu,
  Mic,
  Moon,
  Package,
  ReceiptIndianRupee,
  RefreshCw,
  Scale,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  TrendingUp,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LANGUAGE_LABELS, TRANSLATIONS } from '../i18n/translations';
import type { LanguageCode, NavSectionId } from '../types';
import { BrandLogo } from './BrandLogo';

const NAV_ITEMS: Array<{ id: NavSectionId; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'copilot', icon: Bot },
  { id: 'transactions', icon: ReceiptIndianRupee },
  { id: 'inventory', icon: Package },
  { id: 'customers', icon: Users },
  { id: 'cts', icon: Award },
  { id: 'credit-passport', icon: ShieldCheck },
  { id: 'payment-shield', icon: ShieldAlert },
  { id: 'dukan-raksha', icon: AlertTriangle },
  { id: 'expiry-saver', icon: Clock },
  { id: 'demand-forecast', icon: TrendingUp },
  { id: 'what-if', icon: Calculator },
  { id: 'supplier-checker', icon: Scale },
  { id: 'buying-circle', icon: UsersRound },
  { id: 'scheme-matcher', icon: Landmark },
  { id: 'reports', icon: FileText },
  { id: 'settings', icon: Settings },
];

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    shop,
    language,
    setLanguage,
    darkMode,
    toggleDarkMode,
    activeNav,
    setActiveNav,
    isDemoMode,
    exitDemoMode,
    logout,
    refreshAuthUser,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState('');
  const [verifyBusy, setVerifyBusy] = useState(false);
  const t = TRANSLATIONS[language];

  const handleNavClick = (id: NavSectionId) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F5F8FA] dark:bg-slate-950 text-[#102A43] dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <BrandLogo size={34} />
          <div className="min-w-0">
            <div className="font-display font-bold text-base tracking-tight truncate">
              VyaapaarMitra AI
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {shop?.businessName || 'My Shop'}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#E8F7EF] dark:bg-emerald-950/60 text-[#102A43] dark:text-emerald-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#16A36A]' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate">{t.nav[item.id]}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          {isDemoMode ? (
            <button
              type="button"
              onClick={exitDemoMode}
              className="w-full px-3 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 transition-colors"
            >
              {t.common.exitDemo}
            </button>
          ) : (
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.common.signOut}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Slide-out Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col z-10 border-r border-slate-200 dark:border-slate-800">
            <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandLogo size={32} />
                <span className="font-display font-bold text-base">VyaapaarMitra AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm font-medium text-left ${
                      active
                        ? 'bg-[#E8F7EF] dark:bg-emerald-950/60 text-[#102A43] dark:text-emerald-300 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#16A36A]' : 'text-slate-400'}`} />
                    <span className="truncate">{t.nav[item.id]}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              {isDemoMode ? (
                <button
                  type="button"
                  onClick={exitDemoMode}
                  className="w-full py-2.5 rounded-xl bg-amber-100 text-amber-900 text-sm font-semibold"
                >
                  {t.common.exitDemo}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={logout}
                  className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.common.signOut}</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-6">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 truncate max-w-[180px]">
                {shop?.businessName || 'VyaapaarMitra'}
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <h1 className="font-display font-bold text-[#102A43] dark:text-white truncate">
                {t.nav[activeNav]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Language Switcher */}
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    language === code
                      ? 'bg-white dark:bg-slate-900 text-[#102A43] dark:text-emerald-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {LANGUAGE_LABELS[code]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Toggle theme"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveNav('transactions')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A36A] hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Voice Entry</span>
            </button>
          </div>
        </header>

        {/* Email Verification Reminder Banner */}
        {!isDemoMode && user && user.email && !user.emailVerified && (
          <div className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-900 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2 min-w-0">
              <MailCheck className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Please verify your email address (<strong>{user.email}</strong>). Check your inbox for the verification link.
                {verifyNotice ? ` — ${verifyNotice}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  setVerifyNotice('');
                  try {
                    await sendEmailVerification(user);
                    setVerifyNotice('Verification email sent! Check your inbox.');
                  } catch (err) {
                    setVerifyNotice(err instanceof Error ? err.message : 'Could not send verification email.');
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
                className="px-3 py-1 rounded-md bg-amber-900 text-white dark:bg-amber-500 dark:text-slate-950 font-semibold whitespace-nowrap disabled:opacity-60"
              >
                Resend Verification Email
              </button>
              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  setVerifyNotice('');
                  try {
                    const verified = await refreshAuthUser();
                    if (!verified) {
                      setVerifyNotice('Email not verified yet — please click the link in your inbox.');
                    }
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-300 dark:border-amber-700 font-semibold whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw className="w-3 h-3" />
                <span>I&apos;ve Verified</span>
              </button>
            </div>
          </div>
        )}

        {/* Demo vs Real Data Banner */}
        {isDemoMode && (
          <div className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-900 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <span className="font-medium">{t.common.demoBanner}</span>
            <button
              type="button"
              onClick={exitDemoMode}
              className="px-3 py-1 rounded-md bg-amber-900 text-white dark:bg-amber-500 dark:text-slate-950 font-semibold whitespace-nowrap"
            >
              {t.common.exitDemo}
            </button>
          </div>
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6">{children}</main>
      </div>

      {/* Mobile Bottom Thumb-Zone Navigation (<=15% viewport height) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 h-16"
      >
        {(
          [
            { id: 'dashboard', icon: BarChart3, label: 'Home' },
            { id: 'transactions', icon: Mic, label: 'Voice/Tx' },
            { id: 'copilot', icon: Bot, label: 'Copilot' },
            { id: 'customers', icon: Users, label: 'Khata' },
          ] as Array<{ id: NavSectionId; icon: React.ComponentType<{ className?: string }>; label: string }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeNav === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavClick(tab.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] ${
                active ? 'text-[#16A36A] font-semibold' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] mt-0.5">{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center min-h-[44px] text-slate-500 dark:text-slate-400"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[11px] mt-0.5">All Tools</span>
        </button>
      </nav>
    </div>
  );
}
