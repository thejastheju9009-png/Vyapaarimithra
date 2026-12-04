import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Globe, MailCheck, Moon, ShieldCheck, Smartphone, Sun } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { saveUserAndShopProfile } from '../lib/shopOperations';
import { useApp } from '../context/AppContext';
import { LANGUAGE_LABELS, TRANSLATIONS } from '../i18n/translations';
import type { LanguageCode } from '../types';
import { BrandLogo } from './BrandLogo';

const SHOP_CATEGORIES = [
  'Kirana & Grocery',
  'General Store',
  'Wholesale',
  'Vegetables & Fruits',
  'Pharmacy',
  'Hardware',
  'Textiles',
  'Food & Beverages',
];

export function AuthScreen({ needsShopOnboarding = false }: { needsShopOnboarding?: boolean }) {
  const { user, language, setLanguage, darkMode, toggleDarkMode, enterDemoMode, logout } = useApp();
  const t = TRANSLATIONS[language];

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(
    needsShopOnboarding ? 'register' : 'login'
  );
  const [ownerName, setOwnerName] = useState(user?.displayName || '');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [category, setCategory] = useState('Kirana & Grocery');
  const [location, setLocation] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(language);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const formatAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not yet enabled in Firebase Console -> Authentication -> Sign-in method. You can use Google Sign-In immediately or enable Email/Password in Firebase Console.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
      return 'Invalid email or password. Please check and try again.';
    }
    if (msg.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (msg.includes('auth/popup-closed-by-user')) {
      return 'Google sign-in popup was closed before completing login.';
    }
    return msg;
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      if (needsShopOnboarding && user) {
        const resolvedEmail = (user.email || email).trim();
        if (!ownerName.trim() || !businessName.trim() || !mobile.trim() || !location.trim() || resolvedEmail.length < 3) {
          throw new Error('Please fill in owner name, business name, email address, mobile number, and location.');
        }
        await saveUserAndShopProfile({
          uid: user.uid,
          ownerName,
          businessName,
          email: resolvedEmail,
          mobile,
          category,
          location,
          preferredLanguage,
        });
        setLanguage(preferredLanguage);
        return;
      }

      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === 'reset') {
        if (!email.trim()) throw new Error('Enter your registered email address.');
        await sendPasswordResetEmail(auth, email.trim());
        setInfoMessage('Password reset email sent. Check your inbox.');
      } else if (mode === 'register') {
        if (!ownerName.trim() || !businessName.trim() || !email.trim() || !mobile.trim() || !location.trim()) {
          throw new Error('Please complete all shop registration fields.');
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user).catch(() => {});
        await saveUserAndShopProfile({
          uid: cred.user.uid,
          ownerName,
          businessName,
          email: cred.user.email || email.trim(),
          mobile,
          category,
          location,
          preferredLanguage,
        });
        setLanguage(preferredLanguage);
        setInfoMessage(`Verification email sent to ${cred.user.email || email.trim()}. Please check your inbox and verify your email.`);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8FA] dark:bg-slate-950 flex flex-col">
      {/* Clean 3-zone header */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <BrandLogo size={36} />
          <span className="font-display font-bold text-lg tracking-tight text-[#102A43] dark:text-white">
            VyaapaarMitra AI
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1">
            {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLanguage(code)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  language === code
                    ? 'bg-[#102A43] text-white dark:bg-[#16A36A]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {LANGUAGE_LABELS[code]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Toggle light or dark mode"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Editorial Shopkeeper Value Panel */}
        <section className="lg:col-span-6 flex flex-col justify-between bg-[#102A43] text-white rounded-2xl overflow-hidden border border-slate-800">
          <div className="p-6 sm:p-8 space-y-5">
            <p className="text-xs font-medium tracking-wide text-emerald-300">
              {t.tagline}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-balance">
              {t.philosophy}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Speak sales in Kannada, Hindi, or English. Track Customer Khata, verify UPI screenshots, prevent stock expiry losses, and build your Vyapaar Credit Passport.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-slate-200">
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="font-semibold text-white">Voice Khata</div>
                <div className="text-slate-300 mt-1">Kannada · Hindi · English</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="font-semibold text-white">Dukan Raksha</div>
                <div className="text-slate-300 mt-1">Expiry & Risk Shield</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="font-semibold text-white">Private Ledger</div>
                <div className="text-slate-300 mt-1">Shop-isolated security</div>
              </div>
            </div>
          </div>

          <div className="relative h-56 sm:h-72 w-full bg-slate-900">
            <img
              src="/src/assets/images/hero_kirana_store_1796368109776.jpg"
              alt="Indian Kirana shop owner checking daily store records on a smartphone"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#102A43] via-transparent to-transparent" />
          </div>
        </section>

        {/* Auth / Registration Form Panel */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#102A43] dark:text-white">
                  {needsShopOnboarding
                    ? 'Complete Your Shop Profile'
                    : mode === 'register'
                    ? 'Register Your Shop'
                    : mode === 'reset'
                    ? 'Reset Password'
                    : 'Sign In to Your Shop'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {needsShopOnboarding
                    ? `Signed in as ${user?.email}. Add your shop details to isolate your private ledger.`
                    : 'Every shop has strictly private, encrypted cloud records.'}
                </p>
              </div>
              {needsShopOnboarding && (
                <button
                  type="button"
                  onClick={logout}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white underline"
                >
                  Switch Account
                </button>
              )}
            </div>

            {!needsShopOnboarding && (
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                    mode === 'login'
                      ? 'bg-white dark:bg-slate-900 text-[#102A43] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                    mode === 'register'
                      ? 'bg-white dark:bg-slate-900 text-[#102A43] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Create Shop Account
                </button>
              </div>
            )}

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            )}
            {infoMessage && (
              <div className="p-3.5 rounded-xl bg-[#E8F7EF] dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{infoMessage}</span>
              </div>
            )}

            {needsShopOnboarding && user && user.email && !user.emailVerified && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MailCheck className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    Please verify your email ({user.email}) by clicking the verification link in your inbox.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    setError('');
                    try {
                      await sendEmailVerification(user);
                      setInfoMessage(`Verification email sent to ${user.email}.`);
                    } catch (err) {
                      setError(formatAuthError(err));
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-900 text-white dark:bg-amber-500 dark:text-slate-950 font-semibold whitespace-nowrap"
                >
                  Resend Email
                </button>
              </div>
            )}

            {!needsShopOnboarding && mode !== 'reset' && (
              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-[#102A43] dark:text-white flex items-center justify-center gap-3 transition-colors"
              >
                <ShieldCheck className="w-5 h-5 text-[#16A36A]" />
                <span>Continue with Google (Instant Setup)</span>
              </button>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {(mode === 'register' || needsShopOnboarding) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Owner Name
                    </label>
                    <input
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g. Mahesh Gowda"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Business / Shop Name
                    </label>
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Sri Lakshmi Kirana"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+91 98450 12345"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Shop Location / Area
                    </label>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Jayanagar, Bengaluru"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Business Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
                    >
                      {SHOP_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Preferred Language
                    </label>
                    <select
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
                    >
                      <option value="en">English</option>
                      <option value="kn">ಕನ್ನಡ (Kannada)</option>
                      <option value="hi">हिन्दी (Hindi)</option>
                    </select>
                  </div>
                </div>
              )}

              {(!needsShopOnboarding || !user?.email) && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@shop.in"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
                    />
                  </div>

                  {!needsShopOnboarding && mode !== 'reset' && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          Password
                        </label>
                        {mode === 'login' && (
                          <button
                            type="button"
                            onClick={() => setMode('reset')}
                            className="text-xs text-[#16A36A] hover:underline"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label="Toggle password visibility"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>
                  {loading
                    ? 'Please wait...'
                    : needsShopOnboarding
                    ? 'Save Shop Profile & Enter Dashboard'
                    : mode === 'register'
                    ? 'Register & Open Shop'
                    : mode === 'reset'
                    ? 'Send Password Reset Link'
                    : 'Sign In'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {mode === 'reset' && !needsShopOnboarding && (
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white underline"
                >
                  Back to Sign In
                </button>
              )}
            </form>
          </div>

          <div className="pt-5 mt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Smartphone className="w-4 h-4 text-slate-400" />
              <span>Mobile OTP available when Phone Auth is enabled in Firebase Console</span>
            </div>
            {!needsShopOnboarding && (
              <button
                type="button"
                onClick={enterDemoMode}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E8F7EF] dark:bg-emerald-950/50 text-[#102A43] dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-[#16A36A]" />
                <span>{t.common.tryDemo}</span>
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
