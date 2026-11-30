import {
  User,
  Service,
  Transaction,
  Expense,
  DashboardData,
  Settings,
  AuditLog,
  DateRangePreset
} from '../types';

const API_BASE = '/api';

class ApiService {
  private getToken(): string | null {
    return localStorage.getItem('barbers_club_token');
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string> || {})
    };

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errorMsg = data.error || data.message || `Request failed with status ${res.status}`;
      throw new Error(errorMsg);
    }

    return data as T;
  }

  // Auth
  async getSetupStatus(): Promise<{ hasShops: boolean; shopCount: number; needsSetup: boolean }> {
    return this.request<{ hasShops: boolean; shopCount: number; needsSetup: boolean }>('/auth/setup-status');
  }

  async setupShop(payload: {
    shopName: string;
    shopCode?: string;
    ownerName: string;
    username: string;
    pin: string;
    confirmPin: string;
    currency?: string;
    includeStarterServices?: boolean;
  }): Promise<{
    token: string;
    user: User;
    offlineVerifier?: { salt: string; hash: string };
    shop?: { id: string; code: string; name: string; currency: string };
    settings: Settings;
  }> {
    return this.request('/auth/setup-shop', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async login(payload: { pin: string; userId?: string; username?: string; shopCode?: string }): Promise<{
    token: string;
    user: User;
    mustChangePin?: boolean;
    offlineVerifier?: { salt: string; hash: string };
    shop?: { id: string; code: string; name: string; currency: string };
  }> {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async switchUserAsAdmin(userId: string): Promise<{
    token: string;
    user: User;
    mustChangePin?: boolean;
    shop?: { id: string; code: string; name: string; currency: string };
  }> {
    return this.request('/auth/switch-user', {
      method: 'POST',
      body: JSON.stringify({ userId })
    });
  }

  async setupPin(newPin: string, confirmPin: string): Promise<{
    token: string;
    user: User;
    offlineVerifier?: { salt: string; hash: string };
    message: string;
  }> {
    return this.request('/auth/setup-pin', {
      method: 'POST',
      body: JSON.stringify({ newPin, confirmPin })
    });
  }

  async changePin(newPin: string, confirmPin: string, currentPin?: string): Promise<{
    token: string;
    user: User;
    offlineVerifier?: { salt: string; hash: string };
    message: string;
  }> {
    return this.request('/auth/change-pin', {
      method: 'POST',
      body: JSON.stringify({ currentPin, newPin, confirmPin })
    });
  }

  async updatePreferences(payload: {
    favoriteServiceIds?: string[];
    lastPaymentMethod?: 'cash' | 'transfer';
  }): Promise<{ user: User }> {
    return this.request('/auth/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  async getMe(): Promise<{ user: User; shop?: { id: string; code: string; name: string; currency: string } }> {
    return this.request<{ user: User; shop?: { id: string; code: string; name: string; currency: string } }>('/auth/me');
  }

  async getUsers(shopCode?: string): Promise<{
    users: User[];
    requiresShopCode?: boolean;
    shopNotFound?: boolean;
    shop?: { id: string; code: string; name: string };
  }> {
    const qs = shopCode ? `?shopCode=${encodeURIComponent(shopCode)}` : '';
    return this.request(`/auth/users${qs}`);
  }

  // Sales
  async getSales(params: {
    startDate?: string;
    endDate?: string;
    barberId?: string;
    serviceId?: string;
    paymentMethod?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ sales: Transaction[]; pagination: { total: number; page: number; limit: number; totalPages: number } }> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, String(val));
      }
    });
    return this.request(`/sales?${query.toString()}`);
  }

  async getSaleById(id: string): Promise<{ sale: Transaction; auditTrail: AuditLog[] }> {
    return this.request(`/sales/${id}`);
  }

  async recordSale(payload: {
    items: Array<{ serviceId: string; serviceName?: string; unitPrice?: number; quantity: number }>;
    paymentMethod: 'cash' | 'transfer';
    barberId?: string;
    overrideReason?: string;
    idempotencyKey?: string;
    customAmount?: number;
  }): Promise<{ sale: Transaction; message: string; isDuplicate?: boolean }> {
    return this.request('/sales', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async editSale(id: string, payload: {
    items?: any[];
    paymentMethod?: string;
    barberId?: string;
    reason: string;
    totalAmount?: number;
  }): Promise<{ sale: Transaction; message: string }> {
    return this.request(`/sales/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  async voidSale(id: string, reason: string): Promise<{ sale: Transaction; message: string }> {
    return this.request(`/sales/${id}/void`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  }

  async unvoidSale(id: string): Promise<{ sale: Transaction; message: string }> {
    return this.request(`/sales/${id}/unvoid`, {
      method: 'POST'
    });
  }

  // Services
  async getServices(activeOnly = false): Promise<{ services: Service[] }> {
    return this.request(`/services?activeOnly=${activeOnly}`);
  }

  async addService(payload: { name: string; price: number; category: string; description?: string }): Promise<{ service: Service; message: string }> {
    return this.request('/services', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async updateService(id: string, payload: Partial<Service>): Promise<{ service: Service; message: string }> {
    return this.request(`/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  async toggleServiceStatus(id: string, status: 'active' | 'inactive'): Promise<{ service: Service; message: string }> {
    return this.request(`/services/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  // Employees
  async getEmployees(params?: { startDate?: string; endDate?: string }): Promise<{ employees: User[] }> {
    const query = new URLSearchParams();
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    const qs = query.toString();
    return this.request(`/employees${qs ? `?${qs}` : ''}`);
  }

  async checkUsername(username: string, excludeId?: string): Promise<{ available: boolean; error?: string; suggestion?: string }> {
    const query = new URLSearchParams({ username });
    if (excludeId) query.append('excludeId', excludeId);
    return this.request(`/employees/check-username?${query.toString()}`);
  }

  async addEmployee(payload: {
    name: string;
    username: string;
    email?: string;
    phone?: string;
    role: 'admin' | 'barber';
    commissionType?: string;
    commissionRate?: number;
  }): Promise<{ employee: User; temporaryPin: string; message: string }> {
    return this.request('/employees', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async updateEmployee(id: string, payload: Partial<User>): Promise<{ employee: User; message: string }> {
    return this.request(`/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  async resetEmployeePin(id: string): Promise<{ employee: User; temporaryPin: string; message: string }> {
    return this.request(`/employees/${id}/reset-pin`, {
      method: 'POST'
    });
  }

  async unlockEmployee(id: string): Promise<{ employee: User; message: string }> {
    return this.request(`/employees/${id}/unlock`, {
      method: 'POST'
    });
  }

  async toggleEmployeeStatus(id: string, status: 'active' | 'inactive'): Promise<{ employee: User; message: string }> {
    return this.request(`/employees/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  async deleteEmployee(id: string): Promise<{ message: string }> {
    return this.request(`/employees/${id}`, {
      method: 'DELETE'
    });
  }

  async getBarberPerformance(id: string, params?: { startDate?: string; endDate?: string }): Promise<any> {
    const query = new URLSearchParams();
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    return this.request(`/employees/${id}/performance?${query.toString()}`);
  }

  // Expenses
  async getExpenses(params?: { startDate?: string; endDate?: string; category?: string }): Promise<{ expenses: Expense[]; totalExpenses: number }> {
    const query = new URLSearchParams();
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    if (params?.category) query.append('category', params.category);
    return this.request(`/expenses?${query.toString()}`);
  }

  async addExpense(payload: { title: string; category: string; amount: number; date: string; note?: string }): Promise<{ expense: Expense; message: string }> {
    return this.request('/expenses', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async updateExpense(id: string, payload: Partial<Expense>): Promise<{ expense: Expense; message: string }> {
    return this.request(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  async deleteExpense(id: string): Promise<{ expense: Expense; message: string }> {
    return this.request(`/expenses/${id}`, {
      method: 'DELETE'
    });
  }

  // Dashboard
  async getDashboard(params?: { range?: DateRangePreset; customStart?: string; customEnd?: string }): Promise<DashboardData> {
    const query = new URLSearchParams();
    if (params?.range) query.append('range', params.range);
    if (params?.customStart) query.append('customStart', params.customStart);
    if (params?.customEnd) query.append('customEnd', params.customEnd);
    return this.request(`/dashboard?${query.toString()}`);
  }

  // Reports
  async getReports(params?: { startDate?: string; endDate?: string }): Promise<any> {
    const query = new URLSearchParams();
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    return this.request(`/reports?${query.toString()}`);
  }

  getExportUrl(type: 'sales' | 'barbers' | 'services' | 'expenses', params?: { startDate?: string; endDate?: string }): string {
    const query = new URLSearchParams({ type });
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    const token = this.getToken();
    if (token) query.append('token', token);
    return `${API_BASE}/reports/export?${query.toString()}`;
  }

  // Audit
  async getAuditLogs(params?: { transactionId?: string; action?: string; limit?: number }): Promise<{ auditLogs: AuditLog[]; totalCount: number }> {
    const query = new URLSearchParams();
    if (params?.transactionId) query.append('transactionId', params.transactionId);
    if (params?.action) query.append('action', params.action);
    if (params?.limit) query.append('limit', String(params.limit));
    return this.request(`/audit?${query.toString()}`);
  }

  // Settings
  async getSettings(): Promise<{ settings: Settings }> {
    return this.request('/settings');
  }

  async updateSettings(payload: Partial<Settings>): Promise<{ settings: Settings; message: string }> {
    return this.request('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }

  async resetData(): Promise<{ message: string }> {
    return this.request('/settings/reset', {
      method: 'POST'
    });
  }
}

export const api = new ApiService();
