/* =========================================================
   SpendWise — Storage, Configuration & Helper Module
   Handles LocalStorage persistence, categories, formatting,
   realistic sample data, CSV/JSON export, and validation.
   ========================================================= */

const SpendWiseStorage = (function () {
  'use strict';

  // Namespaced LocalStorage keys
  const KEYS = {
    TRANSACTIONS: 'spendwise_transactions',
    BUDGETS: 'spendwise_budgets',
    SETTINGS: 'spendwise_settings',
    INITIALIZED: 'spendwise_initialized'
  };

  // Supported currencies with display symbols and formatting locales
  const CURRENCIES = {
    INR: { code: 'INR', symbol: '₹', locale: 'en-IN', name: 'Indian Rupee' },
    USD: { code: 'USD', symbol: '$', locale: 'en-US', name: 'US Dollar' },
    EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', name: 'Euro' },
    GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', name: 'British Pound' },
    JPY: { code: 'JPY', symbol: '¥', locale: 'ja-JP', name: 'Japanese Yen' }
  };

  // Category configuration (Lucide icon names + subtle accessible colors)
  const CATEGORIES = {
    Food: {
      name: 'Food',
      type: 'expense',
      icon: 'utensils',
      color: '#F97316',
      bg: 'rgba(249, 115, 22, 0.13)'
    },
    Shopping: {
      name: 'Shopping',
      type: 'expense',
      icon: 'shopping-bag',
      color: '#EC4899',
      bg: 'rgba(236, 72, 153, 0.13)'
    },
    Transport: {
      name: 'Transport',
      type: 'expense',
      icon: 'car',
      color: '#3B82F6',
      bg: 'rgba(59, 130, 246, 0.13)'
    },
    Education: {
      name: 'Education',
      type: 'expense',
      icon: 'graduation-cap',
      color: '#6366F1',
      bg: 'rgba(99, 102, 241, 0.13)'
    },
    Entertainment: {
      name: 'Entertainment',
      type: 'expense',
      icon: 'film',
      color: '#8B5CF6',
      bg: 'rgba(139, 92, 246, 0.13)'
    },
    Bills: {
      name: 'Bills',
      type: 'expense',
      icon: 'receipt-text',
      color: '#EAB308',
      bg: 'rgba(234, 179, 8, 0.15)'
    },
    Healthcare: {
      name: 'Healthcare',
      type: 'expense',
      icon: 'heart-pulse',
      color: '#EF4444',
      bg: 'rgba(239, 68, 68, 0.13)'
    },
    Salary: {
      name: 'Salary',
      type: 'income',
      icon: 'briefcase',
      color: '#10B981',
      bg: 'rgba(16, 185, 129, 0.13)'
    },
    Freelance: {
      name: 'Freelance',
      type: 'income',
      icon: 'laptop',
      color: '#0D9488',
      bg: 'rgba(13, 148, 136, 0.13)'
    },
    Others: {
      name: 'Others',
      type: 'both',
      icon: 'tag',
      color: '#64748B',
      bg: 'rgba(100, 116, 139, 0.14)'
    }
  };

  const DEFAULT_SETTINGS = {
    theme: 'light',
    currency: 'INR',
    sidebarCollapsed: false
  };

  const DEFAULT_BUDGETS = {
    monthly: 0,
    categories: {}
  };

  /* -------------------- Generic Storage Helpers -------------------- */

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.error('Error reading LocalStorage key:', key, err);
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error('Error saving to LocalStorage key:', key, err);
      return false;
    }
  }

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'tx_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  /* -------------------- Date Helpers -------------------- */

  function toMonthKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    return y + '-' + m;
  }

  function toDateInputValue(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function getCurrentMonthKey() {
    return toMonthKey(new Date());
  }

  function getRelativeDate(monthsAgo, dayOfMonth) {
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
    const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    const safeDay = Math.min(Math.max(1, dayOfMonth), maxDay);
    target.setDate(safeDay);

    // Ensure current-month sample items never land in the future
    if (monthsAgo === 0 && target > now) {
      return toDateInputValue(now);
    }
    return toDateInputValue(target);
  }

  function formatMonthLabel(monthKey, shortFormat) {
    if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
    const parts = monthKey.split('-');
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    return date.toLocaleDateString('en-US', {
      month: shortFormat ? 'short' : 'long',
      year: shortFormat ? '2-digit' : 'numeric'
    });
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr) return '—';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function getDaysInMonth(monthKey) {
    const parts = monthKey.split('-');
    return new Date(Number(parts[0]), Number(parts[1]), 0).getDate();
  }

  function getMonthRange(endMonthKey, count) {
    const parts = endMonthKey.split('-');
    const endYear = Number(parts[0]);
    const endMonth = Number(parts[1]) - 1;
    const months = [];
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(endYear, endMonth - i, 1);
      months.push(toMonthKey(d));
    }
    return months;
  }

  /* -------------------- Formatting & Safety -------------------- */

  function formatCurrency(amount, currencyCode) {
    const code = CURRENCIES[currencyCode] ? currencyCode : getSettings().currency;
    const cfg = CURRENCIES[code] || CURRENCIES.INR;
    const num = Number(amount) || 0;
    const absNum = Math.abs(num);
    const hasDecimals = Math.abs(absNum - Math.round(absNum)) > 0.001 && code !== 'JPY';

    const formatted = absNum.toLocaleString(cfg.locale, {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: code === 'JPY' ? 0 : 2
    });

    return (num < 0 ? '-' : '') + cfg.symbol + formatted;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCategoryMeta(name) {
    return CATEGORIES[name] || CATEGORIES.Others;
  }

  function getCategoriesForType(type) {
    return Object.values(CATEGORIES).filter(function (cat) {
      return cat.type === type || cat.type === 'both';
    });
  }

  function getExpenseCategories() {
    return Object.values(CATEGORIES).filter(function (cat) {
      return cat.type === 'expense' || cat.type === 'both';
    });
  }

  /* -------------------- Domain CRUD Accessors -------------------- */

  function getSettings() {
    const saved = readJSON(KEYS.SETTINGS, {});
    return {
      theme: saved.theme === 'dark' ? 'dark' : 'light',
      currency: CURRENCIES[saved.currency] ? saved.currency : DEFAULT_SETTINGS.currency,
      sidebarCollapsed: Boolean(saved.sidebarCollapsed)
    };
  }

  function saveSettings(settings) {
    return writeJSON(KEYS.SETTINGS, Object.assign({}, DEFAULT_SETTINGS, settings));
  }

  function getTransactions() {
    const list = readJSON(KEYS.TRANSACTIONS, []);
    return Array.isArray(list) ? list : [];
  }

  function saveTransactions(transactions) {
    return writeJSON(KEYS.TRANSACTIONS, transactions);
  }

  function getBudgets() {
    const saved = readJSON(KEYS.BUDGETS, DEFAULT_BUDGETS);
    return {
      monthly: Number(saved && saved.monthly) > 0 ? Number(saved.monthly) : 0,
      categories: saved && saved.categories && typeof saved.categories === 'object' ? saved.categories : {}
    };
  }

  function saveBudgets(budgets) {
    return writeJSON(KEYS.BUDGETS, budgets);
  }

  /* -------------------- Realistic Sample Dataset -------------------- */

  function buildSampleData() {
    const transactions = [
      // Current month (monthsAgo = 0)
      { id: generateId(), type: 'income', title: 'Monthly Stipend & Internship', amount: 42000, category: 'Salary', date: getRelativeDate(0, 1), description: 'Software intern stipend credited' },
      { id: generateId(), type: 'income', title: 'UI Freelance Project', amount: 11500, category: 'Freelance', date: getRelativeDate(0, 6), description: 'Landing page redesign for local cafe' },
      { id: generateId(), type: 'expense', title: 'Supermarket Groceries', amount: 4250, category: 'Food', date: getRelativeDate(0, 3), description: 'Monthly staples and vegetables' },
      { id: generateId(), type: 'expense', title: 'Electricity & Fiber Internet', amount: 2680, category: 'Bills', date: getRelativeDate(0, 5), description: 'Utility bills autopay' },
      { id: generateId(), type: 'expense', title: 'College Semester Books', amount: 2150, category: 'Education', date: getRelativeDate(0, 7), description: 'DBMS & Computer Networks textbooks' },
      { id: generateId(), type: 'expense', title: 'Metro Pass & Fuel', amount: 1850, category: 'Transport', date: getRelativeDate(0, 9), description: 'Monthly commute pass + petrol refill' },
      { id: generateId(), type: 'expense', title: 'Weekend Dinner with Friends', amount: 1640, category: 'Food', date: getRelativeDate(0, 11), description: 'South Indian restaurant meetup' },
      { id: generateId(), type: 'expense', title: 'Winter Jacket', amount: 3499, category: 'Shopping', date: getRelativeDate(0, 13), description: 'Online apparel sale' },
      { id: generateId(), type: 'expense', title: 'Streaming & Movie Tickets', amount: 890, category: 'Entertainment', date: getRelativeDate(0, 14), description: 'OTT subscription and cinema' },
      { id: generateId(), type: 'expense', title: 'Pharmacy & Checkup', amount: 1120, category: 'Healthcare', date: getRelativeDate(0, 16), description: 'Vitamins and routine consultation' },
      { id: generateId(), type: 'expense', title: 'Coffee & Snacks', amount: 720, category: 'Food', date: getRelativeDate(0, 18), description: 'Cafe visits near campus' },
      { id: generateId(), type: 'expense', title: 'Mobile Recharge Plan', amount: 599, category: 'Bills', date: getRelativeDate(0, 19), description: 'Quarterly prepaid pack' },

      // 1 month ago
      { id: generateId(), type: 'income', title: 'Monthly Stipend & Internship', amount: 42000, category: 'Salary', date: getRelativeDate(1, 1), description: 'Monthly credit' },
      { id: generateId(), type: 'income', title: 'Portfolio Website Fix', amount: 6500, category: 'Freelance', date: getRelativeDate(1, 15), description: 'Client maintenance task' },
      { id: generateId(), type: 'expense', title: 'Monthly Groceries', amount: 4820, category: 'Food', date: getRelativeDate(1, 4), description: 'Pantry & fresh produce' },
      { id: generateId(), type: 'expense', title: 'Utility & Broadband Bills', amount: 2450, category: 'Bills', date: getRelativeDate(1, 7), description: 'Power + Wi-Fi' },
      { id: generateId(), type: 'expense', title: 'Online JavaScript Course', amount: 1999, category: 'Education', date: getRelativeDate(1, 10), description: 'Certification course bundle' },
      { id: generateId(), type: 'expense', title: 'Running Shoes', amount: 3890, category: 'Shopping', date: getRelativeDate(1, 12), description: 'Sportswear outlet' },
      { id: generateId(), type: 'expense', title: 'Fuel & Cab Rides', amount: 2340, category: 'Transport', date: getRelativeDate(1, 18), description: 'City travel' },
      { id: generateId(), type: 'expense', title: 'Concert Tickets', amount: 1800, category: 'Entertainment', date: getRelativeDate(1, 22), description: 'College fest live night' },
      { id: generateId(), type: 'expense', title: 'Dining Out', amount: 2100, category: 'Food', date: getRelativeDate(1, 25), description: 'Family dinner' },

      // 2 months ago
      { id: generateId(), type: 'income', title: 'Monthly Stipend & Internship', amount: 40000, category: 'Salary', date: getRelativeDate(2, 1), description: 'Monthly credit' },
      { id: generateId(), type: 'expense', title: 'Groceries & Tiffin', amount: 5200, category: 'Food', date: getRelativeDate(2, 5), description: 'Food & kitchen essentials' },
      { id: generateId(), type: 'expense', title: 'Rent Share & Utilities', amount: 3100, category: 'Bills', date: getRelativeDate(2, 8), description: 'Shared electricity and gas' },
      { id: generateId(), type: 'expense', title: 'Wireless Earbuds', amount: 2999, category: 'Shopping', date: getRelativeDate(2, 14), description: 'Festival discount purchase' },
      { id: generateId(), type: 'expense', title: 'Train Ticket Home', amount: 1650, category: 'Transport', date: getRelativeDate(2, 17), description: 'Round-trip booking' },
      { id: generateId(), type: 'expense', title: 'Dental Checkup', amount: 1500, category: 'Healthcare', date: getRelativeDate(2, 21), description: 'Cleaning & checkup' },
      { id: generateId(), type: 'expense', title: 'Streaming & Gaming', amount: 1150, category: 'Entertainment', date: getRelativeDate(2, 24), description: 'Monthly subscriptions' },

      // 3 months ago
      { id: generateId(), type: 'income', title: 'Monthly Stipend & Internship', amount: 40000, category: 'Salary', date: getRelativeDate(3, 1), description: 'Monthly credit' },
      { id: generateId(), type: 'income', title: 'WordPress Setup Gig', amount: 9000, category: 'Freelance', date: getRelativeDate(3, 12), description: 'Small business website' },
      { id: generateId(), type: 'expense', title: 'Tuition & Exam Fee', amount: 6500, category: 'Education', date: getRelativeDate(3, 4), description: 'Semester examination registration' },
      { id: generateId(), type: 'expense', title: 'Groceries & Dining', amount: 4950, category: 'Food', date: getRelativeDate(3, 9), description: 'Supermarket & takeout' },
      { id: generateId(), type: 'expense', title: 'Electricity & Water', amount: 2380, category: 'Bills', date: getRelativeDate(3, 11), description: 'Regular bills' },
      { id: generateId(), type: 'expense', title: 'Petrol & Commute', amount: 2100, category: 'Transport', date: getRelativeDate(3, 19), description: 'Daily travel expenses' },
      { id: generateId(), type: 'expense', title: 'Desk Lamp & Organizer', amount: 1450, category: 'Shopping', date: getRelativeDate(3, 23), description: 'Study desk upgrade' },

      // 4 months ago
      { id: generateId(), type: 'income', title: 'Monthly Stipend & Internship', amount: 38000, category: 'Salary', date: getRelativeDate(4, 1), description: 'Monthly credit' },
      { id: generateId(), type: 'expense', title: 'Monthly Groceries', amount: 4600, category: 'Food', date: getRelativeDate(4, 6), description: 'Food essentials' },
      { id: generateId(), type: 'expense', title: 'Broadband & Electricity', amount: 2290, category: 'Bills', date: getRelativeDate(4, 8), description: 'Utility payments' },
      { id: generateId(), type: 'expense', title: 'Transport Pass', amount: 1750, category: 'Transport', date: getRelativeDate(4, 12), description: 'Bus & metro pass' },
      { id: generateId(), type: 'expense', title: 'Books & Stationery', amount: 1820, category: 'Education', date: getRelativeDate(4, 16), description: 'Notebooks and reference books' },
      { id: generateId(), type: 'expense', title: 'Movie Outing', amount: 1240, category: 'Entertainment', date: getRelativeDate(4, 21), description: 'Weekend movie + snacks' },
      { id: generateId(), type: 'expense', title: 'Gift for Sister', amount: 2500, category: 'Others', date: getRelativeDate(4, 26), description: 'Birthday gift' },

      // 5 months ago
      { id: generateId(), type: 'income', title: 'Monthly Stipend & Internship', amount: 38000, category: 'Salary', date: getRelativeDate(5, 1), description: 'Monthly credit' },
      { id: generateId(), type: 'income', title: 'Tutoring Income', amount: 4500, category: 'Others', date: getRelativeDate(5, 18), description: 'Weekend programming tutoring' },
      { id: generateId(), type: 'expense', title: 'Groceries & Cafeteria', amount: 4400, category: 'Food', date: getRelativeDate(5, 5), description: 'Monthly food expenses' },
      { id: generateId(), type: 'expense', title: 'Electricity & Mobile', amount: 2510, category: 'Bills', date: getRelativeDate(5, 9), description: 'Utility bills' },
      { id: generateId(), type: 'expense', title: 'College Backpack', amount: 2299, category: 'Shopping', date: getRelativeDate(5, 14), description: 'Laptop backpack' },
      { id: generateId(), type: 'expense', title: 'Fuel & Auto Rides', amount: 1920, category: 'Transport', date: getRelativeDate(5, 20), description: 'Daily commute' },
      { id: generateId(), type: 'expense', title: 'Clinic Visit', amount: 950, category: 'Healthcare', date: getRelativeDate(5, 24), description: 'General checkup' }
    ];

    const budgets = {
      monthly: 26000,
      categories: {
        Food: 8000,
        Shopping: 4000,
        Transport: 3000,
        Bills: 3500,
        Education: 4000,
        Entertainment: 2000
      }
    };

    return { transactions: transactions, budgets: budgets };
  }

  function initializeIfFirstVisit() {
    if (!localStorage.getItem(KEYS.INITIALIZED)) {
      const sample = buildSampleData();
      saveTransactions(sample.transactions);
      saveBudgets(sample.budgets);
      saveSettings(DEFAULT_SETTINGS);
      localStorage.setItem(KEYS.INITIALIZED, 'true');
      return true;
    }
    return false;
  }

  function loadSampleData() {
    const sample = buildSampleData();
    saveTransactions(sample.transactions);
    saveBudgets(sample.budgets);
    localStorage.setItem(KEYS.INITIALIZED, 'true');
    return sample;
  }

  function clearAllData() {
    saveTransactions([]);
    saveBudgets({ monthly: 0, categories: {} });
    localStorage.setItem(KEYS.INITIALIZED, 'true');
  }

  /* -------------------- Storage Size Estimation -------------------- */

  function getStorageStats() {
    const keys = [KEYS.TRANSACTIONS, KEYS.BUDGETS, KEYS.SETTINGS];
    let bytes = 0;
    keys.forEach(function (k) {
      const val = localStorage.getItem(k);
      if (val) bytes += val.length * 2; // approx UTF-16 byte size
    });
    return {
      bytes: bytes,
      kb: (bytes / 1024).toFixed(2)
    };
  }

  /* -------------------- Export / Import -------------------- */

  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function escapeCsvCell(value) {
    let str = String(value ?? '');
    // Guard against spreadsheet formula injection
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    if (/[",\n\r]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function exportCSV(transactions) {
    const headers = ['Date', 'Title', 'Type', 'Category', 'Amount', 'Description'];
    const sorted = transactions.slice().sort(function (a, b) {
      return b.date.localeCompare(a.date);
    });
    const rows = [headers.join(',')];
    sorted.forEach(function (tx) {
      rows.push([
        escapeCsvCell(tx.date),
        escapeCsvCell(tx.title),
        escapeCsvCell(tx.type),
        escapeCsvCell(tx.category),
        escapeCsvCell(tx.amount),
        escapeCsvCell(tx.description || '')
      ].join(','));
    });
    const fileName = 'spendwise-transactions-' + toDateInputValue(new Date()) + '.csv';
    triggerDownload(fileName, rows.join('\r\n'), 'text/csv;charset=utf-8;');
    return sorted.length;
  }

  function exportJSON() {
    const payload = {
      app: 'SpendWise',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      settings: getSettings(),
      budgets: getBudgets(),
      transactions: getTransactions()
    };
    const fileName = 'spendwise-backup-' + toDateInputValue(new Date()) + '.json';
    triggerDownload(fileName, JSON.stringify(payload, null, 2), 'application/json');
  }

  function validateAndImportJSON(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (err) {
      throw new Error('Invalid JSON file. Please choose a valid SpendWise backup.');
    }

    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.transactions)) {
      throw new Error('Backup file is missing a valid transactions list.');
    }

    const cleanTx = [];
    for (let i = 0; i < parsed.transactions.length; i++) {
      const tx = parsed.transactions[i];
      if (!tx || typeof tx !== 'object') continue;
      const amount = Number(tx.amount);
      const type = tx.type === 'income' ? 'income' : tx.type === 'expense' ? 'expense' : null;
      const title = String(tx.title || '').trim();
      const date = String(tx.date || '').trim();
      const category = CATEGORIES[tx.category] ? tx.category : 'Others';

      if (!type || !title || !Number.isFinite(amount) || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        continue;
      }

      cleanTx.push({
        id: typeof tx.id === 'string' && tx.id ? tx.id : generateId(),
        type: type,
        title: title.slice(0, 80),
        amount: Math.round(amount * 100) / 100,
        category: category,
        date: date,
        description: String(tx.description || '').trim().slice(0, 200)
      });
    }

    const cleanBudgets = { monthly: 0, categories: {} };
    if (parsed.budgets && typeof parsed.budgets === 'object') {
      const monthly = Number(parsed.budgets.monthly);
      if (Number.isFinite(monthly) && monthly > 0) {
        cleanBudgets.monthly = Math.round(monthly * 100) / 100;
      }
      if (parsed.budgets.categories && typeof parsed.budgets.categories === 'object') {
        Object.keys(parsed.budgets.categories).forEach(function (cat) {
          const val = Number(parsed.budgets.categories[cat]);
          if (CATEGORIES[cat] && Number.isFinite(val) && val > 0) {
            cleanBudgets.categories[cat] = Math.round(val * 100) / 100;
          }
        });
      }
    }

    saveTransactions(cleanTx);
    saveBudgets(cleanBudgets);

    if (parsed.settings && typeof parsed.settings === 'object') {
      const merged = getSettings();
      if (parsed.settings.theme === 'dark' || parsed.settings.theme === 'light') {
        merged.theme = parsed.settings.theme;
      }
      if (CURRENCIES[parsed.settings.currency]) {
        merged.currency = parsed.settings.currency;
      }
      saveSettings(merged);
    }

    localStorage.setItem(KEYS.INITIALIZED, 'true');
    return {
      transactionCount: cleanTx.length,
      budgetCount: Object.keys(cleanBudgets.categories).length
    };
  }

  return {
    CURRENCIES: CURRENCIES,
    CATEGORIES: CATEGORIES,
    generateId: generateId,
    toMonthKey: toMonthKey,
    toDateInputValue: toDateInputValue,
    getCurrentMonthKey: getCurrentMonthKey,
    formatMonthLabel: formatMonthLabel,
    formatDisplayDate: formatDisplayDate,
    getDaysInMonth: getDaysInMonth,
    getMonthRange: getMonthRange,
    formatCurrency: formatCurrency,
    escapeHtml: escapeHtml,
    getCategoryMeta: getCategoryMeta,
    getCategoriesForType: getCategoriesForType,
    getExpenseCategories: getExpenseCategories,
    getSettings: getSettings,
    saveSettings: saveSettings,
    getTransactions: getTransactions,
    saveTransactions: saveTransactions,
    getBudgets: getBudgets,
    saveBudgets: saveBudgets,
    initializeIfFirstVisit: initializeIfFirstVisit,
    loadSampleData: loadSampleData,
    clearAllData: clearAllData,
    getStorageStats: getStorageStats,
    exportCSV: exportCSV,
    exportJSON: exportJSON,
    validateAndImportJSON: validateAndImportJSON
  };
})();
