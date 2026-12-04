export interface ProductInput {
  id: string;
  name: string;
  category: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  expiryDate?: string;
  discountPercent?: number;
}

export interface TransactionInput {
  id: string;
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
}

export interface CustomerInput {
  id: string;
  name: string;
  phone: string;
  totalCredit: number;
  totalPaid: number;
  outstandingBalance: number;
  dueDate?: string;
  lastPaymentDate?: string;
  consentGiven: boolean;
}

export interface CustomerPaymentInput {
  id: string;
  customerId: string;
  amount: number;
  type: 'credit' | 'repayment';
  paymentDate: string;
}

export interface SupplierInput {
  id?: string;
  name: string;
  productName: string;
  unitPrice: number;
  deliveryCharge: number;
  creditTerms: string;
  deliveryDays: number;
  notes?: string;
}

function daysBetween(dateA: Date, dateB: Date): number {
  return Math.floor((dateB.getTime() - dateA.getTime()) / (1000 * 60 * 60 * 24));
}

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function computeBusinessAnalytics(
  products: ProductInput[],
  transactions: TransactionInput[],
  customers: CustomerInput[],
  customerPayments: CustomerPaymentInput[],
  referenceDateStr?: string
) {
  const now = referenceDateStr ? new Date(referenceDateStr) : new Date();
  const todayStr = toISODate(now);
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 6);
  const monthPrefix = todayStr.slice(0, 7);

  let todaySales = 0;
  let todayExpenses = 0;
  let todayCogs = 0;
  let weeklySales = 0;
  let weeklyExpenses = 0;
  let weeklyCogs = 0;
  let monthlySales = 0;
  let monthlyExpenses = 0;
  let cashInflow = 0;
  let cashOutflow = 0;

  const productMap = new Map<string, ProductInput>();
  for (const p of products) {
    productMap.set(p.id, p);
    productMap.set(p.name.trim().toLowerCase(), p);
  }

  const productSalesUnits = new Map<string, { name: string; units: number; revenue: number; days: Set<string> }>();
  const dailySeriesMap = new Map<string, { date: string; sales: number; expenses: number; profit: number }>();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = toISODate(d);
    dailySeriesMap.set(key, { date: key, sales: 0, expenses: 0, profit: 0 });
  }

  const salesDatesSet = new Set<string>();
  const prevWeekStart = new Date(now);
  prevWeekStart.setDate(now.getDate() - 13);
  let prevWeekSales = 0;
  let prevWeekExpenses = 0;

  for (const tx of transactions) {
    const dStr = (tx.transactionDate || todayStr).slice(0, 10);
    const txDate = new Date(dStr);
    const amount = Number(tx.totalAmount) || 0;
    const qty = Number(tx.quantity) || 0;

    let itemCost = 0;
    if (tx.type === 'sale' || tx.type === 'credit') {
      const matched: ProductInput | undefined =
        (tx.productId ? productMap.get(tx.productId) : undefined) ||
        (tx.productName ? productMap.get(tx.productName.trim().toLowerCase()) : undefined);
      if (matched && qty > 0) {
        itemCost = matched.costPrice * qty;
      } else {
        // If product cost isn't linked, do not fabricate margin—use 0 COGS unless known
        itemCost = 0;
      }

      if (tx.productName || tx.productId) {
        const key = matched?.id || tx.productName || 'unknown';
        const label = matched?.name || tx.productName || 'Item';
        const existing = productSalesUnits.get(key) || {
          name: label,
          units: 0,
          revenue: 0,
          days: new Set<string>(),
        };
        existing.units += qty > 0 ? qty : 1;
        existing.revenue += amount;
        existing.days.add(dStr);
        productSalesUnits.set(key, existing);
      }

      salesDatesSet.add(dStr);
    }

    if (dStr === todayStr) {
      if (tx.type === 'sale' || tx.type === 'credit') {
        todaySales += amount;
        todayCogs += itemCost;
      } else if (tx.type === 'expense' || tx.type === 'purchase') {
        todayExpenses += amount;
      }
    }

    if (txDate >= weekAgo && txDate <= now) {
      if (tx.type === 'sale' || tx.type === 'credit') {
        weeklySales += amount;
        weeklyCogs += itemCost;
      } else if (tx.type === 'expense' || tx.type === 'purchase') {
        weeklyExpenses += amount;
      }
    } else if (txDate >= prevWeekStart && txDate < weekAgo) {
      if (tx.type === 'sale' || tx.type === 'credit') prevWeekSales += amount;
      if (tx.type === 'expense' || tx.type === 'purchase') prevWeekExpenses += amount;
    }

    if (dStr.startsWith(monthPrefix)) {
      if (tx.type === 'sale' || tx.type === 'credit') monthlySales += amount;
      if (tx.type === 'expense' || tx.type === 'purchase') monthlyExpenses += amount;
    }

    if (tx.type === 'sale' || tx.type === 'repayment') {
      if (tx.paymentMethod !== 'credit') cashInflow += amount;
    } else if (tx.type === 'expense' || tx.type === 'purchase') {
      cashOutflow += amount;
    }

    const bucket = dailySeriesMap.get(dStr);
    if (bucket) {
      if (tx.type === 'sale' || tx.type === 'credit') {
        bucket.sales += amount;
        bucket.profit += amount - itemCost;
      } else if (tx.type === 'expense' || tx.type === 'purchase') {
        bucket.expenses += amount;
        bucket.profit -= amount;
      }
    }
  }

  // Estimated profit = Sales - COGS (when known) - Operating Expenses (excludes inventory restock purchases if COGS already accounted, or sales - expenses when COGS is 0)
  const todayProfit = todayCogs > 0 ? todaySales - todayCogs - todayExpenses : todaySales - todayExpenses;
  const weeklyProfit = weeklyCogs > 0 ? weeklySales - weeklyCogs - weeklyExpenses : weeklySales - weeklyExpenses;

  const totalPendingPayments = customers.reduce(
    (sum, c) => sum + Math.max(0, Number(c.outstandingBalance) || 0),
    0
  );

  const inventoryValue = products.reduce(
    (sum, p) => sum + Math.max(0, Number(p.stock) || 0) * Math.max(0, Number(p.costPrice) || 0),
    0
  );

  const lowStockProducts = products.filter((p) => Number(p.stock) <= Number(p.minStock));

  const expiringProducts: Array<{
    product: ProductInput;
    daysLeft: number;
    status: 'expired' | 'expiring_soon';
    estimatedLoss: number;
    suggestedDiscount: number;
    bundleIdea: string;
  }> = [];

  for (const p of products) {
    if (!p.expiryDate) continue;
    const exp = new Date(p.expiryDate);
    if (Number.isNaN(exp.getTime())) continue;
    const daysLeft = daysBetween(now, exp);
    if (daysLeft <= 14) {
      const estimatedLoss = Math.max(0, p.stock) * Math.max(0, p.costPrice);
      const suggestedDiscount = daysLeft <= 0 ? 50 : daysLeft <= 3 ? 30 : daysLeft <= 7 ? 20 : 10;
      const companion = products.find(
        (other) => other.id !== p.id && other.stock > 0 && other.category !== p.category
      );
      const bundleIdea = companion
        ? `Pair ${p.name} with ${companion.name} as a value combo`
        : `Offer multi-pack discount on ${p.name} at checkout`;
      expiringProducts.push({
        product: p,
        daysLeft,
        status: daysLeft <= 0 ? 'expired' : 'expiring_soon',
        estimatedLoss,
        suggestedDiscount,
        bundleIdea,
      });
    }
  }

  expiringProducts.sort((a, b) => a.daysLeft - b.daysLeft);

  // Best-selling & slow-moving
  const rankedSales = Array.from(productSalesUnits.values()).sort((a, b) => b.units - a.units);
  const bestSelling = rankedSales.slice(0, 5);
  const soldNames = new Set(rankedSales.map((r) => r.name.toLowerCase()));
  const slowMoving = products
    .filter((p) => !soldNames.has(p.name.trim().toLowerCase()) || (productSalesUnits.get(p.id)?.units || 0) <= 1)
    .slice(0, 5)
    .map((p) => ({ name: p.name, stock: p.stock, unit: p.unit }));

  // Vyapaar CTS (Customer Trust Score 0-100) internal shopkeeper indicator
  const customerTrustScores = customers.map((c) => {
    const cPayments = customerPayments.filter((p) => p.customerId === c.id);
    const repayments = cPayments.filter((p) => p.type === 'repayment');
    const credits = cPayments.filter((p) => p.type === 'credit');
    const repaymentRatio = c.totalCredit > 0 ? Math.min(1, c.totalPaid / c.totalCredit) : 1;

    let overdueDays = 0;
    if (c.dueDate && c.outstandingBalance > 0) {
      const due = new Date(c.dueDate);
      if (!Number.isNaN(due.getTime()) && now > due) {
        overdueDays = daysBetween(due, now);
      }
    }

    // Transparent scoring breakdown (0-100)
    const repaymentPoints = Math.round(repaymentRatio * 45); // up to 45 pts
    const consistencyPoints = Math.min(25, repayments.length * 6 + (credits.length > 0 && repayments.length > 0 ? 7 : 0)); // up to 25 pts
    const overduePenalty = overdueDays > 30 ? 30 : overdueDays > 14 ? 20 : overdueDays > 0 ? 10 : 0;
    const balancePenalty = c.outstandingBalance > 10000 ? 10 : c.outstandingBalance > 5000 ? 5 : 0;
    const basePoints = 30 - overduePenalty - balancePenalty;

    const score = Math.max(0, Math.min(100, repaymentPoints + consistencyPoints + basePoints));
    const category: 'Good' | 'Average' | 'Needs Attention' =
      score >= 75 ? 'Good' : score >= 50 ? 'Average' : 'Needs Attention';

    const reasons: string[] = [
      `Repayment ratio: ${Math.round(repaymentRatio * 100)}% (₹${c.totalPaid} repaid of ₹${c.totalCredit})`,
      `Verified repayments recorded: ${repayments.length}`,
      overdueDays > 0
        ? `Overdue by ${overdueDays} days (-${overduePenalty} pts)`
        : 'No overdue dues on record',
    ];
    if (c.outstandingBalance > 5000) {
      reasons.push(`Current outstanding balance is ₹${c.outstandingBalance} (-${balancePenalty} pts)`);
    }

    const suggestedLimit =
      category === 'Good' ? 10000 : category === 'Average' ? 4000 : 1000;

    return {
      customerId: c.id,
      customerName: c.name,
      score,
      category,
      suggestedLimit,
      outstandingBalance: c.outstandingBalance,
      overdueDays,
      repaymentCount: repayments.length,
      reasons,
      historySummary: `${repayments.length} repayments · ₹${c.outstandingBalance} due`,
    };
  });

  // Business Health Score (0-100) with transparent method
  const hasTransactions = transactions.length > 0;
  const profitabilityScore =
    !hasTransactions
      ? 0
      : weeklySales > 0
      ? Math.max(0, Math.min(25, Math.round(((weeklySales - weeklyExpenses) / Math.max(1, weeklySales)) * 35)))
      : 5;
  const consistencyScore = Math.min(20, salesDatesSet.size * 3);
  const cashFlowScore =
    !hasTransactions
      ? 0
      : cashInflow >= cashOutflow
      ? 20
      : Math.max(4, Math.round((cashInflow / Math.max(1, cashOutflow)) * 20));
  const healthyStockRatio =
    products.length > 0
      ? (products.length - lowStockProducts.length - expiringProducts.filter((e) => e.daysLeft <= 0).length) /
        products.length
      : 0;
  const inventoryScore = products.length > 0 ? Math.max(0, Math.min(20, Math.round(healthyStockRatio * 20))) : 0;
  const avgCts =
    customerTrustScores.length > 0
      ? customerTrustScores.reduce((s, c) => s + c.score, 0) / customerTrustScores.length
      : 75;
  const repaymentBehaviourScore =
    customers.length > 0 ? Math.round((avgCts / 100) * 15) : hasTransactions ? 12 : 0;

  const healthScore = Math.max(
    0,
    Math.min(100, profitabilityScore + consistencyScore + cashFlowScore + inventoryScore + repaymentBehaviourScore)
  );

  // Dukan Raksha Risk Monitoring
  const risks: Array<{
    id: string;
    category: 'expense' | 'sales' | 'overdue' | 'cashflow' | 'overstock' | 'expiry' | 'low_stock';
    severity: 'high' | 'medium' | 'low';
    title: string;
    explanation: string;
    recommendedAction: string;
  }> = [];

  if (prevWeekExpenses > 0 && weeklyExpenses > prevWeekExpenses * 1.25) {
    risks.push({
      id: 'risk-expense-spike',
      category: 'expense',
      severity: 'high',
      title: 'Weekly expenses rising faster than previous week',
      explanation: `This week expenses (₹${weeklyExpenses.toFixed(0)}) are more than 25% higher than last week (₹${prevWeekExpenses.toFixed(0)}).`,
      recommendedAction: 'Audit non-inventory expenses and compare supplier quotes before next restock.',
    });
  }
  if (prevWeekSales > 0 && weeklySales < prevWeekSales * 0.75) {
    risks.push({
      id: 'risk-sales-drop',
      category: 'sales',
      severity: 'high',
      title: 'Sales decline detected',
      explanation: `Weekly sales (₹${weeklySales.toFixed(0)}) dropped over 25% compared to last week (₹${prevWeekSales.toFixed(0)}).`,
      recommendedAction: 'Promote fast-moving staples and send polite reminders to regular customers.',
    });
  }
  const overdueCustomers = customerTrustScores.filter((c) => c.overdueDays > 0);
  if (overdueCustomers.length > 0) {
    const overdueTotal = overdueCustomers.reduce((s, c) => s + c.outstandingBalance, 0);
    risks.push({
      id: 'risk-overdue-khata',
      category: 'overdue',
      severity: overdueTotal > 5000 ? 'high' : 'medium',
      title: `${overdueCustomers.length} overdue customer Khata accounts`,
      explanation: `₹${overdueTotal.toFixed(0)} is overdue across ${overdueCustomers.map((c) => c.customerName).join(', ')}.`,
      recommendedAction: 'Send payment reminders with customer consent and pause additional credit until partial repayment.',
    });
  }
  if (cashOutflow > cashInflow && transactions.length > 0) {
    risks.push({
      id: 'risk-cashflow',
      category: 'cashflow',
      severity: 'medium',
      title: 'Tight cash availability this period',
      explanation: `Cash outflow (₹${cashOutflow.toFixed(0)}) exceeds cash inflow (₹${cashInflow.toFixed(0)}).`,
      recommendedAction: 'Encourage UPI/cash settlements and collect pending Khata dues before bulk purchases.',
    });
  }
  if (lowStockProducts.length > 0) {
    risks.push({
      id: 'risk-low-stock',
      category: 'low_stock',
      severity: 'medium',
      title: `${lowStockProducts.length} products below minimum stock`,
      explanation: `Low stock items: ${lowStockProducts.slice(0, 4).map((p) => `${p.name} (${p.stock} ${p.unit})`).join(', ')}.`,
      recommendedAction: 'Place reorder using Supplier Fairness Checker or Neighbourhood Buying Circle.',
    });
  }
  const overstocked = products.filter((p) => p.minStock > 0 && p.stock > p.minStock * 6);
  if (overstocked.length > 0) {
    risks.push({
      id: 'risk-overstock',
      category: 'overstock',
      severity: 'low',
      title: `${overstocked.length} products have excess inventory`,
      explanation: `Capital tied up in high stock: ${overstocked.slice(0, 3).map((p) => `${p.name} (${p.stock} ${p.unit})`).join(', ')}.`,
      recommendedAction: 'Pause reorders for these items and create bundle offers to free working capital.',
    });
  }
  if (expiringProducts.length > 0) {
    const expiredCount = expiringProducts.filter((e) => e.daysLeft <= 0).length;
    risks.push({
      id: 'risk-expiry',
      category: 'expiry',
      severity: expiredCount > 0 ? 'high' : 'medium',
      title: `${expiringProducts.length} products expired or expiring within 14 days`,
      explanation: `At-risk stock value is ₹${expiringProducts.reduce((s, e) => s + e.estimatedLoss, 0).toFixed(0)}.`,
      recommendedAction: 'Open Expiry Saver Rescue Mode to approve rescue discounts or bundles.',
    });
  }

  // Demand Forecasting (estimates only; honest about insufficient data)
  const forecasts = products.map((p) => {
    const stats = productSalesUnits.get(p.id) || productSalesUnits.get(p.name.trim().toLowerCase());
    const activeDays = stats?.days.size || 0;
    const totalSold = stats?.units || 0;

    if (activeDays < 2 || totalSold < 2) {
      return {
        productId: p.id,
        productName: p.name,
        unit: p.unit,
        currentStock: p.stock,
        minStock: p.minStock,
        dailyEstimate: 0,
        weeklyEstimate: 0,
        reorderQuantity: p.stock <= p.minStock ? Math.max(0, p.minStock * 2 - p.stock) : 0,
        confidence: 'insufficient_data' as const,
        status: p.stock <= p.minStock ? ('low_stock_predicted' as const) : ('normal' as const),
        note: 'Insufficient sales history (need at least 2 distinct sales days for reliable demand estimation).',
      };
    }

    const spanDays = Math.max(3, Math.min(14, activeDays + 2));
    const dailyRate = Number((totalSold / spanDays).toFixed(1));
    const weeklyEstimate = Math.ceil(dailyRate * 7);
    const projectedAfterWeek = p.stock - weeklyEstimate;
    const reorderQuantity = projectedAfterWeek < p.minStock ? Math.max(0, weeklyEstimate + p.minStock - p.stock) : 0;
    const status =
      projectedAfterWeek <= p.minStock
        ? ('low_stock_predicted' as const)
        : p.stock > weeklyEstimate * 4 && p.stock > p.minStock * 3
        ? ('overstock_warning' as const)
        : ('normal' as const);
    const confidence = activeDays >= 5 ? ('high' as const) : activeDays >= 3 ? ('medium' as const) : ('low' as const);

    return {
      productId: p.id,
      productName: p.name,
      unit: p.unit,
      currentStock: p.stock,
      minStock: p.minStock,
      dailyEstimate: dailyRate,
      weeklyEstimate,
      reorderQuantity,
      confidence,
      status,
      note: `Estimated from ${totalSold} ${p.unit} sold across ${activeDays} sales days. Forecast is an estimate.`,
    };
  });

  const salesConsistency = Math.min(100, Math.round((salesDatesSet.size / 7) * 100));
  const totalCreditGiven = customers.reduce((s, c) => s + (Number(c.totalCredit) || 0), 0);
  const totalRepaid = customers.reduce((s, c) => s + (Number(c.totalPaid) || 0), 0);
  const repaymentRate = totalCreditGiven > 0 ? Math.min(100, Math.round((totalRepaid / totalCreditGiven) * 100)) : 100;

  return {
    todaySales,
    todayExpenses,
    todayProfit,
    weeklySales,
    weeklyExpenses,
    weeklyProfit,
    monthlySales,
    monthlyExpenses,
    totalPendingPayments,
    inventoryValue,
    lowStockCount: lowStockProducts.length,
    lowStockProducts,
    expiringCount: expiringProducts.length,
    expiringProducts,
    bestSelling,
    slowMoving,
    dailySeries: Array.from(dailySeriesMap.values()),
    customerTrustScores,
    healthScore: {
      overall: healthScore,
      breakdown: {
        profitability: { score: profitabilityScore, max: 25 },
        salesConsistency: { score: consistencyScore, max: 20 },
        cashFlow: { score: cashFlowScore, max: 20 },
        inventoryManagement: { score: inventoryScore, max: 20 },
        repaymentBehaviour: { score: repaymentBehaviourScore, max: 15 },
      },
      formulaNote:
        'Calculated transparently from actual database records: Profitability (25) + Sales Consistency (20) + Cash Flow (20) + Inventory Health (20) + Customer Repayment Behaviour (15).',
    },
    risks,
    forecasts,
    passportMetrics: {
      totalVerifiedSales: monthlySales || weeklySales,
      salesConsistency,
      repaymentRate,
      transactionCount: transactions.length,
    },
  };
}

