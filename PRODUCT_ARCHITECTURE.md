# Barber's Club — Current Product Architecture

> Reverse-engineered from the existing client codebase (`client/src/`).  
> Anything inferred rather than directly observed in the UI is explicitly labeled **(Inferred)**.

---

## 1. Product Overview

**Barber's Club** is a role-based Point-of-Sale (POS) and shop operations web application for a barbershop, built with React, TypeScript, and Tailwind CSS v4.

- **Core Purpose**: Replace paper-based sales ledgers with a fast POS (`Sell`) while automatically feeding dashboards, sales ledgers, expense tracking, staff commission calculations, financial reports, and an audit trail.
- **User Roles**:
  - `barber` (Staff): Access to `Sell`, `Today` (personal summary), and `Sales` (personal sales history).
  - `admin` (Owner): Full access to `Sell`, `Today` (business dashboard), `Sales` (all shop transactions + corrections/exports), `Money` (expenses, reports, staff earnings/payroll), and `Shop` (services catalog, settings, audit trail).
- **Authentication Model**: No dedicated login screen is rendered. On first load without a stored token, `client/src/context/AuthContext.tsx` automatically logs in as the first `admin` user (`Emmanuel`). Users switch accounts via `client/src/components/common/QuickUserSwitchModal.tsx`.
- **Offline Support**: Managed by `client/src/context/OfflineContext.tsx`. When offline or when a sale request fails, sales are queued in `localStorage` (`barbers_club_offline_queue`) and synced via `/api/sales/sync`.

---

## 2. Product Hierarchy

