import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import { updateLanguagePreference } from '../lib/shopOperations';
import {
  DEMO_BUYING_GROUPS,
  DEMO_CUSTOMER_PAYMENTS,
  DEMO_CUSTOMERS,
  DEMO_PRODUCTS,
  DEMO_SHOP,
  DEMO_SUPPLIERS,
  DEMO_TRANSACTIONS,
} from '../data/demoData';
import type {
  AnalyticsSummary,
  BusinessReportRecord,
  BuyingGroupRecord,
  CustomerPaymentRecord,
  CustomerRecord,
  LanguageCode,
  NavSectionId,
  Product,
  SchemeRecommendationRecord,
  ShopProfile,
  SupplierRecord,
  TransactionRecord,
} from '../types';

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  shop: ShopProfile | null;
  products: Product[];
  transactions: TransactionRecord[];
  customers: CustomerRecord[];
  customerPayments: CustomerPaymentRecord[];
  suppliers: SupplierRecord[];
  buyingGroups: BuyingGroupRecord[];
  reports: BusinessReportRecord[];
  savedSchemes: SchemeRecommendationRecord[];
  analytics: AnalyticsSummary | null;
  analyticsLoading: boolean;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  activeNav: NavSectionId;
  setActiveNav: (nav: NavSectionId) => void;
  isDemoMode: boolean;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  logout: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>;
  refreshAnalytics: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [, setAuthVersion] = useState(0);
  const [authReady, setAuthReady] = useState(false);

  const [realShop, setRealShop] = useState<ShopProfile | null>(null);
  const [realProducts, setRealProducts] = useState<Product[]>([]);
  const [realTransactions, setRealTransactions] = useState<TransactionRecord[]>([]);
  const [realCustomers, setRealCustomers] = useState<CustomerRecord[]>([]);
  const [realCustomerPayments, setRealCustomerPayments] = useState<CustomerPaymentRecord[]>([]);
  const [realSuppliers, setRealSuppliers] = useState<SupplierRecord[]>([]);
  const [realBuyingGroups, setRealBuyingGroups] = useState<BuyingGroupRecord[]>([]);
  const [realReports, setRealReports] = useState<BusinessReportRecord[]>([]);
  const [realSchemes, setRealSchemes] = useState<SchemeRecommendationRecord[]>([]);

  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoProducts, setDemoProducts] = useState<Product[]>(DEMO_PRODUCTS);
  const [demoTransactions, setDemoTransactions] = useState<TransactionRecord[]>(DEMO_TRANSACTIONS);
  const [demoCustomers, setDemoCustomers] = useState<CustomerRecord[]>(DEMO_CUSTOMERS);
  const [demoCustomerPayments, setDemoCustomerPayments] = useState<CustomerPaymentRecord[]>(DEMO_CUSTOMER_PAYMENTS);
  const [demoSuppliers, setDemoSuppliers] = useState<SupplierRecord[]>(DEMO_SUPPLIERS);
  const [demoBuyingGroups, setDemoBuyingGroups] = useState<BuyingGroupRecord[]>(DEMO_BUYING_GROUPS);

  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('vm_lang');
    return saved === 'kn' || saved === 'hi' ? saved : 'en';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('vm_theme') === 'dark';
  });

  const [activeNav, setActiveNav] = useState<NavSectionId>('dashboard');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('vm_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setRealShop(null);
        setRealProducts([]);
        setRealTransactions([]);
        setRealCustomers([]);
        setRealCustomerPayments([]);
        setRealSuppliers([]);
        setRealBuyingGroups([]);
        setRealReports([]);
        setRealSchemes([]);
      }
    });
    return () => unsub();
  }, []);

  // Attach Firestore listeners only after authReady && user
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const unsubShop = onSnapshot(
      query(collection(db, 'shops'), where('userId', '==', uid)),
      (snap) => {
        if (!snap.empty) {
          const d = snap.docs[0];
          const data = d.data() as Omit<ShopProfile, 'id'>;
          setRealShop({ id: d.id, ...data });
          if (data.preferredLanguage && !localStorage.getItem('vm_lang_manual')) {
            setLanguageState(data.preferredLanguage);
          }
        } else {
          setRealShop(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'shops')
    );

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), where('userId', '==', uid)),
      (snap) => {
        setRealProducts(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'products')
    );

    const unsubTx = onSnapshot(
      query(collection(db, 'transactions'), where('userId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TransactionRecord, 'id'>),
        }));
        list.sort((a, b) => (b.transactionDate || '').localeCompare(a.transactionDate || ''));
        setRealTransactions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    const unsubCustomers = onSnapshot(
      query(collection(db, 'customers'), where('userId', '==', uid)),
      (snap) => {
        setRealCustomers(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerRecord, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'customers')
    );

    const unsubCustPay = onSnapshot(
      query(collection(db, 'customer_payments'), where('userId', '==', uid)),
      (snap) => {
        setRealCustomerPayments(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerPaymentRecord, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'customer_payments')
    );

    const unsubSuppliers = onSnapshot(
      query(collection(db, 'suppliers'), where('userId', '==', uid)),
      (snap) => {
        setRealSuppliers(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupplierRecord, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'suppliers')
    );

    const unsubBuyingGroups = onSnapshot(
      query(collection(db, 'buying_groups'), where('status', '==', 'open')),
      (snap) => {
        setRealBuyingGroups(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BuyingGroupRecord, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'buying_groups')
    );

    const unsubReports = onSnapshot(
      query(collection(db, 'business_reports'), where('userId', '==', uid)),
      (snap) => {
        setRealReports(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BusinessReportRecord, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'business_reports')
    );

    const unsubSchemes = onSnapshot(
      query(collection(db, 'scheme_recommendations'), where('userId', '==', uid)),
      (snap) => {
        setRealSchemes(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SchemeRecommendationRecord, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'scheme_recommendations')
    );

    return () => {
      unsubShop();
      unsubProducts();
      unsubTx();
      unsubCustomers();
      unsubCustPay();
      unsubSuppliers();
      unsubBuyingGroups();
      unsubReports();
      unsubSchemes();
    };
  }, [authReady, user]);

  const shop = isDemoMode ? DEMO_SHOP : realShop;
  const products = isDemoMode ? demoProducts : realProducts;
  const transactions = isDemoMode ? demoTransactions : realTransactions;
  const customers = isDemoMode ? demoCustomers : realCustomers;
  const customerPayments = isDemoMode ? demoCustomerPayments : realCustomerPayments;
  const suppliers = isDemoMode ? demoSuppliers : realSuppliers;
  const buyingGroups = isDemoMode ? demoBuyingGroups : realBuyingGroups;

  const apiFetch = useCallback(
    async (url: string, init?: RequestInit): Promise<Response> => {
      const headers = new Headers(init?.headers || {});
      if (!headers.has('Content-Type') && !(init?.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
      }
      if (isDemoMode || !user) {
        headers.set('x-demo-mode', 'true');
      } else {
        const token = await user.getIdToken();
        headers.set('Authorization', `Bearer ${token}`);
      }
      return fetch(url, { ...init, headers });
    },
    [isDemoMode, user]
  );

  const refreshAnalytics = useCallback(async () => {
    if (!isDemoMode && (!user || !realShop)) return;
    setAnalyticsLoading(true);
    try {
      const resp = await apiFetch('/api/analytics/summary', {
        method: 'POST',
        body: JSON.stringify({
          products,
          transactions,
          customers,
          customerPayments,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as AnalyticsSummary;
        setAnalytics(data);
      }
    } catch (err) {
      console.error('Failed to compute analytics:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [apiFetch, customers, customerPayments, isDemoMode, products, realShop, transactions, user]);

  useEffect(() => {
    refreshAnalytics();
  }, [refreshAnalytics]);

  const setLanguage = useCallback(
    (lang: LanguageCode) => {
      setLanguageState(lang);
      localStorage.setItem('vm_lang', lang);
      localStorage.setItem('vm_lang_manual', '1');
      if (user && !isDemoMode && realShop) {
        updateLanguagePreference(user.uid, realShop.shopId, lang).catch(() => {});
      }
    },
    [isDemoMode, realShop, user]
  );

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const enterDemoMode = useCallback(() => {
    setDemoProducts(DEMO_PRODUCTS);
    setDemoTransactions(DEMO_TRANSACTIONS);
    setDemoCustomers(DEMO_CUSTOMERS);
    setDemoCustomerPayments(DEMO_CUSTOMER_PAYMENTS);
    setDemoSuppliers(DEMO_SUPPLIERS);
    setDemoBuyingGroups(DEMO_BUYING_GROUPS);
    setIsDemoMode(true);
    setActiveNav('dashboard');
  }, []);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
  }, []);

  const logout = useCallback(async () => {
    setIsDemoMode(false);
    await signOut(auth);
  }, []);

  const refreshAuthUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setUser(auth.currentUser);
    setAuthVersion((v) => v + 1);
    return Boolean(auth.currentUser.emailVerified);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authReady,
      shop,
      products,
      transactions,
      customers,
      customerPayments,
      suppliers,
      buyingGroups,
      reports: realReports,
      savedSchemes: realSchemes,
      analytics,
      analyticsLoading,
      language,
      setLanguage,
      darkMode,
      toggleDarkMode,
      activeNav,
      setActiveNav,
      isDemoMode,
      enterDemoMode,
      exitDemoMode,
      logout,
      refreshAuthUser,
      apiFetch,
      refreshAnalytics,
    }),
    [
      user,
      authReady,
      shop,
      products,
      transactions,
      customers,
      customerPayments,
      suppliers,
      buyingGroups,
      realReports,
      realSchemes,
      analytics,
      analyticsLoading,
      language,
      setLanguage,
      darkMode,
      toggleDarkMode,
      activeNav,
      isDemoMode,
      enterDemoMode,
      exitDemoMode,
      logout,
      refreshAuthUser,
      apiFetch,
      refreshAnalytics,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