export function runWhatIfSimulation(
  base: {
    weeklySales: number;
    weeklyExpenses: number;
    weeklyProfit: number;
    inventoryValue: number;
    cashAvailable: number;
  },
  params: {
    discountPercent: number;
    expectedVolumeLiftPercent: number;
    extraPurchaseCost: number;
    priceChangePercent: number;
    delayedCustomerAmount: number;
  }
) {
  const discountFactor = 1 - Math.max(0, Math.min(80, params.discountPercent)) / 100;
  const priceFactor = 1 + Math.max(-50, Math.min(100, params.priceChangePercent)) / 100;
  const volumeFactor = 1 + Math.max(-50, Math.min(200, params.expectedVolumeLiftPercent)) / 100;

  const simulatedRevenue = Math.round(base.weeklySales * discountFactor * priceFactor * volumeFactor);
  const simulatedExpenses = Math.round(base.weeklyExpenses + Math.max(0, params.extraPurchaseCost));
  const simulatedGrossProfit = Math.round(
    base.weeklyProfit + (simulatedRevenue - base.weeklySales) * 0.25 - Math.max(0, params.extraPurchaseCost) * 0.1
  );
  const simulatedInventoryValue = Math.round(
    Math.max(0, base.inventoryValue + Math.max(0, params.extraPurchaseCost) - (simulatedRevenue - base.weeklySales) * 0.7)
  );
  const simulatedCashFlow = Math.round(
    base.cashAvailable + (simulatedRevenue - base.weeklySales) - Math.max(0, params.extraPurchaseCost) - Math.max(0, params.delayedCustomerAmount)
  );

  return {
    isSimulation: true,
    label: 'Simulated Estimate — Actual business records are unchanged',
    baseline: base,
    simulated: {
      revenue: simulatedRevenue,
      expenses: simulatedExpenses,
      grossProfit: simulatedGrossProfit,
      inventoryValue: simulatedInventoryValue,
      cashFlow: simulatedCashFlow,
    },
    deltas: {
      revenue: simulatedRevenue - base.weeklySales,
      expenses: simulatedExpenses - base.weeklyExpenses,
      grossProfit: simulatedGrossProfit - base.weeklyProfit,
      inventoryValue: simulatedInventoryValue - base.inventoryValue,
      cashFlow: simulatedCashFlow - base.cashAvailable,
    },
  };
}

