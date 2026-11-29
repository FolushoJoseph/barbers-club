import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial seed data generator
function generateSeedData() {
  const users = [
    {
      id: 'usr-owner-01',
      name: 'Emmanuel (Owner)',
      email: 'owner@barbersclub.com',
      pin: '0000',
      role: 'admin',
      status: 'active',
      phone: '+234 803 123 4567',
      commissionType: 'percentage',
      commissionRate: 0,
      createdAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'usr-barber-01',
      name: 'Anthony',
      email: 'anthony@barbersclub.com',
      pin: '1111',
      role: 'barber',
      status: 'active',
      phone: '+234 802 987 6543',
      commissionType: 'percentage',
      commissionRate: 40,
      createdAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'usr-barber-02',
      name: 'Samuel',
      email: 'samuel@barbersclub.com',
      pin: '2222',
      role: 'barber',
      status: 'active',
      phone: '+234 805 234 5678',
      commissionType: 'percentage',
      commissionRate: 40,
      createdAt: '2026-10-01T08:00:00.000Z'
    },
    {
      id: 'usr-barber-03',
      name: 'Chidi',
      email: 'chidi@barbersclub.com',
      pin: '3333',
      role: 'barber',
      status: 'active',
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
    allowBarberVoidRecentMinutes: 0 // Admin only by default per prompt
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
    this.data = null;
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
      } else {
        this.data = generateSeedData();
        this.save();
      }
    } catch (err) {
      console.error('Error reading database file, recreating seed data:', err);
      this.data = generateSeedData();
      this.save();
    }
  }

  save() {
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
}

export const db = new Database();
