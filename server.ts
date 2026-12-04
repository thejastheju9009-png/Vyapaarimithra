import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  compareSuppliers,
  computeBusinessAnalytics,
  matchGovernmentSchemes,
  runWhatIfSimulation,
  type CustomerInput,
  type CustomerPaymentInput,
  type ProductInput,
  type SupplierInput,
  type TransactionInput,
} from './server/analytics.ts';
import { requireAuthOrDemo, type AuthenticatedRequest } from './server/authMiddleware.ts';
import {
  analyzePaymentScreenshot,
  askBusinessCopilot,
  extractReceiptFromImage,
  extractTransactionFromText,
  generateWeeklyBusinessStory,
} from './server/gemini.ts';

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BASE64_BYTES = 7 * 1024 * 1024; // ~5MB binary

let firebaseCfg: { projectId?: string; firestoreDatabaseId?: string } = {};
try {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    firebaseCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
  }
} catch {
  firebaseCfg = {};
}

async function firestoreRestRequest(
  idToken: string,
  method: string,
  relativePath: string,
  body?: unknown
) {
  if (!firebaseCfg.projectId || !firebaseCfg.firestoreDatabaseId) {
    throw new Error('Firebase configuration missing.');
  }
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseCfg.projectId}/databases/${firebaseCfg.firestoreDatabaseId}/documents`;
  const url = `${baseUrl}${relativePath}`;
  const resp = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data?.error?.message || `Firestore REST error (${resp.status})`);
  }
  return data;
}

function validateImagePayload(imageBase64: unknown, mimeType: unknown): string | null {
  if (typeof imageBase64 !== 'string' || imageBase64.length < 20) {
    return 'Please upload a valid image.';
  }
  if (imageBase64.length > MAX_IMAGE_BASE64_BYTES) {
    return 'Image file is too large (maximum 5 MB).';
  }
  if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
    return 'Unsupported image format. Please use PNG, JPEG, or WebP.';
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'VyaapaarMitra AI' });
  });

  // Protected REST proxy endpoints using user's Firebase ID Token (enforces Firestore rules)
  app.get('/api/auth/profile', requireAuthOrDemo, async (req: AuthenticatedRequest, res) => {
    if (req.isDemo || !req.idToken || !req.uid) {
      res.status(401).json({ error: 'Sign in required to fetch private profile.' });
      return;
    }
    try {
      const doc = await firestoreRestRequest(req.idToken, 'GET', `/users/${req.uid}`);
      res.json(doc);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Profile not found' });
    }
  });

  // Backend Analytics Calculation Engine
  app.post('/api/analytics/summary', requireAuthOrDemo, (req: AuthenticatedRequest, res) => {
    try {
      const { products = [], transactions = [], customers = [], customerPayments = [] } = req.body || {};
      if (!Array.isArray(products) || !Array.isArray(transactions) || !Array.isArray(customers)) {
        res.status(400).json({ error: 'Invalid business records payload.' });
        return;
      }
      const summary = computeBusinessAnalytics(
        products as ProductInput[],
        transactions as TransactionInput[],
        customers as CustomerInput[],
        Array.isArray(customerPayments) ? (customerPayments as CustomerPaymentInput[]) : []
      );
      res.json(summary);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Analytics calculation failed.' });
    }
  });

  // Non-mutating What-If Business Simulator
  app.post('/api/simulations/what-if', requireAuthOrDemo, (req: AuthenticatedRequest, res) => {
    try {
      const { baseline, params } = req.body || {};
      if (!baseline || !params) {
        res.status(400).json({ error: 'Missing baseline or simulation parameters.' });
        return;
      }
      const result = runWhatIfSimulation(baseline, params);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Simulation failed.' });
    }
  });

  // Supplier Fairness Checker
  app.post('/api/suppliers/compare', requireAuthOrDemo, (req: AuthenticatedRequest, res) => {
    try {
      const { suppliers = [], orderQuantity = 10 } = req.body || {};
      if (!Array.isArray(suppliers)) {
        res.status(400).json({ error: 'Invalid suppliers list.' });
        return;
      }
      const result = compareSuppliers(suppliers as SupplierInput[], Number(orderQuantity) || 10);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Supplier comparison failed.' });
    }
  });

  // Government Scheme Matcher (verified sources only)
  app.post('/api/schemes/match', requireAuthOrDemo, (req: AuthenticatedRequest, res) => {
    try {
      const {
        businessCategory = 'Kirana & Grocery',
        businessAgeMonths = 12,
        isWomanOrScSt = false,
        isStreetVendor = false,
        hasUdyam = false,
      } = req.body || {};
      const result = matchGovernmentSchemes({
        businessCategory: String(businessCategory),
        businessAgeMonths: Number(businessAgeMonths) || 0,
        isWomanOrScSt: Boolean(isWomanOrScSt),
        isStreetVendor: Boolean(isStreetVendor),
        hasUdyam: Boolean(hasUdyam),
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Scheme matching failed.' });
    }
  });

  // Gemini AI: Voice / Text Transaction Extraction
  app.post('/api/ai/extract-transaction', requireAuthOrDemo, async (req: AuthenticatedRequest, res) => {
    try {
      const { text, language = 'en', knownProducts = [], knownCustomers = [] } = req.body || {};
      if (typeof text !== 'string' || !text.trim() || text.length > 500) {
        res.status(400).json({ error: 'Please provide a valid command under 500 characters.' });
        return;
      }
      const lang = language === 'kn' || language === 'hi' ? language : 'en';
      const extracted = await extractTransactionFromText(
        text.trim(),
        lang,
        Array.isArray(knownProducts) ? knownProducts.map(String) : [],
        Array.isArray(knownCustomers) ? knownCustomers.map(String) : []
      );
      res.json(extracted);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to extract transaction with Gemini.',
      });
    }
  });

  // Gemini AI: Business Copilot (grounded strictly in computed backend summary + verified records)
  app.post('/api/ai/copilot', requireAuthOrDemo, async (req: AuthenticatedRequest, res) => {
    try {
      const {
        question,
        language = 'en',
        shopName = 'My Shop',
        products = [],
        transactions = [],
        customers = [],
        customerPayments = [],
      } = req.body || {};
      if (typeof question !== 'string' || !question.trim() || question.length > 600) {
        res.status(400).json({ error: 'Please enter a clear business question.' });
        return;
      }
      const lang = language === 'kn' || language === 'hi' ? language : 'en';
      const analytics = computeBusinessAnalytics(
        Array.isArray(products) ? products : [],
        Array.isArray(transactions) ? transactions : [],
        Array.isArray(customers) ? customers : [],
        Array.isArray(customerPayments) ? customerPayments : []
      );
      const verifiedContext = {
        todayDate: new Date().toISOString().slice(0, 10),
        todaySales: analytics.todaySales,
        todayExpenses: analytics.todayExpenses,
        todayEstimatedProfit: analytics.todayProfit,
        weeklySales: analytics.weeklySales,
        weeklyExpenses: analytics.weeklyExpenses,
        weeklyEstimatedProfit: analytics.weeklyProfit,
        monthlySales: analytics.monthlySales,
        monthlyExpenses: analytics.monthlyExpenses,
        totalPendingCustomerPayments: analytics.totalPendingPayments,
        availableInventoryValue: analytics.inventoryValue,
        bestSellingProducts: analytics.bestSelling,
        slowMovingProducts: analytics.slowMoving,
        lowStockProducts: analytics.lowStockProducts.map((p) => ({
          name: p.name,
          stock: p.stock,
          minStock: p.minStock,
          unit: p.unit,
        })),
        expiringProducts: analytics.expiringProducts.map((e) => ({
          name: e.product.name,
          daysLeft: e.daysLeft,
          estimatedLoss: e.estimatedLoss,
        })),
        customersWithPendingDues: customers
          .filter((c: CustomerInput) => Number(c.outstandingBalance) > 0)
          .slice(0, 15)
          .map((c: CustomerInput) => ({
            name: c.name,
            outstandingBalance: c.outstandingBalance,
            dueDate: c.dueDate || 'Not set',
          })),
        businessHealthScore: analytics.healthScore,
        recentTransactions: (transactions as TransactionInput[]).slice(0, 15).map((t) => ({
          type: t.type,
          productName: t.productName,
          quantity: t.quantity,
          totalAmount: t.totalAmount,
          customerName: t.customerName,
          date: t.transactionDate,
        })),
      };

      const reply = await askBusinessCopilot({
        question: question.trim(),
        language: lang,
        shopName: String(shopName).slice(0, 120),
        verifiedContext,
      });
      res.json({ ...reply, analyticsSnapshot: analytics });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'AI Copilot request failed.',
      });
    }
  });

  // Gemini Vision: Fake Payment Shield
  app.post('/api/ai/verify-payment', requireAuthOrDemo, async (req: AuthenticatedRequest, res) => {
    try {
      const { imageBase64, mimeType, expectedAmount, recentTransactions = [] } = req.body || {};
      const imgErr = validateImagePayload(imageBase64, mimeType);
      if (imgErr) {
        res.status(400).json({ error: imgErr });
        return;
      }
      const result = await analyzePaymentScreenshot({
        imageBase64,
        mimeType,
        expectedAmount: expectedAmount ? Number(expectedAmount) : undefined,
        recentTransactions: Array.isArray(recentTransactions) ? recentTransactions : [],
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Payment screenshot analysis failed.',
      });
    }
  });

  // Gemini Vision: Photo-to-Transaction
  app.post('/api/ai/receipt-to-transaction', requireAuthOrDemo, async (req: AuthenticatedRequest, res) => {
    try {
      const { imageBase64, mimeType, language = 'en' } = req.body || {};
      const imgErr = validateImagePayload(imageBase64, mimeType);
      if (imgErr) {
        res.status(400).json({ error: imgErr });
        return;
      }
      const lang = language === 'kn' || language === 'hi' ? language : 'en';
      const extracted = await extractReceiptFromImage({ imageBase64, mimeType, language: lang });
      res.json(extracted);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Receipt extraction failed.',
      });
    }
  });

  // Gemini AI: Weekly Business Story Report
  app.post('/api/ai/weekly-report', requireAuthOrDemo, async (req: AuthenticatedRequest, res) => {
    try {
      const {
        language = 'en',
        shopName = 'My Shop',
        products = [],
        transactions = [],
        customers = [],
        customerPayments = [],
      } = req.body || {};
      const lang = language === 'kn' || language === 'hi' ? language : 'en';
      const analytics = computeBusinessAnalytics(
        Array.isArray(products) ? products : [],
        Array.isArray(transactions) ? transactions : [],
        Array.isArray(customers) ? customers : [],
        Array.isArray(customerPayments) ? customerPayments : []
      );
      const story = await generateWeeklyBusinessStory({
        language: lang,
        shopName: String(shopName).slice(0, 120),
        metrics: {
          weeklySales: analytics.weeklySales,
          weeklyExpenses: analytics.weeklyExpenses,
          weeklyEstimatedProfit: analytics.weeklyProfit,
          totalPendingPayments: analytics.totalPendingPayments,
          bestSelling: analytics.bestSelling,
          slowMoving: analytics.slowMoving,
          risks: analytics.risks.map((r) => r.title),
          healthScore: analytics.healthScore.overall,
        },
      });
      res.json({
        periodLabel: `Week ending ${new Date().toISOString().slice(0, 10)}`,
        totalSales: analytics.weeklySales,
        totalExpenses: analytics.weeklyExpenses,
        estimatedProfit: analytics.weeklyProfit,
        bestSelling: analytics.bestSelling.map((b) => `${b.name} (${b.units})`).join(', ') || 'None recorded',
        slowMoving: analytics.slowMoving.map((s) => `${s.name} (${s.stock} ${s.unit})`).join(', ') || 'None',
        pendingPayments: analytics.totalPendingPayments,
        risksSummary: analytics.risks.map((r) => r.title).join('; ') || 'No major risks detected',
        recommendations: story.recommendationsSummary,
        narrativeText: story.narrativeText,
        language: lang,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Weekly report generation failed.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VyaapaarMitra AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