```text
Barber's Club (App Shell: WindowChrome [non-mobile] + Navigation + Main Content)
├── Global Utilities (Available across areas)
│   ├── Quick User Switcher Modal (Switch active barber/owner account + PIN fallback)
│   ├── Keyboard Shortcuts Dialog (? key)
│   ├── Offline / Pending Sync Alert Banner (with "Sync now" action)
│   ├── Transaction Inspection Modal (Opened from Today dashboards)
│   ├── Theme Toggle (Light / Dark mode)
│   └── Device Viewport Simulator (Desktop/Tablet WindowChrome: Full, Laptop, Tablet, Mobile + 3-Sec Demo)
│
├── Sell (NavArea: 'sell' | Roles: barber, admin)
│   ├── Station Header & Serving Barber Selector (Admin picks active barber; Barber sees self)
│   ├── Service Search & Category Filter Tabs (All, Cuts & Hair, Shaving/Beard, Dye & Color, VIP/Home)
│   ├── Pinned Favourites Grid (Up to 8 localStorage-pinned services)
│   ├── All Services Grid (Tap to add to ticket, star to pin/unpin)
│   └── Ticket / Checkout
│       ├── Desktop / Tablet Landscape: Sticky Side Ticket Panel
│       │   ├── Line Items (Quantity +/- , Remove, Clear)
│       │   ├── Payment Method Selector (Cash / Transfer)
│       │   ├── Admin Custom Price Override (Custom Amount + Mandatory Reason)
│       │   └── Record Sale Action (Optimistic clear + Undo toast)
│       └── Mobile / Tablet Portrait: Floating Review Bar → Bottom Ticket Sheet
│
├── Today (NavArea: 'today' | Roles: barber, admin)
│   ├── OwnerDashboard (Role: admin)
│   │   ├── Date Range Selector (Today, Yesterday, This/Last Week, This/Last Month, Custom)
│   │   ├── Level 1 KPIs (Total Revenue, Sales Count, Customers Served, Avg Ticket, Top Barber, Top Service)
│   │   ├── Revenue & Sales Trend Chart + Payment Breakdown Meter
│   │   ├── Operating Profit Overview (with "Manage Expenses" link → Money)
│   │   ├── Barber Performance Leaderboard + Service Popularity Bars
│   │   └── Recent Transactions Table (with "View Ledger" → Sales, and Inspect modal)
│   └── BarberDashboard (Role: barber)
│       ├── Today Banner (with "Record sale" CTA → Sell)
│       ├── 4 Personal KPIs (Today's Cuts, Today's Revenue, Month Total Cuts, Est. Commission)
│       └── My Recent Transactions List (click row → Inspect modal)
│
├── Sales (NavArea: 'sales' | Roles: barber, admin)
│   ├── Header Actions (Density toggle [non-mobile], Export CSV [admin])
│   ├── Search & Filters (Search by ID/barber/service; Barber [admin], Service, Payment, Status, Date range; Mobile Filter Sheet)
│   ├── Sales Ledger (Table on tablet/desktop; Stacked cards on mobile)
│   ├── Pagination Controls
│   └── Transaction Modals/Dialogs
│       ├── Sale Details & Audit Trail Dialog (Inspect)
│       ├── Correct Sale Dialog (Admin only; desktop/tablet table only)
│       └── Void Sale Dialog (Preset/custom reason + Undo toast)
│
├── Money (NavArea: 'money' | Role: admin only)
│   ├── Tab: Expenses (ExpensesView)
│   │   ├── Total Recorded Expenses Banner + Category Filter Pills
│   │   ├── Expenses List (Table on tablet/desktop; Cards on mobile)
│   │   └── Add / Edit Expense Modal + Delete confirmation + Export CSV
│   ├── Tab: Reconciliation & Reports (ReportsView)
│   │   ├── Date Range Filter + Export CSV (contextual to active sub-tab)
│   │   └── Sub-tabs: Sales Report | Barber Performance | Service Volume | Payment Breakdown | Expense Outflows | Operating Profit
│   └── Tab: Staff Earnings (BarberPerformanceView)
│       ├── Commission Architecture Banner & Interactive Rate Simulator Slider (20%–70%)
│       ├── Barber Comparison Leaderboard Cards (with Edit Profile & Activate/Deactivate)
│       ├── All Staff Accounts Table
│       └── Add / Edit Staff Member Modal + Export CSV
│
└── Shop (NavArea: 'shop' | Role: admin only; accessed via Sidebar/Rail on desktop/tablet or Profile Menu on mobile)
    ├── Tab: Services & Pricing (ServicesManagementView)
    │   ├── Historical Price Integrity Notice
    │   ├── Catalog Offerings (Table on tablet/desktop; Cards on mobile)
    │   └── Add / Edit Service Modal + Activate/Deactivate toggle
    ├── Tab: Staff & Settings (SettingsView)
    │   ├── General Shop Profile Form (Shop Name, Currency, Default Commission Rate, Override Reason Toggle)
    │   ├── Offline Resilience & Network Sync (Discard Queue / Sync Now)
    │   └── Data Reset & Demo Restoration (Reset Database to Seed State)
    └── Tab: Audit Trail (AuditTrailView)
        ├── Filter by Transaction ID & Action Type (All, Create, Edit, Void, Override)
        └── Chronological Audit Log Timeline (Prior State vs. New State)
```

---

## 3. Information Architecture

Driven by `NAV_AREAS` in `client/src/config/navigation.ts`:

