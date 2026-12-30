/**
 * ==========================================================================
 * SMART STUDENT EXPENSE & BUDGET MANAGEMENT SYSTEM
 * Core Application Logic & State Engine
 * ==========================================================================
 * 
 * Features:
 * - LocalStorage state management for Budgets & Expenses
 * - Real-time financial calculations (KPIs, burn rate, utilization)
 * - Rule-based smart budget warnings (<50%, 50-80%, >80%, >100%)
 * - Category-aware student saving suggestions
 * - Interactive Chart.js visualizations (Doughnut & Bar charts)
 * - Live search, multi-category & date filters, and sorting
 * - CSV export, JSON backup/restore, and sample demo data
 * - Design Thinking framework integration for university viva
 */

'use strict';

// --------------------------------------------------------------------------
// 1. App Configuration & Constants
// --------------------------------------------------------------------------
const STORAGE_KEYS = {
  BUDGET: 'smartbudget_budget_v1',
  EXPENSES: 'smartbudget_expenses_v1',
  PREFERENCES: 'smartbudget_preferences_v1'
};

const CATEGORIES = {
  Food: { name: 'Food', icon: 'fa-utensils', color: '#f97316', bg: '#fff7ed' },
  Transportation: { name: 'Transportation', icon: 'fa-bus-simple', color: '#0284c7', bg: '#f0f9ff' },
  Education: { name: 'Education', icon: 'fa-book-open', color: '#6366f1', bg: '#eef2ff' },
  Shopping: { name: 'Shopping', icon: 'fa-bag-shopping', color: '#ec4899', bg: '#fdf2f8' },
  Entertainment: { name: 'Entertainment', icon: 'fa-film', color: '#8b5cf6', bg: '#f5f3ff' },
  Healthcare: { name: 'Healthcare', icon: 'fa-heart-pulse', color: '#10b981', bg: '#ecfdf5' },
  Bills: { name: 'Bills', icon: 'fa-bolt', color: '#eab308', bg: '#fefce8' },
  Other: { name: 'Other', icon: 'fa-shapes', color: '#64748b', bg: '#f1f5f9' }
};

// --------------------------------------------------------------------------
// 2. Main Application Class
// --------------------------------------------------------------------------
class SmartBudgetApp {
  constructor() {
    this.budget = this.loadBudget();
    this.expenses = this.loadExpenses();
    this.preferences = this.loadPreferences();
    
    this.charts = {
      dashboardDoughnut: null,
      dashboardBar: null,
      reportsDoughnut: null,
      reportsBar: null
    };

    this.pendingDeleteId = null;
    this.activeTab = 'dashboard';
    this.bannerDismissed = false;

    this.init();
  }

  // ------------------------------------------------------------------------
  // Initialization & Setup
  // ------------------------------------------------------------------------
  init() {
    this.applyTheme(this.preferences.theme || 'light');
    this.setupDatePickers();
    this.bindEvents();
    this.initAlertPreferencesUI();

    // Check if initial load is empty, optionally prompt or init default month
    if (!this.budget.month) {
      const now = new Date();
      this.budget.month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      this.saveBudget();
    }

    // Initial render
    this.renderAll();

    // Auto load demo data on very first launch if no data exists
    if (this.expenses.length === 0 && (!this.budget.amount || this.budget.amount === 0)) {
      this.loadDemoData(false); // silent demo load
    }
  }

