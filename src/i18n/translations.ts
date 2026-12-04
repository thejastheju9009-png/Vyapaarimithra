import type { LanguageCode, NavSectionId } from '../types';

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  kn: 'ಕನ್ನಡ',
  hi: 'हिन्दी',
};

interface TranslationBundle {
  tagline: string;
  philosophy: string;
  nav: Record<NavSectionId, string>;
  common: {
    todaySales: string;
    todayExpenses: string;
    estimatedProfit: string;
    pendingPayments: string;
    inventoryValue: string;
    lowStock: string;
    expiringSoon: string;
    healthScore: string;
    weeklySales: string;
    monthlySales: string;
    recentTransactions: string;
    importantAlerts: string;
    demoBanner: string;
    realDataBadge: string;
    exitDemo: string;
    tryDemo: string;
    save: string;
    cancel: string;
    confirmSave: string;
    speakNow: string;
    listening: string;
    listenSummary: string;
    downloadPdf: string;
    exportCsv: string;
    signOut: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    tagline: 'Your Business. Your Language. Your AI Partner.',
    philosophy: "We don't build dashboards. We build decisions.",
    nav: {
      dashboard: 'Home Dashboard',
      copilot: 'AI Business Copilot',
      transactions: 'Transactions',
      inventory: 'Inventory',
      customers: 'Customers & Khata',
      cts: 'Vyapaar CTS',
      'credit-passport': 'Credit Passport',
      'payment-shield': 'Fake Payment Shield',
      'dukan-raksha': 'Dukan Raksha',
      'expiry-saver': 'Expiry Saver',
      'demand-forecast': 'Demand Forecast',
      'what-if': 'What-If Simulator',
      'supplier-checker': 'Supplier Checker',
      'buying-circle': 'Buying Circle',
      'scheme-matcher': 'Scheme Matcher',
      reports: 'Business Reports',
      settings: 'Settings',
    },
    common: {
      todaySales: "Today's Sales",
      todayExpenses: "Today's Expenses",
      estimatedProfit: 'Estimated Profit',
      pendingPayments: 'Pending Customer Dues',
      inventoryValue: 'Inventory Value',
      lowStock: 'Low-Stock Items',
      expiringSoon: 'Expiring Products',
      healthScore: 'Business Health Score',
      weeklySales: 'Weekly Sales',
      monthlySales: 'Monthly Sales',
      recentTransactions: 'Recent Transactions',
      importantAlerts: 'Important Risk & Expiry Alerts',
      demoBanner: 'Demo Mode Preview — Sample Kirana data shown. Your real shop records are separate.',
      realDataBadge: 'Live Shop Records',
      exitDemo: 'Exit Demo Mode',
      tryDemo: 'Preview Demo Shop',
      save: 'Save',
      cancel: 'Cancel',
      confirmSave: 'Confirm & Save',
      speakNow: 'Voice Input',
      listening: 'Listening...',
      listenSummary: 'Listen',
      downloadPdf: 'Download PDF',
      exportCsv: 'Export CSV',
      signOut: 'Sign Out',
    },
  },
  kn: {
    tagline: 'ನಿಮ್ಮ ವ್ಯಾಪಾರ. ನಿಮ್ಮ ಭಾಷೆ. ನಿಮ್ಮ AI ಪಾಲುದಾರ.',
    philosophy: 'ನಾವು ಕೇವಲ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗಳನ್ನು ನಿರ್ಮಿಸುವುದಿಲ್ಲ. ನಾವು ನಿರ್ಧಾರಗಳನ್ನು ನಿರ್ಮಿಸುತ್ತೇವೆ.',
    nav: {
      dashboard: 'ಮುಖಪುಟ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      copilot: 'AI ವ್ಯಾಪಾರ ಸಹಾಯಕ',
      transactions: 'ವಹಿವಾಟುಗಳು',
      inventory: 'ದಾಸ್ತಾನು (ಸ್ಟಾಕ್)',
      customers: 'ಗ್ರಾಹಕರು & ಖಾತಾ',
      cts: 'ವ್ಯಾಪಾರ CTS',
      'credit-passport': 'ಕ್ರೆಡಿಟ್ ಪಾಸ್‌ಪೋರ್ಟ್',
      'payment-shield': 'ನಕಲಿ ಪಾವತಿ ಕವಚ',
      'dukan-raksha': 'ದುಕಾನ್ ರಕ್ಷಾ',
      'expiry-saver': 'ಎಕ್ಸ್‌ಪೈರಿ ಸೇವರ್',
      'demand-forecast': 'ಬೇಡಿಕೆ ಮುನ್ಸೂಚನೆ',
      'what-if': 'ವಾಟ್-ಇಫ್ ಸಿಮ್ಯುಲೇಟರ್',
      'supplier-checker': 'ಪೂರೈಕೆದಾರರ ಹೋಲಿಕೆ',
      'buying-circle': 'ಸಾಮೂಹಿಕ ಖರೀದಿ ವೃತ್ತ',
      'scheme-matcher': 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
      reports: 'ವ್ಯಾಪಾರ ವರದಿಗಳು',
      settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    },
    common: {
      todaySales: 'ಇಂದಿನ ಮಾರಾಟ',
      todayExpenses: 'ಇಂದಿನ ಖರ್ಚು',
      estimatedProfit: 'ಅಂದಾಜು ಲಾಭ',
      pendingPayments: 'ಬಾಕಿ ಗ್ರಾಹಕ ಪಾವತಿಗಳು',
      inventoryValue: 'ಲಭ್ಯ ಸ್ಟಾಕ್ ಮೌಲ್ಯ',
      lowStock: 'ಕಡಿಮೆ ಸ್ಟಾಕ್ ವಸ್ತುಗಳು',
      expiringSoon: 'ಅವಧಿ ಮುಗಿಯುವ ವಸ್ತುಗಳು',
      healthScore: 'ವ್ಯಾಪಾರ ಆರೋಗ್ಯ ಸ್ಕೋರ್',
      weeklySales: 'ವಾರದ ಮಾರಾಟ',
      monthlySales: 'ತಿಂಗಳ ಮಾರಾಟ',
      recentTransactions: 'ಇತ್ತೀಚಿನ ವಹಿವಾಟುಗಳು',
      importantAlerts: 'ಪ್ರಮುಖ ಎಚ್ಚರಿಕೆಗಳು',
      demoBanner: 'ಡೆಮೊ ಮೋಡ್ ಪೂರ್ವವೀಕ್ಷಣೆ — ಮಾದರಿ ಕಿರಾಣಿ ಡೇಟಾ ತೋರಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ನೈಜ ಅಂಗಡಿ ದಾಖಲೆಗಳು ಪ್ರತ್ಯೇಕವಾಗಿವೆ.',
      realDataBadge: 'ನೈಜ ಅಂಗಡಿ ದಾಖಲೆಗಳು',
      exitDemo: 'ಡೆಮೊ ನಿರ್ಗಮಿಸಿ',
      tryDemo: 'ಡೆಮೊ ಅಂಗಡಿ ನೋಡಿ',
      save: 'ಉಳಿಸಿ',
      cancel: 'ರದ್ದುಮಾಡಿ',
      confirmSave: 'ದೃಢೀಕರಿಸಿ & ಉಳಿಸಿ',
      speakNow: 'ಧ್ವನಿ ಇನ್‌ಪುಟ್',
      listening: 'ಕೇಳುತ್ತಿದೆ...',
      listenSummary: 'ಕೇಳಿ',
      downloadPdf: 'PDF ಡೌನ್‌ಲೋಡ್',
      exportCsv: 'CSV ರಫ್ತು',
      signOut: 'ಲಾಗ್ ಔಟ್',
    },
  },
  hi: {
    tagline: 'आपका व्यापार। आपकी भाषा। आपका AI साथी।',
    philosophy: 'हम सिर्फ डैशबोर्ड नहीं बनाते। हम सही फैसले बनाते हैं।',
    nav: {
      dashboard: 'होम डैशबोर्ड',
      copilot: 'AI बिज़नेस कोपायलट',
      transactions: 'लेन-देन (बिक्री/खर्च)',
      inventory: 'इन्वेंटरी (स्टॉक)',
      customers: 'ग्राहक और खाता',
      cts: 'व्यापार CTS',
      'credit-passport': 'क्रेडिट पासपोर्ट',
      'payment-shield': 'फेक पेमेंट शील्ड',
      'dukan-raksha': 'दुकान रक्षा',
      'expiry-saver': 'एक्सपायरी सेवर',
      'demand-forecast': 'मांग पूर्वानुमान',
      'what-if': 'व्हाट-इफ सिम्युलेटर',
      'supplier-checker': 'सप्लायर तुलना',
      'buying-circle': 'सामूहिक खरीद समूह',
      'scheme-matcher': 'सरकारी योजनाएं',
      reports: 'व्यापार रिपोर्ट',
      settings: 'सेटिंग्स',
    },
    common: {
      todaySales: 'आज की बिक्री',
      todayExpenses: 'आज का खर्च',
      estimatedProfit: 'अनुमानित मुनाफा',
      pendingPayments: 'ग्राहकों का बकाया',
      inventoryValue: 'उपलब्ध स्टॉक मूल्य',
      lowStock: 'कम स्टॉक वाले उत्पाद',
      expiringSoon: 'एक्सपायर होने वाले उत्पाद',
      healthScore: 'बिज़नेस हेल्थ स्कोर',
      weeklySales: 'साप्ताहिक बिक्री',
      monthlySales: 'मासिक बिक्री',
      recentTransactions: 'हालिया लेन-देन',
      importantAlerts: 'महत्वपूर्ण अलर्ट',
      demoBanner: 'डेमो मोड प्रीव्यू — नमूना किराना डेटा दिखाया जा रहा है। आपकी असली दुकान का रिकॉर्ड अलग है।',
      realDataBadge: 'असली दुकान रिकॉर्ड',
      exitDemo: 'डेमो बंद करें',
      tryDemo: 'डेमो दुकान देखें',
      save: 'सहेजें',
      cancel: 'रद्द करें',
      confirmSave: 'पुष्टि करें और सहेजें',
      speakNow: 'बोलकर लिखें',
      listening: 'सुन रहा है...',
      listenSummary: 'सुनें',
      downloadPdf: 'PDF डाउनलोड',
      exportCsv: 'CSV एक्सपोर्ट',
      signOut: 'लॉग आउट',
    },
  },
};