| Section | Purpose | What Lives Here | Entry Points | Next Destinations | Overlaps / Misplacements |
|---|---|---|---|---|---|
| **Sell** (`sell`) | Primary POS for recording customer sales | Serving barber selector, service search/categories, pinned favourites, service catalog, ticket cart, payment selector, admin price override | Default landing screen; `N` shortcut; Sidebar/Rail/Bottom bar; "Record sale" CTA on Today | Remains in `Sell` after optimistic record (with Undo toast) | None |
| **Today** (`today`) | Role-specific daily/period performance snapshot | **Admin**: 6 KPIs, trend chart, payment meter, operating profit, barber & service leaderboards, recent sales. **Barber**: 4 personal KPIs, recent personal sales | Sidebar/Rail/Bottom bar | `Sell` ("Record sale"), `Sales` ("View Ledger"), `Money` ("Manage Expenses"), Transaction Inspection Modal | Barber leaderboard & service popularity overlap with `Money > Reports` and `Money > Staff Earnings`. |
| **Sales** (`sales`) | Searchable, filterable transaction ledger and corrections | Search bar, 5-filter bar/sheet, density toggle, CSV export, paginated sales table/cards, inspect/edit/void dialogs | Sidebar/Rail/Bottom bar; `Today` ("View Ledger") | Inspect Dialog (with audit trail), Edit Dialog, Void Dialog | Inspecting a sale in `Sales` opens a `Dialog` with audit trail, whereas inspecting from `Today` opens `App.tsx`'s `Modal` without audit trail. |
| **Money** (`money`) | Admin-only financial outflows, reporting, and staff payroll/roster | 3 tabs: **Expenses**, **Reconciliation & Reports** (6 sub-reports + CSV), **Staff Earnings** (commission simulator, barber cards, full staff CRUD) | Sidebar/Rail/Bottom bar (admin); `Today` ("Manage Expenses" → defaults to `Expenses` tab) | Add/Edit Expense Modal; Add/Edit Staff Modal; CSV downloads | **Misplaced content**: Full staff account management (`Add Staff`, `Edit Profile`, `Activate/Deactivate`, `All Staff Accounts`) lives under `Money > Staff Earnings`, while `Shop`'s second tab is labeled `"Staff & Settings"` yet contains no staff management. |
| **Shop** (`shop`) | Admin-only shop configuration, catalog, and compliance | 3 tabs: **Services & Pricing**, **Staff & Settings** (`SettingsView`), **Audit Trail** | Sidebar/Rail (desktop/tablet); Top-right Profile dropdown menu (mobile) | Add/Edit Service Modal; Reset Database confirmation | **Misleading label**: `"Staff & Settings"` tab only renders `SettingsView` (shop profile, offline queue, DB reset). **Duplication**: Offline sync controls appear in the global Offline banner, the Sidebar, and `SettingsView`. |

---

## 4. Navigation Architecture

Navigation is centralized in `client/src/config/navigation.ts` and rendered by `client/src/components/common/Navigation.tsx` and `client/src/components/common/WindowChrome.tsx`:

- **Global Navigation**:
  - **Desktop (`>= 1024px`)**: Sticky top `WindowChrome` bar (macOS traffic lights, shop name, device viewport switcher, `▶ 3-Sec Demo` button, Live/Offline pill, theme toggle, user switcher pill) + fixed 240px left sidebar (`Sell`, `Today`, `Sales`, `Money`, `Shop`, offline sync button, bottom user switcher card).
  - **Tablet (`640px–1023px`)**: Sticky top `WindowChrome` bar + 80px left navigation rail with icons and labels underneath (`Sell`, `Today`, `Sales`, `Money`, `Shop`), plus theme toggle and user avatar button at the bottom.
  - **Mobile (`< 640px`)**: `WindowChrome` is hidden. Sticky top app bar shows active area title, `Live`/`Offline` badge, theme toggle, and a Profile dropdown menu (`Shop` [admin only], `Switch staff`). Fixed bottom tab bar shows `inPhoneBar: true` areas (`Sell`, `Today`, `Sales`, `Money` for admin; `Sell`, `Today`, `Sales` for barber).
- **Local / Contextual Navigation**:
  - **Tabs**: `MoneyView` and `ShopView` use `role="tablist"` pill bars (`Expenses | Reconciliation & Reports | Staff Earnings` and `Services & Pricing | Staff & Settings | Audit Trail`). `ReportsView` uses a second level of segmented tabs for its 6 report types.
  - **Category Pills**: `NewSaleView` (service categories) and `ExpensesView` (expense categories).
  - **Cross-Area Links**: `OwnerDashboard` links to `Sell`, `Sales`, and `Money`; `BarberDashboard` links to `Sell`.
  - **Keyboard Shortcuts**: `/` (focus search), `N` (go to `Sell`), `Cmd/Ctrl+Enter` (record sale in `Sell`), `Z` (undo toast action), `Escape` (close modal/sheet/menu), `?` (shortcuts dialog).
  - **Missing Patterns**: No URL routing (all navigation is React `useState` in `App.tsx`, `MoneyView`, and `ShopView`), no browser back-button support, and no breadcrumbs.