export function compareSuppliers(suppliers: SupplierInput[], orderQuantity: number) {
  const qty = Math.max(1, orderQuantity);
  const evaluated = suppliers.map((s) => {
    const goodsCost = s.unitPrice * qty;
    const totalLandedCost = goodsCost + (Number(s.deliveryCharge) || 0);
    const landedPerUnit = Number((totalLandedCost / qty).toFixed(2));
    return {
      ...s,
      quantity: qty,
      goodsCost,
      totalLandedCost,
      landedPerUnit,
    };
  });

  evaluated.sort((a, b) => a.totalLandedCost - b.totalLandedCost || a.deliveryDays - b.deliveryDays);

  const recommended = evaluated[0] || null;
  const highestCost = evaluated[evaluated.length - 1]?.totalLandedCost || 0;
  const maxSavings = recommended ? Math.max(0, highestCost - recommended.totalLandedCost) : 0;

  return {
    evaluated,
    recommended,
    maxSavings,
    note: 'Calculated strictly from supplier quotes entered by you. No prices or ratings are estimated or invented.',
  };
}

export interface OfficialScheme {
  id: string;
  name: string;
  ministry: string;
  summary: string;
  eligibility: string[];
  requiredDocuments: string[];
  applicationSteps: string;
  officialUrl: string;
  lastCheckedDate: string;
  categories: string[];
}

