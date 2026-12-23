# SpendWise — Personal Expense Tracker

![SpendWise Logo](assets/logo.svg)

A clean, modern, fully client-side **personal expense tracker** built with HTML5, CSS3, and Vanilla JavaScript. Designed as a GitHub portfolio project with beginner-friendly, readable code and full **GitHub Pages** compatibility.

## Project Overview

SpendWise helps you record income and expenses, track monthly and category-wise budgets, visualize spending trends with interactive charts, and export your financial records — all without needing a backend server, database, or account sign-up. Every transaction, budget, and preference is persisted directly in your browser using `LocalStorage`.

## Features

- **Modern SaaS Dashboard**
  - KPI cards for **Total Balance**, **Total Income**, **Total Expenses**, and **Monthly Savings**
  - Interactive **Income vs. Expense** 6-month bar chart
  - **Expense Categories** doughnut chart with dynamic center total and legend
  - Monthly financial overview (transaction count, top category, average daily spend, savings rate, and budget progress)
  - Recent transactions table and quick **Add Transaction** action
- **Transaction Management (Full CRUD)**
  - Add, edit, and delete income or expense entries with custom confirmation dialogs
  - Inline form validation (prevents empty titles, invalid dates, and negative/zero amounts)
  - Categories: Food, Shopping, Transport, Education, Entertainment, Bills, Healthcare, Salary, Freelance, and Others
  - Live search, multi-filters (type, category, date presets or custom date range), and sorting (date or amount)
  - Filtered summary strip showing count, income, expenses, and net balance
- **Budget Management**
  - Set, edit, and remove an overall **monthly spending budget**
  - Set, edit, and delete **individual category budgets**
  - Color-coded progress bars with automatic warnings at **75%** and exceeded alerts at **100%**
- **Reports & Analytics**
  - Monthly spending trends area line chart
  - Income vs. expense comparison grouped bar chart
  - Category-wise spending breakdown with percentages and share chart
  - Highest spending category, average monthly spend, net cash flow, and monthly savings summary table
  - Flexible reporting ranges (Last 6 Months, Last 12 Months, This Year, All Time)
  - **Export to CSV** (spreadsheet-ready with formula-injection safety)
- **Settings & Personalization**
  - **Light & Dark Mode** with saved preference and flash-free loading
  - Multi-currency support (**₹ INR** default, `$ USD`, `€ EUR`, `£ GBP`, `¥ JPY`)
  - **Export / Import JSON** backup and restore with schema validation
  - One-click **Load Sample Data** and **Clear All Data** with confirmation
- **Responsive & Accessible UX**
  - Collapsible desktop sidebar and mobile slide-out navigation drawer
  - Crisp **Lucide** icons and **Inter** typography with tabular numbers
  - Smooth view transitions, attractive empty states, and toast notifications

## Technologies Used

| Technology | Purpose |
| --- | --- |
| **HTML5** | Semantic structure and accessible forms/modals |
| **CSS3** | Custom properties, responsive CSS Grid/Flexbox, light & dark themes |
| **Vanilla JavaScript (ES6)** | App logic, CRUD operations, filtering, validation, and routing |
| **Chart.js** | Interactive bar, doughnut, and line charts |
| **Lucide Icons** | Clean, consistent SVG iconography |
| **LocalStorage** | Persistent client-side storage for data and preferences |
| **Google Fonts (Inter)** | Modern financial dashboard typography |

## Screenshots

### Dashboard (Light & Dark Mode)
| Light Mode | Dark Mode |
| --- | --- |
| ![SpendWise Dashboard Light](screenshots/dashboard-light.png) | ![SpendWise Dashboard Dark](screenshots/dashboard-dark.png) |

### Transactions & Budgets
| Transactions Management | Budget Tracking & Alerts |
| --- | --- |
| ![SpendWise Transactions](screenshots/transactions.png) | ![SpendWise Budgets](screenshots/budgets.png) |

### Reports, Settings & Mobile View
| Reports & Analytics | Settings | Mobile Dashboard |
| --- | --- | --- |
| ![SpendWise Reports](screenshots/reports.png) | ![SpendWise Settings](screenshots/settings.png) | ![SpendWise Mobile](screenshots/mobile-dashboard.png) |

## Installation & Usage

No build tools, package managers, or backend servers are required.

1. **Clone or download** this repository:
   ```bash
   git clone https://github.com/<your-username>/spendwise.git
   cd spendwise
   ```
2. **Open locally** using either:
   - Double-clicking `index.html` in your file explorer, **or**
   - Running a lightweight local server (recommended):
     - **VS Code:** Install *Live Server* and click **Go Live**.
     - **Python:**
       ```bash
       python -m http.server 8000
       ```
       Then visit `http://localhost:8000`.
3. On your first visit, SpendWise loads realistic **6-month sample data** so you can explore every chart and report immediately. You can clear it anytime under **Settings → Clear All Data**.

## Folder Structure

```text
SpendWise/
├── index.html          # Main application layout, views, and modals
├── css/
│   └── style.css       # Design tokens, light/dark themes, responsive layout
├── js/
│   ├── storage.js      # LocalStorage persistence, categories, formatting, CSV/JSON helpers
│   ├── charts.js       # Chart.js rendering and theme-aware styling
│   └── app.js          # Navigation, CRUD handlers, filters, budgets, reports, toasts
├── assets/
│   └── logo.svg        # Custom SpendWise geometric logo & favicon
├── screenshots/        # Application screenshots
├── README.md           # Project documentation
├── LICENSE             # MIT License
└── .gitignore          # Ignored system and editor files
```

## Deploying to GitHub Pages

1. Push the contents of the `SpendWise/` folder to a new public GitHub repository (for example, `spendwise`).
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch **`main`** (or `master`) and folder **`/ (root)`**, then click **Save**.
5. Wait a minute for GitHub Pages to build and display your live site URL.

## Future Enhancements

- Recurring transactions (automatic monthly rent, subscriptions, or salary)
- Multi-account wallets (Cash, Bank Account, UPI, Credit Card)
- Savings goals tracker with target dates
- Printable monthly PDF financial statement view
- Optional keyboard shortcuts for rapid transaction entry

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
