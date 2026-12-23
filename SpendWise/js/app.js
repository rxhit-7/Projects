/* =========================================================
   SpendWise — Main Application Controller
   Coordinates UI state, navigation, CRUD operations,
   filtering, budgets, analytics, settings, and toasts.
   ========================================================= */

(function () {
  'use strict';

  /* -------------------- View Metadata -------------------- */
  const VIEW_META = {
    dashboard: {
      title: 'Dashboard',
      subtitle: 'Track your finances and spending at a glance'
    },
    transactions: {
      title: 'Transactions',
      subtitle: 'Search, filter, edit, and manage all income and expenses'
    },
    budgets: {
      title: 'Budgets',
      subtitle: 'Set monthly limits and stay ahead of overspending'
    },
    reports: {
      title: 'Reports & Analytics',
      subtitle: 'Inspect spending trends, category shares, and savings rate'
    },
    settings: {
      title: 'Settings',
      subtitle: 'Customize theme, currency, backups, and stored data'
    }
  };

  /* -------------------- Application State -------------------- */
  const state = {
    activeView: 'dashboard',
    activeMonth: SpendWiseStorage.getCurrentMonthKey(),
    transactions: [],
    budgets: { monthly: 0, categories: {} },
    settings: SpendWiseStorage.getSettings(),
    txFormType: 'expense',
    confirmCallback: null
  };

  /* -------------------- Initialization -------------------- */
  function init() {
    const isFirstVisit = SpendWiseStorage.initializeIfFirstVisit();
    state.settings = SpendWiseStorage.getSettings();
    state.transactions = SpendWiseStorage.getTransactions();
    state.budgets = SpendWiseStorage.getBudgets();

    // Sync theme, sidebar state, month picker, and currency selectors
    applyTheme(state.settings.theme, false);
    if (state.settings.sidebarCollapsed) {
      document.getElementById('appShell').classList.add('sidebar-collapsed');
    }

    const globalMonthInput = document.getElementById('globalMonthInput');
    if (globalMonthInput) {
      globalMonthInput.value = state.activeMonth;
    }

    populateCategoryFilter();
    populateCurrencyControl();
    bindEvents();

    // Route from URL hash if valid
    const hashView = window.location.hash.replace('#', '').trim();
    const initialView = VIEW_META[hashView] ? hashView : 'dashboard';
    navigateTo(initialView, false);

    if (isFirstVisit) {
      showToast('Welcome to SpendWise! Sample data is loaded so you can explore right away.', 'info', 4500);
    }
  }

  /* -------------------- Event Binding -------------------- */
  function bindEvents() {
    // Sidebar navigation & in-page links
    document.querySelectorAll('[data-view]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        navigateTo(link.getAttribute('data-view'));
        closeMobileSidebar();
      });
    });

    document.querySelectorAll('[data-nav]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        navigateTo(el.getAttribute('data-nav'));
        closeMobileSidebar();
      });
    });

    window.addEventListener('hashchange', function () {
      const target = window.location.hash.replace('#', '').trim();
      if (VIEW_META[target] && target !== state.activeView) {
        navigateTo(target, false);
      }
    });

    // Sidebar collapse (desktop) & mobile drawer
    document.getElementById('sidebarCollapseBtn').addEventListener('click', toggleSidebarCollapse);
    document.getElementById('mobileMenuBtn').addEventListener('click', openMobileSidebar);
    document.getElementById('sidebarCloseBtn').addEventListener('click', closeMobileSidebar);
    document.getElementById('sidebarBackdrop').addEventListener('click', closeMobileSidebar);

    // Theme toggles (sidebar + topbar + settings)
    document.getElementById('sidebarThemeToggle').addEventListener('click', toggleTheme);
    document.getElementById('topbarThemeToggle').addEventListener('click', toggleTheme);
    document.querySelectorAll('[data-theme-choice]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(btn.getAttribute('data-theme-choice'), true);
      });
    });

    // Global month picker
    document.getElementById('globalMonthInput').addEventListener('change', function (e) {
      if (e.target.value && /^\d{4}-\d{2}$/.test(e.target.value)) {
        state.activeMonth = e.target.value;
        renderAll();
      }
    });

    // Quick add buttons
    document.getElementById('quickAddBtn').addEventListener('click', function () {
      openTransactionModal(null);
    });
    document.getElementById('emptyQuickAddBtn').addEventListener('click', function () {
      openTransactionModal(null);
    });

    // Transaction modal type switch
    document.querySelectorAll('[data-tx-type]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTxFormType(btn.getAttribute('data-tx-type'));
      });
    });

    // Transaction form submit
    document.getElementById('txForm').addEventListener('submit', handleTransactionSubmit);

    // Filters on Transactions view
    document.getElementById('txSearch').addEventListener('input', renderTransactionsView);
    document.getElementById('txTypeFilter').addEventListener('change', renderTransactionsView);
    document.getElementById('txCategoryFilter').addEventListener('change', renderTransactionsView);
    document.getElementById('txDateFilter').addEventListener('change', handleDateFilterChange);
    document.getElementById('txDateFrom').addEventListener('change', renderTransactionsView);
    document.getElementById('txDateTo').addEventListener('change', renderTransactionsView);
    document.getElementById('txSortSelect').addEventListener('change', renderTransactionsView);
    document.getElementById('txResetFiltersBtn').addEventListener('click', resetTransactionFilters);
    document.getElementById('txEmptyActionBtn').addEventListener('click', function () {
      if (state.transactions.length === 0) {
        openTransactionModal(null);
      } else {
        resetTransactionFilters();
      }
    });

    // Delegated clicks for transaction edit/delete rows (Dashboard + Transactions)
    document.getElementById('txTableBody').addEventListener('click', handleTxTableAction);

    // Budget actions
    document.getElementById('setMonthlyBudgetBtn').addEventListener('click', function () {
      openBudgetModal('monthly');
    });
    document.getElementById('addCategoryBudgetBtn').addEventListener('click', function () {
      openBudgetModal('category');
    });
    document.getElementById('emptyAddBudgetBtn').addEventListener('click', function () {
      openBudgetModal('category');
    });
    document.getElementById('budgetForm').addEventListener('submit', handleBudgetSubmit);
    document.getElementById('overallBudgetCard').addEventListener('click', handleOverallBudgetAction);
    document.getElementById('categoryBudgetGrid').addEventListener('click', handleCategoryBudgetAction);

    // Reports actions
    document.getElementById('reportRangeSelect').addEventListener('change', renderReportsView);
    document.getElementById('exportCsvBtn').addEventListener('click', handleExportCsv);

    // Settings actions
    document.getElementById('currencySelect').addEventListener('change', handleCurrencyChange);
    document.getElementById('exportJsonBtn').addEventListener('click', handleExportJson);
    document.getElementById('settingsExportCsvBtn').addEventListener('click', handleExportCsv);
    document.getElementById('importJsonBtn').addEventListener('click', function () {
      document.getElementById('importJsonInput').click();
    });
    document.getElementById('importJsonInput').addEventListener('change', handleImportJson);
    document.getElementById('loadSampleBtn').addEventListener('click', handleLoadSampleConfirm);
    document.getElementById('clearAllDataBtn').addEventListener('click', handleClearAllConfirm);

    // Modal closing buttons & overlay clicks
    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    document.querySelectorAll('.modal-overlay').forEach(function (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) {
          closeModal(overlay.id);
        }
      });
    });

    // Confirmation modal buttons
    document.getElementById('confirmCancelBtn').addEventListener('click', function () {
      state.confirmCallback = null;
      closeModal('confirmModal');
    });
    document.getElementById('confirmAcceptBtn').addEventListener('click', function () {
      const cb = state.confirmCallback;
      state.confirmCallback = null;
      closeModal('confirmModal');
      if (typeof cb === 'function') cb();
    });

    // Escape key closes modals or mobile menu
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        ['confirmModal', 'budgetModal', 'txModal'].forEach(function (id) {
          const el = document.getElementById(id);
          if (el && !el.classList.contains('hidden')) {
            closeModal(id);
          }
        });
        closeMobileSidebar();
      }
    });
  }

  /* -------------------- Navigation & Layout -------------------- */
  function navigateTo(viewName, updateHash) {
    if (!VIEW_META[viewName]) viewName = 'dashboard';
    state.activeView = viewName;

    document.querySelectorAll('.view').forEach(function (section) {
      section.classList.toggle('active', section.id === 'view-' + viewName);
    });

    document.querySelectorAll('.nav-item[data-view]').forEach(function (item) {
      item.classList.toggle('active', item.getAttribute('data-view') === viewName);
    });

    document.getElementById('pageTitle').textContent = VIEW_META[viewName].title;
    document.getElementById('pageSubtitle').textContent = VIEW_META[viewName].subtitle;

    if (updateHash !== false) {
      history.replaceState(null, '', '#' + viewName);
    }

    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleSidebarCollapse() {
    const shell = document.getElementById('appShell');
    const collapsed = shell.classList.toggle('sidebar-collapsed');
    state.settings.sidebarCollapsed = collapsed;
    SpendWiseStorage.saveSettings(state.settings);
  }

  function openMobileSidebar() {
    document.getElementById('sidebar').classList.add('mobile-open');
    document.getElementById('sidebarBackdrop').classList.add('visible');
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebarBackdrop').classList.remove('visible');
  }

  /* -------------------- Theme Management -------------------- */
  function toggleTheme() {
    const next = state.settings.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
  }

  function applyTheme(theme, persist) {
    const cleanTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', cleanTheme);
    state.settings.theme = cleanTheme;

    const labelEl = document.getElementById('sidebarThemeLabel');
    if (labelEl) {
      labelEl.textContent = cleanTheme === 'dark' ? 'Light Mode' : 'Dark Mode';
    }

    document.querySelectorAll('[data-theme-choice]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-theme-choice') === cleanTheme);
    });

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', cleanTheme === 'dark' ? '#0B0F17' : '#0D9488');
    }

    if (persist) {
      SpendWiseStorage.saveSettings(state.settings);
      renderChartsForActiveView();
    }
  }

  function renderChartsForActiveView() {
    if (state.activeView === 'dashboard') {
      const series = buildMonthSeries(6, state.activeMonth);
      const monthTx = getTransactionsForMonth(state.activeMonth);
      const catTotals = getCategoryTotals(monthTx, 'expense');
      SpendWiseCharts.renderDashboardBar(series, state.settings.currency);
      SpendWiseCharts.renderDashboardDoughnut(catTotals, state.settings.currency);
    } else if (state.activeView === 'reports') {
      renderReportsView();
    }
  }

  /* -------------------- Data Calculations -------------------- */
  function getTransactionsForMonth(monthKey) {
    return state.transactions.filter(function (tx) {
      return tx.date && tx.date.startsWith(monthKey);
    });
  }

  function sumByType(list, type) {
    return list.reduce(function (sum, tx) {
      return tx.type === type ? sum + Number(tx.amount) : sum;
    }, 0);
  }

  function getCategoryTotals(list, type) {
    const totals = {};
    list.forEach(function (tx) {
      if (tx.type === type) {
        totals[tx.category] = (totals[tx.category] || 0) + Number(tx.amount);
      }
    });
    return totals;
  }

  function buildMonthSeries(monthCount, endMonthKey) {
    const keys = SpendWiseStorage.getMonthRange(endMonthKey, monthCount);
    const labels = [];
    const income = [];
    const expense = [];

    keys.forEach(function (mk) {
      const txList = getTransactionsForMonth(mk);
      labels.push(SpendWiseStorage.formatMonthLabel(mk, true));
      income.push(sumByType(txList, 'income'));
      expense.push(sumByType(txList, 'expense'));
    });

    return { keys: keys, labels: labels, income: income, expense: expense };
  }

  function getBudgetAlertCount(monthKey) {
    const monthTx = getTransactionsForMonth(monthKey);
    const monthExpense = sumByType(monthTx, 'expense');
    const catTotals = getCategoryTotals(monthTx, 'expense');
    let warnCount = 0;
    let overCount = 0;

    if (state.budgets.monthly > 0) {
      const pct = (monthExpense / state.budgets.monthly) * 100;
      if (pct >= 100) overCount++;
      else if (pct >= 75) warnCount++;
    }

    Object.keys(state.budgets.categories).forEach(function (cat) {
      const limit = Number(state.budgets.categories[cat]);
      if (limit > 0) {
        const spent = catTotals[cat] || 0;
        const pct = (spent / limit) * 100;
        if (pct >= 100) overCount++;
        else if (pct >= 75) warnCount++;
      }
    });

    return { warnCount: warnCount, overCount: overCount, total: warnCount + overCount };
  }

  /* -------------------- Master Render -------------------- */
  function renderAll() {
    updateSidebarSummary();
    if (state.activeView === 'dashboard') {
      renderDashboardView();
    } else if (state.activeView === 'transactions') {
      renderTransactionsView();
    } else if (state.activeView === 'budgets') {
      renderBudgetsView();
    } else if (state.activeView === 'reports') {
      renderReportsView();
    } else if (state.activeView === 'settings') {
      renderSettingsView();
    }
    refreshIcons();
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function updateSidebarSummary() {
    const totalIncome = sumByType(state.transactions, 'income');
    const totalExpense = sumByType(state.transactions, 'expense');
    const balance = totalIncome - totalExpense;

    const monthTx = getTransactionsForMonth(state.activeMonth);
    const mIncome = sumByType(monthTx, 'income');
    const mExpense = sumByType(monthTx, 'expense');
    const rate = mIncome > 0 ? Math.round(((mIncome - mExpense) / mIncome) * 100) : 0;

    document.getElementById('sidebarTxCount').textContent = state.transactions.length;
    document.getElementById('sidebarBalance').textContent = SpendWiseStorage.formatCurrency(balance);
    document.getElementById('sidebarSavingsRate').textContent = 'Monthly savings rate: ' + rate + '%';

    const alerts = getBudgetAlertCount(state.activeMonth);
    const dot = document.getElementById('sidebarBudgetAlert');
    if (alerts.total > 0) {
      dot.classList.remove('hidden');
      dot.style.background = alerts.overCount > 0 ? 'var(--expense)' : 'var(--warning)';
      dot.title = alerts.overCount > 0
        ? alerts.overCount + ' budget(s) exceeded'
        : alerts.warnCount + ' budget(s) approaching limit';
    } else {
      dot.classList.add('hidden');
    }
  }

  /* -------------------- Dashboard View -------------------- */
  function renderDashboardView() {
    const allIncome = sumByType(state.transactions, 'income');
    const allExpense = sumByType(state.transactions, 'expense');
    const totalBalance = allIncome - allExpense;

    const monthTx = getTransactionsForMonth(state.activeMonth);
    const mIncome = sumByType(monthTx, 'income');
    const mExpense = sumByType(monthTx, 'expense');
    const mSavings = mIncome - mExpense;
    const savingsRate = mIncome > 0 ? ((mSavings / mIncome) * 100).toFixed(1) : '0.0';
    const monthLabel = SpendWiseStorage.formatMonthLabel(state.activeMonth, false);

    // KPI values
    document.getElementById('dashTotalBalance').textContent = SpendWiseStorage.formatCurrency(totalBalance);
    document.getElementById('dashBalanceMeta').textContent = totalBalance >= 0
      ? 'Positive all-time balance'
      : 'Deficit across recorded history';
    document.getElementById('dashTotalIncome').textContent = SpendWiseStorage.formatCurrency(allIncome);
    document.getElementById('dashIncomeMonthPill').textContent = 'Month: ' + SpendWiseStorage.formatCurrency(mIncome);
    document.getElementById('dashTotalExpenses').textContent = SpendWiseStorage.formatCurrency(allExpense);
    document.getElementById('dashExpenseMonthPill').textContent = 'Month: ' + SpendWiseStorage.formatCurrency(mExpense);
    document.getElementById('dashMonthlySavings').textContent = SpendWiseStorage.formatCurrency(mSavings);
    document.getElementById('dashSavingsMeta').textContent = mIncome > 0
      ? savingsRate + '% savings rate in ' + SpendWiseStorage.formatMonthLabel(state.activeMonth, true)
      : 'No income recorded in ' + SpendWiseStorage.formatMonthLabel(state.activeMonth, true);

    // Charts
    document.getElementById('dashDoughnutSubtitle').textContent = monthLabel + ' breakdown';
    const series = buildMonthSeries(6, state.activeMonth);
    const catTotals = getCategoryTotals(monthTx, 'expense');
    SpendWiseCharts.renderDashboardBar(series, state.settings.currency);
    SpendWiseCharts.renderDashboardDoughnut(catTotals, state.settings.currency);

    // Monthly Overview card
    document.getElementById('dashOverviewMonth').textContent = monthLabel;
    const sortedCats = Object.entries(catTotals).sort(function (a, b) { return b[1] - a[1]; });
    const topCat = sortedCats.length > 0 ? sortedCats[0][0] : 'None';
    const daysInMonth = SpendWiseStorage.getDaysInMonth(state.activeMonth);
    const isCurrentMonth = state.activeMonth === SpendWiseStorage.getCurrentMonthKey();
    const elapsedDays = isCurrentMonth ? Math.max(1, new Date().getDate()) : daysInMonth;
    const avgDaily = mExpense / elapsedDays;

    document.getElementById('dashOverviewList').innerHTML =
      '<div class="overview-row">' +
        '<span class="overview-row-left"><i data-lucide="calendar-check"></i>Transactions</span>' +
        '<span class="overview-row-value">' + monthTx.length + ' entries</span>' +
      '</div>' +
      '<div class="overview-row">' +
        '<span class="overview-row-left"><i data-lucide="flame"></i>Top Category</span>' +
        '<span class="overview-row-value">' + SpendWiseStorage.escapeHtml(topCat) + '</span>' +
      '</div>' +
      '<div class="overview-row">' +
        '<span class="overview-row-left"><i data-lucide="clock"></i>Avg. Daily Spend</span>' +
        '<span class="overview-row-value">' + SpendWiseStorage.formatCurrency(avgDaily) + '</span>' +
      '</div>' +
      '<div class="overview-row">' +
        '<span class="overview-row-left"><i data-lucide="percent"></i>Savings Rate</span>' +
        '<span class="overview-row-value ' + (mSavings >= 0 ? 'text-income' : 'text-expense') + '">' + savingsRate + '%</span>' +
      '</div>';

    // Monthly Budget mini-progress
    const budgetBox = document.getElementById('dashBudgetBox');
    if (state.budgets.monthly > 0) {
      const pct = (mExpense / state.budgets.monthly) * 100;
      const displayPct = pct < 100 ? Math.floor(pct) : Math.round(pct);
      const barWidth = Math.min(100, displayPct);
      const fillClass = pct >= 100 ? 'progress-fill--danger' : pct >= 75 ? 'progress-fill--warn' : 'progress-fill--safe';
      const remaining = state.budgets.monthly - mExpense;
      budgetBox.innerHTML =
        '<div class="overview-budget-head">' +
          '<span>Monthly Budget Used</span>' +
          '<strong>' + displayPct + '%</strong>' +
        '</div>' +
        '<div class="progress-track"><div class="progress-fill ' + fillClass + '" style="width:' + barWidth + '%"></div></div>' +
        '<div class="overview-budget-sub">' +
          SpendWiseStorage.formatCurrency(mExpense) + ' of ' + SpendWiseStorage.formatCurrency(state.budgets.monthly) +
          (remaining >= 0
            ? ' &middot; ' + SpendWiseStorage.formatCurrency(remaining) + ' left'
            : ' &middot; <span class="text-expense">Exceeded by ' + SpendWiseStorage.formatCurrency(Math.abs(remaining)) + '</span>') +
        '</div>';
    } else {
      budgetBox.innerHTML =
        '<div class="overview-budget-head">' +
          '<span>Monthly Budget</span>' +
          '<strong>Not set</strong>' +
        '</div>' +
        '<div class="overview-budget-sub">Set a monthly spending target in the Budgets tab to track progress here.</div>';
    }

    // Recent transactions table (latest 6 overall)
    const recent = state.transactions.slice().sort(function (a, b) {
      return b.date.localeCompare(a.date);
    }).slice(0, 6);

    const recentTable = document.getElementById('dashRecentTable');
    const recentBody = document.getElementById('dashRecentBody');
    const recentEmpty = document.getElementById('dashRecentEmpty');

    if (recent.length === 0) {
      recentTable.classList.add('hidden');
      recentEmpty.classList.remove('hidden');
    } else {
      recentTable.classList.remove('hidden');
      recentEmpty.classList.add('hidden');
      recentBody.innerHTML = recent.map(function (tx) {
        const meta = SpendWiseStorage.getCategoryMeta(tx.category);
        const sign = tx.type === 'income' ? '+' : '-';
        const amountClass = tx.type === 'income' ? 'text-income' : 'text-expense';
        return (
          '<tr>' +
            '<td>' +
              '<div class="tx-cell">' +
                '<span class="tx-cat-icon" style="background:' + meta.bg + ';color:' + meta.color + '">' +
                  '<i data-lucide="' + meta.icon + '"></i>' +
                '</span>' +
                '<div class="tx-info">' +
                  '<span class="tx-title">' + SpendWiseStorage.escapeHtml(tx.title) + '</span>' +
                  (tx.description ? '<span class="tx-note">' + SpendWiseStorage.escapeHtml(tx.description) + '</span>' : '') +
                '</div>' +
              '</div>' +
            '</td>' +
            '<td><span class="category-pill" style="background:' + meta.bg + ';color:' + meta.color + '">' + SpendWiseStorage.escapeHtml(tx.category) + '</span></td>' +
            '<td>' + SpendWiseStorage.formatDisplayDate(tx.date) + '</td>' +
            '<td class="text-right amount-cell ' + amountClass + '">' + sign + SpendWiseStorage.formatCurrency(tx.amount) + '</td>' +
          '</tr>'
        );
      }).join('');
    }
  }

  /* -------------------- Transactions View -------------------- */
  function populateCategoryFilter() {
    const select = document.getElementById('txCategoryFilter');
    const current = select.value || 'all';
    const options = ['<option value="all">All Categories</option>'];
    Object.keys(SpendWiseStorage.CATEGORIES).forEach(function (name) {
      options.push('<option value="' + SpendWiseStorage.escapeHtml(name) + '">' + SpendWiseStorage.escapeHtml(name) + '</option>');
    });
    select.innerHTML = options.join('');
    select.value = current;
  }

  function handleDateFilterChange() {
    const value = document.getElementById('txDateFilter').value;
    document.getElementById('txCustomDateBar').classList.toggle('hidden', value !== 'custom');
    renderTransactionsView();
  }

  function getFilteredTransactions() {
    const query = document.getElementById('txSearch').value.trim().toLowerCase();
    const typeFilter = document.getElementById('txTypeFilter').value;
    const categoryFilter = document.getElementById('txCategoryFilter').value;
    const dateFilter = document.getElementById('txDateFilter').value;
    const dateFrom = document.getElementById('txDateFrom').value;
    const dateTo = document.getElementById('txDateTo').value;
    const sortBy = document.getElementById('txSortSelect').value;

    const now = new Date();
    const thisMonthKey = SpendWiseStorage.toMonthKey(now);
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthKey = SpendWiseStorage.toMonthKey(lastMonthDate);
    const thisYearPrefix = String(now.getFullYear());

    const filtered = state.transactions.filter(function (tx) {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;

      if (dateFilter === 'this-month' && !tx.date.startsWith(thisMonthKey)) return false;
      if (dateFilter === 'last-month' && !tx.date.startsWith(lastMonthKey)) return false;
      if (dateFilter === 'this-year' && !tx.date.startsWith(thisYearPrefix)) return false;
      if (dateFilter === 'custom') {
        if (dateFrom && tx.date < dateFrom) return false;
        if (dateTo && tx.date > dateTo) return false;
      }

      if (query) {
        const haystack = (tx.title + ' ' + tx.category + ' ' + (tx.description || '')).toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    filtered.sort(function (a, b) {
      switch (sortBy) {
        case 'date-asc':
          return a.date.localeCompare(b.date);
        case 'amount-desc':
          return Number(b.amount) - Number(a.amount);
        case 'amount-asc':
          return Number(a.amount) - Number(b.amount);
        case 'date-desc':
        default:
          return b.date.localeCompare(a.date);
      }
    });

    return filtered;
  }

  function renderTransactionsView() {
    const filtered = getFilteredTransactions();
    const fIncome = sumByType(filtered, 'income');
    const fExpense = sumByType(filtered, 'expense');
    const fNet = fIncome - fExpense;

    document.getElementById('txCountFiltered').textContent =
      filtered.length + (filtered.length === 1 ? ' transaction' : ' transactions');
    document.getElementById('txIncomeFiltered').textContent = SpendWiseStorage.formatCurrency(fIncome);
    document.getElementById('txExpenseFiltered').textContent = SpendWiseStorage.formatCurrency(fExpense);
    const netEl = document.getElementById('txNetFiltered');
    netEl.textContent = SpendWiseStorage.formatCurrency(fNet);
    netEl.className = 'summary-value ' + (fNet >= 0 ? 'text-income' : 'text-expense');

    const tbody = document.getElementById('txTableBody');
    const tableWrap = tbody.closest('.table-wrap');
    const emptyEl = document.getElementById('txEmptyState');

    if (filtered.length === 0) {
      tableWrap.classList.add('hidden');
      emptyEl.classList.remove('hidden');

      const hasNoData = state.transactions.length === 0;
      document.getElementById('txEmptyTitle').textContent = hasNoData
        ? 'No transactions recorded yet'
        : 'No matching transactions';
      document.getElementById('txEmptyMessage').textContent = hasNoData
        ? 'Add your first income or expense entry to start building your ledger.'
        : 'Try clearing or adjusting your search term and filter options.';
      document.getElementById('txEmptyActionBtn').textContent = hasNoData
        ? 'Add Transaction'
        : 'Reset Filters';
    } else {
      tableWrap.classList.remove('hidden');
      emptyEl.classList.add('hidden');

      tbody.innerHTML = filtered.map(function (tx) {
        const meta = SpendWiseStorage.getCategoryMeta(tx.category);
        const sign = tx.type === 'income' ? '+' : '-';
        const amountClass = tx.type === 'income' ? 'text-income' : 'text-expense';
        return (
          '<tr>' +
            '<td>' +
              '<div class="tx-cell">' +
                '<span class="tx-cat-icon" style="background:' + meta.bg + ';color:' + meta.color + '">' +
                  '<i data-lucide="' + meta.icon + '"></i>' +
                '</span>' +
                '<div class="tx-info">' +
                  '<span class="tx-title">' + SpendWiseStorage.escapeHtml(tx.title) + '</span>' +
                  (tx.description ? '<span class="tx-note">' + SpendWiseStorage.escapeHtml(tx.description) + '</span>' : '') +
                '</div>' +
              '</div>' +
            '</td>' +
            '<td><span class="category-pill" style="background:' + meta.bg + ';color:' + meta.color + '">' + SpendWiseStorage.escapeHtml(tx.category) + '</span></td>' +
            '<td><span class="type-pill type-pill--' + tx.type + '">' + tx.type + '</span></td>' +
            '<td>' + SpendWiseStorage.formatDisplayDate(tx.date) + '</td>' +
            '<td class="text-right amount-cell ' + amountClass + '">' + sign + SpendWiseStorage.formatCurrency(tx.amount) + '</td>' +
            '<td class="text-right">' +
              '<div class="table-actions">' +
                '<button type="button" class="action-icon-btn" data-action="edit" data-id="' + tx.id + '" title="Edit transaction" aria-label="Edit transaction">' +
                  '<i data-lucide="pencil"></i>' +
                '</button>' +
                '<button type="button" class="action-icon-btn action-icon-btn--delete" data-action="delete" data-id="' + tx.id + '" title="Delete transaction" aria-label="Delete transaction">' +
                  '<i data-lucide="trash-2"></i>' +
                '</button>' +
              '</div>' +
            '</td>' +
          '</tr>'
        );
      }).join('');
    }

    refreshIcons();
  }

  function resetTransactionFilters() {
    document.getElementById('txSearch').value = '';
    document.getElementById('txTypeFilter').value = 'all';
    document.getElementById('txCategoryFilter').value = 'all';
    document.getElementById('txDateFilter').value = 'all';
    document.getElementById('txDateFrom').value = '';
    document.getElementById('txDateTo').value = '';
    document.getElementById('txSortSelect').value = 'date-desc';
    document.getElementById('txCustomDateBar').classList.add('hidden');
    renderTransactionsView();
  }

  function handleTxTableAction(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.getAttribute('data-id');
    const action = btn.getAttribute('data-action');
    const tx = state.transactions.find(function (t) { return t.id === id; });
    if (!tx) return;

    if (action === 'edit') {
      openTransactionModal(tx);
    } else if (action === 'delete') {
      openConfirmModal({
        title: 'Delete Transaction?',
        message: 'Remove "' + tx.title + '" (' + SpendWiseStorage.formatCurrency(tx.amount) + ')? This cannot be undone.',
        confirmText: 'Delete',
        isDanger: true,
        onConfirm: function () {
          state.transactions = state.transactions.filter(function (t) { return t.id !== id; });
          SpendWiseStorage.saveTransactions(state.transactions);
          renderAll();
          showToast('Transaction deleted.', 'success');
        }
      });
    }
  }

  /* -------------------- Transaction Modal & Validation -------------------- */
  function setTxFormType(type, selectedCategory) {
    state.txFormType = type === 'income' ? 'income' : 'expense';
    document.querySelectorAll('[data-tx-type]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tx-type') === state.txFormType);
    });

    const catSelect = document.getElementById('txCategory');
    const categories = SpendWiseStorage.getCategoriesForType(state.txFormType);
    catSelect.innerHTML = categories.map(function (cat) {
      return '<option value="' + SpendWiseStorage.escapeHtml(cat.name) + '">' + SpendWiseStorage.escapeHtml(cat.name) + '</option>';
    }).join('');

    if (selectedCategory && categories.some(function (c) { return c.name === selectedCategory; })) {
      catSelect.value = selectedCategory;
    }
  }

  function clearTxFormErrors() {
    ['txTitleError', 'txAmountError', 'txDateError', 'txCategoryError'].forEach(function (id) {
      document.getElementById(id).textContent = '';
    });
    document.querySelectorAll('#txForm .form-control.invalid').forEach(function (el) {
      el.classList.remove('invalid');
    });
  }

  function openTransactionModal(tx) {
    clearTxFormErrors();
    const cfg = SpendWiseStorage.CURRENCIES[state.settings.currency] || SpendWiseStorage.CURRENCIES.INR;
    document.getElementById('txAmountCurrencySymbol').textContent = cfg.symbol;

    if (tx) {
      document.getElementById('txModalTitle').textContent = 'Edit Transaction';
      document.getElementById('txSubmitBtn').textContent = 'Update Transaction';
      document.getElementById('txId').value = tx.id;
      setTxFormType(tx.type, tx.category);
      document.getElementById('txTitle').value = tx.title;
      document.getElementById('txAmount').value = tx.amount;
      document.getElementById('txDate').value = tx.date;
      document.getElementById('txDescription').value = tx.description || '';
    } else {
      document.getElementById('txModalTitle').textContent = 'Add Transaction';
      document.getElementById('txSubmitBtn').textContent = 'Save Transaction';
      document.getElementById('txId').value = '';
      document.getElementById('txForm').reset();
      setTxFormType('expense');
      document.getElementById('txDate').value = SpendWiseStorage.toDateInputValue(new Date());
    }

    openModal('txModal');
    setTimeout(function () {
      document.getElementById('txTitle').focus();
    }, 60);
  }

  function handleTransactionSubmit(e) {
    e.preventDefault();
    clearTxFormErrors();

    const id = document.getElementById('txId').value.trim();
    const title = document.getElementById('txTitle').value.trim();
    const amountRaw = document.getElementById('txAmount').value.trim();
    const amount = Number(amountRaw);
    const date = document.getElementById('txDate').value.trim();
    const category = document.getElementById('txCategory').value.trim();
    const description = document.getElementById('txDescription').value.trim();

    let valid = true;

    if (!title) {
      setFieldError('txTitle', 'txTitleError', 'Please enter a transaction title.');
      valid = false;
    } else if (title.length < 2) {
      setFieldError('txTitle', 'txTitleError', 'Title must be at least 2 characters.');
      valid = false;
    }

    if (!amountRaw || !Number.isFinite(amount) || amount <= 0) {
      setFieldError('txAmount', 'txAmountError', 'Enter a valid amount greater than 0.');
      valid = false;
    } else if (amount > 1000000000) {
      setFieldError('txAmount', 'txAmountError', 'Amount is unusually large. Please double-check.');
      valid = false;
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFieldError('txDate', 'txDateError', 'Please select a valid date.');
      valid = false;
    }

    if (!category || !SpendWiseStorage.CATEGORIES[category]) {
      setFieldError('txCategory', 'txCategoryError', 'Please select a category.');
      valid = false;
    }

    if (!valid) {
      showToast('Please fix the highlighted fields.', 'error');
      return;
    }

    const roundedAmount = Math.round(amount * 100) / 100;

    if (id) {
      const idx = state.transactions.findIndex(function (t) { return t.id === id; });
      if (idx !== -1) {
        state.transactions[idx] = {
          id: id,
          type: state.txFormType,
          title: title,
          amount: roundedAmount,
          category: category,
          date: date,
          description: description
        };
        showToast('Transaction updated successfully.', 'success');
      }
    } else {
      state.transactions.push({
        id: SpendWiseStorage.generateId(),
        type: state.txFormType,
        title: title,
        amount: roundedAmount,
        category: category,
        date: date,
        description: description
      });
      showToast('Transaction added successfully.', 'success');

      // Warn immediately if this new expense pushed a category or monthly budget past 75%
      if (state.txFormType === 'expense' && date.startsWith(state.activeMonth)) {
        const monthTx = getTransactionsForMonth(state.activeMonth);
        const catSpent = getCategoryTotals(monthTx, 'expense')[category] || 0;
        const catLimit = Number(state.budgets.categories[category]) || 0;
        if (catLimit > 0 && catSpent >= catLimit) {
          showToast(category + ' budget exceeded for ' + SpendWiseStorage.formatMonthLabel(state.activeMonth, true) + '!', 'warning', 4500);
        }
      }
    }

    SpendWiseStorage.saveTransactions(state.transactions);
    closeModal('txModal');
    renderAll();
  }

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (input) input.classList.add('invalid');
    if (error) error.textContent = message;
  }

  /* -------------------- Budgets View -------------------- */
  function renderBudgetsView() {
    const monthLabel = SpendWiseStorage.formatMonthLabel(state.activeMonth, false);
    document.getElementById('budgetActiveMonthLabel').textContent = 'Tracking spending limits for ' + monthLabel;

    const monthTx = getTransactionsForMonth(state.activeMonth);
    const monthExpense = sumByType(monthTx, 'expense');
    const catTotals = getCategoryTotals(monthTx, 'expense');

    const alerts = getBudgetAlertCount(state.activeMonth);
    const banner = document.getElementById('budgetAlertBanner');
    const bannerText = document.getElementById('budgetAlertText');
    if (alerts.total > 0) {
      banner.classList.remove('hidden');
      banner.classList.toggle('alert-banner--danger', alerts.overCount > 0);
      const parts = [];
      if (alerts.overCount > 0) {
        parts.push(alerts.overCount + (alerts.overCount === 1 ? ' budget has' : ' budgets have') + ' been exceeded');
      }
      if (alerts.warnCount > 0) {
        parts.push(alerts.warnCount + (alerts.warnCount === 1 ? ' budget is' : ' budgets are') + ' nearing the limit');
      }
      bannerText.textContent = 'Alert for ' + monthLabel + ': ' + parts.join(' and ') + '.';
    } else {
      banner.classList.add('hidden');
    }

    // Overall Monthly Budget Card
    const overallCard = document.getElementById('overallBudgetCard');
    const setBtnText = document.getElementById('setMonthlyBudgetBtnText');

    if (state.budgets.monthly > 0) {
      setBtnText.textContent = 'Edit Monthly Budget';
      const limit = state.budgets.monthly;
      const pct = (monthExpense / limit) * 100;
      const displayPct = pct < 100 ? Math.floor(pct) : Math.round(pct);
      const width = Math.min(100, displayPct);
      const remaining = limit - monthExpense;
      const status = getBudgetStatus(pct);

      overallCard.innerHTML =
        '<div class="overall-budget-top">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:4px;">' +
              '<h3 class="card-title">Overall Monthly Spending Budget</h3>' +
              '<span class="status-pill status-pill--' + status.cls + '">' + status.label + '</span>' +
            '</div>' +
            '<p class="card-subtitle">' + monthLabel + ' &middot; ' + displayPct + '% of limit used</p>' +
          '</div>' +
          '<div class="table-actions">' +
            '<button type="button" class="action-icon-btn" data-overall-action="edit" title="Edit monthly budget" aria-label="Edit monthly budget"><i data-lucide="pencil"></i></button>' +
            '<button type="button" class="action-icon-btn action-icon-btn--delete" data-overall-action="delete" title="Delete monthly budget" aria-label="Delete monthly budget"><i data-lucide="trash-2"></i></button>' +
          '</div>' +
        '</div>' +
        '<div class="progress-track progress-track--lg">' +
          '<div class="progress-fill progress-fill--' + status.cls + '" style="width:' + width + '%"></div>' +
        '</div>' +
        '<div class="overall-budget-stats">' +
          '<div class="mini-stat"><span>Monthly Limit</span><strong>' + SpendWiseStorage.formatCurrency(limit) + '</strong></div>' +
          '<div class="mini-stat"><span>Spent So Far</span><strong class="text-expense">' + SpendWiseStorage.formatCurrency(monthExpense) + '</strong></div>' +
          '<div class="mini-stat"><span>' + (remaining >= 0 ? 'Remaining' : 'Over Budget') + '</span><strong class="' + (remaining >= 0 ? 'text-income' : 'text-expense') + '">' + SpendWiseStorage.formatCurrency(Math.abs(remaining)) + '</strong></div>' +
        '</div>';
    } else {
      setBtnText.textContent = 'Set Monthly Budget';
      overallCard.innerHTML =
        '<div class="empty-state" style="padding:20px;">' +
          '<div class="empty-icon"><i data-lucide="wallet"></i></div>' +
          '<h3>No monthly spending budget set</h3>' +
          '<p>Set an overall monthly limit to track your total expenses in real time.</p>' +
          '<button type="button" class="btn btn-primary btn-sm" data-overall-action="edit"><i data-lucide="plus"></i> Set Monthly Budget</button>' +
        '</div>';
    }

    // Category Budgets Grid
    const catKeys = Object.keys(state.budgets.categories).filter(function (k) {
      return Number(state.budgets.categories[k]) > 0;
    });
    document.getElementById('categoryBudgetCount').textContent = catKeys.length + ' active';

    const grid = document.getElementById('categoryBudgetGrid');
    const emptyEl = document.getElementById('categoryBudgetEmpty');

    if (catKeys.length === 0) {
      grid.classList.add('hidden');
      emptyEl.classList.remove('hidden');
    } else {
      grid.classList.remove('hidden');
      emptyEl.classList.add('hidden');

      grid.innerHTML = catKeys.map(function (cat) {
        const meta = SpendWiseStorage.getCategoryMeta(cat);
        const limit = Number(state.budgets.categories[cat]);
        const spent = catTotals[cat] || 0;
        const pct = (spent / limit) * 100;
        const displayPct = pct < 100 ? Math.floor(pct) : Math.round(pct);
        const width = Math.min(100, displayPct);
        const remaining = limit - spent;
        const status = getBudgetStatus(pct);
        const cardMod = status.cls === 'danger' ? 'budget-card--danger' : status.cls === 'warn' ? 'budget-card--warn' : '';

        return (
          '<article class="budget-card ' + cardMod + '">' +
            '<div class="budget-card-head">' +
              '<div class="budget-cat-title">' +
                '<span class="tx-cat-icon" style="background:' + meta.bg + ';color:' + meta.color + '"><i data-lucide="' + meta.icon + '"></i></span>' +
                '<span>' + SpendWiseStorage.escapeHtml(cat) + '</span>' +
              '</div>' +
              '<div class="table-actions">' +
                '<button type="button" class="action-icon-btn" data-cat-action="edit" data-cat="' + SpendWiseStorage.escapeHtml(cat) + '" title="Edit budget" aria-label="Edit ' + SpendWiseStorage.escapeHtml(cat) + ' budget"><i data-lucide="pencil"></i></button>' +
                '<button type="button" class="action-icon-btn action-icon-btn--delete" data-cat-action="delete" data-cat="' + SpendWiseStorage.escapeHtml(cat) + '" title="Delete budget" aria-label="Delete ' + SpendWiseStorage.escapeHtml(cat) + ' budget"><i data-lucide="trash-2"></i></button>' +
              '</div>' +
            '</div>' +
            '<div class="budget-amounts">' +
              '<span class="budget-spent">' + SpendWiseStorage.formatCurrency(spent) + '</span>' +
              '<span class="budget-limit-text">of ' + SpendWiseStorage.formatCurrency(limit) + '</span>' +
            '</div>' +
            '<div class="progress-track"><div class="progress-fill progress-fill--' + status.cls + '" style="width:' + width + '%"></div></div>' +
            '<div class="budget-card-foot">' +
              '<span class="' + (remaining >= 0 ? '' : 'text-expense') + '">' +
                (remaining >= 0
                  ? SpendWiseStorage.formatCurrency(remaining) + ' left'
                  : 'Over by ' + SpendWiseStorage.formatCurrency(Math.abs(remaining))) +
              '</span>' +
              '<span class="status-pill status-pill--' + status.cls + '">' + displayPct + '% &middot; ' + status.label + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }
  }

  function getBudgetStatus(pct) {
    if (pct >= 100) return { cls: 'danger', label: 'Exceeded' };
    if (pct >= 75) return { cls: 'warn', label: 'Warning' };
    return { cls: 'safe', label: 'On Track' };
  }

  function handleOverallBudgetAction(e) {
    const btn = e.target.closest('[data-overall-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-overall-action');
    if (action === 'edit') {
      openBudgetModal('monthly');
    } else if (action === 'delete') {
      openConfirmModal({
        title: 'Remove Monthly Budget?',
        message: 'Delete your overall monthly spending target? Your transactions will not be affected.',
        confirmText: 'Remove',
        isDanger: true,
        onConfirm: function () {
          state.budgets.monthly = 0;
          SpendWiseStorage.saveBudgets(state.budgets);
          renderAll();
          showToast('Monthly budget removed.', 'success');
        }
      });
    }
  }

  function handleCategoryBudgetAction(e) {
    const btn = e.target.closest('[data-cat-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-cat-action');
    const category = btn.getAttribute('data-cat');

    if (action === 'edit') {
      openBudgetModal('category', category);
    } else if (action === 'delete') {
      openConfirmModal({
        title: 'Delete ' + category + ' Budget?',
        message: 'Remove the spending limit for ' + category + '? Existing transactions stay intact.',
        confirmText: 'Delete',
        isDanger: true,
        onConfirm: function () {
          delete state.budgets.categories[category];
          SpendWiseStorage.saveBudgets(state.budgets);
          renderAll();
          showToast(category + ' budget deleted.', 'success');
        }
      });
    }
  }

  function openBudgetModal(mode, categoryName) {
    document.getElementById('budgetCategoryError').textContent = '';
    document.getElementById('budgetLimitError').textContent = '';
    document.getElementById('budgetLimit').classList.remove('invalid');

    const cfg = SpendWiseStorage.CURRENCIES[state.settings.currency] || SpendWiseStorage.CURRENCIES.INR;
    document.getElementById('budgetCurrencySymbol').textContent = cfg.symbol;
    document.getElementById('budgetMode').value = mode;

    const catGroup = document.getElementById('budgetCategoryGroup');
    const catSelect = document.getElementById('budgetCategory');
    const limitInput = document.getElementById('budgetLimit');

    if (mode === 'monthly') {
      document.getElementById('budgetModalTitle').textContent = state.budgets.monthly > 0
        ? 'Edit Monthly Budget'
        : 'Set Monthly Budget';
      catGroup.classList.add('hidden');
      limitInput.value = state.budgets.monthly > 0 ? state.budgets.monthly : '';
    } else {
      catGroup.classList.remove('hidden');
      const expCats = SpendWiseStorage.getExpenseCategories();
      catSelect.innerHTML = expCats.map(function (cat) {
        return '<option value="' + SpendWiseStorage.escapeHtml(cat.name) + '">' + SpendWiseStorage.escapeHtml(cat.name) + '</option>';
      }).join('');

      if (categoryName) {
        document.getElementById('budgetModalTitle').textContent = 'Edit ' + categoryName + ' Budget';
        catSelect.value = categoryName;
        catSelect.disabled = true;
        limitInput.value = state.budgets.categories[categoryName] || '';
      } else {
        document.getElementById('budgetModalTitle').textContent = 'Add Category Budget';
        catSelect.disabled = false;
        const firstUnset = expCats.find(function (c) { return !state.budgets.categories[c.name]; });
        if (firstUnset) catSelect.value = firstUnset.name;
        limitInput.value = state.budgets.categories[catSelect.value] || '';
      }
    }

    openModal('budgetModal');
    setTimeout(function () {
      limitInput.focus();
    }, 60);
  }

  function handleBudgetSubmit(e) {
    e.preventDefault();
    const mode = document.getElementById('budgetMode').value;
    const limitRaw = document.getElementById('budgetLimit').value.trim();
    const limit = Number(limitRaw);

    document.getElementById('budgetLimitError').textContent = '';
    document.getElementById('budgetLimit').classList.remove('invalid');

    if (!limitRaw || !Number.isFinite(limit) || limit <= 0) {
      setFieldError('budgetLimit', 'budgetLimitError', 'Enter a valid limit greater than 0.');
      return;
    }

    const rounded = Math.round(limit * 100) / 100;

    if (mode === 'monthly') {
      state.budgets.monthly = rounded;
      showToast('Monthly budget saved.', 'success');
    } else {
      const cat = document.getElementById('budgetCategory').value;
      if (!cat) {
        document.getElementById('budgetCategoryError').textContent = 'Select a category.';
        return;
      }
      state.budgets.categories[cat] = rounded;
      showToast(cat + ' budget saved.', 'success');
    }

    SpendWiseStorage.saveBudgets(state.budgets);
    closeModal('budgetModal');
    renderAll();
  }

  /* -------------------- Reports & Analytics View -------------------- */
  function getReportData(range) {
    const now = new Date();
    let monthKeys = [];
    let filteredTx = [];

    if (range === 'all') {
      const keySet = new Set();
      state.transactions.forEach(function (tx) {
        if (tx.date && tx.date.length >= 7) keySet.add(tx.date.slice(0, 7));
      });
      monthKeys = Array.from(keySet).sort();
      filteredTx = state.transactions.slice();
    } else if (range === 'year') {
      const currentYear = now.getFullYear();
      const maxMonth = now.getMonth() + 1;
      for (let m = 1; m <= maxMonth; m++) {
        monthKeys.push(currentYear + '-' + String(m).padStart(2, '0'));
      }
      const prefix = String(currentYear);
      filteredTx = state.transactions.filter(function (tx) {
        return tx.date && tx.date.startsWith(prefix);
      });
    } else {
      const count = Number(range) || 6;
      monthKeys = SpendWiseStorage.getMonthRange(state.activeMonth, count);
      const validSet = new Set(monthKeys);
      filteredTx = state.transactions.filter(function (tx) {
        return tx.date && validSet.has(tx.date.slice(0, 7));
      });
    }

    const labels = [];
    const income = [];
    const expense = [];
    const monthlyRows = [];

    monthKeys.forEach(function (mk) {
      const list = filteredTx.filter(function (tx) { return tx.date.startsWith(mk); });
      const inc = sumByType(list, 'income');
      const exp = sumByType(list, 'expense');
      labels.push(SpendWiseStorage.formatMonthLabel(mk, true));
      income.push(inc);
      expense.push(exp);
      monthlyRows.push({
        monthKey: mk,
        label: SpendWiseStorage.formatMonthLabel(mk, false),
        income: inc,
        expense: exp,
        savings: inc - exp,
        rate: inc > 0 ? ((inc - exp) / inc) * 100 : 0
      });
    });

    return {
      series: { keys: monthKeys, labels: labels, income: income, expense: expense },
      transactions: filteredTx,
      monthlyRows: monthlyRows
    };
  }

  function renderReportsView() {
    const range = document.getElementById('reportRangeSelect').value;
    const data = getReportData(range);
    const catTotals = getCategoryTotals(data.transactions, 'expense');
    const sortedCats = Object.entries(catTotals).sort(function (a, b) { return b[1] - a[1]; });
    const totalExpense = sortedCats.reduce(function (sum, item) { return sum + item[1]; }, 0);
    const totalIncome = sumByType(data.transactions, 'income');

    // Highlight cards
    if (sortedCats.length > 0) {
      const top = sortedCats[0];
      const topPct = totalExpense > 0 ? ((top[1] / totalExpense) * 100).toFixed(1) : '0';
      document.getElementById('reportTopCategory').textContent = top[0];
      document.getElementById('reportTopCategoryAmount').textContent =
        SpendWiseStorage.formatCurrency(top[1]) + ' (' + topPct + '% of spend)';
    } else {
      document.getElementById('reportTopCategory').textContent = '—';
      document.getElementById('reportTopCategoryAmount').textContent = 'No expenses in period';
    }

    const activeMonthTx = getTransactionsForMonth(state.activeMonth);
    const mInc = sumByType(activeMonthTx, 'income');
    const mExp = sumByType(activeMonthTx, 'expense');
    const mSavings = mInc - mExp;
    const mRate = mInc > 0 ? ((mSavings / mInc) * 100).toFixed(1) : '0.0';
    document.getElementById('reportMonthlySavings').textContent = SpendWiseStorage.formatCurrency(mSavings);
    document.getElementById('reportSavingsRate').textContent = mRate + '% in ' + SpendWiseStorage.formatMonthLabel(state.activeMonth, true);

    const activeMonths = data.monthlyRows.filter(function (r) { return r.expense > 0; }).length || 1;
    document.getElementById('reportAvgExpense').textContent = SpendWiseStorage.formatCurrency(totalExpense / activeMonths);
    document.getElementById('reportAvgMeta').textContent = 'Across ' + data.monthlyRows.length + ' month(s)';

    const netFlow = totalIncome - totalExpense;
    const netEl = document.getElementById('reportNetFlow');
    netEl.textContent = SpendWiseStorage.formatCurrency(netFlow);
    netEl.className = 'kpi-value kpi-value--sm ' + (netFlow >= 0 ? 'text-income' : 'text-expense');
    document.getElementById('reportPeriodTxCount').textContent = data.transactions.length + ' transactions';

    // Charts
    SpendWiseCharts.renderReportTrend(data.series, state.settings.currency);
    SpendWiseCharts.renderReportComparison(data.series, state.settings.currency);
    SpendWiseCharts.renderReportCategoryChart(catTotals, state.settings.currency);

    // Category breakdown list
    const breakdownEl = document.getElementById('reportCategoryBreakdown');
    const breakdownEmpty = document.getElementById('reportBreakdownEmpty');
    if (sortedCats.length === 0) {
      breakdownEl.classList.add('hidden');
      breakdownEmpty.classList.remove('hidden');
    } else {
      breakdownEl.classList.remove('hidden');
      breakdownEmpty.classList.add('hidden');
      breakdownEl.innerHTML = sortedCats.map(function (item) {
        const name = item[0];
        const amt = item[1];
        const pct = totalExpense > 0 ? (amt / totalExpense) * 100 : 0;
        const meta = SpendWiseStorage.getCategoryMeta(name);
        return (
          '<div class="breakdown-item">' +
            '<div class="breakdown-head">' +
              '<span class="breakdown-left">' +
                '<span class="legend-color" style="background:' + meta.color + '"></span>' +
                SpendWiseStorage.escapeHtml(name) +
              '</span>' +
              '<span class="breakdown-right">' +
                '<span class="breakdown-amt">' + SpendWiseStorage.formatCurrency(amt) + '</span>' +
                '<span class="breakdown-pct">' + pct.toFixed(1) + '%</span>' +
              '</span>' +
            '</div>' +
            '<div class="progress-track">' +
              '<div class="progress-fill" style="width:' + Math.min(100, pct).toFixed(1) + '%;background:' + meta.color + '"></div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    // Monthly Savings Summary Table (most recent first)
    const summaryBody = document.getElementById('reportMonthlySummaryBody');
    const reversedRows = data.monthlyRows.slice().reverse();
    if (reversedRows.length === 0) {
      summaryBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">No monthly summary data available yet.</td></tr>';
    } else {
      summaryBody.innerHTML = reversedRows.map(function (r) {
        const cls = r.savings >= 0 ? 'text-income' : 'text-expense';
        return (
          '<tr>' +
            '<td style="font-weight:600;color:var(--text-primary);">' + r.label + '</td>' +
            '<td class="text-right amount-cell text-income">' + SpendWiseStorage.formatCurrency(r.income) + '</td>' +
            '<td class="text-right amount-cell text-expense">' + SpendWiseStorage.formatCurrency(r.expense) + '</td>' +
            '<td class="text-right amount-cell ' + cls + '">' + SpendWiseStorage.formatCurrency(r.savings) + '</td>' +
            '<td class="text-right amount-cell ' + cls + '">' + (r.income > 0 ? r.rate.toFixed(1) + '%' : '—') + '</td>' +
          '</tr>'
        );
      }).join('');
    }
  }

  function handleExportCsv() {
    if (state.transactions.length === 0) {
      showToast('No transactions available to export.', 'warning');
      return;
    }
    const count = SpendWiseStorage.exportCSV(state.transactions);
    showToast('Exported ' + count + ' transactions as CSV.', 'success');
  }

  /* -------------------- Settings View -------------------- */
  function populateCurrencyControl() {
    const select = document.getElementById('currencySelect');
    select.value = state.settings.currency;
  }

  function renderSettingsView() {
    populateCurrencyControl();
    document.querySelectorAll('[data-theme-choice]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-theme-choice') === state.settings.theme);
    });

    const stats = SpendWiseStorage.getStorageStats();
    const catBudgetCount = Object.keys(state.budgets.categories).length + (state.budgets.monthly > 0 ? 1 : 0);

    document.getElementById('settingsStorageInfo').innerHTML =
      '<div class="mini-stat"><span>Transactions Stored</span><strong>' + state.transactions.length + '</strong></div>' +
      '<div class="mini-stat"><span>Active Budgets</span><strong>' + catBudgetCount + '</strong></div>' +
      '<div class="mini-stat"><span>Storage Used</span><strong>' + stats.kb + ' KB</strong></div>' +
      '<div class="mini-stat"><span>Active Currency</span><strong>' + state.settings.currency + ' (' + SpendWiseStorage.CURRENCIES[state.settings.currency].symbol + ')</strong></div>';
  }

  function handleCurrencyChange(e) {
    const code = e.target.value;
    if (!SpendWiseStorage.CURRENCIES[code]) return;
    state.settings.currency = code;
    SpendWiseStorage.saveSettings(state.settings);
    renderAll();
    showToast('Currency updated to ' + SpendWiseStorage.CURRENCIES[code].name + '.', 'success');
  }

  function handleExportJson() {
    SpendWiseStorage.exportJSON();
    showToast('JSON backup downloaded successfully.', 'success');
  }

  function handleImportJson(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const result = SpendWiseStorage.validateAndImportJSON(ev.target.result);
        state.transactions = SpendWiseStorage.getTransactions();
        state.budgets = SpendWiseStorage.getBudgets();
        state.settings = SpendWiseStorage.getSettings();
        applyTheme(state.settings.theme, false);
        renderAll();
        showToast(
          'Imported ' + result.transactionCount + ' transactions and ' + result.budgetCount + ' category budgets.',
          'success'
        );
      } catch (err) {
        showToast(err.message || 'Could not import JSON file.', 'error');
      } finally {
        e.target.value = '';
      }
    };
    reader.onerror = function () {
      showToast('Failed to read the selected file.', 'error');
      e.target.value = '';
    };
    reader.readAsText(file);
  }

  function handleLoadSampleConfirm() {
    openConfirmModal({
      title: 'Load Sample Data?',
      message: 'This replaces your current transactions and budgets with a realistic 6-month sample dataset.',
      confirmText: 'Load Sample Data',
      isDanger: false,
      onConfirm: function () {
        const sample = SpendWiseStorage.loadSampleData();
        state.transactions = sample.transactions;
        state.budgets = sample.budgets;
        state.activeMonth = SpendWiseStorage.getCurrentMonthKey();
        document.getElementById('globalMonthInput').value = state.activeMonth;
        renderAll();
        showToast('Sample data loaded successfully.', 'success');
      }
    });
  }

  function handleClearAllConfirm() {
    openConfirmModal({
      title: 'Clear All Financial Data?',
      message: 'This permanently deletes all transactions and budgets stored in this browser. Consider exporting a JSON backup first.',
      confirmText: 'Clear All Data',
      isDanger: true,
      onConfirm: function () {
        SpendWiseStorage.clearAllData();
        state.transactions = [];
        state.budgets = { monthly: 0, categories: {} };
        renderAll();
        showToast('All data cleared.', 'info');
      }
    });
  }

  /* -------------------- Modals & Toasts -------------------- */
  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    refreshIcons();
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    const anyOpen = document.querySelector('.modal-overlay:not(.hidden)');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
  }

  function openConfirmModal(opts) {
    document.getElementById('confirmTitle').textContent = opts.title || 'Are you sure?';
    document.getElementById('confirmMessage').textContent = opts.message || '';
    const acceptBtn = document.getElementById('confirmAcceptBtn');
    acceptBtn.textContent = opts.confirmText || 'Confirm';
    acceptBtn.className = opts.isDanger ? 'btn btn-danger' : 'btn btn-primary';

    const iconBox = document.getElementById('confirmIconBox');
    iconBox.className = opts.isDanger ? 'confirm-icon' : 'confirm-icon confirm-icon--info';
    iconBox.innerHTML = opts.isDanger
      ? '<i data-lucide="alert-triangle"></i>'
      : '<i data-lucide="info"></i>';

    state.confirmCallback = opts.onConfirm;
    openModal('confirmModal');
  }

  function showToast(message, type, duration) {
    const container = document.getElementById('toastContainer');
    const toastType = ['success', 'error', 'warning', 'info'].includes(type) ? type : 'info';
    const iconName = toastType === 'success'
      ? 'check-circle-2'
      : toastType === 'error'
        ? 'x-circle'
        : toastType === 'warning'
          ? 'alert-triangle'
          : 'info';

    const toast = document.createElement('div');
    toast.className = 'toast toast--' + toastType;
    toast.innerHTML =
      '<span class="toast-icon"><i data-lucide="' + iconName + '"></i></span>' +
      '<span class="toast-text">' + SpendWiseStorage.escapeHtml(message) + '</span>' +
      '<button type="button" class="toast-close" aria-label="Dismiss notification"><i data-lucide="x"></i></button>';

    const removeToast = function () {
      if (toast.classList.contains('leaving')) return;
      toast.classList.add('leaving');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 200);
    };

    toast.querySelector('.toast-close').addEventListener('click', removeToast);
    container.appendChild(toast);
    refreshIcons();

    setTimeout(removeToast, duration || 3400);
  }

  /* -------------------- Boot -------------------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