---

## 5. Complete Screen Inventory

| Screen / View | Parent Area | Purpose | Entry Point | Primary Action | Secondary Actions | Key Displayed Data | Core Components | Next Destinations |
|---|---|---|---|---|---|---|---|---|
| **NewSaleView** | Sell | Fast POS for building a ticket and recording a sale | Default screen; Nav `Sell`; `N` key | Record sale (`Record sale · ₦...`) | Search, filter category, pin/unpin favourite, select barber (admin), toggle payment (Cash/Transfer), price override (admin), clear cart, mobile Review Sheet | Serving barber, service cards with prices, cart line items, total due | `Button`, `Sheet`, `Skeleton`, `EmptyState`, `Alert`, `Naira` | Stays on `Sell` (optimistic reset + Undo toast) |
| **OwnerDashboard** | Today (Admin) | Business KPIs, trends, leaderboards, and profit overview | Nav `Today` (admin) | Inspect business performance / change date range | Navigate to `Sell`, `Sales`, `Money`; inspect recent transaction | 6 KPIs, Revenue trend SVG chart, Cash vs Transfer meter, Operating Profit, Barber & Service tables, Recent transactions | `DateRangeSelector`, `RevenueTrendChart`, `PaymentBreakdownMeter`, `Naira`, `Skeleton`, `EmptyState`, `Alert` | `Sell`, `Sales`, `Money`, Transaction Inspection `Modal` |
| **BarberDashboard** | Today (Barber) | Personal daily/monthly summary for logged-in barber | Nav `Today` (barber) | Tap `Record sale` CTA | Inspect personal recent transaction | Today's Cuts, Today's Revenue, Month Total Cuts, Est. Commission, Recent personal sales | `Button`, `Naira`, `Skeleton`, `EmptyState`, `Alert` | `Sell`, Transaction Inspection `Modal` |
| **SalesHistoryView** | Sales | Searchable, filterable, paginated transaction ledger | Nav `Sales`; `Today` → `View Ledger` | Search / filter / inspect transactions | Sort columns, toggle density (non-mobile), Export CSV (admin), Correct sale (admin, non-mobile), Void sale, Unvoid (via Undo toast) | Transaction ID, date/time, barber, services, payment chip, status chip, amount, pagination | `Button`, `Input`, `Select`, `Textarea`, `StatusChip`, `Dialog`, `Sheet`, `EmptyState`, `Skeleton`, `Alert`, `Naira` | Inspect `Dialog` (with audit trail), Edit `Dialog`, Void `Dialog`, Mobile Filter `Sheet` |
| **ExpensesView** | Money (Tab 1) | Track shop operational expenses | Nav `Money` (default tab); `Today` → `Manage Expenses` | `Record Expense` | Filter by category, Export CSV, Edit/Delete expense | Total Recorded Expenses, expense count, expense list (date, title, category, note, logged by, amount) | `Modal`, `Input`, `MoneyInput`, `Select`, `Textarea`, `Alert`, `EmptyState`, `Skeleton`, `Naira` | Add/Edit Expense `Modal`, CSV download |
| **ReportsView** | Money (Tab 2) | Financial & performance summaries + CSV exports | `Money` → `Reconciliation & Reports` tab | Switch between 6 report sub-tabs & export CSV | Filter by start/end date, reset dates | Sales summary, Barber payouts, Service demand, Cash vs Transfer breakdown, Expense outflows, Operating Profit & Margin | `Skeleton`, `EmptyState`, `Alert`, `Naira` | CSV download |
| **BarberPerformanceView** | Money (Tab 3) | Compare barber revenue/commissions and manage staff accounts | `Money` → `Staff Earnings` tab | `Add Staff` / simulate commission slider | Edit staff profile, Activate/Deactivate barber, Export CSV | Commission simulator (20–70%), Barber leaderboard cards, All Staff Accounts table | `Modal`, `Skeleton`, `EmptyState`, `Alert`, `Naira` | Add/Edit Staff `Modal`, CSV download |
| **ServicesManagementView** | Shop (Tab 1) | Manage service/product catalog and pricing | `Shop` (default tab) | `Add Service or Product` | Edit service/price, Activate/Deactivate service | Historical price integrity banner, catalog count, service name, category, description, price, status | `Modal`, `Skeleton`, `EmptyState`, `Alert`, `Naira` | Add/Edit Service `Modal` |
| **SettingsView** | Shop (Tab 2) | Configure shop profile, offline queue, and DB reset | `Shop` → `Staff & Settings` tab | `Save Configuration` | `Sync Now` / `Discard Queue`, `Reset Database to Seed State` | Shop Name, Currency Symbol, Default Commission Rate, Override Reason toggle, Network/Queue status | `Alert`, `Skeleton` | Reloads page on DB reset |
| **AuditTrailView** | Shop (Tab 3) | View immutable log of transaction creates, edits, overrides, voids | `Shop` → `Audit Trail` tab | Search by Transaction ID / filter by Action type | — | Action badge, Transaction ID, changedBy, timestamp, reason, Prior State vs New State JSON | `Alert`, `EmptyState`, `Skeleton` | — |
| **QuickUserSwitchModal** | Global Modal | Switch active staff account (with PIN fallback) | Sidebar user card; Tablet avatar button; WindowChrome user pill; Mobile profile menu | Tap user card to switch | Enter 4-digit PIN if default PIN fails | Staff list with Name, Role badge (`Owner`/`Barber`), hardcoded PIN hint, Active indicator | `Modal` | Closes modal & updates active role/views |