export const VERIFIED_INDIAN_SCHEMES: OfficialScheme[] = [
  {
    id: 'pm-svanidhi',
    name: 'PM SVANidhi (PM Street Vendor AtmaNirbhar Nidhi)',
    ministry: 'Ministry of Housing and Urban Affairs, Govt. of India',
    summary: 'Micro-credit working capital facility for street vendors and small neighbourhood micro-merchants with interest subsidy and digital payment incentives.',
    eligibility: [
      'Urban/peri-urban street vendors and micro-retailers operating before specified cut-off criteria',
      'Possess Certificate of Vending / ID or Letter of Recommendation from ULB/TVC',
    ],
    requiredDocuments: ['Aadhaar Card', 'Voter ID / Vending Certificate', 'Bank Account Passbook', 'Active Mobile Number'],
    applicationSteps: 'Apply online via the official PM SVANidhi portal or visit your nearest Common Service Centre (CSC) / Urban Local Body.',
    officialUrl: 'https://pmsvanidhi.mohua.gov.in/',
    lastCheckedDate: '2026-12-01',
    categories: ['Kirana & Grocery', 'Vegetables & Fruits', 'Street Vendor / Stall', 'General Store'],
  },
  {
    id: 'pmmy-mudra',
    name: 'Pradhan Mantri Mudra Yojana (PMMY) — Shishu / Kishore / Tarun',
    ministry: 'Ministry of Finance, Govt. of India',
    summary: 'Collateral-free micro-enterprise credit support through Banks, NBFCs, and MFIs for non-corporate small businesses including Kirana shops and retail traders.',
    eligibility: [
      'Any Indian citizen with a viable non-farm small retail, trading, or micro-manufacturing business plan',
      'No existing loan default with any bank or financial institution',
    ],
    requiredDocuments: ['Identity & Address Proof (Aadhaar/PAN)', 'Business Proof / Shop Registration', '6-Month Bank Statement', 'Quotations for Equipment/Stock'],
    applicationSteps: 'Apply through JanSamarth national portal or submit Mudra application form at a participating PSU/Private Bank branch.',
    officialUrl: 'https://www.jansamarth.in/',
    lastCheckedDate: '2026-12-01',
    categories: ['Kirana & Grocery', 'General Store', 'Wholesale', 'Pharmacy', 'Hardware', 'Textiles'],
  },
  {
    id: 'udyam-msme',
    name: 'Udyam Registration (MSME Retail & Wholesale Recognition)',
    ministry: 'Ministry of Micro, Small and Medium Enterprises, Govt. of India',
    summary: 'Free, paperless government registration for micro and small enterprises (including retail and wholesale trade for priority sector lending benefits).',
    eligibility: [
      'Micro, Small, or Medium enterprise meeting investment and turnover thresholds',
      'Valid Aadhaar number of proprietor/authorized signatory and PAN',
    ],
    requiredDocuments: ['Aadhaar Card', 'PAN Card', 'Business Bank Account Details', 'Shop Address & NIC Code'],
    applicationSteps: 'Complete zero-fee Aadhaar OTP registration strictly on the official udyamregistration.gov.in portal.',
    officialUrl: 'https://udyamregistration.gov.in/',
    lastCheckedDate: '2026-12-01',
    categories: ['Kirana & Grocery', 'General Store', 'Wholesale', 'Pharmacy', 'Hardware', 'Textiles', 'Electronics'],
  },
  {
    id: 'pmegp',
    name: 'Prime Minister Employment Generation Programme (PMEGP)',
    ministry: 'Ministry of MSME / KVIC, Govt. of India',
    summary: 'Credit-linked subsidy scheme for setting up new micro-enterprises in non-farm sectors across rural and urban India.',
    eligibility: [
      'Individuals above 18 years of age',
      'For projects above ₹10 lakh (manufacturing) or ₹5 lakh (service/business), minimum VIII standard pass',
      'New enterprise units only (existing units already assisted under other subsidy schemes are ineligible)',
    ],
    requiredDocuments: ['Aadhaar Card', 'PAN Card', 'Project Report', 'Educational Qualification Certificate', 'Rural/Social Category Certificate (if applicable)'],
    applicationSteps: 'Register online via KVIC PMEGP e-Portal and submit application for DIC/KVIC screening before bank appraisal.',
    officialUrl: 'https://www.kviconline.gov.in/pmegpeportal/',
    lastCheckedDate: '2026-12-01',
    categories: ['General Store', 'Wholesale', 'Hardware', 'Textiles', 'Food Processing'],
  },
  {
    id: 'standup-india',
    name: 'Stand-Up India Scheme',
    ministry: 'Department of Financial Services, Ministry of Finance',
    summary: 'Facilitates bank loans for greenfield enterprises in trading, services, or manufacturing set up by SC/ST or Women entrepreneurs.',
    eligibility: [
      'SC/ST and/or Women entrepreneurs aged 18+ setting up a greenfield (first-time) venture',
      'In case of non-individual enterprises, at least 51% shareholding held by SC/ST or Woman entrepreneur',
    ],
    requiredDocuments: ['Identity & Category/Gender Proof', 'Business Plan & Shop Lease/Ownership Docs', 'PAN Card', 'Bank Statements'],
    applicationSteps: 'Apply via the official Stand-Up Mitra portal or directly through a Scheduled Commercial Bank branch.',
    officialUrl: 'https://www.standupmitra.in/',
    lastCheckedDate: '2026-12-01',
    categories: ['Kirana & Grocery', 'General Store', 'Wholesale', 'Pharmacy', 'Textiles'],
  },
];

