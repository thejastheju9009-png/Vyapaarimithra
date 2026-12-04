import { AppProvider, useApp } from './context/AppContext';
import { AuthScreen } from './components/AuthScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell } from './components/LayoutShell';
import { BuyingCirclePage } from './pages/BuyingCirclePage';
import { CopilotPage } from './pages/CopilotPage';
import { CreditPassportPage } from './pages/CreditPassportPage';
import { CustomersKhataPage } from './pages/CustomersKhataPage';
import { DashboardPage } from './pages/DashboardPage';
import { DemandForecastPage } from './pages/DemandForecastPage';
import { DukanRakshaPage } from './pages/DukanRakshaPage';
import { ExpirySaverPage } from './pages/ExpirySaverPage';
import { InventoryPage } from './pages/InventoryPage';
import { PaymentShieldPage } from './pages/PaymentShieldPage';
import { ReportsPage } from './pages/ReportsPage';
import { SchemeMatcherPage } from './pages/SchemeMatcherPage';
import { SettingsPage } from './pages/SettingsPage';
import { SupplierCheckerPage } from './pages/SupplierCheckerPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { VyapaarCtsPage } from './pages/VyapaarCtsPage';
import { WhatIfSimulatorPage } from './pages/WhatIfSimulatorPage';

function MainRouter() {
  const { authReady, user, shop, activeNav, isDemoMode } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F8FA] dark:bg-slate-950">
        <div className="text-sm font-medium text-slate-500">Loading VyaapaarMitra AI...</div>
      </div>
    );
  }

  if (!isDemoMode && !user) {
    return <AuthScreen />;
  }

  if (!isDemoMode && user && !shop) {
    return <AuthScreen needsShopOnboarding />;
  }

  const renderPage = () => {
    switch (activeNav) {
      case 'dashboard':
        return <DashboardPage />;
      case 'copilot':
        return <CopilotPage />;
      case 'transactions':
        return <TransactionsPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'customers':
        return <CustomersKhataPage />;
      case 'cts':
        return <VyapaarCtsPage />;
      case 'credit-passport':
        return <CreditPassportPage />;
      case 'payment-shield':
        return <PaymentShieldPage />;
      case 'dukan-raksha':
        return <DukanRakshaPage />;
      case 'expiry-saver':
        return <ExpirySaverPage />;
      case 'demand-forecast':
        return <DemandForecastPage />;
      case 'what-if':
        return <WhatIfSimulatorPage />;
      case 'supplier-checker':
        return <SupplierCheckerPage />;
      case 'buying-circle':
        return <BuyingCirclePage />;
      case 'scheme-matcher':
        return <SchemeMatcherPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <LayoutShell>{renderPage()}</LayoutShell>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
