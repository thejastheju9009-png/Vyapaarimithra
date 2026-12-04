import React, { useEffect, useState } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import { AlertCircle, CheckCircle2, MailCheck, Moon, RefreshCw, Settings, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { saveUserAndShopProfile } from '../lib/shopOperations';
import type { LanguageCode } from '../types';

export function SettingsPage() {
  const { user, shop, language, setLanguage, darkMode, toggleDarkMode, isDemoMode, logout, refreshAuthUser } = useApp();
  const [ownerName, setOwnerName] = useState(shop?.ownerName || '');
  const [businessName, setBusinessName] = useState(shop?.businessName || '');
  const [mobile, setMobile] = useState(shop?.mobile || '');
  const [category, setCategory] = useState(shop?.category || 'Kirana & Grocery');
  const [location, setLocation] = useState(shop?.location || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [verifyMsg, setVerifyMsg] = useState('');

  useEffect(() => {
    if (!shop) return;
    setOwnerName(shop.ownerName || '');
    setBusinessName(shop.businessName || '');
    setMobile(shop.mobile || '');
    setCategory(shop.category || 'Kirana & Grocery');
    setLocation(shop.location || '');
  }, [shop]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDemoMode || !user || !shop) return;
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');
    try {
      await saveUserAndShopProfile({
        uid: user.uid,
        ownerName,
        businessName,
        email: shop.email || user.email || '',
        mobile,
        category,
        location,
        preferredLanguage: language,
        existingShopId: shop.shopId,
      });
      setSavedMsg('Shop profile updated in Firestore.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update shop profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#16A36A]" />
          <h2 className="font-display font-bold text-xl">Shop Profile & Preferences</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-500">Display Language</div>
            <div className="flex gap-1.5">
              {(['en', 'kn', 'hi'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    language === code
                      ? 'bg-[#16A36A] text-white'
                      : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  {code === 'en' ? 'English' : code === 'kn' ? 'ಕನ್ನಡ' : 'हिन्दी'}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-500">Appearance</div>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center gap-2"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
            </button>
          </div>
        </div>

        {!isDemoMode && user && user.email && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-semibold text-slate-500">Account Email Verification</div>
              <div className="flex items-center gap-2 text-sm font-medium">
                <span>{user.email}</span>
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E8F7EF] text-emerald-800 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A36A]" />
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-xs font-semibold">
                    <MailCheck className="w-3.5 h-3.5 text-amber-700" />
                    Pending Verification
                  </span>
                )}
              </div>
              {verifyMsg && <div className="text-xs text-slate-500 pt-1">{verifyMsg}</div>}
            </div>
            {!user.emailVerified && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    setVerifyMsg('');
                    try {
                      await sendEmailVerification(user);
                      setVerifyMsg('Verification email sent. Check your inbox.');
                    } catch (err) {
                      setVerifyMsg(err instanceof Error ? err.message : 'Failed to send verification email.');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#102A43] text-white font-semibold"
                >
                  Send Verification Email
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await refreshAuthUser();
                    setVerifyMsg(ok ? 'Email verified!' : 'Not verified yet — click the link in your email.');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>
            )}
          </div>
        )}

        {!isDemoMode && shop && (
          <form onSubmit={handleSave} className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Owner Name</label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Business Name</label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Mobile</label>
                <input
                  type="text"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Location</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-500 mb-1">Category</label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {savedMsg && (
              <div className="flex items-center gap-2 text-xs text-[#16A36A] font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>{savedMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#16A36A] text-white text-sm font-semibold disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Profile Changes'}
              </button>
              <button
                type="button"
                onClick={logout}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Sign Out
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
