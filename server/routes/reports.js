import express from 'express';
import { db } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Helper to escape CSV fields
function csvCell(val) {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

// Generate reports payload (Admin only)
router.get('/', authenticate, requireAdmin, (req, res) => {
  const { startDate, endDate } = req.query;

  let sales = db.data.transactions.filter(t => t.shopId === req.user.shopId && t.status === 'completed');
  let expenses = db.data.expenses.filter(e => e.shopId === req.user.shopId);

  if (startDate) {
    sales = sales.filter(t => t.date >= startDate);
    expenses = expenses.filter(e => e.date >= startDate);
  }
  if (endDate) {
    sales = sales.filter(t => t.date <= endDate);
    expenses = expenses.filter(e => e.date <= endDate);
  }

  // 1. Sales Report Summary
  const totalRevenue = sales.reduce((sum, t) => sum + t.totalAmount, 0);
  const totalTransactions = sales.length;
  const avgSale = totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0;

  // 2. Barber Report
  const shopUsers = db.data.users.filter(u => u.shopId === req.user.shopId);
  const barberMap = {};
  for (const u of shopUsers) {
    barberMap[u.id] = {
      id: u.id,
      name: u.name,
      salesCount: 0,
      revenue: 0,
      avgSale: 0,
      commissionRate: u.commissionRate || 40,
      commissionType: u.commissionType || 'percentage',
      estimatedEarnings: 0
    };
  }
  for (const t of sales) {
    if (!barberMap[t.employeeId]) {
      barberMap[t.employeeId] = {
        id: t.employeeId,
        name: t.employeeName,
        salesCount: 0,
        revenue: 0,
        avgSale: 0,
        commissionRate: 40,
        commissionType: 'percentage',
        estimatedEarnings: 0
      };
    }
    barberMap[t.employeeId].salesCount += 1;
    barberMap[t.employeeId].revenue += t.totalAmount;
  }
  const barberReport = Object.values(barberMap).map(b => {
    b.avgSale = b.salesCount > 0 ? Math.round(b.revenue / b.salesCount) : 0;
    if (b.commissionType === 'percentage') {
      b.estimatedEarnings = Math.round((b.revenue * b.commissionRate) / 100);
    } else {
      b.estimatedEarnings = b.salesCount * b.commissionRate;
    }
    return b;
  }).sort((a, b) => b.revenue - a.revenue);

  // 3. Service Report
  const shopServices = db.data.services.filter(s => s.shopId === req.user.shopId);
  const serviceMap = {};
  for (const s of shopServices) {
    serviceMap[s.id] = {
      id: s.id,
      name: s.name,
      category: s.category,
      unitPrice: s.price,
      quantitySold: 0,
      revenue: 0,
      sharePct: 0
    };
  }
  for (const t of sales) {
    for (const item of t.items) {
      if (!serviceMap[item.serviceId]) {
        serviceMap[item.serviceId] = {
          id: item.serviceId,
          name: item.serviceName,
          category: 'other',
          unitPrice: item.unitPrice,
          quantitySold: 0,
          revenue: 0,
          sharePct: 0
        };
      }
      serviceMap[item.serviceId].quantitySold += item.quantity;
      serviceMap[item.serviceId].revenue += item.total;
    }
  }
  const serviceReport = Object.values(serviceMap)
    .filter(s => s.quantitySold > 0 || shopServices.some(srv => srv.id === s.id && srv.status === 'active'))
    .map(s => {
      s.sharePct = totalRevenue > 0 ? Number(((s.revenue / totalRevenue) * 100).toFixed(1)) : 0;
      return s;
    })
    .sort((a, b) => b.quantitySold - a.quantitySold);

  // 4. Payment Report
  let cashAmt = 0;
  let cashCount = 0;
  let transferAmt = 0;
  let transferCount = 0;
  for (const t of sales) {
    if (t.paymentMethod === 'cash') {
      cashAmt += t.totalAmount;
      cashCount++;
    } else {
      transferAmt += t.totalAmount;
      transferCount++;
    }
  }
  const paymentReport = {
    cash: { amount: cashAmt, count: cashCount, pct: totalRevenue > 0 ? Number(((cashAmt / totalRevenue) * 100).toFixed(1)) : 0 },
    transfer: { amount: transferAmt, count: transferCount, pct: totalRevenue > 0 ? Number(((transferAmt / totalRevenue) * 100).toFixed(1)) : 0 },
    total: totalRevenue
  };

  // 5. Expense Report
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const expenseCategories = {};
  for (const e of expenses) {
    expenseCategories[e.category] = (expenseCategories[e.category] || 0) + e.amount;
  }

  // 6. Profit Report
  const estimatedProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? Number(((estimatedProfit / totalRevenue) * 100).toFixed(1)) : 0;

  res.json({
    dateRange: { startDate: startDate || 'All', endDate: endDate || 'All' },
    summary: {
      totalRevenue,
      totalTransactions,
      avgSale,
      totalExpenses,
      estimatedProfit,
      profitMargin
    },
    barberReport,
    serviceReport,
    paymentReport,
    expenseReport: {
      totalExpenses,
      byCategory: expenseCategories,
      items: expenses
    }
  });
});

// CSV Export
router.get('/export', authenticate, requireAdmin, (req, res) => {
  const { type = 'sales', startDate, endDate } = req.query;

  let sales = db.data.transactions.filter(t => t.shopId === req.user.shopId && t.status === 'completed');
  let expenses = db.data.expenses.filter(e => e.shopId === req.user.shopId);

  if (startDate) {
    sales = sales.filter(t => t.date >= startDate);
    expenses = expenses.filter(e => e.date >= startDate);
  }
  if (endDate) {
    sales = sales.filter(t => t.date <= endDate);
    expenses = expenses.filter(e => e.date <= endDate);
  }

  let csvContent = '';
  let filename = `barbers-club-${type}-${new Date().toISOString().split('T')[0]}.csv`;

  if (type === 'sales') {
    const headers = ['Transaction ID', 'Date', 'Time', 'Barber', 'Services', 'Amount (NGN)', 'Payment Method', 'Status', 'Recorded By'];
    const rows = sales.map(t => [
      csvCell(t.id),
      csvCell(t.date),
      csvCell(t.time),
      csvCell(t.employeeName),
      csvCell(t.items.map(i => `${i.serviceName} (x${i.quantity})`).join(' + ')),
      csvCell(t.totalAmount),
      csvCell(t.paymentMethod),
      csvCell(t.status),
      csvCell(t.createdBy)
    ].join(','));
    csvContent = [headers.map(csvCell).join(','), ...rows].join('\r\n');
  } else if (type === 'barbers') {
    const headers = ['Barber Name', 'Transactions Count', 'Revenue Generated (NGN)', 'Average Sale (NGN)', 'Commission Rate (%)', 'Estimated Earnings (NGN)'];
    const barberMap = {};
    for (const u of db.data.users.filter(u => u.shopId === req.user.shopId)) {
      barberMap[u.id] = { name: u.name, count: 0, rev: 0, rate: u.commissionRate || 40, type: u.commissionType || 'percentage' };
    }
    for (const t of sales) {
      if (barberMap[t.employeeId]) {
        barberMap[t.employeeId].count++;
        barberMap[t.employeeId].rev += t.totalAmount;
      }
    }
    const rows = Object.values(barberMap).map(b => {
      const avg = b.count > 0 ? Math.round(b.rev / b.count) : 0;
      const earnings = b.type === 'percentage' ? Math.round((b.rev * b.rate) / 100) : b.count * b.rate;
      return [csvCell(b.name), csvCell(b.count), csvCell(b.rev), csvCell(avg), csvCell(b.rate), csvCell(earnings)].join(',');
    });
    csvContent = [headers.map(csvCell).join(','), ...rows].join('\r\n');
  } else if (type === 'services') {
    const headers = ['Service Name', 'Standard Price (NGN)', 'Quantity Sold', 'Total Revenue (NGN)'];
    const srvMap = {};
    for (const s of db.data.services.filter(s => s.shopId === req.user.shopId)) {
      srvMap[s.id] = { name: s.name, price: s.price, qty: 0, rev: 0 };
    }
    for (const t of sales) {
      for (const item of t.items) {
        if (!srvMap[item.serviceId]) {
          srvMap[item.serviceId] = { name: item.serviceName, price: item.unitPrice, qty: 0, rev: 0 };
        }
        srvMap[item.serviceId].qty += item.quantity;
        srvMap[item.serviceId].rev += item.total;
      }
    }
    const rows = Object.values(srvMap).map(s => [csvCell(s.name), csvCell(s.price), csvCell(s.qty), csvCell(s.rev)].join(','));
    csvContent = [headers.map(csvCell).join(','), ...rows].join('\r\n');
  } else if (type === 'expenses') {
    const headers = ['Expense ID', 'Date', 'Title', 'Category', 'Amount (NGN)', 'Recorded By', 'Note'];
    const rows = expenses.map(e => [
      csvCell(e.id),
      csvCell(e.date),
      csvCell(e.title),
      csvCell(e.category),
      csvCell(e.amount),
      csvCell(e.createdBy),
      csvCell(e.note)
    ].join(','));
    csvContent = [headers.map(csvCell).join(','), ...rows].join('\r\n');
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csvContent);
});

export default router;
