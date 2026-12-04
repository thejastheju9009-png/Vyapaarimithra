import { useEffect, useState } from 'react';
import { BookmarkCheck, ExternalLink, Landmark } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { saveSchemeRecommendationInFirestore } from '../lib/shopOperations';

interface MatchedScheme {
  id: string;
  name: string;
  ministry: string;
  summary: string;
  eligibility: string[];
  requiredDocuments: string[];
  applicationSteps: string;
  officialUrl: string;
  lastCheckedDate: string;
  matchReason: string;
}

export function SchemeMatcherPage() {
  const { user, shop, savedSchemes, apiFetch, isDemoMode } = useApp();
  const [businessAgeMonths, setBusinessAgeMonths] = useState(24);
  const [isWomanOrScSt, setIsWomanOrScSt] = useState(false);
  const [isStreetVendor, setIsStreetVendor] = useState(false);
  const [hasUdyam, setHasUdyam] = useState(false);

  const [schemes, setSchemes] = useState<MatchedScheme[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const runMatcher = async () => {
    const resp = await apiFetch('/api/schemes/match', {
      method: 'POST',
      body: JSON.stringify({
        businessCategory: shop?.category || 'Kirana & Grocery',
        businessAgeMonths,
        isWomanOrScSt,
        isStreetVendor,
        hasUdyam,
      }),
    });
    if (resp.ok) {
      const data = await resp.json();
      setSchemes(data.schemes || []);
      setDisclaimer(data.disclaimer || '');
    }
  };

  useEffect(() => {
    runMatcher();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveScheme = async (scheme: MatchedScheme) => {
    if (isDemoMode || !user || !shop) {
      setSavedNotice('Sign in to save scheme checklists to your shop account.');
      return;
    }
    await saveSchemeRecommendationInFirestore(user.uid, shop.shopId, scheme);
    setSavedNotice(`Saved "${scheme.name}" to your scheme checklist.`);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Landmark className="w-5 h-5 text-[#16A36A]" />
          <h2 className="font-display font-bold text-xl">Government Scheme Matcher</h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Discover official Government of India MSME and micro-retail schemes with verified portal links, required documents, and eligibility criteria.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm pt-2">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Business Age (Months)</label>
            <input
              type="number"
              min="0"
              value={businessAgeMonths}
              onChange={(e) => setBusinessAgeMonths(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono-num"
            />
          </div>
          <label className="flex items-center gap-2 text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700">
            <input
              type="checkbox"
              checked={hasUdyam}
              onChange={(e) => setHasUdyam(e.target.checked)}
            />
            <span>Already have Udyam MSME Registration</span>
          </label>
          <label className="flex items-center gap-2 text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700">
            <input
              type="checkbox"
              checked={isStreetVendor}
              onChange={(e) => setIsStreetVendor(e.target.checked)}
            />
            <span>Street Stall / Micro Vendor</span>
          </label>
          <label className="flex items-center gap-2 text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-700">
            <input
              type="checkbox"
              checked={isWomanOrScSt}
              onChange={(e) => setIsWomanOrScSt(e.target.checked)}
            />
            <span>Woman / SC / ST Entrepreneur</span>
          </label>
        </div>

        <button
          type="button"
          onClick={runMatcher}
          className="px-4 py-2.5 rounded-xl bg-[#16A36A] text-white text-sm font-semibold"
        >
          Update Matching Schemes
        </button>

        {disclaimer && (
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
            {disclaimer}
          </div>
        )}
        {savedNotice && (
          <div className="p-3 rounded-xl bg-[#E8F7EF] text-xs text-emerald-800">{savedNotice}</div>
        )}
      </section>

      <div className="space-y-4">
        {schemes.map((s) => {
          const isSaved = savedSchemes.some((rec) => rec.schemeName === s.name);
          return (
            <div
              key={s.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500">
                    {s.ministry} · Last checked: {s.lastCheckedDate}
                  </div>
                  <h3 className="font-display font-bold text-lg mt-0.5">{s.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveScheme(s)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
                >
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#16A36A]" />
                  <span>{isSaved ? 'Saved' : 'Save Checklist'}</span>
                </button>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300">{s.summary}</p>
              <div className="text-xs font-medium text-[#16A36A]">{s.matchReason}</div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2">
                <div>
                  <div className="font-semibold mb-1">Eligibility Criteria:</div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {s.eligibility.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold mb-1">Required Documents:</div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {s.requiredDocuments.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-300">
                  <strong>How to apply:</strong> {s.applicationSteps}
                </span>
                <a
                  href={s.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#16A36A] hover:underline shrink-0"
                >
                  <span>Official Portal ({s.officialUrl})</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