  // ------------------------------------------------------------------------
  // Storage Handlers
  // ------------------------------------------------------------------------
  loadBudget() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BUDGET);
      return data ? JSON.parse(data) : { amount: 10000, month: this.getCurrentMonthString() };
    } catch (e) {
      console.error('Failed to load budget:', e);
      return { amount: 10000, month: this.getCurrentMonthString() };
    }
  }

  saveBudget() {
    try {
      localStorage.setItem(STORAGE_KEYS.BUDGET, JSON.stringify(this.budget));
    } catch (e) {
      console.error('Failed to save budget:', e);
      this.showToast('Storage Error', 'Could not save budget to local storage.', 'danger');
    }
  }

  loadExpenses() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.EXPENSES);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Failed to load expenses:', e);
      return [];
    }
  }

  saveExpenses() {
    try {
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(this.expenses));
    } catch (e) {
      console.error('Failed to save expenses:', e);
      this.showToast('Storage Error', 'Could not save expenses to local storage.', 'danger');
    }
  }

  loadPreferences() {
    const defaults = {
      currency: '₹',
      theme: 'light',
      browserNotifs: false,
      soundAlerts: true,
      threshold50: true,
      threshold80: true,
      threshold100: true,
      largeExpenseAlert: true,
      whatsappPhone: '',
      autoWhatsAppAlert: true,
      autoSmsAlert: true,
      alertRecipientPhone: '',
      autoAlertMode: 'instant',
      smsGatewayMode: 'simulator',
      smsWebhookUrl: '',
      alertHistory: []
    };
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PREFERENCES);
      const parsed = data ? JSON.parse(data) : {};
      const merged = Object.assign(defaults, parsed);
      if (merged.whatsappPhone && !merged.alertRecipientPhone) {
        merged.alertRecipientPhone = merged.whatsappPhone;
      }
      merged.autoAlertMode = 'instant';
      return merged;
    } catch (e) {
      return defaults;
    }
  }

  savePreferences() {
    try {
      localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(this.preferences));
    } catch (e) {
      console.error('Failed to save preferences:', e);
    }
  }

  // ------------------------------------------------------------------------
  // Helper Utility Methods
  // ------------------------------------------------------------------------
  getCurrentMonthString() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  formatCurrency(amount) {
    const num = Number(amount) || 0;
    const curr = this.preferences.currency || '₹';
    return `${curr}${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  formatDate(dateStr) {
    if (!dateStr) return '-';
    try {
      const date = new Date(dateStr + 'T00:00:00');
      return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  }

  formatMonthName(monthStr) {
    if (!monthStr) return '-';
    try {
      const [year, month] = monthStr.split('-');
      const date = new Date(year, parseInt(month, 10) - 1, 1);
      return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    } catch (e) {
      return monthStr;
    }
  }

  setupDatePickers() {
    const today = new Date().toISOString().split('T')[0];
    const expenseDateInput = document.getElementById('expense-date-input');
    if (expenseDateInput) {
      expenseDateInput.value = today;
      expenseDateInput.max = today;
    }

    const budgetMonthInput = document.getElementById('budget-month-input');
    if (budgetMonthInput) {
      budgetMonthInput.value = this.budget.month || this.getCurrentMonthString();
    }
  }

  // ------------------------------------------------------------------------
  // Calculations Engine
  // ------------------------------------------------------------------------
  getFinancialSummary() {
    const budgetAmount = Number(this.budget.amount) || 0;
    const currentMonth = this.budget.month || this.getCurrentMonthString();

    // Filter expenses that belong to the active budget month
    const monthExpenses = this.expenses.filter(exp => {
      if (!exp.date) return false;
      return exp.date.startsWith(currentMonth);
    });

    const totalSpent = monthExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
    const remainingBalance = budgetAmount - totalSpent;
    const usagePercentage = budgetAmount > 0 ? (totalSpent / budgetAmount) * 100 : 0;
    const txCount = monthExpenses.length;
    const avgTx = txCount > 0 ? totalSpent / txCount : 0;

    // Category breakdown
    const categoryTotals = {};
    Object.keys(CATEGORIES).forEach(cat => { categoryTotals[cat] = 0; });

    monthExpenses.forEach(exp => {
      const cat = exp.category || 'Other';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + Number(exp.amount);
    });

    // Find highest spending category
    let highestCat = 'None';
    let highestCatAmount = 0;
    Object.entries(categoryTotals).forEach(([cat, amt]) => {
      if (amt > highestCatAmount) {
        highestCatAmount = amt;
        highestCat = cat;
      }
    });

    return {
      budgetAmount,
      totalSpent,
      remainingBalance,
      usagePercentage,
      txCount,
      avgTx,
      categoryTotals,
      highestCat,
      highestCatAmount,
      monthExpenses,
      currentMonth
    };
  }

  // ------------------------------------------------------------------------
  // View Routing / Tab Navigation
  // ------------------------------------------------------------------------
  switchTab(tabId) {
    this.activeTab = tabId;

    // Update nav links in sidebar
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.tab === tabId);
    });

    // Update mobile bottom nav
    document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });

    // Update tab panes
    document.querySelectorAll('.tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === `pane-${tabId}`);
    });

    // Update Topbar Title
    const titles = {
      'dashboard': { title: 'Dashboard', sub: 'Track, budget, and optimize your student finances' },
      'set-budget': { title: 'Set Monthly Budget', sub: 'Define and calibrate your spending ceiling' },
      'add-expense': { title: 'Add Daily Expense', sub: 'Record new student micro-transactions and purchases' },
      'expense-history': { title: 'Expense History', sub: 'Search, filter, and export all logged transactions' },
      'reports': { title: 'Reports & Analytics', sub: 'In-depth category breakdown and financial health metrics' },
      'design-thinking': { title: 'Design Thinking Framework', sub: 'Tertiary sector financial services prototype showcase' },
      'settings': { title: 'Settings & Data Management', sub: 'Preferences, demo data, and JSON backups' }
    };

    const info = titles[tabId] || { title: 'SmartBudget', sub: 'Student Expense Management' };
    document.getElementById('current-page-title').textContent = info.title;
    document.getElementById('current-page-subtitle').textContent = info.sub;

    // Close mobile sidebar if open
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.remove('open');

    // Trigger chart resize / re-render if switching to charts
    if (tabId === 'dashboard' || tabId === 'reports') {
      setTimeout(() => {
        this.renderCharts();
      }, 100);
    }

    // Scroll back to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ------------------------------------------------------------------------
  // Main Render Routine
  // ------------------------------------------------------------------------
  renderAll() {
    const summary = this.getFinancialSummary();

    this.renderDashboard(summary);
    this.renderBudgetSection(summary);
    this.renderExpenseHistoryTable();
    this.renderReports(summary);
    this.renderSidebarWidget(summary);
    this.renderGlobalAlertBanner(summary);
    this.updateWhatsAppPreview();
    this.updateNotificationUI();
    this.renderAlertAuditLog();
    this.renderCharts();
  }

  // ------------------------------------------------------------------------
  // Dashboard Renderer
  // ------------------------------------------------------------------------
  renderDashboard(summary) {
    const { budgetAmount, totalSpent, remainingBalance, usagePercentage, txCount, avgTx, currentMonth } = summary;

    // Date & Header
    const dateLabel = document.getElementById('dashboard-current-date');
    if (dateLabel) dateLabel.textContent = this.formatMonthName(currentMonth);

    // 4 KPI Cards
    const kpiBudget = document.getElementById('kpi-monthly-budget');
    const kpiSpent = document.getElementById('kpi-total-spent');
    const kpiRemaining = document.getElementById('kpi-remaining-balance');
    const kpiTxCount = document.getElementById('kpi-tx-count');

    if (kpiBudget) kpiBudget.textContent = this.formatCurrency(budgetAmount);
    if (kpiSpent) kpiSpent.textContent = this.formatCurrency(totalSpent);
    if (kpiRemaining) {
      kpiRemaining.textContent = this.formatCurrency(remainingBalance);
      kpiRemaining.className = `kpi-value ${remainingBalance < 0 ? 'text-rose' : 'text-emerald'}`;
    }
    if (kpiTxCount) kpiTxCount.textContent = txCount;

    // Meta labels
    const spentPctPill = document.getElementById('kpi-spent-pct-pill');
    if (spentPctPill) spentPctPill.textContent = `${usagePercentage.toFixed(1)}% of budget`;

    const statusPill = document.getElementById('kpi-status-pill');
    if (statusPill) {
      if (usagePercentage > 100) {
        statusPill.textContent = 'Overspent!';
        statusPill.className = 'kpi-pill kpi-pill-spent text-rose';
      } else if (usagePercentage > 80) {
        statusPill.textContent = 'Near Limit';
        statusPill.className = 'kpi-pill kpi-pill-spent text-amber';
      } else {
        statusPill.textContent = 'On Track';
        statusPill.className = 'kpi-pill kpi-pill-remaining';
      }
    }

    const avgTxLabel = document.getElementById('kpi-avg-tx');
    if (avgTxLabel) avgTxLabel.textContent = `Avg: ${this.formatCurrency(avgTx)} / txn`;

    // Smart Budget Health & Warning System
    this.renderBudgetWarning(summary);

    // Recent Transactions list
    this.renderRecentTransactions(summary.monthExpenses);

    // Smart Saving Suggestions
    this.renderSavingSuggestions(summary);
  }

  // ------------------------------------------------------------------------
  // Smart Budget Warning Renderer (Rule-Based Alert System)
  // ------------------------------------------------------------------------
  renderBudgetWarning(summary) {
    const { usagePercentage, totalSpent, budgetAmount, remainingBalance } = summary;
    const card = document.getElementById('budget-health-section');
    const icon = document.getElementById('bh-status-icon');
    const title = document.getElementById('bh-status-title');
    const msg = document.getElementById('bh-status-message');
    const pctVal = document.getElementById('bh-percentage-val');
    const progressBar = document.getElementById('bh-progress-bar');

    if (!card || !icon || !title || !msg || !pctVal || !progressBar) return;

    // Set percentage text & capped width for display bar
    const displayPct = Math.min(Math.max(usagePercentage, 0), 100);
    pctVal.textContent = `${usagePercentage.toFixed(1)}%`;
    progressBar.style.width = `${displayPct}%`;

    // Remove old classes
    card.classList.remove('health-safe', 'health-caution', 'health-warning', 'health-danger');

    if (budgetAmount <= 0) {
      card.classList.add('health-caution');
      icon.innerHTML = '<i class="fa-solid fa-circle-question"></i>';
      title.textContent = 'Budget Not Set';
      msg.textContent = 'Please set your monthly allowance to activate real-time budget tracking.';
    } else if (usagePercentage < 50) {
      // Below 50%
      card.classList.add('health-safe');
      icon.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
      title.textContent = 'Budget Health: Healthy (Excellent)';
      msg.textContent = 'You are managing your budget well. Keep up the balanced spending!';
    } else if (usagePercentage >= 50 && usagePercentage <= 80) {
      // 50% to 80%
      card.classList.add('health-caution');
      icon.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
      title.textContent = 'Budget Health: Moderate Caution';
      msg.textContent = 'You are approaching your budget limit. Watch out for spontaneous micro-expenses.';
    } else if (usagePercentage > 80 && usagePercentage <= 100) {
      // 80% to 100%
      card.classList.add('health-warning');
      icon.innerHTML = '<i class="fa-solid fa-bell"></i>';
      title.textContent = 'Warning: High Budget Usage!';
      msg.textContent = 'Warning: You have used most of your monthly budget. Prioritize essentials only.';
    } else {
      // > 100% Exceeded
      card.classList.add('health-danger');
      icon.innerHTML = '<i class="fa-solid fa-radiation"></i>';
      title.textContent = 'Budget Exceeded! (Deficit)';
      msg.textContent = `Budget exceeded by ${this.formatCurrency(Math.abs(remainingBalance))}. Consider reducing non-essential expenses immediately.`;
    }
  }

  // ------------------------------------------------------------------------
  // Smart Saving Suggestions Renderer (Category-Driven Logic)
  // ------------------------------------------------------------------------
  renderSavingSuggestions(summary) {
    const container = document.getElementById('suggestions-list');
    if (!container) return;

    const { categoryTotals, totalSpent, budgetAmount, highestCat, usagePercentage } = summary;
    const suggestions = [];

    if (totalSpent === 0) {
      suggestions.push({
        icon: 'fa-shield-halved',
        title: 'Ready for the Month',
        text: 'Log your daily canteen lunches, bus trips, and stationery purchases to unlock personalized student saving insights.'
      });
    } else {
      // 1. Food Category Logic
      const foodTotal = categoryTotals['Food'] || 0;
      if (foodTotal > 0 && (foodTotal / totalSpent > 0.28 || foodTotal > (budgetAmount * 0.25))) {
        suggestions.push({
          icon: 'fa-utensils',
          title: 'High Food & Cafe Expenses',
          text: `Food accounts for ${this.formatCurrency(foodTotal)} (${((foodTotal/totalSpent)*100).toFixed(0)}% of spending). Consider using the campus canteen meal plan or preparing light meals in the hostel.`
        });
      }

      // 2. Transportation Logic
      const transTotal = categoryTotals['Transportation'] || 0;
      if (transTotal > 0 && (transTotal / totalSpent > 0.20 || transTotal > (budgetAmount * 0.15))) {
        suggestions.push({
          icon: 'fa-bus-simple',
          title: 'Transportation Saver',
          text: `You spent ${this.formatCurrency(transTotal)} on transit. Opt for a monthly student metro/bus concession pass or carpool with classmates.`
        });
      }

      // 3. Entertainment Logic
      const entTotal = categoryTotals['Entertainment'] || 0;
      if (entTotal > 0 && (entTotal / totalSpent > 0.15 || entTotal > (budgetAmount * 0.12))) {
        suggestions.push({
          icon: 'fa-film',
          title: 'Entertainment & Outings Limit',
          text: `Entertainment spending is currently ${this.formatCurrency(entTotal)}. Set a weekly weekend allowance or take advantage of college student ID discounts.`
        });
      }

      // 4. Shopping Logic
      const shopTotal = categoryTotals['Shopping'] || 0;
      if (shopTotal > 0 && (shopTotal / totalSpent > 0.18)) {
        suggestions.push({
          icon: 'fa-bag-shopping',
          title: '48-Hour Impulse Rule',
          text: `Shopping reached ${this.formatCurrency(shopTotal)}. Apply the 48-hour cooling-off rule before buying non-essential gadgets or apparel online.`
        });
      }

      // 5. Education & Textbook Smart Advice
      const eduTotal = categoryTotals['Education'] || 0;
      if (eduTotal > 0) {
        suggestions.push({
          icon: 'fa-book-open',
          title: 'Academic Resource Tip',
          text: `For reference books and materials, check the campus digital library or senior student secondhand book exchanges to save on textbook costs.`
        });
      }

      // 6. Overall Budget Status Suggestion
      if (usagePercentage <= 50 && totalSpent > 0) {
        suggestions.push({
          icon: 'fa-piggy-bank',
          title: 'Great Student Savings Momentum',
          text: `You have over half your budget safe. Try locking 10% into a student savings account or emergency reserve.`
        });
      } else if (usagePercentage > 85) {
        suggestions.push({
          icon: 'fa-circle-exclamation',
          title: 'Freeze Non-Essential Outflows',
          text: 'You are in the high-budget zone. Restrict expenditures solely to essential meals and urgent academic needs until month reset.'
        });
      }
    }

    // Limit to top 3 relevant tips
    const activeSuggestions = suggestions.slice(0, 3);

    container.innerHTML = activeSuggestions.map(sug => `
      <div class="suggestion-item">
        <div class="sug-icon">
          <i class="fa-solid ${sug.icon}"></i>
        </div>
        <div class="sug-content">
          <h4>${sug.title}</h4>
          <p>${sug.text}</p>
        </div>
      </div>
    `).join('');
  }

  // ------------------------------------------------------------------------
  // Recent Transactions Renderer (Dashboard)
  // ------------------------------------------------------------------------
  renderRecentTransactions(expenses) {
    const list = document.getElementById('recent-tx-list');
    const empty = document.getElementById('recent-tx-empty');
    if (!list || !empty) return;

    if (!expenses || expenses.length === 0) {
      list.innerHTML = '';
      empty.style.display = 'flex';
      return;
    }

    empty.style.display = 'none';
    
    // Sort newest first, take last 5
    const recent = [...expenses]
      .sort((a, b) => new Date(b.date) - new Date(a.date) || b.createdAt - a.createdAt)
      .slice(0, 5);

    list.innerHTML = recent.map(exp => {
      const catConfig = CATEGORIES[exp.category] || CATEGORIES.Other;
      return `
        <div class="recent-tx-item">
          <div class="tx-left">
            <div class="tx-cat-icon" style="background-color: ${catConfig.bg}; color: ${catConfig.color};">
              <i class="fa-solid ${catConfig.icon}"></i>
            </div>
            <div class="tx-details">
              <h4>${this.escapeHtml(exp.name)}</h4>
              <span>${this.formatDate(exp.date)} • ${exp.category} ${exp.paymentMethod ? '• ' + exp.paymentMethod : ''}</span>
            </div>
          </div>
          <div class="tx-right">
            <span class="tx-amount">${this.formatCurrency(exp.amount)}</span>
            <button class="tx-del-btn" title="Delete expense" onclick="app.promptDelete('${exp.id}')">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  // ------------------------------------------------------------------------
  // Set Budget Section Renderer
  // ------------------------------------------------------------------------
  renderBudgetSection(summary) {
    const { budgetAmount, totalSpent, remainingBalance, currentMonth } = summary;

    const summaryMonth = document.getElementById('summary-budget-month');
    const summaryAmount = document.getElementById('summary-budget-amount');
    const summarySpent = document.getElementById('summary-budget-spent');
    const summaryRemaining = document.getElementById('summary-budget-remaining');

    if (summaryMonth) summaryMonth.textContent = this.formatMonthName(currentMonth);
    if (summaryAmount) summaryAmount.textContent = this.formatCurrency(budgetAmount);
    if (summarySpent) summarySpent.textContent = this.formatCurrency(totalSpent);
    if (summaryRemaining) {
      summaryRemaining.textContent = this.formatCurrency(remainingBalance);
      summaryRemaining.className = `abd-value ${remainingBalance < 0 ? 'text-rose' : 'text-emerald'}`;
    }

    const budgetInput = document.getElementById('budget-amount-input');
    if (budgetInput && !budgetInput.value) {
      budgetInput.value = budgetAmount || '';
    }
  }

  // ------------------------------------------------------------------------
  // Sidebar Widget Renderer
  // ------------------------------------------------------------------------
  renderSidebarWidget(summary) {
    const { remainingBalance, usagePercentage } = summary;
    const fill = document.getElementById('sidebar-progress-fill');
    const pct = document.getElementById('sidebar-remaining-pct');
    const amt = document.getElementById('sidebar-remaining-amount');
    const navTxCount = document.getElementById('nav-tx-count');

    if (pct) pct.textContent = `${Math.max(0, Math.min(100, Math.round(usagePercentage)))}%`;
    if (fill) fill.style.width = `${Math.min(100, Math.max(0, usagePercentage))}%`;
    if (amt) amt.textContent = `${this.formatCurrency(Math.max(0, remainingBalance))} left`;
    if (navTxCount) navTxCount.textContent = this.expenses.length;
  }

  // ------------------------------------------------------------------------
  // Expense History Table Renderer with Search & Filter
  // ------------------------------------------------------------------------
  renderExpenseHistoryTable() {
    const tbody = document.getElementById('expense-history-tbody');
    const emptyState = document.getElementById('history-empty-state');
    const countLabel = document.getElementById('history-filtered-count');
    const totalLabel = document.getElementById('history-filtered-total');

    if (!tbody || !emptyState) return;

    const search = (document.getElementById('history-search-input')?.value || '').toLowerCase().trim();
    const categoryFilter = document.getElementById('history-category-filter')?.value || 'ALL';
    const dateFilter = document.getElementById('history-date-filter')?.value || 'THIS_MONTH';
    const sortOrder = document.getElementById('history-sort-select')?.value || 'date-desc';

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentMonthStr = this.budget.month || this.getCurrentMonthString();

    // 7 days ago timestamp
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(now.getDate() - 7);
    const sevenDaysStr = sevenDaysAgo.toISOString().split('T')[0];

    // Filter
    let filtered = this.expenses.filter(exp => {
      // Category filter
      if (categoryFilter !== 'ALL' && exp.category !== categoryFilter) {
        return false;
      }

      // Date preset filter
      if (dateFilter === 'THIS_MONTH') {
        if (!exp.date || !exp.date.startsWith(currentMonthStr)) return false;
      } else if (dateFilter === 'TODAY') {
        if (exp.date !== todayStr) return false;
      } else if (dateFilter === 'LAST_7_DAYS') {
        if (!exp.date || exp.date < sevenDaysStr) return false;
      }

      // Search Query
      if (search) {
        const matchesName = exp.name && exp.name.toLowerCase().includes(search);
        const matchesCat = exp.category && exp.category.toLowerCase().includes(search);
        const matchesNote = exp.note && exp.note.toLowerCase().includes(search);
        const matchesPay = exp.paymentMethod && exp.paymentMethod.toLowerCase().includes(search);
        const matchesAmt = String(exp.amount).includes(search);

        if (!matchesName && !matchesCat && !matchesNote && !matchesPay && !matchesAmt) {
          return false;
        }
      }

      return true;
    });

    // Sort
    filtered.sort((a, b) => {
      if (sortOrder === 'date-desc') return new Date(b.date) - new Date(a.date) || b.createdAt - a.createdAt;
      if (sortOrder === 'date-asc') return new Date(a.date) - new Date(b.date) || a.createdAt - b.createdAt;
      if (sortOrder === 'amount-desc') return Number(b.amount) - Number(a.amount);
      if (sortOrder === 'amount-asc') return Number(a.amount) - Number(b.amount);
      return 0;
    });

    // Summary count and sum
    const totalFilteredSum = filtered.reduce((acc, exp) => acc + Number(exp.amount), 0);
    if (countLabel) countLabel.textContent = `Showing ${filtered.length} transaction${filtered.length === 1 ? '' : 's'}`;
    if (totalLabel) totalLabel.innerHTML = `Filtered Total: <strong>${this.formatCurrency(totalFilteredSum)}</strong>`;

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      emptyState.style.display = 'flex';
      return;
    }

    emptyState.style.display = 'none';

    tbody.innerHTML = filtered.map(exp => {
      const catConfig = CATEGORIES[exp.category] || CATEGORIES.Other;
      return `
        <tr>
          <td>
            <strong>${this.formatDate(exp.date)}</strong>
          </td>
          <td>
            <div style="font-weight: 600; color: var(--text-primary);">${this.escapeHtml(exp.name)}</div>
            ${exp.note ? `<div style="font-size: 0.75rem; color: var(--text-muted);">${this.escapeHtml(exp.note)}</div>` : ''}
          </td>
          <td>
            <span class="cat-badge badge-cat-${exp.category || 'Other'}">
              <i class="fa-solid ${catConfig.icon}"></i>
              ${exp.category || 'Other'}
            </span>
          </td>
          <td>
            <span style="font-size: 0.82rem; color: var(--text-secondary);">
              ${exp.paymentMethod || 'UPI / Cash'}
            </span>
          </td>
          <td class="text-right">
            <strong style="font-size: 0.95rem; font-variant-numeric: tabular-nums;">
              ${this.formatCurrency(exp.amount)}
            </strong>
          </td>
          <td class="text-center">
            <button class="tx-del-btn" title="Delete record" onclick="app.promptDelete('${exp.id}')">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ------------------------------------------------------------------------
  // Reports & Analytics Renderer
  // ------------------------------------------------------------------------
  renderReports(summary) {
    const { totalSpent, budgetAmount, usagePercentage, highestCat, highestCatAmount, avgTx, categoryTotals, txCount } = summary;

    const repSpent = document.getElementById('rep-total-spent');
    const repPct = document.getElementById('rep-pct-budget');
    const repHighestCat = document.getElementById('rep-highest-cat');
    const repHighestAmt = document.getElementById('rep-highest-amount');
    const repAvg = document.getElementById('rep-avg-expense');
    const repUtil = document.getElementById('rep-utilization');
    const repStatus = document.getElementById('rep-util-status');

    if (repSpent) repSpent.textContent = this.formatCurrency(totalSpent);
    if (repPct) repPct.textContent = `${usagePercentage.toFixed(1)}% of ₹${(budgetAmount).toLocaleString('en-IN')} budget`;
    if (repHighestCat) repHighestCat.textContent = highestCat;
    if (repHighestAmt) repHighestAmt.textContent = highestCatAmount > 0 ? this.formatCurrency(highestCatAmount) : '₹0.00';
    if (repAvg) repAvg.textContent = this.formatCurrency(avgTx);
    if (repUtil) repUtil.textContent = `${usagePercentage.toFixed(1)}%`;
    if (repStatus) {
      if (usagePercentage > 100) {
        repStatus.textContent = 'Budget Exceeded';
        repStatus.className = 'rsc-sub text-rose';
      } else if (usagePercentage > 80) {
        repStatus.textContent = 'Critical Threshold';
        repStatus.className = 'rsc-sub text-amber';
      } else {
        repStatus.textContent = 'Disciplined & Healthy';
        repStatus.className = 'rsc-sub text-emerald';
      }
    }

    // Category breakdown table
    const tableBody = document.getElementById('category-analysis-tbody');
    if (tableBody) {
      const activeCats = Object.entries(categoryTotals).filter(([_, amount]) => amount > 0);
      
      if (activeCats.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center" style="padding: 2rem; color: var(--text-muted);">No expenses logged in this monthly budget cycle.</td></tr>`;
      } else {
        tableBody.innerHTML = activeCats.map(([cat, amount]) => {
          const catConfig = CATEGORIES[cat] || CATEGORIES.Other;
          const share = totalSpent > 0 ? ((amount / totalSpent) * 100).toFixed(1) : 0;
          const catTxCount = summary.monthExpenses.filter(e => e.category === cat).length;
          
          let advice = 'Normal student expenditure';
          if (share > 35) advice = 'Major spending center • Recommend review';
          else if (share > 20) advice = 'Moderate proportion';

          return `
            <tr>
              <td>
                <span class="cat-badge badge-cat-${cat}">
                  <i class="fa-solid ${catConfig.icon}"></i> ${cat}
                </span>
              </td>
              <td class="text-center">${catTxCount} txns</td>
              <td>
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                  <div style="flex: 1; height: 6px; background: var(--border-subtle); border-radius: 99px; overflow: hidden;">
                    <div style="height: 100%; width: ${share}%; background: ${catConfig.color}; border-radius: 99px;"></div>
                  </div>
                  <span style="font-size: 0.78rem; font-weight: 700; min-width: 42px;">${share}%</span>
                </div>
              </td>
              <td class="text-right">
                <strong style="font-variant-numeric: tabular-nums;">${this.formatCurrency(amount)}</strong>
              </td>
              <td>
                <span style="font-size: 0.8rem; color: var(--text-secondary);">${advice}</span>
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    // Health Score calculation (0 to 100)
    const scoreVal = document.getElementById('health-score-val');
    const gradeVal = document.getElementById('health-grade-val');
    const assessText = document.getElementById('health-assessment-text');
    const circle = document.getElementById('health-score-circle');

    if (scoreVal && gradeVal && assessText && circle) {
      let score = 100;
      if (usagePercentage > 100) {
        score = Math.max(20, Math.round(100 - (usagePercentage - 100) * 1.5));
      } else if (usagePercentage > 80) {
        score = Math.round(70 - (usagePercentage - 80) * 1.5);
      } else if (usagePercentage > 60) {
        score = Math.round(85 - (usagePercentage - 60) * 0.5);
      }

      scoreVal.textContent = score;

      if (score >= 85) {
        gradeVal.textContent = 'Grade A: Excellent Discipline';
        gradeVal.style.color = 'var(--success-500)';
        circle.style.borderColor = 'var(--success-500)';
        assessText.textContent = 'Your spending habits are exemplary. Discretionary spending is well controlled, leaving ample headroom in your student budget.';
      } else if (score >= 65) {
        gradeVal.textContent = 'Grade B: Moderate Standing';
        gradeVal.style.color = 'var(--warning-500)';
        circle.style.borderColor = 'var(--warning-500)';
        assessText.textContent = 'You are sustaining your student budget reasonably well, but approach near-limit zones in certain discretionary categories.';
      } else {
        gradeVal.textContent = 'Grade C: High Risk of Deficit';
        gradeVal.style.color = 'var(--danger-500)';
        circle.style.borderColor = 'var(--danger-500)';
        assessText.textContent = 'You have exceeded or nearly exhausted your monthly allowance. We recommend halting all non-essential dining out and shopping.';
      }
    }
  }

  // ------------------------------------------------------------------------
  // Chart.js Visualizations Renderer
  // ------------------------------------------------------------------------
  renderCharts() {
    if (typeof Chart === 'undefined') {
      console.warn('Chart.js library not detected.');
      return;
    }

    const summary = this.getFinancialSummary();
    const { categoryTotals, totalSpent, highestCat } = summary;

    // Filter categories that have expenses
    const labels = [];
    const dataValues = [];
    const backgroundColors = [];

    Object.entries(categoryTotals).forEach(([cat, amt]) => {
      if (amt > 0) {
        labels.push(cat);
        dataValues.push(amt);
        backgroundColors.push(CATEGORIES[cat]?.color || '#64748b');
      }
    });

    const hasData = dataValues.length > 0;

    // Empty state toggles for dashboard
    const dEmpty = document.getElementById('doughnut-empty-state');
    const bEmpty = document.getElementById('bar-empty-state');
    const catCountBadge = document.getElementById('chart-cat-count');
    const highestBadge = document.getElementById('chart-highest-badge');

    if (catCountBadge) catCountBadge.textContent = `${labels.length} Active Categories`;
    if (highestBadge) highestBadge.textContent = `Top: ${highestCat}`;

    if (dEmpty) dEmpty.style.display = hasData ? 'none' : 'flex';
    if (bEmpty) bEmpty.style.display = hasData ? 'none' : 'flex';

    // 1. Dashboard Category Doughnut Chart
    const dCanvas = document.getElementById('categoryDoughnutChart');
    if (dCanvas) {
      if (this.charts.dashboardDoughnut) {
        this.charts.dashboardDoughnut.destroy();
      }

      if (hasData) {
        this.charts.dashboardDoughnut = new Chart(dCanvas, {
          type: 'doughnut',
          data: {
            labels: labels,
            datasets: [{
              data: dataValues,
              backgroundColor: backgroundColors,
              borderWidth: 2,
              borderColor: this.preferences.theme === 'dark' ? '#131d31' : '#ffffff',
              hoverOffset: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '72%',
            plugins: {
              legend: {
                position: 'bottom',
                labels: {
                  boxWidth: 12,
                  padding: 14,
                  font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' },
                  color: this.preferences.theme === 'dark' ? '#cbd5e1' : '#475569'
                }
              },
              tooltip: {
                callbacks: {
                  label: (ctx) => {
                    const val = ctx.parsed;
                    const pct = totalSpent > 0 ? ((val / totalSpent) * 100).toFixed(1) : 0;
                    return ` ${ctx.label}: ${this.formatCurrency(val)} (${pct}%)`;
                  }
                }
              }
            }
          }
        });
      }
    }

    // 2. Dashboard Spending Bar Chart
    const bCanvas = document.getElementById('spendingBarChart');
    if (bCanvas) {
      if (this.charts.dashboardBar) {
        this.charts.dashboardBar.destroy();
      }

      if (hasData) {
        this.charts.dashboardBar = new Chart(bCanvas, {
          type: 'bar',
          data: {
            labels: labels,
            datasets: [{
              label: 'Category Spending (₹)',
              data: dataValues,
              backgroundColor: backgroundColors,
              borderRadius: 6,
              maxBarThickness: 36
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: (ctx) => ` Spent: ${this.formatCurrency(ctx.parsed.y)}`
                }
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                grid: {
                  color: this.preferences.theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'
                },
                ticks: {
                  callback: (val) => `₹${val}`,
                  color: this.preferences.theme === 'dark' ? '#94a3b8' : '#64748b',
                  font: { family: 'Inter', size: 10 }
                }
              },
              x: {
                grid: { display: false },
                ticks: {
                  color: this.preferences.theme === 'dark' ? '#94a3b8' : '#64748b',
                  font: { family: 'Plus Jakarta Sans', size: 11, weight: '500' }
                }
              }
            }
          }
        });
      }
    }

    // 3. Reports Doughnut Chart
    const repDCanvas = document.getElementById('reportsDoughnutChart');
    if (repDCanvas) {
      if (this.charts.reportsDoughnut) {
        this.charts.reportsDoughnut.destroy();
      }

      if (hasData) {
        this.charts.reportsDoughnut = new Chart(repDCanvas, {
          type: 'doughnut',
          data: {
            labels: labels,
            datasets: [{
              data: dataValues,
              backgroundColor: backgroundColors,
              borderWidth: 2,
              borderColor: this.preferences.theme === 'dark' ? '#131d31' : '#ffffff'
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'right',
                labels: {
                  boxWidth: 12,
                  padding: 12,
                  font: { family: 'Plus Jakarta Sans', size: 11 },
                  color: this.preferences.theme === 'dark' ? '#cbd5e1' : '#475569'
                }
              }
            }
          }
        });
      }
    }

    // 4. Reports Bar Chart
    const repBCanvas = document.getElementById('reportsBarChart');
    if (repBCanvas) {
      if (this.charts.reportsBar) {
        this.charts.reportsBar.destroy();
      }

      if (hasData) {
        this.charts.reportsBar = new Chart(repBCanvas, {
          type: 'bar',
          data: {
            labels: labels,
            datasets: [{
              label: 'Expenditure',
              data: dataValues,
              backgroundColor: backgroundColors,
              borderRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y', // Horizontal bars for reports breakdown
            plugins: {
              legend: { display: false }
            },
            scales: {
              x: {
                beginAtZero: true,
                grid: {
                  color: this.preferences.theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'
                },
                ticks: {
                  callback: (val) => `₹${val}`,
                  color: this.preferences.theme === 'dark' ? '#94a3b8' : '#64748b'
                }
              },
              y: {
                grid: { display: false },
                ticks: {
                  color: this.preferences.theme === 'dark' ? '#cbd5e1' : '#334155',
                  font: { weight: '600' }
                }
              }
            }
          }
        });
      }
    }
  }

  // ------------------------------------------------------------------------
  // Event Bindings & Listeners
  // ------------------------------------------------------------------------
  bindEvents() {
    // 1. Navigation clicks (Sidebar & Mobile)
    document.querySelectorAll('.nav-link, .mobile-nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = btn.dataset.tab;
        if (tab) this.switchTab(tab);
      });
    });

    // Sidebar mobile hamburger toggle
    const menuToggle = document.getElementById('menu-toggle-btn');
    const sidebarClose = document.getElementById('sidebar-close-btn');
    const sidebar = document.getElementById('sidebar');

    if (menuToggle && sidebar) {
      menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
      });
    }

    if (sidebarClose && sidebar) {
      sidebarClose.addEventListener('click', () => {
        sidebar.classList.remove('open');
      });
    }

    // Topbar quick buttons
    document.getElementById('btn-quick-add-expense')?.addEventListener('click', () => {
      this.switchTab('add-expense');
    });

    document.getElementById('banner-add-expense-btn')?.addEventListener('click', () => {
      this.switchTab('add-expense');
    });

    document.getElementById('banner-set-budget-btn')?.addEventListener('click', () => {
      this.switchTab('set-budget');
    });

    document.getElementById('kpi-edit-budget-link')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.switchTab('set-budget');
    });

    document.getElementById('btn-quick-demo')?.addEventListener('click', () => {
      this.loadDemoData(true);
    });

    document.getElementById('btn-settings-load-demo')?.addEventListener('click', () => {
      this.loadDemoData(true);
    });

    // Theme Toggle
    document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
      const nextTheme = this.preferences.theme === 'dark' ? 'light' : 'dark';
      this.applyTheme(nextTheme);
    });

    // 2. Set Budget Form
    const budgetForm = document.getElementById('form-set-budget');
    if (budgetForm) {
      budgetForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSaveBudget();
      });
    }

    // Preset Budget Chips
    document.querySelectorAll('.preset-chips .chip-btn').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.preset-chips .chip-btn').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const amountInput = document.getElementById('budget-amount-input');
        if (amountInput) amountInput.value = chip.dataset.preset;
      });
    });

    // 3. Add Expense Form
    const expenseForm = document.getElementById('form-add-expense');
    if (expenseForm) {
      expenseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleAddExpense();
      });
    }

    // Quick Title Tags
    document.querySelectorAll('.q-tag').forEach(tag => {
      tag.addEventListener('click', () => {
        const titleInput = document.getElementById('expense-name-input');
        if (titleInput) titleInput.value = tag.dataset.val;

        const cat = tag.dataset.cat;
        const radio = document.querySelector(`input[name="expense-category"][value="${cat}"]`);
        if (radio) radio.checked = true;
      });
    });

    // Quick Amount Increment Chips
    document.querySelectorAll('.amount-quick-chips .amt-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const amtInput = document.getElementById('expense-amount-input');
        if (amtInput) {
          const current = Number(amtInput.value) || 0;
          const add = Number(chip.dataset.amt) || 0;
          amtInput.value = (current + add).toFixed(2);
        }
      });
    });

    // 4. Expense History Filters & Actions
    document.getElementById('history-search-input')?.addEventListener('input', () => {
      this.renderExpenseHistoryTable();
    });

    document.getElementById('history-category-filter')?.addEventListener('change', () => {
      this.renderExpenseHistoryTable();
    });

    document.getElementById('history-date-filter')?.addEventListener('change', () => {
      this.renderExpenseHistoryTable();
    });

    document.getElementById('history-sort-select')?.addEventListener('change', () => {
      this.renderExpenseHistoryTable();
    });

    document.getElementById('btn-clear-filters')?.addEventListener('click', () => {
      const search = document.getElementById('history-search-input');
      const cat = document.getElementById('history-category-filter');
      const date = document.getElementById('history-date-filter');
      const sort = document.getElementById('history-sort-select');

      if (search) search.value = '';
      if (cat) cat.value = 'ALL';
      if (date) date.value = 'THIS_MONTH';
      if (sort) sort.value = 'date-desc';

      this.renderExpenseHistoryTable();
      this.showToast('Filters Reset', 'Expense history filters have been restored to default.', 'info');
    });

    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      this.exportCSV();
    });

    document.getElementById('btn-print-history')?.addEventListener('click', () => {
      window.print();
    });

    // 5. Delete Confirmation Modal Actions
    document.getElementById('modal-confirm-delete')?.addEventListener('click', () => {
      if (this.pendingDeleteId) {
        this.deleteExpense(this.pendingDeleteId);
        this.pendingDeleteId = null;
        this.closeModal('delete-modal');
      }
    });

    document.getElementById('modal-cancel-delete')?.addEventListener('click', () => {
      this.pendingDeleteId = null;
      this.closeModal('delete-modal');
    });

    // 6. Clear All Data Modal Actions
    document.getElementById('btn-settings-clear-data')?.addEventListener('click', () => {
      this.openModal('clear-all-modal');
    });

    document.getElementById('modal-confirm-clear')?.addEventListener('click', () => {
      this.clearAllData();
      this.closeModal('clear-all-modal');
    });

    document.getElementById('modal-cancel-clear')?.addEventListener('click', () => {
      this.closeModal('clear-all-modal');
    });

    // 7. Backup & Restore JSON
    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      this.exportBackupJSON();
    });

    const fileInput = document.getElementById('file-import-json');
    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) this.importBackupJSON(file);
      });
    }

    // 8. Currency Preference Selector
    const currSelect = document.getElementById('currency-select');
    if (currSelect) {
      currSelect.value = this.preferences.currency || '₹';
      currSelect.addEventListener('change', (e) => {
        this.preferences.currency = e.target.value;
        this.savePreferences();
        this.renderAll();
        this.showToast('Currency Updated', `Active display currency set to ${this.preferences.currency}`, 'success');
      });
    }

    // 9. Spending Alerts, Browser Push & WhatsApp Dispatch Handlers
    // Topbar Notification Bell
    document.getElementById('btn-topbar-notifications')?.addEventListener('click', () => {
      this.switchTab('settings');
      setTimeout(() => {
        const sec = document.getElementById('settings-notifications-section');
        sec?.scrollIntoView({ behavior: 'smooth' });
      }, 250);
    });

    // Global Alert Banner Actions
    document.getElementById('banner-btn-close')?.addEventListener('click', () => {
      this.bannerDismissed = true;
      const b = document.getElementById('global-budget-alert-banner');
      if (b) b.style.display = 'none';
    });

    document.getElementById('banner-btn-whatsapp')?.addEventListener('click', () => {
      this.sendWhatsAppAlert();
    });

    document.getElementById('banner-whatsapp-btn')?.addEventListener('click', () => {
      this.sendWhatsAppAlert();
    });

    document.getElementById('bh-whatsapp-btn')?.addEventListener('click', () => {
      this.sendWhatsAppAlert();
    });

    document.getElementById('bh-notif-btn')?.addEventListener('click', () => {
      this.switchTab('settings');
      setTimeout(() => {
        const sec = document.getElementById('settings-notifications-section');
        sec?.scrollIntoView({ behavior: 'smooth' });
      }, 250);
    });

    // Obsolete modal listeners removed - all threshold alerts are 100% automatic

    // Settings: Browser Push Notifications Toggle & Test
    document.getElementById('toggle-browser-notifs')?.addEventListener('change', (e) => {
      if (e.target.checked) {
        this.requestNotificationPermission(false);
      } else {
        this.preferences.browserNotifs = false;
        this.savePreferences();
        this.updateNotificationUI();
        this.showToast('Push Notifications Disabled', 'Browser system alerts have been paused.', 'info');
      }
    });

    document.getElementById('btn-test-notif')?.addEventListener('click', () => {
      if (!('Notification' in window)) {
        this.showToast('Not Supported', 'Your browser does not support desktop notifications.', 'warning');
        return;
      }
      if (Notification.permission !== 'granted') {
        this.requestNotificationPermission(false);
      } else {
        const summary = this.getFinancialSummary();
        this.sendBrowserNotification(
          '🔔 SmartBudget Alert Test',
          `Test alert successful! Budget: ${this.formatCurrency(summary.budgetAmount)}, Spent: ${this.formatCurrency(summary.totalSpent)} (${summary.usagePercentage.toFixed(1)}%).`
        );
        this.showToast('Test Alert Dispatched', 'Check your OS desktop notification tray!', 'success');
      }
    });

    // Settings: Audio Feedback Toggle & Test
    document.getElementById('toggle-sound-alerts')?.addEventListener('change', (e) => {
      this.preferences.soundAlerts = e.target.checked;
      this.savePreferences();
      this.showToast('Audio Feedback', `Sound effects ${e.target.checked ? 'enabled' : 'muted'}.`, 'info');
    });

    document.getElementById('btn-test-sound')?.addEventListener('click', () => {
      this.playAudioAlert('danger');
      this.showToast('Audio Alert Played', 'Synthesizing dual-tone warning chime via Web Audio API.', 'info');
    });

    // Settings: WhatsApp Phone Number & Dispatch
    const wpInput = document.getElementById('whatsapp-phone-input');
    if (wpInput) {
      wpInput.addEventListener('input', (e) => {
        this.preferences.whatsappPhone = e.target.value.trim();
        this.preferences.alertRecipientPhone = e.target.value.trim();
        this.savePreferences();
        this.updateWhatsAppPreview();
      });
    }

    document.getElementById('btn-settings-send-whatsapp')?.addEventListener('click', () => {
      this.sendWhatsAppAlert();
    });

    // Settings: Automated SMS & WhatsApp Threshold Alerts
    document.getElementById('toggle-auto-whatsapp')?.addEventListener('change', (e) => {
      this.preferences.autoWhatsAppAlert = e.target.checked;
      this.savePreferences();
      this.showToast('Auto WhatsApp Alert', `Automatic WhatsApp notifications ${e.target.checked ? 'activated' : 'paused'}.`, 'info');
    });

    document.getElementById('toggle-auto-sms')?.addEventListener('change', (e) => {
      this.preferences.autoSmsAlert = e.target.checked;
      this.savePreferences();
      this.showToast('Auto SMS Alert', `Automatic SMS dispatch ${e.target.checked ? 'activated' : 'paused'}.`, 'info');
    });

    const alertPhone = document.getElementById('alert-phone-input');
    if (alertPhone) {
      alertPhone.addEventListener('input', (e) => {
        const val = e.target.value.trim();
        this.preferences.alertRecipientPhone = val;
        this.preferences.whatsappPhone = val;
        this.savePreferences();
        this.updateWhatsAppPreview();
      });
    }

    const smsGateway = document.getElementById('select-sms-gateway-mode');
    if (smsGateway) {
      smsGateway.addEventListener('change', (e) => {
        this.preferences.smsGatewayMode = e.target.value;
        this.savePreferences();
        const webhookGroup = document.getElementById('webhook-config-group');
        if (webhookGroup) {
          webhookGroup.style.display = e.target.value === 'webhook' ? 'block' : 'none';
        }
        this.showToast('SMS Gateway Engine', `Carrier engine updated to ${smsGateway.options[smsGateway.selectedIndex].text}.`, 'info');
      });
    }

    const webhookInput = document.getElementById('sms-webhook-url-input');
    if (webhookInput) {
      webhookInput.addEventListener('input', (e) => {
        this.preferences.smsWebhookUrl = e.target.value.trim();
        this.savePreferences();
      });
    }

    // 1-Click Interactive Test Suite Buttons (Instant Automatic Simulation)
    document.getElementById('btn-test-auto-50')?.addEventListener('click', () => {
      this.testThresholdAutoAlert('50');
    });
    document.getElementById('btn-test-auto-80')?.addEventListener('click', () => {
      this.testThresholdAutoAlert('80');
    });
    document.getElementById('btn-test-auto-100')?.addEventListener('click', () => {
      this.testThresholdAutoAlert('100');
    });

    // Simulated SMS Banner Close Button
    document.getElementById('ssb-close-btn')?.addEventListener('click', () => {
      const b = document.getElementById('simulated-sms-banner');
      if (b) b.style.display = 'none';
    });

    // Settings: Sensitivity Threshold Checkboxes
    const bindThreshold = (id, key, label) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', (e) => {
          this.preferences[key] = e.target.checked;
          this.savePreferences();
          this.showToast('Threshold Updated', `${label} alerts ${e.target.checked ? 'activated' : 'deactivated'}.`, 'info');
        });
      }
    };
    bindThreshold('toggle-threshold-50', 'threshold50', '50% Caution');
    bindThreshold('toggle-threshold-80', 'threshold80', '80% Warning');
    bindThreshold('toggle-threshold-100', 'threshold100', '100% Deficit');
    bindThreshold('toggle-large-expense', 'largeExpenseAlert', 'Large Expense');
  }

  // ------------------------------------------------------------------------
  // Form Submission Handlers
  // ------------------------------------------------------------------------
  handleSaveBudget() {
    const monthInput = document.getElementById('budget-month-input');
    const amountInput = document.getElementById('budget-amount-input');

    const month = monthInput?.value;
    const amount = parseFloat(amountInput?.value);

    // Validation
    if (!month) {
      this.showToast('Validation Error', 'Please select a valid budget month & year.', 'danger');
      return;
    }

    if (isNaN(amount) || amount <= 0) {
      this.showToast('Invalid Amount', 'Please enter a valid monthly budget amount greater than ₹0.', 'danger');
      return;
    }

    // Save
    this.budget.month = month;
    this.budget.amount = amount;
    this.saveBudget();

    this.renderAll();

    // Celebration effect if healthy budget
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 }
      });
    }

    this.showToast('Budget Saved Successfully', `Monthly budget for ${this.formatMonthName(month)} set to ${this.formatCurrency(amount)}.`, 'success');
    
    // Switch to Dashboard
    setTimeout(() => {
      this.switchTab('dashboard');
    }, 400);
  }

  handleAddExpense() {
    const nameInput = document.getElementById('expense-name-input');
    const amountInput = document.getElementById('expense-amount-input');
    const dateInput = document.getElementById('expense-date-input');
    const catInput = document.querySelector('input[name="expense-category"]:checked');
    const payInput = document.getElementById('expense-payment-method');
    const noteInput = document.getElementById('expense-note-input');

    const name = nameInput?.value.trim();
    const amount = parseFloat(amountInput?.value);
    const date = dateInput?.value;
    const category = catInput?.value || 'Other';
    const paymentMethod = payInput?.value || 'UPI';
    const note = noteInput?.value.trim() || '';

    // Validation
    if (!name) {
      this.showToast('Missing Field', 'Please enter an expense title / description.', 'danger');
      nameInput?.focus();
      return;
    }

    if (isNaN(amount) || amount <= 0) {
      this.showToast('Invalid Amount', 'Expense amount must be a positive number greater than ₹0.00.', 'danger');
      amountInput?.focus();
      return;
    }

    if (!date) {
      this.showToast('Missing Date', 'Please select the transaction date.', 'danger');
      dateInput?.focus();
      return;
    }

    const newExpense = {
      id: 'exp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      name,
      amount,
      date,
      category,
      paymentMethod,
      note,
      createdAt: Date.now()
    };

    // Calculate state BEFORE adding expense for threshold detection
    const prevSummary = this.getFinancialSummary();
    const prevPct = prevSummary.usagePercentage;
    const budgetCeiling = prevSummary.budgetAmount;

    // Prepend to array
    this.expenses.unshift(newExpense);
    this.saveExpenses();

    // Reset Form fields
    if (nameInput) nameInput.value = '';
    if (amountInput) amountInput.value = '';
    if (noteInput) noteInput.value = '';
    this.setupDatePickers();

    this.renderAll();

    // Calculate state AFTER adding expense
    const newSummary = this.getFinancialSummary();
    const newPct = newSummary.usagePercentage;
    const remaining = newSummary.remainingBalance;

    // Check spending threshold crossings & trigger proactive alerts
    this.checkExpenseAlerts(newExpense, prevPct, newPct, budgetCeiling, remaining);

    // Auto-transition to dashboard
    setTimeout(() => {
      this.switchTab('dashboard');
    }, 400);
  }

  // ------------------------------------------------------------------------
  // Delete Expense Handler
  // ------------------------------------------------------------------------
  promptDelete(id) {
    const item = this.expenses.find(e => e.id === id);
    if (!item) return;

    this.pendingDeleteId = id;
    const msg = document.getElementById('delete-modal-msg');
    if (msg) {
      msg.textContent = `Are you sure you want to remove "${item.name}" (${this.formatCurrency(item.amount)})? Your budget calculations will update instantly.`;
    }
    this.openModal('delete-modal');
  }

  deleteExpense(id) {
    const idx = this.expenses.findIndex(e => e.id === id);
    if (idx !== -1) {
      const removed = this.expenses.splice(idx, 1)[0];
      this.saveExpenses();
      this.renderAll();
      this.showToast('Expense Deleted', `Removed "${removed.name}" from your records.`, 'info');
    }
  }

  // ------------------------------------------------------------------------
  // Modal Utilities
  // ------------------------------------------------------------------------
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('active');
  }

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
  }

  // ------------------------------------------------------------------------
  // Toast Notification System
  // ------------------------------------------------------------------------
  showToast(title, text, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = {
      success: 'fa-circle-check',
      danger: 'fa-circle-xmark',
      warning: 'fa-triangle-exclamation',
      info: 'fa-circle-info'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i class="fa-solid ${icons[type] || icons.info} toast-icon"></i>
      <div class="toast-body">
        <h4 class="toast-title">${this.escapeHtml(title)}</h4>
        <p class="toast-text">${this.escapeHtml(text)}</p>
      </div>
      <button class="toast-close-btn" aria-label="Dismiss">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;

    toast.querySelector('.toast-close-btn').addEventListener('click', () => {
      toast.classList.add('toast-hide');
      setTimeout(() => toast.remove(), 250);
    });

    container.appendChild(toast);

    // Auto dismiss after 3.8s
    setTimeout(() => {
      if (toast.parentNode) {
        toast.classList.add('toast-hide');
        setTimeout(() => toast.remove(), 250);
      }
    }, 3800);
  }

  // ------------------------------------------------------------------------
  // Spending Alerts & Notification Suite Logic
  // ------------------------------------------------------------------------
  checkExpenseAlerts(newExpense, prevPct, newPct, budgetAmount, remaining) {
    const { name, amount, category } = newExpense;
    let alertTriggered = false;
    let breachedTier = null;

    if (budgetAmount > 0) {
      // 1. Critical Deficit Crossing (100%+)
      if (prevPct <= 100 && newPct > 100 && this.preferences.threshold100) {
        alertTriggered = true;
        breachedTier = '100';
        this.playAudioAlert('danger');
        const deficit = Math.abs(remaining);
        this.showToast(
          '🚨 Budget Exceeded!',
          `This purchase pushed you into deficit by ${this.formatCurrency(deficit)}!`,
          'danger'
        );
        this.sendBrowserNotification(
          '🚨 SmartBudget Alert: Monthly Budget Exceeded!',
          `You have surpassed your budget by ${this.formatCurrency(deficit)}. Essential expenses only recommended!`
        );
      }
      // 2. High Usage Warning Zone (80%+)
      else if (prevPct < 80 && newPct >= 80 && this.preferences.threshold80) {
        alertTriggered = true;
        breachedTier = '80';
        this.playAudioAlert('warning');
        this.showToast(
          '⚠️ Warning: 80% Budget Consumed!',
          `High spending zone! Only ${this.formatCurrency(remaining)} remaining this month.`,
          'warning'
        );
        this.sendBrowserNotification(
          '⚠️ SmartBudget Warning: 80% Budget Reached',
          `You have used ${newPct.toFixed(0)}% of your allowance. Balance remaining: ${this.formatCurrency(remaining)}.`
        );
      }
      // 3. Halfway Caution Threshold (50%+)
      else if (prevPct < 50 && newPct >= 50 && this.preferences.threshold50) {
        alertTriggered = true;
        breachedTier = '50';
        this.playAudioAlert('caution');
        this.showToast(
          '🟡 Halfway Alert: 50% Used',
          `You have spent 50% of your monthly budget. Watch out for spontaneous canteen/cafe spends.`,
          'warning'
        );
        this.sendBrowserNotification(
          '🟡 SmartBudget Notice: 50% Budget Consumed',
          `You have reached the halfway mark of your monthly budget.`
        );
      }
      // 4. Large Single Transaction (>30% of budget)
      else if (amount >= budgetAmount * 0.3 && this.preferences.largeExpenseAlert) {
        alertTriggered = true;
        this.playAudioAlert('caution');
        this.showToast(
          '⚡ High-Value Expense Logged',
          `"${name}" consumed ${((amount / budgetAmount) * 100).toFixed(0)}% of your monthly budget in one purchase!`,
          'info'
        );
      }

      // Proactive Automatic SMS & WhatsApp Trigger on 50%, 80%, or 100% (100% Fully Automatic)
      if (breachedTier && (this.preferences.autoWhatsAppAlert || this.preferences.autoSmsAlert)) {
        this.triggerAutomaticThresholdAlert(breachedTier, newExpense, newPct, budgetAmount, remaining);
      }
    }

    if (!alertTriggered) {
      this.playAudioAlert('success');
      this.showToast('Expense Added', `${name} (${this.formatCurrency(amount)}) recorded under ${category}.`, 'success');
    }
  }

  showBudgetExceededModal(expense, summary) {
    // Deprecated: Spending alerts are now 100% fully automatic with zero manual modal popups.
  }

  playAudioAlert(type = 'success') {
    if (!this.preferences.soundAlerts) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (type === 'danger') {
        // Urgent warning dual tone
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.setValueAtTime(440, now + 0.12);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.32);
        osc.start(now);
        osc.stop(now + 0.32);
      } else if (type === 'sms' || type === 'telecom') {
        // Mobile carrier SMS chime double beep
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now); // A5
        osc.frequency.setValueAtTime(1320, now + 0.08); // E6
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (type === 'warning' || type === 'caution') {
        // Ascending alert
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(780, now + 0.18);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else {
        // Light pleasant chime
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.setValueAtTime(880, now + 0.08); // A5
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      }
    } catch (e) {
      // Audio playback silently ignored if blocked by browser policy
    }
  }

  requestNotificationPermission(silent = false) {
    if (!('Notification' in window)) {
      if (!silent) {
        this.showToast('Not Supported', 'Your browser does not support native desktop push notifications.', 'warning');
      }
      return Promise.resolve('unsupported');
    }

    if (Notification.permission === 'granted') {
      this.preferences.browserNotifs = true;
      this.savePreferences();
      if (!silent) {
        this.showToast('Push Alerts Active', 'Desktop spending alerts are active and ready.', 'success');
        this.sendBrowserNotification('SmartBudget Notifications Active', 'You will receive proactive alerts when approaching or exceeding your monthly budget ceiling.');
      }
      this.updateNotificationUI();
      return Promise.resolve('granted');
    }

    return Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        this.preferences.browserNotifs = true;
        this.savePreferences();
        this.showToast('Notifications Enabled', 'You will now receive desktop alerts for critical budget milestones.', 'success');
        this.sendBrowserNotification('SmartBudget Notifications Enabled', 'Welcome! Proactive budget alerts are now enabled.');
      } else {
        this.preferences.browserNotifs = false;
        this.savePreferences();
        if (!silent) {
          this.showToast('Permission Denied', 'Browser notifications were blocked in your browser settings.', 'warning');
        }
      }
      this.updateNotificationUI();
      return permission;
    });
  }

  sendBrowserNotification(title, body) {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted' || !this.preferences.browserNotifs) return;

    try {
      const notif = new Notification(title, {
        body,
        icon: 'https://cdn-icons-png.flaticon.com/512/2953/2953536.png',
        tag: 'smartbudget-alert'
      });
      notif.onclick = () => {
        window.focus();
        this.switchTab('dashboard');
      };
    } catch (e) {
      console.warn('Browser notification dispatch failed:', e);
    }
  }

  updateNotificationUI() {
    const toggleNotifs = document.getElementById('toggle-browser-notifs');
    const badge = document.getElementById('notif-permission-badge');
    const pulseDot = document.getElementById('notif-pulse-dot');

    const summary = this.getFinancialSummary();
    const inWarningOrDanger = summary.usagePercentage >= 80;

    if (pulseDot) {
      pulseDot.classList.toggle('active', inWarningOrDanger);
    }

    if (!('Notification' in window)) {
      if (badge) {
        badge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Not Supported';
        badge.className = 'badge-status status-denied';
      }
      if (toggleNotifs) toggleNotifs.disabled = true;
      return;
    }

    const permission = Notification.permission;
    if (toggleNotifs) {
      toggleNotifs.checked = (permission === 'granted' && !!this.preferences.browserNotifs);
    }

    if (badge) {
      if (permission === 'granted') {
        badge.innerHTML = '<i class="fa-solid fa-circle-check"></i> Permission: Granted';
        badge.className = 'badge-status status-granted';
      } else if (permission === 'denied') {
        badge.innerHTML = '<i class="fa-solid fa-ban"></i> Permission: Blocked';
        badge.className = 'badge-status status-denied';
      } else {
        badge.innerHTML = '<i class="fa-solid fa-circle-question"></i> Permission: Default';
        badge.className = 'badge-status';
      }
    }
  }

  generateWhatsAppMessage() {
    const summary = this.getFinancialSummary();
    const { budgetAmount, totalSpent, remainingBalance, usagePercentage, highestCat, highestCatAmount, txCount, currentMonth } = summary;
    const monthName = this.formatMonthName(currentMonth);

    let statusEmoji = '🟢';
    let statusText = 'Healthy (Disciplined)';
    if (usagePercentage > 100) {
      statusEmoji = '🚨';
      statusText = `Budget Exceeded by ${this.formatCurrency(Math.abs(remainingBalance))}!`;
    } else if (usagePercentage >= 80) {
      statusEmoji = '🟠';
      statusText = 'Near Limit (Warning Zone)';
    } else if (usagePercentage >= 50) {
      statusEmoji = '🟡';
      statusText = 'Moderate Usage (Halfway)';
    }

    const tip = usagePercentage > 80
      ? 'Limit cafe outings, food delivery & cabs. Use student metro/bus passes!'
      : 'Keep up the smart spending habits to maintain a month-end surplus!';

    return `${statusEmoji} *SMARTBUDGET SPENDING ALERT*
━━━━━━━━━━━━━━━━━━━━━
📅 *Period:* ${monthName}
🎯 *Monthly Ceiling:* ${this.formatCurrency(budgetAmount)}
💸 *Total Spent:* ${this.formatCurrency(totalSpent)} (${usagePercentage.toFixed(1)}%)
💵 *Remaining Balance:* ${this.formatCurrency(remainingBalance)}
📊 *Status:* ${statusText}
📝 *Transactions:* ${txCount}
🏷️ *Highest Spend:* ${highestCat} (${this.formatCurrency(highestCatAmount)})
━━━━━━━━━━━━━━━━━━━━━
💡 *Advice:* ${tip}

_Generated via Smart Student Expense & Budget System_`;
  }

  generateThresholdWhatsAppMessage(tier, summary) {
    const { budgetAmount, totalSpent, remainingBalance, usagePercentage, highestCat, highestCatAmount, txCount, currentMonth } = summary;
    const monthName = this.formatMonthName(currentMonth);

    if (tier === '100' || usagePercentage > 100) {
      const deficit = Math.abs(remainingBalance);
      return `🚨 *SMARTBUDGET AUTOMATIC DEFICIT ALERT: 100% BUDGET EXCEEDED*
━━━━━━━━━━━━━━━━━━━━━
📅 *Period:* ${monthName}
🎯 *Monthly Ceiling:* ${this.formatCurrency(budgetAmount)}
💸 *Total Spent:* ${this.formatCurrency(totalSpent)} (${usagePercentage.toFixed(1)}%)
💥 *Deficit Overdraft:* -${this.formatCurrency(deficit)}
📊 *Status:* 🛑 BUDGET EXHAUSTED (Deficit Mode)
📝 *Transactions Logged:* ${txCount}
🏷️ *Top Expense Category:* ${highestCat} (${this.formatCurrency(highestCatAmount)})
━━━━━━━━━━━━━━━━━━━━━
🛑 *Immediate Action Required:* Your monthly financial ceiling has been breached! Discretionary purchases (dining out, shopping, entertainment) must be frozen immediately to avoid worsening student debt!

_Automated Alert sent via Smart Student Expense & Budget System_`;
    } else if (tier === '80' || usagePercentage >= 80) {
      return `⚠️ *SMARTBUDGET AUTOMATIC ALERT: 80% WARNING ZONE*
━━━━━━━━━━━━━━━━━━━━━
📅 *Period:* ${monthName}
🎯 *Monthly Ceiling:* ${this.formatCurrency(budgetAmount)}
💸 *Total Spent:* ${this.formatCurrency(totalSpent)} (${usagePercentage.toFixed(1)}%)
💵 *Remaining Balance:* ${this.formatCurrency(remainingBalance)}
📊 *Status:* 🟠 High Risk Spending Zone
📝 *Transactions Logged:* ${txCount}
🏷️ *Top Category:* ${highestCat} (${this.formatCurrency(highestCatAmount)})
━━━━━━━━━━━━━━━━━━━━━
🚨 *Urgent Student Advisory:* Only ${this.formatCurrency(remainingBalance)} left for the rest of the month! Switch to campus transit passes and halt non-essential food orders immediately!

_Automated Alert sent via Smart Student Expense & Budget System_`;
    } else {
      return `🟡 *SMARTBUDGET AUTOMATIC ALERT: 50% CAUTION REACHED*
━━━━━━━━━━━━━━━━━━━━━
📅 *Period:* ${monthName}
🎯 *Monthly Ceiling:* ${this.formatCurrency(budgetAmount)}
💸 *Total Spent:* ${this.formatCurrency(totalSpent)} (${usagePercentage.toFixed(1)}%)
💵 *Remaining Balance:* ${this.formatCurrency(remainingBalance)}
📊 *Status:* 🟡 Moderate Spending (Halfway Mark)
📝 *Transactions Logged:* ${txCount}
🏷️ *Top Category:* ${highestCat} (${this.formatCurrency(highestCatAmount)})
━━━━━━━━━━━━━━━━━━━━━
💡 *Smart Spending Tip:* Half of your budget allowance has been consumed. Track micro-expenses like canteen chai, snacks, and ride-shares to ensure your funds last until month-end!

_Automated Alert sent via Smart Student Expense & Budget System_`;
    }
  }

  generateThresholdSmsMessage(tier, summary) {
    const { budgetAmount, totalSpent, remainingBalance, usagePercentage } = summary;
    if (tier === '100' || usagePercentage > 100) {
      const deficit = Math.abs(remainingBalance);
      return `[SmartBudget Alert] 🚨 CRITICAL: Monthly budget EXCEEDED by ${this.formatCurrency(deficit)}! Total spent: ${this.formatCurrency(totalSpent)} / Ceiling: ${this.formatCurrency(budgetAmount)} (${usagePercentage.toFixed(1)}%). Freeze discretionary spending immediately!`;
    } else if (tier === '80' || usagePercentage >= 80) {
      return `[SmartBudget Alert] ⚠️ WARNING: 80% of monthly budget reached! Spent: ${this.formatCurrency(totalSpent)}/${this.formatCurrency(budgetAmount)} (${usagePercentage.toFixed(1)}%). Remaining: ${this.formatCurrency(remainingBalance)}. Priority essentials only!`;
    } else {
      return `[SmartBudget Alert] 🟡 CAUTION: 50% of monthly budget spent! Spent: ${this.formatCurrency(totalSpent)}/${this.formatCurrency(budgetAmount)} (${usagePercentage.toFixed(1)}%). Remaining: ${this.formatCurrency(remainingBalance)}. Avoid impulse canteen spends!`;
    }
  }

  triggerAutomaticThresholdAlert(tier, expense, currentPct, budgetAmount, remaining, customSummary = null) {
    const summary = customSummary || this.getFinancialSummary();
    const waText = this.generateThresholdWhatsAppMessage(tier, summary);
    const smsText = this.generateThresholdSmsMessage(tier, summary);
    const phone = this.preferences.alertRecipientPhone || this.preferences.whatsappPhone || '';

    // If both automatic channels are disabled in settings, skip
    if (!this.preferences.autoWhatsAppAlert && !this.preferences.autoSmsAlert) {
      return;
    }

    this.activeAutoAlert = {
      tier,
      waText,
      smsText,
      summary,
      phone
    };

    // 100% Fully Automatic Trigger - Zero manual modals or delays
    this.executeAutomaticDispatch();
  }

  executeAutomaticDispatch() {
    if (!this.activeAutoAlert) return;
    const { tier, waText, smsText, phone } = this.activeAutoAlert;

    const channelsDispatched = [];

    // 1. WhatsApp Dispatch (100% automatic)
    if (this.preferences.autoWhatsAppAlert) {
      this.dispatchWhatsAppMessage(waText, phone);
      channelsDispatched.push('WhatsApp');
    }

    // 2. SMS Dispatch (100% automatic)
    if (this.preferences.autoSmsAlert) {
      this.dispatchSmsMessage(smsText, phone, tier);
      channelsDispatched.push('SMS Gateway');
    }

    // 3. Audio confirmation
    this.playAudioAlert('sms');

    // 4. Log in Audit History
    if (!this.preferences.alertHistory) this.preferences.alertHistory = [];
    this.preferences.alertHistory.unshift({
      id: 'alt_' + Date.now(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      date: new Date().toLocaleDateString(),
      threshold: `${tier}% Limit`,
      channels: channelsDispatched.join(' & ') || 'None',
      recipient: phone || 'Primary Mobile',
      status: 'Delivered (Auto)'
    });
    if (this.preferences.alertHistory.length > 20) {
      this.preferences.alertHistory.pop();
    }
    this.savePreferences();
    this.renderAlertAuditLog();

    // 5. Toast Feedback
    this.showToast(
      `⚡ Automatic Alert Dispatched (${tier}% Limit)`,
      `Proactive spending notification sent automatically via ${channelsDispatched.join(' & ')}.`,
      tier === '100' ? 'danger' : tier === '80' ? 'warning' : 'info'
    );
  }

  dispatchWhatsAppMessage(text, phone) {
    let url = '';
    if (phone && phone.trim().length > 5) {
      const cleanPhone = phone.replace(/[^\d+]/g, '');
      url = `https://api.whatsapp.com/send?phone=${encodeURIComponent(cleanPhone)}&text=${encodeURIComponent(text)}`;
    } else {
      url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    }
    window.open(url, '_blank');
  }

  dispatchSmsMessage(text, phone, tier) {
    const mode = this.preferences.smsGatewayMode || 'simulator';

    if (mode === 'device-sms') {
      const cleanPhone = phone ? phone.replace(/[^\d+]/g, '') : '';
      window.location.href = `sms:${cleanPhone}?body=${encodeURIComponent(text)}`;
    } else if (mode === 'webhook') {
      if (this.preferences.smsWebhookUrl) {
        try {
          fetch(this.preferences.smsWebhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phone: phone || '',
              tier,
              message: text,
              timestamp: Date.now()
            })
          }).catch(err => console.warn('SMS Webhook dispatch failed:', err));
        } catch (e) {
          console.warn('SMS Webhook trigger error:', e);
        }
      }
    }

    // In all modes (and especially in simulator mode), display the realistic carrier push notification banner!
    this.showSimulatedSmsBanner(tier, text, phone);
  }

  showSimulatedSmsBanner(tier, text, phone) {
    const banner = document.getElementById('simulated-sms-banner');
    if (!banner) return;

    const titleEl = document.getElementById('ssb-title');
    const msgEl = document.getElementById('ssb-message');
    const metaEl = document.getElementById('ssb-meta');
    const timeEl = document.getElementById('ssb-time');

    if (titleEl) titleEl.textContent = `SmartBudget Alert (${tier}% Limit)`;
    if (msgEl) msgEl.textContent = text;
    if (metaEl) metaEl.textContent = `To: ${phone || 'Primary Student Mobile'} • Delivered via Carrier Gateway`;
    if (timeEl) timeEl.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    banner.style.display = 'block';

    if (this.smsBannerTimeout) clearTimeout(this.smsBannerTimeout);
    this.smsBannerTimeout = setTimeout(() => {
      banner.style.display = 'none';
    }, 6500);
  }

  testThresholdAutoAlert(tier) {
    const summary = this.getFinancialSummary();
    const budget = summary.budgetAmount > 0 ? summary.budgetAmount : 10000;
    let testSpent = 0;
    if (tier === '50') testSpent = budget * 0.52;
    else if (tier === '80') testSpent = budget * 0.82;
    else testSpent = budget * 1.06;

    const remaining = budget - testSpent;
    const usagePercentage = (testSpent / budget) * 100;

    const testSummary = {
      ...summary,
      budgetAmount: budget,
      totalSpent: testSpent,
      remainingBalance: remaining,
      usagePercentage,
      txCount: Math.max(1, summary.txCount)
    };

    const dummyExpense = {
      name: `Test Transaction (${tier}% simulation)`,
      amount: tier === '50' ? 250 : tier === '80' ? 750 : 1200,
      category: 'Food'
    };

    this.triggerAutomaticThresholdAlert(tier, dummyExpense, usagePercentage, budget, remaining, testSummary);
  }

  renderAlertAuditLog() {
    const tbody = document.getElementById('alert-history-table-body');
    if (!tbody) return;
    const history = this.preferences.alertHistory || [];
    if (history.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 1rem;">No alerts dispatched yet this session. Log an expense or click a test button above.</td></tr>`;
      return;
    }
    tbody.innerHTML = history.slice(0, 10).map(item => `
      <tr>
        <td><span style="font-size:0.75rem; color:var(--text-muted);">${this.escapeHtml(item.time)}</span></td>
        <td><span class="auto-alert-badge ${item.threshold.includes('50') ? 'tier-50' : item.threshold.includes('80') ? 'tier-80' : 'tier-100'}">${this.escapeHtml(item.threshold)}</span></td>
        <td><strong>${this.escapeHtml(item.channels)}</strong></td>
        <td><code>${this.escapeHtml(item.recipient)}</code></td>
        <td><span class="badge-status status-granted"><i class="fa-solid fa-circle-check"></i> ${this.escapeHtml(item.status)}</span></td>
      </tr>
    `).join('');
  }

  sendWhatsAppAlert(customPhone = null) {
    const text = this.generateWhatsAppMessage();
    const phone = customPhone || this.preferences.alertRecipientPhone || this.preferences.whatsappPhone || '';
    let url = '';
    if (phone && phone.trim().length > 5) {
      const cleanPhone = phone.replace(/[^\d+]/g, '');
      url = `https://api.whatsapp.com/send?phone=${encodeURIComponent(cleanPhone)}&text=${encodeURIComponent(text)}`;
    } else {
      url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    }
    window.open(url, '_blank');
    this.showToast('WhatsApp Alert Ready', 'Opening WhatsApp with your spending status report.', 'success');
  }

  updateWhatsAppPreview() {
    const previewEl = document.getElementById('whatsapp-preview-text');
    if (!previewEl) return;
    const summary = this.getFinancialSummary();
    const currentWa = this.generateWhatsAppMessage();
    const sms50 = this.generateThresholdSmsMessage('50', summary);
    const sms80 = this.generateThresholdSmsMessage('80', summary);
    const sms100 = this.generateThresholdSmsMessage('100', summary);

    previewEl.textContent = `=== [CURRENT ACTIVE REPORT] ===\n${currentWa}\n\n=== [AUTOMATIC DISPATCH SMS TEMPLATES] ===\n• 50% Caution: ${sms50}\n• 80% Warning: ${sms80}\n• 100% Deficit: ${sms100}`;
  }

  renderGlobalAlertBanner(summary) {
    const banner = document.getElementById('global-budget-alert-banner');
    if (!banner) return;

    if (this.bannerDismissed) {
      banner.style.display = 'none';
      return;
    }

    const { budgetAmount, usagePercentage, remainingBalance } = summary;

    if (budgetAmount <= 0) {
      banner.style.display = 'none';
      return;
    }

    const textEl = document.getElementById('banner-alert-text');
    const iconEl = document.getElementById('banner-alert-icon');

    if (usagePercentage > 100) {
      banner.className = 'global-alert-banner banner-danger';
      banner.style.display = 'block';
      if (iconEl) iconEl.className = 'fa-solid fa-triangle-exclamation banner-icon';
      if (textEl) {
        textEl.innerHTML = `<strong>🚨 Critical Deficit Alert:</strong> You have exceeded your monthly budget by <strong>${this.formatCurrency(Math.abs(remainingBalance))}</strong>! Cut non-essential spending immediately.`;
      }
    } else if (usagePercentage >= 80) {
      banner.className = 'global-alert-banner banner-warning';
      banner.style.display = 'block';
      if (iconEl) iconEl.className = 'fa-solid fa-triangle-exclamation banner-icon';
      if (textEl) {
        textEl.innerHTML = `<strong>⚠️ High Spending Warning:</strong> <strong>${usagePercentage.toFixed(1)}%</strong> of your budget is consumed. Only <strong>${this.formatCurrency(remainingBalance)}</strong> remaining this month.`;
      }
    } else {
      banner.style.display = 'none';
    }
  }

  initAlertPreferencesUI() {
    const toggleSound = document.getElementById('toggle-sound-alerts');
    if (toggleSound) toggleSound.checked = this.preferences.soundAlerts !== false;

    const t50 = document.getElementById('toggle-threshold-50');
    if (t50) t50.checked = this.preferences.threshold50 !== false;

    const t80 = document.getElementById('toggle-threshold-80');
    if (t80) t80.checked = this.preferences.threshold80 !== false;

    const t100 = document.getElementById('toggle-threshold-100');
    if (t100) t100.checked = this.preferences.threshold100 !== false;

    const tLarge = document.getElementById('toggle-large-expense');
    if (tLarge) tLarge.checked = this.preferences.largeExpenseAlert !== false;

    const autoWa = document.getElementById('toggle-auto-whatsapp');
    if (autoWa) autoWa.checked = this.preferences.autoWhatsAppAlert !== false;

    const autoSms = document.getElementById('toggle-auto-sms');
    if (autoSms) autoSms.checked = this.preferences.autoSmsAlert !== false;

    const alertPhone = document.getElementById('alert-phone-input');
    const wpInput = document.getElementById('whatsapp-phone-input');
    const phoneVal = this.preferences.alertRecipientPhone || this.preferences.whatsappPhone || '';
    if (alertPhone) alertPhone.value = phoneVal;
    if (wpInput) wpInput.value = phoneVal;

    const autoMode = document.getElementById('select-auto-alert-mode');
    if (autoMode) autoMode.value = 'instant';

    const smsGateway = document.getElementById('select-sms-gateway-mode');
    if (smsGateway) smsGateway.value = this.preferences.smsGatewayMode || 'simulator';

    const webhookGroup = document.getElementById('webhook-config-group');
    if (webhookGroup) {
      webhookGroup.style.display = (this.preferences.smsGatewayMode === 'webhook') ? 'block' : 'none';
    }

    const webhookInput = document.getElementById('sms-webhook-url-input');
    if (webhookInput && this.preferences.smsWebhookUrl) {
      webhookInput.value = this.preferences.smsWebhookUrl;
    }

    this.updateNotificationUI();
    this.updateWhatsAppPreview();
    this.renderAlertAuditLog();
  }

  // ------------------------------------------------------------------------
  // Theme Management
  // ------------------------------------------------------------------------
  applyTheme(theme) {
    this.preferences.theme = theme;
    document.body.setAttribute('data-theme', theme);
    this.savePreferences();

    const themeIcon = document.getElementById('theme-icon');
    if (themeIcon) {
      themeIcon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }

    // Re-render charts with updated theme colors
    this.renderCharts();
  }

  // ------------------------------------------------------------------------
  // Sample Demo Data (Viva Ready)
  // ------------------------------------------------------------------------
  loadDemoData(userTriggered = true) {
    const currentMonth = this.getCurrentMonthString();
    const today = new Date().toISOString().split('T')[0];

    // Standard requirement sample: ₹10,000 budget, ₹6,750 spent
    this.budget = {
      month: currentMonth,
      amount: 10000
    };

    this.expenses = [
      {
        id: 'demo_1',
        name: 'College Canteen Meals & Snacks',
        amount: 2000,
        category: 'Food',
        date: `${currentMonth}-03`,
        paymentMethod: 'UPI / QR Code',
        note: 'Campus lunch meal combo with friends',
        createdAt: Date.now() - 50000
      },
      {
        id: 'demo_2',
        name: 'Monthly Semester Bus & Metro Pass',
        amount: 1200,
        category: 'Transportation',
        date: `${currentMonth}-05`,
        paymentMethod: 'UPI / QR Code',
        note: 'Student discounted transit smart card recharge',
        createdAt: Date.now() - 40000
      },
      {
        id: 'demo_3',
        name: 'Engineering Reference Textbooks & Notes',
        amount: 1500,
        category: 'Education',
        date: `${currentMonth}-07`,
        paymentMethod: 'Debit Card',
        note: 'Semester 5 prescribed textbooks and printouts',
        createdAt: Date.now() - 30000
      },
      {
        id: 'demo_4',
        name: 'Weekend Movie & Campus Fest Pass',
        amount: 800,
        category: 'Entertainment',
        date: `${currentMonth}-10`,
        paymentMethod: 'UPI / QR Code',
        note: 'Student cultural fest entry and cinema ticket',
        createdAt: Date.now() - 20000
      },
      {
        id: 'demo_5',
        name: 'Stationery & Hostel Essentials',
        amount: 750,
        category: 'Shopping',
        date: `${currentMonth}-12`,
        paymentMethod: 'Cash',
        note: 'Notebooks, assignment files, laundry soap',
        createdAt: Date.now() - 10000
      },
      {
        id: 'demo_6',
        name: 'Mobile Prepaid 5G Data Pack',
        amount: 500,
        category: 'Bills',
        date: today,
        paymentMethod: 'UPI / QR Code',
        note: '84-day student data recharge',
        createdAt: Date.now()
      }
    ];

    this.saveBudget();
    this.saveExpenses();
    this.renderAll();

    if (userTriggered) {
      if (typeof confetti === 'function') {
        confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 } });
      }
      this.showToast('Demo Data Loaded', 'Sample student data loaded: ₹10,000 Budget, ₹6,750 Spent across 6 categories.', 'success');
      this.switchTab('dashboard');
    }
  }

  // ------------------------------------------------------------------------
  // Reset / Clear All Data
  // ------------------------------------------------------------------------
  clearAllData() {
    this.budget = { amount: 0, month: this.getCurrentMonthString() };
    this.expenses = [];
    
    this.saveBudget();
    this.saveExpenses();
    this.renderAll();

    this.showToast('All Data Erased', 'All expenses and budget limits have been cleared.', 'info');
    this.switchTab('dashboard');
  }

  // ------------------------------------------------------------------------
  // Data Export & Import (CSV & JSON)
  // ------------------------------------------------------------------------
  exportCSV() {
    if (this.expenses.length === 0) {
      this.showToast('No Records', 'There are no expenses to export.', 'warning');
      return;
    }

    const headers = ['Date', 'Expense Title', 'Category', 'Payment Mode', 'Amount (INR)', 'Note'];
    const rows = this.expenses.map(exp => [
      `"${exp.date}"`,
      `"${(exp.name || '').replace(/"/g, '""')}"`,
      `"${exp.category}"`,
      `"${exp.paymentMethod || 'UPI'}"`,
      `"${exp.amount}"`,
      `"${(exp.note || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SmartBudget_Student_Expenses_${this.getCurrentMonthString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.showToast('CSV Exported', 'Downloaded expense history spreadsheet.', 'success');
  }

  exportBackupJSON() {
    const backupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      budget: this.budget,
      expenses: this.expenses,
      preferences: this.preferences
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `smartbudget_backup_${this.getCurrentMonthString()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    this.showToast('Backup Created', 'Downloaded full JSON backup file.', 'success');
  }

  importBackupJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed.budget && Array.isArray(parsed.expenses)) {
          this.budget = parsed.budget;
          this.expenses = parsed.expenses;
          if (parsed.preferences) this.preferences = parsed.preferences;

          this.saveBudget();
          this.saveExpenses();
          this.savePreferences();

          this.renderAll();
          this.showToast('Backup Restored', `Restored ${this.expenses.length} transactions and budget settings.`, 'success');
          this.switchTab('dashboard');
        } else {
          throw new Error('Invalid schema');
        }
      } catch (err) {
        this.showToast('Restore Failed', 'The selected file is not a valid SmartBudget JSON backup.', 'danger');
      }
    };
    reader.readAsText(file);
  }

  // ------------------------------------------------------------------------
  // Security / Escaping Helper
  // ------------------------------------------------------------------------
  escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}

// --------------------------------------------------------------------------
// 3. Application Initialization
// --------------------------------------------------------------------------
let app;
document.addEventListener('DOMContentLoaded', () => {
  app = new SmartBudgetApp();
  window.app = app; // Expose globally for inline handler triggers
});
