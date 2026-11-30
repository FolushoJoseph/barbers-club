import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import pg from 'pg';
import { hashPin } from './utils/security.js';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BUNDLED_DATA_DIR = path.join(__dirname, 'data');
const BUNDLED_DB_FILE = path.join(BUNDLED_DATA_DIR, 'store.json');
const IS_VERCEL = Boolean(process.env.VERCEL);
const PG_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const DATA_DIR = IS_VERCEL ? '/tmp/barbers-club-data' : BUNDLED_DATA_DIR;
const DB_FILE = path.join(DATA_DIR, 'store.json');

if (!PG_URL) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (IS_VERCEL && !fs.existsSync(DB_FILE) && fs.existsSync(BUNDLED_DB_FILE)) {
    fs.copyFileSync(BUNDLED_DB_FILE, DB_FILE);
  }
}

export function getStarterServices(shopId = 'default') {
  const now = new Date().toISOString();
  const prefix = shopId === 'default' ? 'srv' : `srv-${shopId.slice(-6)}`;
  return [
    {
      id: `${prefix}-01`,
      shopId,
      name: 'Regular Haircut',
      price: 1000,
      category: 'cut',
      description: 'Standard precision haircut and neck cleanup',
      status: 'active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: `${prefix}-02`,
      shopId,
      name: 'Kids Cut',
      price: 500,
      category: 'cut',
      description: 'Gentle haircut for children under 12',
      status: 'active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: `${prefix}-03`,
      shopId,
      name: 'Shaving / Carving',
      price: 500,
      category: 'shave',
      description: 'Beard trim, lineup, razor carve, and aftershave',
      status: 'active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: `${prefix}-04`,
      shopId,
      name: 'Black Dye',
      price: 500,
      category: 'dye',
      description: 'Natural black organic beard or hair color restoration',
      status: 'active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: `${prefix}-05`,
      shopId,
      name: 'Color Dye',
      price: 1000,
      category: 'dye',
      description: 'Custom fashion hair coloring and tinting',
      status: 'active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: `${prefix}-06`,
      shopId,
      name: 'Home Service',
      price: 3000,
      category: 'vip',
      description: 'Mobile on-location grooming service',
      status: 'active',
      createdAt: now,
      updatedAt: now
    }
  ];
}

export function generateEmptyData() {
  return {
    shops: [],
    users: [],
    services: [],
    transactions: [],
    expenses: [],
    auditLogs: [],
    settings: {
      shopName: "Barber's Club",
      currency: '₦',
      defaultCommissionRate: 40,
      requireOverrideReason: true,
      allowBarberVoidRecentMinutes: 15,
      idleTimeoutMinutes: 5
    }
  };
}

export function slugifyShopCode(name, existingShops = []) {
  const base = String(name || 'shop')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24) || 'shop';
  const taken = new Set(existingShops.map(s => String(s.code || '').toLowerCase()));
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}

export function getShopById(database, shopId) {
  if (!database?.data?.shops) return database?.data?.settings || null;
  return database.data.shops.find(s => s.id === shopId) || database.data.settings || null;
}

