export type LanguageCode = 'en' | 'kn' | 'hi';

export type NavSectionId =
  | 'dashboard'
  | 'copilot'
  | 'transactions'
  | 'inventory'
  | 'customers'
  | 'cts'
  | 'credit-passport'
  | 'payment-shield'
  | 'dukan-raksha'
  | 'expiry-saver'
  | 'demand-forecast'
  | 'what-if'
  | 'supplier-checker'
  | 'buying-circle'
  | 'scheme-matcher'
  | 'reports'
  | 'settings';

export interface ShopProfile {
  id: string;
  shopId: string;
  userId: string;
  ownerName: string;
  businessName: string;
  email: string;
  mobile: string;
  category: string;
  location: string;
  preferredLanguage: LanguageCode;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  shopId: string;
  userId: string;
  name: string;
  category: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  expiryDate?: string;
  discountPercent?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionRecord {
  id: string;
  shopId: string;
  userId: string;
  type: 'sale' | 'purchase' | 'expense' | 'credit' | 'repayment';
  productId?: string;
  productName?: string;
  quantity?: number;
  unitPrice?: number;
  totalAmount: number;
  customerId?: string;
  customerName?: string;
  paymentMethod: 'cash' | 'upi' | 'credit' | 'bank';
  paymentReference?: string;
  notes?: string;
  transactionDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerRecord {
  id: string;
  shopId: string;
  userId: string;
  name: string;
  phone: string;
  address?: string;
  totalCredit: number;
  totalPaid: number;
  outstandingBalance: number;
  dueDate?: string;
  lastPaymentDate?: string;
  consentGiven: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerPaymentRecord {
  id: string;
  shopId: string;
  userId: string;
  customerId: string;
  customerName: string;
  amount: number;
  type: 'credit' | 'repayment';
  paymentMethod: 'cash' | 'upi' | 'credit' | 'bank';
  note?: string;
  paymentDate: string;
  createdAt?: unknown;
}

export interface SupplierRecord {
  id: string;
  shopId: string;
  userId: string;
  name: string;
  phone?: string;
  productName: string;
  unitPrice: number;
  deliveryCharge: number;
  creditTerms: string;
  deliveryDays: number;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BuyingGroupRecord {
  id: string;
  creatorUserId: string;
  creatorShopId: string;
  creatorShopName: string;
  location: string;
  productName: string;
  unit: string;
  targetQuantity: number;
  currentQuantity: number;
  individualPrice: number;
  groupPrice: number;
  status: 'open' | 'ordered' | 'completed';
  participantUserIds: string[];
  participantLabels: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BusinessReportRecord {
  id: string;
  shopId: string;
  userId: string;
  periodLabel: string;
  totalSales: number;
  totalExpenses: number;
  estimatedProfit: number;
  bestSelling?: string;
  slowMoving?: string;
  pendingPayments: number;
  risksSummary?: string;
  recommendations?: string;
  language: LanguageCode;
  narrativeText: string;
  createdAt?: unknown;
}

export interface SchemeRecommendationRecord {
  id: string;
  shopId: string;
  userId: string;
  schemeName: string;
  eligibilitySummary: string;
  requiredDocuments: string[];
  applicationSteps: string;
  officialUrl: string;
  lastCheckedDate: string;
  status: 'saved' | 'applied';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AlertRecord {
  id: string;
  shopId: string;
  userId: string;
  category: 'expense' | 'sales' | 'overdue' | 'cashflow' | 'overstock' | 'expiry' | 'low_stock';
  severity: 'high' | 'medium' | 'low';
  title: string;
  explanation: string;
  recommendedAction: string;
  status: 'active' | 'acknowledged' | 'resolved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AnalyticsSummary {
  todaySales: number;
  todayExpenses: number;
  todayProfit: number;
  weeklySales: number;
  weeklyExpenses: number;
  weeklyProfit: number;
  monthlySales: number;
  monthlyExpenses: number;
  totalPendingPayments: number;
  inventoryValue: number;
  lowStockCount: number;
  lowStockProducts: Product[];
  expiringCount: number;
  expiringProducts: Array<{
    product: Product;
    daysLeft: number;
    status: 'expired' | 'expiring_soon';
    estimatedLoss: number;
    suggestedDiscount: number;
    bundleIdea: string;
  }>;
  bestSelling: Array<{ name: string; units: number; revenue: number }>;
  slowMoving: Array<{ name: string; stock: number; unit: string }>;
  dailySeries: Array<{ date: string; sales: number; expenses: number; profit: number }>;
  customerTrustScores: Array<{
    customerId: string;
    customerName: string;
    score: number;
    category: 'Good' | 'Average' | 'Needs Attention';
    suggestedLimit: number;
    outstandingBalance: number;
    overdueDays: number;
    repaymentCount: number;
    reasons: string[];
    historySummary: string;
  }>;
  healthScore: {
    overall: number;
    breakdown: {
      profitability: { score: number; max: number };
      salesConsistency: { score: number; max: number };
      cashFlow: { score: number; max: number };
      inventoryManagement: { score: number; max: number };
      repaymentBehaviour: { score: number; max: number };
    };
    formulaNote: string;
  };
  risks: Array<{
    id: string;
    category: string;
    severity: 'high' | 'medium' | 'low';
    title: string;
    explanation: string;
    recommendedAction: string;
  }>;
  forecasts: Array<{
    productId: string;
    productName: string;
    unit: string;
    currentStock: number;
    minStock: number;
    dailyEstimate: number;
    weeklyEstimate: number;
    reorderQuantity: number;
    confidence: 'high' | 'medium' | 'low' | 'insufficient_data';
    status: 'normal' | 'low_stock_predicted' | 'overstock_warning';
    note: string;
  }>;
  passportMetrics: {
    totalVerifiedSales: number;
    salesConsistency: number;
    repaymentRate: number;
    transactionCount: number;
  };
}