export function matchGovernmentSchemes(input: {
  businessCategory: string;
  businessAgeMonths: number;
  isWomanOrScSt?: boolean;
  isStreetVendor?: boolean;
  hasUdyam?: boolean;
}) {
  const catLower = (input.businessCategory || '').toLowerCase();
  const matches = VERIFIED_INDIAN_SCHEMES.map((s) => {
    let relevance = 1;
    const reasons: string[] = [];

    if (s.categories.some((c) => c.toLowerCase().includes(catLower) || catLower.includes(c.toLowerCase().split(' ')[0]))) {
      relevance += 2;
      reasons.push(`Applies to ${input.businessCategory} businesses`);
    }
    if (s.id === 'pm-svanidhi' && input.isStreetVendor) {
      relevance += 3;
      reasons.push('Matched because you indicated micro/street stall operation');
    }
    if (s.id === 'standup-india' && input.isWomanOrScSt) {
      relevance += 3;
      reasons.push('Matched for Women / SC / ST entrepreneur eligibility criteria');
    }
    if (s.id === 'udyam-msme' && !input.hasUdyam) {
      relevance += 3;
      reasons.push('Recommended foundational registration since Udyam is not yet registered');
    }
    if (s.id === 'pmegp' && input.businessAgeMonths <= 6) {
      relevance += 2;
      reasons.push('Applicable primarily to new enterprise setups');
    }

    return {
      ...s,
      relevance,
      matchReason: reasons.join(' · ') || 'General small-business eligibility check recommended',
    };
  });

  matches.sort((a, b) => b.relevance - a.relevance);
  return {
    schemes: matches,
    disclaimer:
      'Scheme information is sourced from official Government of India portals for guidance only. Eligibility and approval are decided solely by the concerned government agency or participating bank.',
  };
}