*Note: `client/src/components/common/ReceiptModal.tsx` exists in the codebase but is currently unused (not imported anywhere).*

---

## 6. Core User Flows

1. **Initial App Entry & Account Switching**:
   - App loads → `AuthContext.tsx` checks `localStorage` for `barbers_club_token` → if absent, auto-logs in as first `admin` → lands on `Sell`.
   - **Switch Staff**: User taps user card/pill/menu → `QuickUserSwitchModal` opens → user taps target staff → tries hardcoded default PIN (`0000`/`1111`/`2222`/`3333`) → if accepted, switches context & closes modal; if current area is restricted for `barber`, `App.tsx` redirects to `Sell`.
   - *Gap*: No explicit Login screen or Logout UI trigger exists.

2. **Record a Sale (POS)**:
   - `Sell` → (Admin optionally selects Serving Barber) → tap service card(s) to add to ticket → adjust quantities or remove → choose `Cash` or `Transfer` → (Admin optionally opens Custom Price Override & enters amount + mandatory reason) → tap `Record sale`.
   - *Mobile/Tablet Portrait*: Tapping service(s) reveals floating `Review · N items` bar → tap to open `Sheet` → select payment & tap `Record sale`.
   - *Result*: Ticket clears optimistically, focus returns to first service tile, toast appears (`Sale recorded · ₦...`) with 8-second `Undo` button (voids online sale or removes from offline queue).

3. **Offline Sale & Sync**:
   - Connection drops (`!isOnline`) or `api.recordSale` fails → sale is saved to `localStorage` queue → global warning `Alert` banner appears (`Offline mode` / `Pending sync`) → user taps `Sync now` (in banner, desktop sidebar, or `Shop > Settings`) or browser `online` event triggers `syncQueue()`.

4. **Inspect, Correct, or Void a Sale**:
   - `Sales` → search/filter → tap `Eye` (Inspect) to open `Dialog` with items and audit trail; or tap `Ban` (Void) → select preset/custom reason → submit → toast with `Undo` (calls `unvoidSale`).
   - *Admin Correction (Desktop/Tablet only)*: Tap `Edit2` → modify payment method, barber, or total amount + mandatory reason → `Save correction`.
   - *Gap*: `Edit2` (Correct sale) is not rendered on mobile cards in `SalesHistoryView`.

