# Barber's Club — Sales & Business Tracker

A fast, simple, responsive sales and business tracking web application designed specifically for **Barber's Club**. Built to eliminate paper-based record-keeping by making recording a sale faster than writing it down, while automatically synthesizing rich business intelligence for the owner.

---

## 💈 Core Product Principle

> **"Make recording a sale faster than writing it on paper."**

Instead of writing transactions into a paper ledger and later having to manually tally up revenue, barber payouts, and service popularity, staff record each sale in seconds:

$$\text{New Sale} \longrightarrow \text{Select Service} \longrightarrow \text{Confirm Payment} \longrightarrow \text{Save}$$

The system automatically attaches:
- Assigned Barber / Employee
- Current Date & Time
- Active Service Prices (Naira $\text{₦}$)
- Sequential Transaction ID (e.g. `BC-000231`)
- Payment Method (Cash or Bank Transfer)
- Immutable Audit Trail

---

## 🚀 Quick Start

### Prerequisites
- Node.js (v18+) & npm

### Starting the Application
In the project root directory, run:

```bash
# 1. Start the unified production server (serves both API & Frontend on port 3001)
npm start
```

Then open your browser to:
👉 **[http://localhost:3001](http://localhost:3001)**

Alternatively, for active frontend development with hot-reloading:
```bash
npm run dev
# Starts backend API on port 3001 and Vite client on port 5173 with automatic proxying
```

---

## 👥 Preloaded User Accounts & Roles

The system comes preloaded with the shop's active team. Anyone can switch accounts with 1 tap or by entering their 4-digit terminal PIN:

| Name | Role | PIN | Permissions |
|---|---|:---:|---|
| **Emmanuel (Owner)** | Admin / Owner | `0000` | Full business visibility, all sales, barber performance, service pricing, expenses, operating profit, audit logs, and system settings. |
| **Anthony** | Barber / Staff | `1111` | Ultra-fast New Sale POS, personal sales history, today's cut counts, and estimated commission earnings. |
| **Samuel** | Barber / Staff | `2222` | Ultra-fast New Sale POS, personal sales history, and personal performance metrics. |
| **Chidi** | Barber / Staff | `3333` | Ultra-fast New Sale POS, personal sales history, and personal performance metrics. |

*Additional barbers and staff can be added at any time from the Performance section.*

---

## ✂️ Services & Current Price Sheet

Preloaded with the authentic Barber's Club services and pricing:

| Service | Price | Category | Notes |
|---|---:|:---:|---|
| **Regular Haircut** | ₦1,000 | Haircut | Standard precision haircut and neck cleanup |
| **Kids Cut** | ₦500 | Haircut | Gentle haircut for children under 12 |
| **Shaving / Carving** | ₦500 | Shaving | Beard trim, lineup, razor carve, and aftershave |
| **Black Dye** | ₦500 | Dye | Natural black beard or hair color restoration |
| **Color Dye** | ₦1,000 | Dye | Custom fashion hair coloring and tinting |
| **Home Service** | ₦3,000 | VIP | Mobile on-location grooming service |

> **Historical Data Integrity Guarantee**: Updating prices in the catalog never alters past transactions. All historical sales preserve the exact price charged at that time.

---

## ✨ Features & Architecture

### 1. Ultra-Fast New Sale (POS)
- Large, high-contrast, touch-optimized service buttons for one-handed phone or tablet use.
- Multi-service support (e.g. Haircut + Shaving: ₦1,000 + ₦500 = ₦1,500) with running cart and quantity adjustments.
- Instant Cash or Bank Transfer payment buttons.
- Admin price override with mandatory reason tracking.
- Network idempotency keys to strictly prevent duplicate sales on slow or double-tapped connections.
- Clean receipt modal with 1-tap "Record Another Sale" button to reset the station instantly for the next customer.

### 2. Offline / Poor Connectivity Mode
- Automatically queues transactions in browser storage if offline or on connection drop.
- Live status indicator displaying unsynced counts (e.g. "Offline - 1 sale queued").
- Automatic background sync upon reconnection or manual "Sync Now" trigger.

### 3. Business Dashboard (3-Level Hierarchy)
- **Level 1 (What is happening?):** Revenue, Sales Count, Customers Served, Average Transaction Value (ATV), Top Barber, and Top Service with period comparisons (+% vs prior).
- **Level 2 (Why?):** Barber performance leaderboard, service volume ranking, Cash vs. Bank Transfer proportion meter.
- **Level 3 (What to investigate?):** Revenue trend chart, recorded expenses summary, and transparent Operating Profit and Profit Margin calculations.
- Comprehensive date controls: Today, Yesterday, This Week, Last Week, This Month, Last Month, and Custom Date Range.

### 4. Barber Performance & Commission Architecture
- Real-time staff comparison: Total transactions, gross revenue generated, average ticket, and revenue share %.
- Clearly separates **Gross Revenue Generated** from **Employee Earnings**.
- Configurable commission rate (%) and payout calculator with interactive rate simulation.

### 5. Expenses & Operating Profit
- Log operating expenses across categories: Utilities (Electricity), Supplies (Creams, Powders, Blades), Fuel (Generator Petrol), Maintenance, Rent, and Other.
- Operating Profit formula: $\text{Gross Revenue} - \text{Recorded Expenses} = \text{Operating Profit}$.

### 6. Sales Ledger & Audit Trail
- Multi-criteria filtering: Date range, Barber, Service, Payment Method, Status (Completed / Voided), and Search by ID.
- Controlled **Void Transaction** mechanism: preserves the financial record in audit history while deducting amount from active sales.
- Immutable audit log tracking who changed what, prior state, new state, timestamp, and mandatory reason.

### 7. Reports & CSV Export
- Specialized reports: Sales Report, Barber Performance Report, Service Volume Report, Payment Audit, Expense Outflows, and Profit Statement.
- Clean CSV downloads for external accounting, spreadsheets, or bookkeeping.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Custom Accessible SVG Analytics.
- **Backend**: Node.js, Express, REST API, JSON file database with atomic disk persistence.
- **Branding**: Official Barber's Club logos and icons located in `/Logo`.
- **Testing**: End-to-end integration test suite (`node test/run-all.js`).