// Initial seed data generator
function generateSeedData() {
  const defaultFavs = ['srv-01', 'srv-02', 'srv-03', 'srv-04', 'srv-05'];
  const users = [
    {
      id: 'usr-owner-01',
      name: 'Emmanuel (Owner)',
      username: 'emmanuel',
      email: 'owner@barbersclub.com',
      pinHash: hashPin('258014'),
      role: 'admin',
      status: 'active',
      mustChangePin: false,
      failedPinAttempts: 0,
      lockedAt: null,
      tokenVersion: 1,
      favoriteServiceIds: defaultFavs,
      lastPaymentMethod: 'cash',
      phone: '+234 803 123 4567',
      commissionType: 'percentage',
      commissionRate: 0,
      createdAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'usr-barber-01',
      name: 'Anthony',
      username: 'anthony',
      email: 'anthony@barbersclub.com',
      pinHash: hashPin('135792'),
      role: 'barber',
      status: 'active',
      mustChangePin: false,
      failedPinAttempts: 0,
      lockedAt: null,
      tokenVersion: 1,
      favoriteServiceIds: defaultFavs,
      lastPaymentMethod: 'cash',
      phone: '+234 802 987 6543',
      commissionType: 'percentage',
      commissionRate: 40,
      createdAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'usr-barber-02',
      name: 'Samuel',
      username: 'samuel',
      email: 'samuel@barbersclub.com',
      pinHash: hashPin('246813'),
      role: 'barber',
      status: 'active',
      mustChangePin: false,
      failedPinAttempts: 0,
      lockedAt: null,
      tokenVersion: 1,
      favoriteServiceIds: defaultFavs,
      lastPaymentMethod: 'cash',
      phone: '+234 805 234 5678',
      commissionType: 'percentage',
      commissionRate: 40,
      createdAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'usr-barber-03',
      name: 'Chidi',
      username: 'chidi',
      email: 'chidi@barbersclub.com',
      pinHash: hashPin('357924'),
      role: 'barber',
      status: 'active',
      mustChangePin: false,
      failedPinAttempts: 0,
      lockedAt: null,
      tokenVersion: 1,
      favoriteServiceIds: defaultFavs,
      lastPaymentMethod: 'cash',
      phone: '+234 807 345 6789',
      commissionType: 'percentage',
      commissionRate: 40,
      createdAt: '2026-10-05T08:00:00.000Z'
    }
  ];

  const services = [
    {
      id: 'srv-01',
      name: 'Regular Haircut',
      price: 1000,
      category: 'cut',
      description: 'Standard precision haircut and neck cleanup',
      status: 'active',
      createdAt: '2026-10-01T08:00:00.000Z',
      updatedAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'srv-02',
      name: 'Kids Cut',
      price: 500,
      category: 'cut',
      description: 'Gentle haircut for children under 12',
      status: 'active',
      createdAt: '2026-10-01T08:00:00.000Z',
      updatedAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'srv-03',
      name: 'Shaving / Carving',
      price: 500,
      category: 'shave',
      description: 'Beard trim, lineup, razor carve, and aftershave',
      status: 'active',
      createdAt: '2026-10-01T08:00:00.000Z',
      updatedAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'srv-04',
      name: 'Black Dye',
      price: 500,
      category: 'dye',
      description: 'Natural black organic beard or hair color restoration',
      status: 'active',
      createdAt: '2026-10-01T08:00:00.000Z',
      updatedAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'srv-05',
      name: 'Color Dye',
      price: 1000,
      category: 'dye',
      description: 'Custom fashion hair coloring and tinting',
      status: 'active',
      createdAt: '2026-10-01T08:00:00.000Z',
      updatedAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'srv-06',
      name: 'Home Service',
      price: 3000,
      category: 'vip',
      description: 'Mobile on-location grooming service',
      status: 'active',
      createdAt: '2026-10-01T08:00:00.000Z',
      updatedAt: '2026-10-01T08:00:00.000Z'
    }
  ];

  const expenses = [
    {
      id: 'exp-01',
      title: 'Electricity Token & Bill',
      category: 'Utilities',
      amount: 20000,
      date: '2026-11-02',
      note: 'Prepaid meter top-up for the month',
      createdBy: 'Emmanuel (Owner)',
      createdAt: '2026-11-02T10:30:00.000Z'
    },
    {
      id: 'exp-02',
      title: 'Hair products, Creams & Sprays',
      category: 'Supplies',
      amount: 15000,
      date: '2026-11-06',
      note: 'Bulk purchase: aftershave, spirit, hair cream & powder',
      createdBy: 'Emmanuel (Owner)',
      createdAt: '2026-11-06T14:15:00.000Z'
    },
    {
      id: 'exp-03',
      title: 'Shop maintenance & sanitization',
      category: 'Maintenance',
      amount: 10000,
      date: '2026-11-12',
      note: 'AC service, mirror cleaning supplies and sterilizer UV bulbs',
      createdBy: 'Emmanuel (Owner)',
      createdAt: '2026-11-12T11:00:00.000Z'
    },
    {
      id: 'exp-04',
      title: 'Generator Petrol & Oil Service',
      category: 'Fuel',
      amount: 18000,
      date: '2026-11-18',
      note: 'Fuel for backup generator during power outage',
      createdBy: 'Emmanuel (Owner)',
      createdAt: '2026-11-18T09:45:00.000Z'
    },
    {
      id: 'exp-05',
      title: 'October Electricity Bill',
      category: 'Utilities',
      amount: 22000,
      date: '2026-10-03',
      note: 'October power utility settlement',
      createdBy: 'Emmanuel (Owner)',
      createdAt: '2026-10-03T11:00:00.000Z'
    },
    {
      id: 'exp-06',
      title: 'October Supplies Restock',
      category: 'Supplies',
      amount: 17500,
      date: '2026-10-15',
      note: 'October blade cartridges and neck strips',
      createdBy: 'Emmanuel (Owner)',
      createdAt: '2026-10-15T15:00:00.000Z'
    }
  ];

  // Helper to construct realistic transactions across Oct & Nov 2026
  const transactions = [];
  const auditLogs = [];

  let txCounter = 200;

  // Function to create a transaction
  function createTx(params) {
    txCounter++;
    const id = `BC-${String(txCounter).padStart(6, '0')}`;
    const {
      date,
      time,
      barber,
      items,
      paymentMethod = 'cash',
      status = 'completed',
      createdBy = barber.name,
      lastModifiedBy = barber.name,
      overrideReason,
      voidReason
    } = params;

    const totalAmount = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    const tx = {
      id,
      items,
      totalAmount,
      employeeId: barber.id,
      employeeName: barber.name,
      paymentMethod, // 'cash' | 'transfer'
      status, // 'completed' | 'voided'
      date,
      time,
      createdAt: `${date}T${to24Hour(time)}:00.000Z`,
      createdBy,
      createdById: barber.id,
      lastModifiedAt: `${date}T${to24Hour(time)}:00.000Z`,
      lastModifiedBy,
      overrideReason: overrideReason || null,
      voidReason: voidReason || null,
      idempotencyKey: `seed-idemp-${id}`
    };

    transactions.push(tx);

    auditLogs.push({
      id: `aud-${id}-01`,
      transactionId: id,
      action: 'create',
      previousValue: null,
      newValue: { totalAmount, paymentMethod, status, barber: barber.name },
      changedBy: createdBy,
      changedById: barber.id,
      reason: 'Initial sale recorded',
      timestamp: tx.createdAt
    });

    if (status === 'voided') {
      auditLogs.push({
        id: `aud-${id}-02`,
        transactionId: id,
        action: 'void',
        previousValue: { status: 'completed' },
        newValue: { status: 'voided' },
        changedBy: 'Emmanuel (Owner)',
        changedById: 'usr-owner-01',
        reason: voidReason || 'Customer left before service started',
        timestamp: `${date}T18:00:00.000Z`
      });
    }

    return tx;
  }

  function to24Hour(timeStr) {
    const [time, modifier] = timeStr.split(' ');
    let [hours, minutes] = time.split(':');
    if (modifier === 'PM' && hours !== '12') {
      hours = parseInt(hours, 10) + 12;
    }
    if (modifier === 'AM' && hours === '12') {
      hours = '00';
    }
    return `${String(hours).padStart(2, '0')}:${minutes}`;
  }

  const anthony = users[1];
  const samuel = users[2];
  const chidi = users[3];

  // Current Date context: 22 Nov 2026
  // Generate realistic distribution:
  // Today (22 Nov 2026): 9 sales
  createTx({ date: '2026-11-22', time: '09:15 AM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash' });
  createTx({ date: '2026-11-22', time: '10:05 AM', barber: samuel, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'transfer' });
  createTx({ date: '2026-11-22', time: '10:45 AM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }, { serviceId: 'srv-03', serviceName: 'Shaving / Carving', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'cash' });
  createTx({ date: '2026-11-22', time: '11:30 AM', barber: chidi, items: [{ serviceId: 'srv-02', serviceName: 'Kids Cut', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'cash' });
  createTx({ date: '2026-11-22', time: '12:20 PM', barber: anthony, items: [{ serviceId: 'srv-05', serviceName: 'Color Dye', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'transfer' });
  createTx({ date: '2026-11-22', time: '01:10 PM', barber: samuel, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash' });
  createTx({ date: '2026-11-22', time: '02:00 PM', barber: chidi, items: [{ serviceId: 'srv-03', serviceName: 'Shaving / Carving', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'transfer' });
  createTx({ date: '2026-11-22', time: '03:15 PM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'transfer' });
  createTx({ date: '2026-11-22', time: '04:32 PM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash' });

  // Yesterday (21 Nov 2026): 10 sales
  createTx({ date: '2026-11-21', time: '09:30 AM', barber: samuel, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash' });
  createTx({ date: '2026-11-21', time: '10:15 AM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }, { serviceId: 'srv-03', serviceName: 'Shaving / Carving', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'transfer' });
  createTx({ date: '2026-11-21', time: '11:00 AM', barber: chidi, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash' });
  createTx({ date: '2026-11-21', time: '11:45 AM', barber: anthony, items: [{ serviceId: 'srv-04', serviceName: 'Black Dye', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'cash' });
  createTx({ date: '2026-11-21', time: '12:30 PM', barber: samuel, items: [{ serviceId: 'srv-02', serviceName: 'Kids Cut', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'cash' });
  createTx({ date: '2026-11-21', time: '02:00 PM', barber: anthony, items: [{ serviceId: 'srv-06', serviceName: 'Home Service', unitPrice: 3000, quantity: 1, total: 3000 }], paymentMethod: 'transfer' });
  createTx({ date: '2026-11-21', time: '03:40 PM', barber: chidi, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'transfer' });
  createTx({ date: '2026-11-21', time: '04:15 PM', barber: samuel, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }, { serviceId: 'srv-03', serviceName: 'Shaving / Carving', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'cash' });
  createTx({ date: '2026-11-21', time: '05:30 PM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash' });
  // One voided sale example for audit
  createTx({ date: '2026-11-21', time: '06:10 PM', barber: samuel, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash', status: 'voided', voidReason: 'Customer entered wrong payment mode, re-recorded as transfer' });

  // Earlier in This Week (16 Nov - 20 Nov 2026):
  const weekdays = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'];
  weekdays.forEach((day, idx) => {
    createTx({ date: day, time: '10:00 AM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: idx % 2 === 0 ? 'cash' : 'transfer' });
    createTx({ date: day, time: '11:30 AM', barber: samuel, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash' });
    createTx({ date: day, time: '01:00 PM', barber: chidi, items: [{ serviceId: 'srv-02', serviceName: 'Kids Cut', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'transfer' });
    createTx({ date: day, time: '02:45 PM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }, { serviceId: 'srv-03', serviceName: 'Shaving / Carving', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'cash' });
    createTx({ date: day, time: '04:15 PM', barber: samuel, items: [{ serviceId: 'srv-03', serviceName: 'Shaving / Carving', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'transfer' });
    createTx({ date: day, time: '05:40 PM', barber: anthony, items: [{ serviceId: 'srv-04', serviceName: 'Black Dye', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'cash' });
  });

  // Earlier This Month (01 Nov - 15 Nov 2026):
  for (let d = 1; d <= 15; d++) {
    const dayStr = `2026-11-${String(d).padStart(2, '0')}`;
    createTx({ date: dayStr, time: '10:15 AM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash' });
    createTx({ date: dayStr, time: '11:45 AM', barber: samuel, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'transfer' });
    if (d % 2 === 0) {
      createTx({ date: dayStr, time: '02:30 PM', barber: chidi, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }, { serviceId: 'srv-03', serviceName: 'Shaving / Carving', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'cash' });
      createTx({ date: dayStr, time: '04:00 PM', barber: anthony, items: [{ serviceId: 'srv-05', serviceName: 'Color Dye', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'transfer' });
    }
    if (d % 4 === 0) {
      createTx({ date: dayStr, time: '05:30 PM', barber: anthony, items: [{ serviceId: 'srv-06', serviceName: 'Home Service', unitPrice: 3000, quantity: 1, total: 3000 }], paymentMethod: 'transfer' });
    }
  }

  // Last Month (October 2026): generate ~75 sales for comparison
  for (let d = 1; d <= 31; d += 2) {
    const dayStr = `2026-10-${String(d).padStart(2, '0')}`;
    createTx({ date: dayStr, time: '10:00 AM', barber: anthony, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'cash' });
    createTx({ date: dayStr, time: '01:30 PM', barber: samuel, items: [{ serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1, total: 1000 }], paymentMethod: 'transfer' });
    if (d % 4 === 1) {
      createTx({ date: dayStr, time: '03:45 PM', barber: chidi, items: [{ serviceId: 'srv-03', serviceName: 'Shaving / Carving', unitPrice: 500, quantity: 1, total: 500 }], paymentMethod: 'cash' });
    }
    if (d % 6 === 1) {
      createTx({ date: dayStr, time: '05:00 PM', barber: anthony, items: [{ serviceId: 'srv-06', serviceName: 'Home Service', unitPrice: 3000, quantity: 1, total: 3000 }], paymentMethod: 'transfer' });
    }
  }

  const settings = {
    shopName: "Barber's Club",
    currency: "₦",
    defaultCommissionRate: 40,
    enableCommissionTracking: true,
    requireOverrideReason: true,
    allowBarberVoidRecentMinutes: 15,
    idleTimeoutMinutes: 5
  };

  return {
    users,
    services,
    expenses,
    transactions,
    auditLogs,
    settings
  };
}

class Database {
  constructor() {
    this.data = generateEmptyData();
    this._pool = PG_URL
      ? new Pool({
          connectionString: PG_URL,
          ssl: PG_URL.includes('localhost') || PG_URL.includes('127.0.0.1')
            ? false
            : { rejectUnauthorized: false }
        })
      : null;
    this._pgTableReady = false;
    this._pendingSave = Promise.resolve();
    if (!this._pool) {
      this.load();
    }
  }

  async _ensurePgTable() {
    if (!this._pool || this._pgTableReady) return;
    await this._pool.query(`
      CREATE TABLE IF NOT EXISTS app_state (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    this._pgTableReady = true;
  }

  async ensureFresh() {
    if (!this._pool) return;
    await this._pendingSave;
    await this._ensurePgTable();
    const { rows } = await this._pool.query(
      'SELECT data FROM app_state WHERE id = $1',
      ['default']
    );
    if (rows.length > 0 && rows[0].data) {
      this.data = rows[0].data;
      this.migrate();
    } else {
      this.data = generateEmptyData();
      await this._pool.query(
        'INSERT INTO app_state (id, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (id) DO NOTHING',
        ['default', JSON.stringify(this.data)]
      );
    }
  }

  async flush() {
    if (!this._pool) return;
    await this._pendingSave;
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        this.migrate();
      } else {
        this.data = generateEmptyData();
        this.save();
      }
    } catch (err) {
      console.error('Error reading database file, initializing fresh empty store:', err);
      this.data = generateEmptyData();
      this.save();
    }
  }

  migrate() {
    let changed = false;
    if (!Array.isArray(this.data.shops)) {
      this.data.shops = [];
      changed = true;
    }

    // Backfill default shop if legacy single-shop records exist without shopId
    if (
      this.data.shops.length === 0 &&
      ((this.data.users && this.data.users.length > 0) ||
        (this.data.services && this.data.services.length > 0))
    ) {
      const legacySettings = this.data.settings || {};
      const defaultShop = {
        id: 'shop-default',
        code: slugifyShopCode(legacySettings.shopName || 'barbers-club', []),
        name: legacySettings.shopName || "Barber's Club",
        currency: legacySettings.currency || '₦',
        defaultCommissionRate: legacySettings.defaultCommissionRate ?? 40,
        requireOverrideReason: legacySettings.requireOverrideReason ?? true,
        allowBarberVoidRecentMinutes: legacySettings.allowBarberVoidRecentMinutes ?? 15,
        idleTimeoutMinutes: legacySettings.idleTimeoutMinutes ?? 5,
        createdAt: new Date().toISOString()
      };
      this.data.shops.push(defaultShop);
      for (const col of ['users', 'services', 'transactions', 'expenses', 'auditLogs']) {
        if (Array.isArray(this.data[col])) {
          for (const item of this.data[col]) {
            if (!item.shopId) item.shopId = defaultShop.id;
          }
        }
      }
      changed = true;
    }

    const legacyPins = {
      'usr-owner-01': '258014',
      'usr-barber-01': '135792',
      'usr-barber-02': '246813',
      'usr-barber-03': '357924'
    };
    const legacyUsernames = {
      'usr-owner-01': 'emmanuel',
      'usr-barber-01': 'anthony',
      'usr-barber-02': 'samuel',
      'usr-barber-03': 'chidi'
    };

    if (Array.isArray(this.data.users)) {
      for (const u of this.data.users) {
        if (u.pin !== undefined) {
          const nextPin = legacyPins[u.id] || (String(u.pin).length === 6 ? String(u.pin) : '482913');
          if (!u.pinHash) u.pinHash = hashPin(nextPin);
          delete u.pin;
          changed = true;
        }
        if (!u.pinHash) {
          u.pinHash = hashPin(legacyPins[u.id] || '482913');
          changed = true;
        }
        if (!u.username) {
          u.username = legacyUsernames[u.id] || u.name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
          changed = true;
        }
        if (u.tokenVersion === undefined) {
          u.tokenVersion = 1;
          changed = true;
        }
        if (u.failedPinAttempts === undefined) {
          u.failedPinAttempts = 0;
          changed = true;
        }
        if (u.mustChangePin === undefined) {
          u.mustChangePin = false;
          changed = true;
        }
        if (!Array.isArray(u.favoriteServiceIds)) {
          u.favoriteServiceIds = ['srv-01', 'srv-02', 'srv-03', 'srv-04', 'srv-05'];
          changed = true;
        }
        if (!u.lastPaymentMethod) {
          u.lastPaymentMethod = 'cash';
          changed = true;
        }
      }
    }

    if (this.data.settings) {
      if (this.data.settings.idleTimeoutMinutes === undefined) {
        this.data.settings.idleTimeoutMinutes = 5;
        changed = true;
      }
      if (this.data.settings.allowBarberVoidRecentMinutes === 0) {
        this.data.settings.allowBarberVoidRecentMinutes = 15;
        changed = true;
      }
    }

    if (changed) {
      this.save();
    }
  }

  save() {
    if (this._pool) {
      const payload = JSON.stringify(this.data);
      this._pendingSave = this._pendingSave
        .then(async () => {
          await this._ensurePgTable();
          await this._pool.query(
            `INSERT INTO app_state (id, data, updated_at)
             VALUES ($1, $2::jsonb, NOW())
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
            ['default', payload]
          );
        })
        .catch((err) => {
          console.error('Error saving database to Postgres:', err);
        });
      return;
    }
    try {
      const tempPath = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error('Error saving database:', err);
    }
  }

  resetToSeed() {
    this.data = generateSeedData();
    this.save();
    return this.data;
  }

  resetToEmpty() {
    this.data = generateEmptyData();
    this.save();
    return this.data;
  }
}

export const db = new Database();
