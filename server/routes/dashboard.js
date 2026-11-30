import express from 'express';
import { db } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

function getRangeBounds(preset, customStart, customEnd) {
  // Use 2026-11-22 as system "today" or current system date
  const now = new Date();
  
  // Format YYYY-MM-DD
  const formatYMD = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const todayStr = formatYMD(now);
  
  let currentStart = todayStr;
  let currentEnd = todayStr;
  let prevStart = todayStr;
  let prevEnd = todayStr;
  let periodLabel = 'Today';
  let prevLabel = 'Yesterday';

  switch (preset) {
    case 'yesterday': {
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      const dayBefore = new Date(now);
      dayBefore.setDate(dayBefore.getDate() - 2);
      currentStart = formatYMD(yesterday);
      currentEnd = formatYMD(yesterday);
      prevStart = formatYMD(dayBefore);
      prevEnd = formatYMD(dayBefore);
      periodLabel = 'Yesterday';
      prevLabel = 'Day Before';
      break;
    }
    case 'this_week': {
      // Monday of current week
      const currentDay = now.getDay(); // 0 is Sunday
      const diffToMonday = (currentDay === 0 ? -6 : 1) - currentDay;
      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday);
      currentStart = formatYMD(monday);
      currentEnd = todayStr;

      // Previous week same days
      const prevMonday = new Date(monday);
      prevMonday.setDate(monday.getDate() - 7);
      const prevEndDay = new Date(prevMonday);
      prevEndDay.setDate(prevMonday.getDate() + (now.getDate() - monday.getDate()));
      prevStart = formatYMD(prevMonday);
      prevEnd = formatYMD(prevEndDay);
      periodLabel = 'This Week';
      prevLabel = 'Last Week';
      break;
    }
    case 'last_week': {
      const currentDay = now.getDay();
      const diffToMonday = (currentDay === 0 ? -6 : 1) - currentDay;
      const thisMonday = new Date(now);
      thisMonday.setDate(now.getDate() + diffToMonday);

      const lastMonday = new Date(thisMonday);
      lastMonday.setDate(thisMonday.getDate() - 7);
      const lastSunday = new Date(lastMonday);
      lastSunday.setDate(lastMonday.getDate() + 6);

      const priorMonday = new Date(lastMonday);
      priorMonday.setDate(lastMonday.getDate() - 7);
      const priorSunday = new Date(lastMonday);
      priorSunday.setDate(lastMonday.getDate() - 1);

      currentStart = formatYMD(lastMonday);
      currentEnd = formatYMD(lastSunday);
      prevStart = formatYMD(priorMonday);
      prevEnd = formatYMD(priorSunday);
      periodLabel = 'Last Week';
      prevLabel = 'Prior Week';
      break;
    }
    case 'this_month': {
      const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      currentStart = formatYMD(firstOfMonth);
      currentEnd = todayStr;

      // Prior month equivalent window
      const firstOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const daysIntoMonth = now.getDate();
      const endOfPrevMonthWindow = new Date(now.getFullYear(), now.getMonth() - 1, Math.min(daysIntoMonth, 28));
      prevStart = formatYMD(firstOfPrevMonth);
      prevEnd = formatYMD(endOfPrevMonthWindow);
      periodLabel = 'This Month';
      prevLabel = 'Last Month (Same Days)';
      break;
    }
    case 'last_month': {
      const firstOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDayOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      const firstOfPriorMonth = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const lastDayOfPriorMonth = new Date(now.getFullYear(), now.getMonth() - 1, 0);

      currentStart = formatYMD(firstOfLastMonth);
      currentEnd = formatYMD(lastDayOfLastMonth);
      prevStart = formatYMD(firstOfPriorMonth);
      prevEnd = formatYMD(lastDayOfPriorMonth);
      periodLabel = 'Last Month';
      prevLabel = 'Two Months Ago';
      break;
    }
    case 'custom': {
      currentStart = customStart || todayStr;
      currentEnd = customEnd || todayStr;
      periodLabel = `${currentStart} to ${currentEnd}`;
      // Calculate length of custom period to find previous comparison window
      const d1 = new Date(currentStart);
      const d2 = new Date(currentEnd);
      const daySpan = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
      const pEnd = new Date(d1);
      pEnd.setDate(d1.getDate() - 1);
      const pStart = new Date(pEnd);
      pStart.setDate(pEnd.getDate() - daySpan);
      prevStart = formatYMD(pStart);
      prevEnd = formatYMD(pEnd);
      prevLabel = 'Prior Period';
      break;
    }
    case 'today':
    default: {
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      currentStart = todayStr;
      currentEnd = todayStr;
      prevStart = formatYMD(yesterday);
      prevEnd = formatYMD(yesterday);
      periodLabel = 'Today';
      prevLabel = 'Yesterday';
      break;
    }
  }

  return { currentStart, currentEnd, prevStart, prevEnd, periodLabel, prevLabel };
}