5. **Expense & Staff Management (Admin)**:
   - `Money > Expenses` → `Record Expense` → fill title, category, amount, date, note → save.
   - `Money > Staff Earnings` → `Add Staff` or `Edit Profile` → set name, 4-digit PIN, phone, role, commission rate → save.

---

## 7. Component & Design-System Structure

- **Design Tokens**: Three-tier CSS custom properties in `client/src/styles/tokens.css` mapped to Tailwind v4 `@theme inline` in `client/src/index.css` (Light & Dark themes via `[data-theme="light"|"dark"]`).
  - **Typography**: `Plus Jakarta Sans` (sans) and `JetBrains Mono` (mono), with utility classes `.bc-display`, `.bc-title-lg`, `.bc-title-md`, `.bc-metric` (tabular-nums), `.bc-body`, `.bc-body-sm`, `.bc-caption`.
- **Shared UI Primitives (`client/src/components/ui/`)**:
  - `Button` (variants: `primary`, `secondary`, `ghost`, `danger`, `danger-confirm`; sizes: `default` 44px, `pos` 56px, `icon` 44×44px)
  - `Input`, `Textarea`, `MoneyInput`
  - `Select`, `SegmentedControl`
  - `StatusChip` (`success`, `danger`, `info`, `warning`)
  - `Alert` (used for offline banner and load errors)
  - `ToastProvider` / `useToast` (supports action buttons like `Undo`)
  - `Dialog` (and `Modal` wrapper in `common/Modal.tsx`)
  - `Sheet` (bottom/full-height mobile drawer)
  - `EmptyState`, `Skeleton` (`card`, `tile`, `row`)
- **Shared Domain Components (`client/src/components/common/`)**:
  - `Naira` (currency formatter), `DateRangeSelector`, `RevenueTrendChart` & `PaymentBreakdownMeter`, `Navigation`, `WindowChrome`, `DeviceSimulator`, `QuickUserSwitchModal`.
- **Inconsistency Observed**: Newer views (`NewSaleView`, `SalesHistoryView`, `BarberDashboard`) use the `ui/` primitives (`Button`, `Input`, `Select`, `Dialog`, `StatusChip`), while older views (`ExpensesView`, `ReportsView`, `BarberPerformanceView`, `ServicesManagementView`, `SettingsView`, `AuditTrailView`) still use raw `<button>`, `<input>`, `<select>`, and `window.confirm` / `window.alert` alongside `ui/` `Alert`/`Skeleton`/`EmptyState`.

---

## 8. Data & Content Relationships

Observed from `client/src/types/index.ts` and `client/src/services/api.ts`:

- **User (`admin` | `barber`)** → has `id`, `name`, `pin`, `role`, `status` (`active`/`inactive`), `commissionType` (`percentage`/`fixed`), `commissionRate`.
  - Assigned to **Transactions** (`employeeId`, `employeeName`, `createdById`, `createdBy`).
  - **(Inferred)** A `User` with `status: 'inactive'` is excluded from the POS Serving Barber selector but retained in historical reports and staff tables.
- **Service** → has `id`, `name`, `price`, `category`, `status` (`active`/`inactive`).
  - Referenced by **LineItem** inside **Transaction** (`serviceId`, `serviceName`, `unitPrice`, `quantity`, `total`).
  - Price changes only affect future sales; historical `LineItem`s store `unitPrice` at the time of sale.
- **Transaction** → has `id` (e.g. `BC-000210`), `items: LineItem[]`, `totalAmount`, `paymentMethod` (`cash`/`transfer`), `status` (`completed`/`voided`), `overrideReason`, `voidReason`, `idempotencyKey`.
  - Linked to **AuditLog** (`transactionId`, `action`: `create` | `edit` | `void` | `override`, `previousValue`, `newValue`, `changedBy`, `reason`, `timestamp`).
