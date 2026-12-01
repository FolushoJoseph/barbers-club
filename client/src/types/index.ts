export type UserRole = 'admin' | 'barber';
export type UserStatus = 'invited' | 'active' | 'locked' | 'inactive';
export type PaymentMethod = 'cash' | 'transfer';
export type TransactionStatus = 'completed' | 'voided';
export type CommissionType = 'percentage' | 'fixed';

export interface User {
  id: string;
  name: string;
  username: string;
  email?: string;
  role: UserRole;
  roleLabel?: string;
  status: UserStatus;
  phone?: string;
  commissionType?: CommissionType;
  commissionRate?: number;
  favoriteServiceIds?: string[];
  lastPaymentMethod?: PaymentMethod;
  mustChangePin?: boolean;
  failedPinAttempts?: number;
  lockedAt?: string | null;
  salesCount?: number;
  totalRevenue?: number;
  avgSale?: number;
  estimatedEarnings?: number;
  createdAt?: string;
}

export interface Service {
  id: string;
  name: string;
  price: number;
  category: 'cut' | 'shave' | 'dye' | 'vip' | 'product' | string;
  description?: string;
  status: 'active' | 'inactive';
  createdAt?: string;
  updatedAt?: string;
}

export interface LineItem {
  serviceId: string;
  serviceName: string;
  unitPrice: number;
  quantity: number;
  total: number;
}

export interface Transaction {
  id: string;
  items: LineItem[];
  totalAmount: number;
  employeeId: string;
  employeeName: string;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  date: string;
  time: string;
  createdAt: string;
  createdBy: string;
  createdById: string;
  lastModifiedAt: string;
  lastModifiedBy: string;
  overrideReason?: string | null;
  voidReason?: string | null;
  voidedAt?: string | null;
  voidedBy?: string | null;
  idempotencyKey?: string;
}

export interface AuditLog {
  id: string;
  transactionId: string;
  action:
    | 'create'
    | 'edit'
    | 'void'
    | 'override'
    | 'pin_reset'
    | 'login_lockout'
    | 'account_unlock'
    | 'role_change'
    | 'staff_deactivate'
    | 'staff_reactivate'
    | 'staff_create'
    | 'pin_setup'
    | string;
  previousValue: any;
  newValue: any;
  changedBy: string;
  changedById: string;
  reason: string;
  timestamp: string;
}

export interface Expense {
  id: string;
  title: string;
  category: 'Utilities' | 'Supplies' | 'Maintenance' | 'Fuel' | 'Rent' | 'Other' | string;
  amount: number;
  date: string;
  note?: string;
  createdBy: string;
  createdAt?: string;
}

export interface Settings {
  shopName: string;
  currency: string;
  defaultCommissionRate: number;
  enableCommissionTracking: boolean;
  requireOverrideReason: boolean;
  allowBarberVoidRecentMinutes: number;
  idleTimeoutMinutes?: number;
}

export type DateRangePreset =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'custom';

export interface DashboardData {
  role: 'admin' | 'barber';
  user?: User;
  period?: {
    preset: DateRangePreset;
    label: string;
    startDate: string;
    endDate: string;
    prevLabel?: string;
    prevStartDate?: string;
    prevEndDate?: string;
  };
  kpis?: {
    revenue: number;
    salesCount: number;
    customersCount: number;
    avgTransactionValue: number;
    comparison: {
      prevRevenue: number;
      prevSalesCount: number;
      prevAvgTransactionValue: number;
      revenueChangePct: number | null;
      salesChangePct: number | null;
    };
    topBarber: { name: string; revenue: number; salesCount: number } | null;
    topService: { name: string; salesCount: number; revenue: number } | null;
  };
  paymentBreakdown?: {
    cash: { amount: number; count: number; percentage: number };
    transfer: { amount: number; count: number; percentage: number };
  };
  barberPerformance?: Array<{
    id: string;
    name: string;
    salesCount: number;
    revenue: number;
    avgSale: number;
    revenueSharePct: number;
    commissionRate: number;
    commissionType: CommissionType;
    estimatedEarnings: number;
  }>;
  servicePerformance?: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    revenue: number;
    sharePct: number;
  }>;
  expensesSummary?: {
    totalExpenses: number;
    operatingProfit: number;
    profitMargin: number;
    itemsCount: number;
    expenses: Expense[];
  };
  salesTrends?: Array<{ date: string; revenue: number; salesCount: number }>;
  recentTransactions?: Transaction[];
  // For barber role:
  today?: {
    salesCount: number;
    revenue: number;
    avgSale: number;
  };
  periodSummary?: {
    salesCount: number;
    revenue: number;
    avgSale: number;
    estimatedEarnings: number;
  };
  recentSales?: Transaction[];
  serviceBreakdown?: Record<string, number>;
}
