import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AnalyticsSummary, BusinessReportRecord, ShopProfile } from '../types';

export function exportCreditPassportPDF(shop: ShopProfile, analytics: AnalyticsSummary) {
  const doc = new jsPDF();
  doc.setFillColor(16, 42, 67);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('VYAAPAAR CREDIT PASSPORT', 14, 15);
  doc.setFontSize(10);
  doc.text('VyaapaarMitra AI — Verified Business Credibility Summary', 14, 23);

  doc.setTextColor(16, 42, 67);
  doc.setFontSize(12);
  doc.text(`Business Name: ${shop.businessName}`, 14, 44);
  doc.text(`Owner Name: ${shop.ownerName}`, 14, 51);
  doc.text(`Category: ${shop.category}  |  Location: ${shop.location}`, 14, 58);
  doc.text(`Generated Date: ${new Date().toLocaleDateString('en-IN')}`, 14, 65);

  autoTable(doc, {
    startY: 74,
    head: [['Indicator (Actual Shop Records)', 'Value', 'Notes']],
    body: [
      ['Business Health Score', `${analytics.healthScore.overall} / 100`, 'Computed from profitability, cash flow & inventory'],
      ['Monthly Verified Sales', `INR ${analytics.monthlySales.toLocaleString('en-IN')}`, 'Recorded in VyaapaarMitra ledger'],
      ['Sales Consistency', `${analytics.passportMetrics.salesConsistency}%`, 'Active sales days in current 7-day window'],
      ['Customer Repayment Rate', `${analytics.passportMetrics.repaymentRate}%`, 'Verified Khata repayments vs credit'],
      ['Total Recorded Transactions', `${analytics.passportMetrics.transactionCount}`, 'Verified ledger entries'],
      ['Available Inventory Valuation', `INR ${analytics.inventoryValue.toLocaleString('en-IN')}`, 'Calculated at product cost price'],
    ],
    headStyles: { fillColor: [22, 163, 106] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 150;
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text(
    'Disclaimer: This Credit Passport summarizes shopkeeper-recorded ledger activity and internal health indicators. It is NOT an official credit bureau report and does NOT guarantee loan or credit approval.',
    14,
    finalY + 14,
    { maxWidth: 180 }
  );

  doc.save(`${shop.businessName.replace(/\s+/g, '_')}_Credit_Passport.pdf`);
}

export function exportWeeklyReportPDF(shop: ShopProfile, report: BusinessReportRecord) {
  const doc = new jsPDF();
  doc.setFillColor(16, 42, 67);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text('WEEKLY BUSINESS STORY REPORT', 14, 15);
  doc.setFontSize(10);
  doc.text(`${shop.businessName} · ${report.periodLabel}`, 14, 23);

  autoTable(doc, {
    startY: 40,
    head: [['Metric', 'Amount / Summary']],
    body: [
      ['Total Weekly Sales', `INR ${report.totalSales.toLocaleString('en-IN')}`],
      ['Total Weekly Expenses & Purchases', `INR ${report.totalExpenses.toLocaleString('en-IN')}`],
      ['Estimated Profit', `INR ${report.estimatedProfit.toLocaleString('en-IN')}`],
      ['Pending Customer Dues', `INR ${report.pendingPayments.toLocaleString('en-IN')}`],
      ['Best-Selling Products', report.bestSelling || 'None recorded'],
      ['Slow-Moving Products', report.slowMoving || 'None'],
      ['Key Risks', report.risksSummary || 'No major risks'],
    ],
    headStyles: { fillColor: [16, 42, 67] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 130;
  doc.setTextColor(16, 42, 67);
  doc.setFontSize(11);
  doc.text('Business Narrative & Next Steps:', 14, finalY + 12);
  doc.setFontSize(10);
  doc.text(report.narrativeText, 14, finalY + 20, { maxWidth: 182 });

  doc.save(`${shop.businessName.replace(/\s+/g, '_')}_Weekly_Report.pdf`);
}