- **Expense** → has `id`, `title`, `category`, `amount`, `date`, `note`, `createdBy`.
  - Combined with `Transaction` revenue in `DashboardData` and `ReportsView` to compute `operatingProfit` and `profitMargin`.
- **Settings** → singleton shop configuration (`shopName`, `currency`, `defaultCommissionRate`, `enableCommissionTracking`, `requireOverrideReason`, `allowBarberVoidRecentMinutes`).

---

## 9. Responsive Architecture

Managed via `client/src/components/common/DeviceSimulator.tsx` breakpoints (`<640px` mobile/compact, `640–1023px` tablet/medium, `>=1024px` desktop/expanded, `>=1440px` wide):

- **Chrome & Navigation**:
  - Desktop (`>=1024px`): `WindowChrome` top bar + 240px left sidebar.
  - Tablet (`640–1023px`): `WindowChrome` top bar + 80px icon+label rail.
  - Mobile (`<640px`): `WindowChrome` hidden; sticky mobile header (title, status pill, theme toggle, profile menu) + fixed bottom tab bar (`inPhoneBar` items only; `Shop` moves into profile dropdown).
- **POS (`NewSaleView`)**:
  - Desktop & Tablet Landscape: 2-column split (fluid service grid + sticky 380px/340px right ticket panel).
  - Mobile & Tablet Portrait: Single-column service grid (2 cols on mobile, 3 cols on tablet) + floating bottom `Review` bar + `Sheet` drawer for checkout.
  - *Note*: The mobile `Sheet` checkout omits the Admin Custom Price Override UI that exists in the desktop/tablet side ticket.
- **Data Tables (`SalesHistoryView`, `ExpensesView`, `ServicesManagementView`)**:
  - Desktop/Tablet: HTML `<table>` with horizontal scroll.
  - Mobile: Stacked card lists (`<article>` / `<div>` cards).
  - *Inconsistency*: `OwnerDashboard` tables, `ReportsView` tables, and `BarberPerformanceView`'s `All Staff Accounts` table do **not** switch to cards on mobile—they rely on `overflow-x-auto` horizontal scrolling.

---

## 10. Current Architectural Problems

### Observed Problems
1. **Misnamed & Misplaced Staff Management**: In `ShopView.tsx`, the second tab is titled `"Staff & Settings"` but renders `SettingsView` (which has no staff controls). Actual staff CRUD (`Add Staff`, `Edit Profile`, `Activate/Deactivate`) is inside `Money > Staff Earnings` (`BarberPerformanceView.tsx`).
2. **Duplicate Transaction Inspection Modals**: `Today` dashboards open `App.tsx`'s `<Modal>` (no audit trail), while `Sales` opens `SalesHistoryView`'s `<Dialog>` (includes audit trail), ignoring the `onInspectTransaction` prop passed to it.
3. **Mobile Feature Parity Gaps**:
   - `SalesHistoryView` omits the `Correct sale` (`Edit2`) action on mobile cards.
   - `NewSaleView` omits the `Custom Price Override` section inside the mobile/portrait-tablet `Sheet` ticket.
4. **Dead / Unused Code & Controls**:
   - `ReceiptModal.tsx` is unused.
   - `ExpensesView` has `startDate`/`endDate` state and API wiring, but no date filter inputs in the UI.
   - `BarberPerformanceView` declares `rangePreset`/`startDate`/`endDate` and imports `DateRangeSelector`, but never renders it or passes dates to `api.getEmployees()`.
5. **Inconsistent Component & Feedback Patterns**: Older admin views use raw HTML buttons/inputs and `window.confirm`/`window.alert` (e.g., `ExpensesView` delete, `SettingsView` reset, `ServicesManagementView` toggle), whereas `NewSaleView` and `SalesHistoryView` use `ui/` components and `useToast`.
6. **Hardcoded Demo Security**: `QuickUserSwitchModal` hardcodes and displays user PINs (`0000`–`3333`) in the UI, and `AuthContext` auto-logs in as Admin with no login screen or logout button.
7. **No URL Routing**: All views and tabs live in component state; refreshing the browser always resets to `Sell` and prevents deep-linking.