router.get('/', authenticate, (req, res) => {
  const { range = 'this_month', customStart, customEnd } = req.query;
  const bounds = getRangeBounds(range, customStart, customEnd);

  // If user is a Barber: return restricted employee dashboard
  if (req.user.role !== 'admin') {
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Barber's completed sales
    const mySalesAll = db.data.transactions.filter(
      t => t.shopId === req.user.shopId && t.employeeId === req.user.id && t.status === 'completed'
    );
    const myTodaySales = mySalesAll.filter(t => t.date === todayStr);
    const myPeriodSales = mySalesAll.filter(t => t.date >= bounds.currentStart && t.date <= bounds.currentEnd);

    const todayRevenue = myTodaySales.reduce((sum, t) => sum + t.totalAmount, 0);
    const todayCount = myTodaySales.length;
    const todayAvg = todayCount > 0 ? Math.round(todayRevenue / todayCount) : 0;

    const periodRevenue = myPeriodSales.reduce((sum, t) => sum + t.totalAmount, 0);
    const periodCount = myPeriodSales.length;
    const periodAvg = periodCount > 0 ? Math.round(periodRevenue / periodCount) : 0;

    // Barber's commission estimate
    let estimatedEarnings = 0;
    if (req.user.commissionType === 'percentage') {
      estimatedEarnings = Math.round((periodRevenue * (req.user.commissionRate || 40)) / 100);
    } else if (req.user.commissionType === 'fixed') {
      estimatedEarnings = periodCount * (req.user.commissionRate || 0);
    }

    // Recent transactions by this barber
    const recentSales = [...mySalesAll]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);

    // Personal service breakdown
    const myServices = {};
    for (const t of myPeriodSales) {
      for (const item of t.items) {
        myServices[item.serviceName] = (myServices[item.serviceName] || 0) + item.quantity;
      }
    }

    return res.json({
      role: 'barber',
      user: {
        id: req.user.id,
        name: req.user.name,
        role: req.user.role,
        commissionRate: req.user.commissionRate
      },
      period: {
        label: bounds.periodLabel,
        startDate: bounds.currentStart,
        endDate: bounds.currentEnd
      },
      today: {
        salesCount: todayCount,
        revenue: todayRevenue,
        avgSale: todayAvg
      },
      periodSummary: {
        salesCount: periodCount,
        revenue: periodRevenue,
        avgSale: periodAvg,
        estimatedEarnings
      },
      recentSales,
      serviceBreakdown: myServices
    });
  }

  // Admin / Owner Dashboard
  const shopUsers = db.data.users.filter(u => u.shopId === req.user.shopId);
  const shopServices = db.data.services.filter(s => s.shopId === req.user.shopId);
  const allTx = db.data.transactions.filter(t => t.shopId === req.user.shopId);
  const completedTx = allTx.filter(t => t.status === 'completed');

  // Current period sales
  const periodSales = completedTx.filter(t => t.date >= bounds.currentStart && t.date <= bounds.currentEnd);
  // Previous period sales
  const prevPeriodSales = completedTx.filter(t => t.date >= bounds.prevStart && t.date <= bounds.prevEnd);

  // Level 1: Core KPIs
  const revenue = periodSales.reduce((sum, t) => sum + t.totalAmount, 0);
  const salesCount = periodSales.length;
  // Per Section 12: "For now, use number of completed transactions as the measurable sales count. Do not pretend the system knows unique customers."
  const customersCount = salesCount;
  const avgTransactionValue = salesCount > 0 ? Math.round(revenue / salesCount) : 0;

  // Previous period KPIs for comparison
  const prevRevenue = prevPeriodSales.reduce((sum, t) => sum + t.totalAmount, 0);
  const prevSalesCount = prevPeriodSales.length;
  const prevAvgTransactionValue = prevSalesCount > 0 ? Math.round(prevRevenue / prevSalesCount) : 0;

  const revenueChangePct = prevRevenue > 0
    ? Number((((revenue - prevRevenue) / prevRevenue) * 100).toFixed(1))
    : null;

  const salesChangePct = prevSalesCount > 0
    ? Number((((salesCount - prevSalesCount) / prevSalesCount) * 100).toFixed(1))
    : null;

  // Level 2: Barber Performance in this period
  const barberAggregates = {};
  for (const b of shopUsers) {
    if (b.role === 'barber' || b.role === 'admin') {
      barberAggregates[b.id] = {
        id: b.id,
        name: b.name,
        salesCount: 0,
        revenue: 0,
        avgSale: 0,
        revenueSharePct: 0,
        commissionRate: b.commissionRate || 40,
        commissionType: b.commissionType || 'percentage',
        estimatedEarnings: 0
      };
    }
  }

  for (const t of periodSales) {
    if (!barberAggregates[t.employeeId]) {
      barberAggregates[t.employeeId] = {
        id: t.employeeId,
        name: t.employeeName,
        salesCount: 0,
        revenue: 0,
        avgSale: 0,
        revenueSharePct: 0,
        commissionRate: 40,
        commissionType: 'percentage',
        estimatedEarnings: 0
      };
    }
    barberAggregates[t.employeeId].salesCount += 1;
    barberAggregates[t.employeeId].revenue += t.totalAmount;
  }

  const barberList = Object.values(barberAggregates).map(b => {
    b.avgSale = b.salesCount > 0 ? Math.round(b.revenue / b.salesCount) : 0;
    b.revenueSharePct = revenue > 0 ? Number(((b.revenue / revenue) * 100).toFixed(1)) : 0;
    if (b.commissionType === 'percentage') {
      b.estimatedEarnings = Math.round((b.revenue * b.commissionRate) / 100);
    } else {
      b.estimatedEarnings = b.salesCount * b.commissionRate;
    }
    return b;
  }).sort((a, b) => b.revenue - a.revenue);

  const topBarber = barberList.length > 0 && barberList[0].revenue > 0 ? {
    name: barberList[0].name,
    revenue: barberList[0].revenue,
    salesCount: barberList[0].salesCount
  } : null;

  // Level 2: Service Performance in this period
  const serviceAggregates = {};
  for (const s of shopServices) {
    serviceAggregates[s.id] = {
      id: s.id,
      name: s.name,
      price: s.price,
      quantity: 0,
      revenue: 0,
      sharePct: 0
    };
  }

  for (const t of periodSales) {
    for (const item of t.items) {
      if (!serviceAggregates[item.serviceId]) {
        serviceAggregates[item.serviceId] = {
          id: item.serviceId,
          name: item.serviceName,
          price: item.unitPrice,
          quantity: 0,
          revenue: 0,
          sharePct: 0
        };
      }
      serviceAggregates[item.serviceId].quantity += item.quantity;
      serviceAggregates[item.serviceId].revenue += item.total;
    }
  }

  const serviceList = Object.values(serviceAggregates)
    .filter(s => s.quantity > 0 || shopServices.some(srv => srv.id === s.id && srv.status === 'active'))
    .map(s => {
      s.sharePct = revenue > 0 ? Number(((s.revenue / revenue) * 100).toFixed(1)) : 0;
      return s;
    })
    .sort((a, b) => b.quantity - a.quantity);

  const topService = serviceList.length > 0 && serviceList[0].quantity > 0 ? {
    name: serviceList[0].name,
    salesCount: serviceList[0].quantity,
    revenue: serviceList[0].revenue
  } : null;

  // Level 2: Payment Breakdown
  let cashRevenue = 0;
  let cashCount = 0;
  let transferRevenue = 0;
  let transferCount = 0;

  for (const t of periodSales) {
    if (t.paymentMethod === 'cash') {
      cashRevenue += t.totalAmount;
      cashCount++;
    } else if (t.paymentMethod === 'transfer') {
      transferRevenue += t.totalAmount;
      transferCount++;
    }
  }

  const paymentBreakdown = {
    cash: {
      amount: cashRevenue,
      count: cashCount,
      percentage: revenue > 0 ? Number(((cashRevenue / revenue) * 100).toFixed(1)) : 0
    },
    transfer: {
      amount: transferRevenue,
      count: transferCount,
      percentage: revenue > 0 ? Number(((transferRevenue / revenue) * 100).toFixed(1)) : 0
    }
  };

  // Level 3: Expenses and Operating Profit
  const periodExpenses = db.data.expenses.filter(
    e => e.shopId === req.user.shopId && e.date >= bounds.currentStart && e.date <= bounds.currentEnd
  );
  const totalExpenses = periodExpenses.reduce((sum, e) => sum + e.amount, 0);
  const operatingProfit = revenue - totalExpenses;
  const profitMargin = revenue > 0 ? Number(((operatingProfit / revenue) * 100).toFixed(1)) : 0;

  // Sales Trends (Daily aggregation within period or recent days)
  const dailyTrendsMap = {};
  for (const t of periodSales) {
    if (!dailyTrendsMap[t.date]) {
      dailyTrendsMap[t.date] = { date: t.date, revenue: 0, salesCount: 0 };
    }
    dailyTrendsMap[t.date].revenue += t.totalAmount;
    dailyTrendsMap[t.date].salesCount += 1;
  }
  const salesTrends = Object.values(dailyTrendsMap).sort((a, b) => a.date.localeCompare(b.date));

  // Recent 8 transactions for quick table
  const recentTransactions = [...periodSales]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  res.json({
    role: 'admin',
    period: {
      preset: range,
      label: bounds.periodLabel,
      startDate: bounds.currentStart,
      endDate: bounds.currentEnd,
      prevLabel: bounds.prevLabel,
      prevStartDate: bounds.prevStart,
      prevEndDate: bounds.prevEnd
    },
    kpis: {
      revenue,
      salesCount,
      customersCount,
      avgTransactionValue,
      comparison: {
        prevRevenue,
        prevSalesCount,
        prevAvgTransactionValue,
        revenueChangePct,
        salesChangePct
      },
      topBarber,
      topService
    },
    paymentBreakdown,
    barberPerformance: barberList,
    servicePerformance: serviceList,
    expensesSummary: {
      totalExpenses,
      operatingProfit,
      profitMargin,
      itemsCount: periodExpenses.length,
      expenses: periodExpenses.slice(0, 5) // Recent 5
    },
    salesTrends,
    recentTransactions
  });
});

export default router;
