# Smart Student Expense & Budget Management System

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-2ea44f?style=flat-square)](https://vedantborade.github.io/smart-budget/) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)
### *A Design Thinking & Student Innovation Project for the Financial Services Sector*

---

## 🌟 Executive Summary & Problem-Solution Fit

### The Problem
University and college students struggle with day-to-day financial tracking. Unmonitored cumulative micro-purchases—such as canteen meals, ride-hailing/auto transit, impulse online shopping, and group outings—frequently deplete monthly allowances ahead of time, causing student financial stress and lack of savings. Existing banking and accounting apps are overly complex, filled with accounting jargon, and fail to provide actionable student-centric guidance.

### The Proposed Solution
**Smart Student Expense & Budget Management System** is a modern, responsive, client-side web application designed to help tertiary students:
1. Set a monthly budget ceiling with 1-click presets.
2. Log daily micro-expenses in less than 10 seconds.
3. Categorize spending across 8 student-tailored lifestyle categories.
4. Monitor real-time remaining balance and budget health with dynamic rule-based alerts.
5. Receive contextual smart saving suggestions based on category spending spikes.
6. Review rich visual analytics (interactive Doughnut & Bar charts) and export records to CSV.

---

## 🚀 Key Features

| Module | Features & Capabilities |
|---|---|
| **📊 Smart Dashboard** | 4 summary KPI cards (Monthly Budget, Total Spent, Remaining Balance, Transactions count), Dynamic Budget Health Progress Bar with rule-based warnings, Category Doughnut Chart, Comparison Bar Chart, Recent Transactions with 1-click delete, and Smart Student Saving Suggestions. |
| **🎯 Set Budget** | Month and year selection, currency input (₹ default, selectable $, €, £), 1-click budget presets (₹5k, ₹8k, ₹10k, ₹15k, ₹20k), 50/30/20 student budgeting rule tips. |
| **➕ Add Expense** | Zero-friction logging with quick item title chips (Canteen Lunch, Metro Pass, Books, etc.), amount increment buttons (+₹50, +₹100, +₹250, +₹500), 8 category visual cards, payment mode selector (UPI, Cash, Debit Card, Net Banking), and date picker with validation. |
| **📜 Expense History** | Live search (by title, note, category, payment mode), filter by category dropdown, preset date filters (This Month, Last 7 Days, Today, All Time), 4-way sorting, formatted table, and 1-click CSV Export & PDF/Print report. |
| **📈 Reports & Analytics** | Detailed category metrics table, highest/lowest spending category, average transaction value, budget utilization rate, horizontal comparative bar chart, and automated **Student Financial Discipline Health Score (out of 100)**. |
| **💡 Design Thinking Showcase** | Dedicated interactive 5-stage framework tab (*Empathize $\rightarrow$ Define $\rightarrow$ Ideate $\rightarrow$ Prototype $\rightarrow$ Test*) specifically crafted for project viva and academic evaluation. |
| **⚙️ Settings & Tools** | 1-Click "Load Demo Data" (preloaded with standard ₹10,000 budget & 6 categorized student transactions), JSON Backup & Restore, and Clear All Data. |
| **🔔 Automated Spending Alerts & Multi-Channel Suite** | Real-time 4-tier spending threshold alerts (50% Caution, 80% Warning, 100% Deficit, >30% single-item spike), **100% Fully Automatic SMS & WhatsApp Alert Engine** (automatically and instantly triggered on 50%, 80%, or 100% threshold crossings with zero manual modals), Telecom Carrier SMS Simulator & Webhook API engine, Web Audio synth tones, Native Browser Web Push Notifications (Web Notification API), 1-click WhatsApp formatted spending statements, and sticky top warning banner. |
| **🎨 Aesthetics & Themes** | Fintech dark & light themes, Google Fonts (*Plus Jakarta Sans* & *Inter*), CSS variables, responsive mobile drawer and bottom navigation bar, toast notifications (no browser `alert()`), and subtle confetti celebration effects. |

---

## 🧠 Design Thinking Methodology (For Viva Presentation)

```
[01. Empathize] ───► [02. Define] ───► [03. Ideate] ───► [04. Prototype] ───► [05. Test]
   Student pain         Problem           Student-first         Fintech web app       Scenario testing
   points & UPI        Statement          rule alerts &         (HTML/CSS/JS/         & viva demo
   micro-spends        & Personas         actionable tips       Chart.js/Storage)     evaluation
```

1. **Empathize**: Researched student spending habits, pinpointing frequent micro-transactions (canteen food, transit, study materials) and month-end budget anxiety.
2. **Define**: Formulated the core problem: *"How might we empower students to effortlessly track daily expenses and avoid mid-month deficit without complex accounting jargon?"*
3. **Ideate**: Brainstormed frictionless logging (<10s), category-specific heuristics, rule-based threshold warnings, and contextual tips.
4. **Prototype**: Developed the high-fidelity web application using HTML5, modern CSS3 design system, and ES6+ JavaScript with client-side LocalStorage.
5. **Test**: Validated with simulated student budgeting scenarios, verifying threshold triggers (<50% healthy, 50-80% caution, >80% warning, >100% danger).

---

## 💻 Tech Stack & Architecture

- **Frontend Core**: HTML5 Semantic Structure, CSS3 Custom Design System (CSS Variables, Flexbox/Grid, Glassmorphism, Micro-animations).
- **Application Logic**: Vanilla JavaScript (ES6+ Object-Oriented State Management).
- **Data Visualization**: [Chart.js 4.4](https://www.chartjs.org/) for interactive Doughnut & Bar charts.
- **Icons & Typography**: FontAwesome 6, Google Fonts (*Plus Jakarta Sans* & *Inter*).
- **Storage**: Web `localStorage` API for 100% private, offline-first data retention.
- **Bonus UI**: Canvas Confetti for budget celebration feedback.

---

## 📁 Project Directory Structure

```text
smart-budget/
├── index.html              # Main web application interface
├── style.css               # Fintech design system & responsive styles
├── script.js               # State management, calculations & chart engine
├── presentation.html       # Interactive presentation mode
├── PRESENTATION_SLIDES.md  # Viva / project defense slide deck notes
├── vercel.json             # Vercel deployment & security headers
└── README.md               # Project documentation & viva guide
```

---

## 🚀 How to Run the Application

1. Open `index.html` in any modern web browser (Google Chrome, Microsoft Edge, Mozilla Firefox, Safari).
2. Or use a local web server (such as VS Code Live Server or `python -m http.server 8000`).
3. Click the **"⚡ Load Demo Data"** button on the top right to instantly populate the application with standard student budget figures for presentation.