### Assumptions / Recommendations (Separate from Observed Facts)
- *(Recommendation)* Moving staff account CRUD into `Shop > Staff & Settings` (or renaming the tab to `Settings`) and aligning mobile action parity in `Sales` and `Sell` would resolve the primary IA and responsive gaps.

---

## 11. Current Product Architecture Diagram

```text
Barber's Club
├── Shell & Global Overlays
│   ├── WindowChrome (Desktop/Tablet: Viewport Simulator, 3-Sec Demo, Status, Theme, User Pill)
│   ├── Navigation (Desktop Sidebar / Tablet Rail / Mobile Header + Bottom Bar)
│   ├── QuickUserSwitchModal (Role & PIN switcher)
│   ├── Offline / Pending Sync Alert
│   ├── Keyboard Shortcuts Dialog (?)
│   └── Transaction Inspection Modal (from Today)
│
├── Sell (POS — Barber & Admin)
│   ├── Serving Barber Selector
│   ├── Service Search & Category Tabs
│   ├── Pinned Favourites (max 8, localStorage)
│   ├── Service Catalog Grid
│   └── Ticket (Side Panel on Wide / Bottom Sheet on Compact)
│       ├── Line Items & Quantities
│       ├── Payment Method (Cash / Transfer)
│       ├── Admin Price Override (Side Panel only)
│       └── Record Sale → Optimistic Reset + Undo Toast
│
├── Today (Role-Branched)
│   ├── OwnerDashboard (Admin: DateRangeSelector, 6 KPIs, Charts, Profit, Leaderboards, Recent Sales)
│   └── BarberDashboard (Barber: 4 Personal KPIs, Recent Personal Sales)
│
├── Sales (Ledger — Barber & Admin)
│   ├── Search, Filters (Desktop Bar / Mobile Sheet), Density, CSV Export (Admin)
│   ├── Paginated Ledger (Table on Wide / Cards on Mobile)
│   └── Sale Details & Audit Dialog | Correct Sale Dialog (Admin, Wide only) | Void Sale Dialog
│
├── Money (Admin Only — Tabbed)
│   ├── Expenses (Summary, Category Pills, Table/Cards, Add/Edit Modal, CSV Export)
│   ├── Reconciliation & Reports (Date Filter, CSV Export, 6 Sub-Reports)
│   └── Staff Earnings (Commission Simulator, Barber Cards, All Staff Table, Add/Edit Staff Modal)
│
└── Shop (Admin Only — Tabbed; Mobile via Profile Menu)
    ├── Services & Pricing (Catalog Table/Cards, Add/Edit Service Modal, Status Toggle)
    ├── Staff & Settings (Shop Profile Form, Offline Queue Controls, DB Reset)
    └── Audit Trail (Tx ID & Action Filters, Chronological Diff Timeline)
```

---

## 12. Key Questions & Unknowns Requiring Investigation

1. **Authentication Intent**: Is the auto-login + visible PINs in `QuickUserSwitchModal` intended strictly for demo/kiosk convenience, or is a real PIN-pad lock screen required before production use?
2. **Receipt Flow**: Was `ReceiptModal.tsx` intentionally replaced by the optimistic `Undo` toast for speed, or should a printable/shareable receipt still be accessible after recording a sale?
3. **Barber Void Window**: `Settings` defines `allowBarberVoidRecentMinutes` in `client/src/types/index.ts`, but `SettingsView` does not expose a control for it and `SalesHistoryView` allows barbers to void any of their own transactions without checking elapsed minutes on the client. Is this enforced on the backend, or is the UI control missing?
4. **Date Filtering in Money Sub-Views**: Should `ExpensesView` and `BarberPerformanceView` have active `DateRangeSelector` controls wired up (given the partial state/imports already present)?
5. **Production vs. Prototype Chrome**: Should `WindowChrome` (macOS traffic lights, `DeviceSimulator`, and `▶ 3-Sec Demo`) remain in production builds or be gated behind a dev/demo flag?
