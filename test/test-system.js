import http from 'http';

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(`http://localhost:3001${path}`);
    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        }
      },
      (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve({ status: res.statusCode, data: parsed, raw: data });
          } catch {
            resolve({ status: res.statusCode, data: null, raw: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting Barber\'s Club Integration Tests...\n');

  // 1. Test Login - Admin
  console.log('1. Testing Owner Login (username: emmanuel, 6-digit PIN)...');
  const adminLogin = await request('POST', '/api/auth/login', { username: 'emmanuel', pin: '258014' });
  console.log('Admin Login status:', adminLogin.status, 'User:', adminLogin.data.user.name, 'Role:', adminLogin.data.user.role);
  if (adminLogin.status !== 200 || adminLogin.data.user.role !== 'admin') {
    throw new Error('Admin login failed');
  }
  if ('pin' in adminLogin.data.user || 'pinHash' in adminLogin.data.user) {
    throw new Error('Security failure: PIN or pinHash exposed in login response');
  }
  const adminToken = adminLogin.data.token;

  // 2. Test Login - Barber (Anthony)
  console.log('\n2. Testing Barber Login (username: anthony, 6-digit PIN)...');
  const barberLogin = await request('POST', '/api/auth/login', { username: 'anthony', pin: '135792' });
  console.log('Barber Login status:', barberLogin.status, 'User:', barberLogin.data.user.name, 'Role:', barberLogin.data.user.role);
  if (barberLogin.status !== 200 || barberLogin.data.user.role !== 'barber') {
    throw new Error('Barber login failed');
  }
  const barberToken = barberLogin.data.token;

  // 3. Test RBAC: Barber attempting to access Expenses (should return 403 Forbidden)
  console.log('\n3. Testing Security & RBAC: Barber attempting to access Expenses...');
  const barberExpenses = await request('GET', '/api/expenses', null, { Authorization: `Bearer ${barberToken}` });
  console.log('Barber access to expenses status:', barberExpenses.status, '(Expected 403)');
  if (barberExpenses.status !== 403) {
    throw new Error('Security check failed: Barber was not restricted from expenses!');
  }

  // 4. Test Recording a Sale (Haircut + Shaving)
  console.log('\n4. Testing Recording New Sale (Anthony: Regular Haircut ₦1,000 + Shaving ₦500 = ₦1,500)...');
  const idempotencyKey = `test-idemp-${Date.now()}`;
  const newSaleRes = await request(
    'POST',
    '/api/sales',
    {
      items: [
        { serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1 },
        { serviceId: 'srv-03', serviceName: 'Shaving / Carving', unitPrice: 500, quantity: 1 }
      ],
      paymentMethod: 'cash',
      idempotencyKey
    },
    { Authorization: `Bearer ${barberToken}` }
  );

  console.log('Record Sale status:', newSaleRes.status, 'Tx ID:', newSaleRes.data.sale.id, 'Total:', newSaleRes.data.sale.totalAmount);
  if (newSaleRes.status !== 201 || newSaleRes.data.sale.totalAmount !== 1500) {
    throw new Error('Record sale failed');
  }
  const createdSale = newSaleRes.data.sale;

  // 5. Test Idempotency: Submitting the identical sale with same key should return existing sale without duplicate
  console.log('\n5. Testing Idempotency Protection (resubmitting identical idempotency key)...');
  const duplicateRes = await request(
    'POST',
    '/api/sales',
    {
      items: [
        { serviceId: 'srv-01', serviceName: 'Regular Haircut', unitPrice: 1000, quantity: 1 }
      ],
      paymentMethod: 'cash',
      idempotencyKey
    },
    { Authorization: `Bearer ${barberToken}` }
  );
  console.log('Duplicate submission status:', duplicateRes.status, 'isDuplicate:', duplicateRes.data.isDuplicate, 'Tx ID:', duplicateRes.data.sale.id);
  if (duplicateRes.data.sale.id !== createdSale.id) {
    throw new Error('Idempotency failed: Created duplicate sale!');
  }

  // 6. Test Owner Editing Transaction
  console.log('\n6. Testing Owner Editing Transaction (updating payment to transfer with documented reason)...');
  const editRes = await request(
    'PUT',
    `/api/sales/${createdSale.id}`,
    {
      paymentMethod: 'transfer',
      reason: 'Customer switched to bank transfer at counter'
    },
    { Authorization: `Bearer ${adminToken}` }
  );
  console.log('Edit Sale status:', editRes.status, 'New Payment Method:', editRes.data.sale.paymentMethod);
  if (editRes.status !== 200 || editRes.data.sale.paymentMethod !== 'transfer') {
    throw new Error('Edit transaction failed');
  }

  // 7. Test Voiding Transaction
  console.log('\n7. Testing Owner Voiding Transaction...');
  const voidRes = await request(
    'POST',
    `/api/sales/${createdSale.id}/void`,
    {
      reason: 'Customer card declined / transaction cancelled'
    },
    { Authorization: `Bearer ${adminToken}` }
  );
  console.log('Void Sale status:', voidRes.status, 'New Status:', voidRes.data.sale.status);
  if (voidRes.status !== 200 || voidRes.data.sale.status !== 'voided') {
    throw new Error('Void transaction failed');
  }

  // 8. Test Audit Trail
  console.log('\n8. Verifying Audit Trail for voided transaction...');
  const auditRes = await request('GET', `/api/audit?transactionId=${createdSale.id}`, null, { Authorization: `Bearer ${adminToken}` });
  console.log('Audit records found:', auditRes.data.auditLogs.length);
  auditRes.data.auditLogs.forEach(l => {
    console.log(` - Action: ${l.action.toUpperCase()} | Reason: "${l.reason}" | By: ${l.changedBy}`);
  });
  if (auditRes.data.auditLogs.length < 3) {
    throw new Error('Audit trail records incomplete');
  }

  // 9. Test Dashboard KPIs & Operating Profit
  console.log('\n9. Testing Dashboard KPIs & Operating Profit calculation...');
  const dashRes = await request('GET', '/api/dashboard?range=this_month', null, { Authorization: `Bearer ${adminToken}` });
  console.log('Dashboard KPIs:');
  console.log(' - Revenue:', `₦${dashRes.data.kpis.revenue.toLocaleString()}`);
  console.log(' - Total Transactions:', dashRes.data.kpis.salesCount);
  console.log(' - Average Transaction Value (ATV):', `₦${dashRes.data.kpis.avgTransactionValue.toLocaleString()}`);
  console.log(' - Top Barber:', dashRes.data.kpis.topBarber?.name, `(₦${dashRes.data.kpis.topBarber?.revenue.toLocaleString()})`);
  console.log(' - Top Service:', dashRes.data.kpis.topService?.name, `(${dashRes.data.kpis.topService?.salesCount} cuts)`);
  console.log(' - Operating Profit:', `₦${dashRes.data.expensesSummary.operatingProfit.toLocaleString()}`);
  console.log(' - Profit Margin:', `${dashRes.data.expensesSummary.profitMargin}%`);

  // 10. Test CSV Export
  console.log('\n10. Testing CSV Export Endpoint...');
  const csvRes = await request('GET', '/api/reports/export?type=sales', null, { Authorization: `Bearer ${adminToken}` });
  console.log('CSV Export status:', csvRes.status, 'Content length:', csvRes.raw.length, 'bytes');
  console.log('First line of CSV:', csvRes.raw.split('\r\n')[0]);
  if (!csvRes.raw.includes('Transaction ID')) {
    throw new Error('CSV Export format invalid');
  }

  // 11. Test Staff Creation, Temp PIN, First-Login Setup, 5-Attempt Lockout & Owner Unlock
  console.log('\n11. Testing Staff Onboarding, First-Login PIN Setup, Lockout & Unlock...');
  const uniqueUser = `john.test.${Date.now().toString(36).slice(-4)}`;
  const createStaffRes = await request(
    'POST',
    '/api/employees',
    { name: 'John Test', username: uniqueUser, role: 'barber', commissionRate: 40 },
    { Authorization: `Bearer ${adminToken}` }
  );
  if (createStaffRes.status !== 201 || !createStaffRes.data.temporaryPin || createStaffRes.data.employee.status !== 'invited') {
    throw new Error('Create staff with temporary PIN failed');
  }
  const tempPin = createStaffRes.data.temporaryPin;
  const newStaffId = createStaffRes.data.employee.id;

  const firstLoginRes = await request('POST', '/api/auth/login', { username: uniqueUser, pin: tempPin });
  if (firstLoginRes.status !== 200 || !firstLoginRes.data.mustChangePin) {
    throw new Error('First login must require permanent PIN setup');
  }

  const setupRes = await request(
    'POST',
    '/api/auth/setup-pin',
    { newPin: '492715', confirmPin: '492715' },
    { Authorization: `Bearer ${firstLoginRes.data.token}` }
  );
  if (setupRes.status !== 200 || setupRes.data.user.status !== 'active' || setupRes.data.user.mustChangePin) {
    throw new Error('Permanent PIN setup failed');
  }

  if (process.env.NODE_ENV === 'production' || process.env.ENFORCE_PIN === 'true') {
    // 5 failed attempts -> lockout
    for (let i = 0; i < 5; i++) {
      await request('POST', '/api/auth/login', { username: uniqueUser, pin: '999999' });
    }
    const lockedRes = await request('POST', '/api/auth/login', { username: uniqueUser, pin: '492715' });
    if (lockedRes.status !== 403) {
      throw new Error(`Expected 403 locked after 5 failed attempts, got ${lockedRes.status}`);
    }

    // Owner unlock
    const unlockRes = await request('POST', `/api/employees/${newStaffId}/unlock`, null, { Authorization: `Bearer ${adminToken}` });
    if (unlockRes.status !== 200 || unlockRes.data.employee.status !== 'active') {
      throw new Error('Owner unlock failed');
    }
  } else {
    // Testing mode: verify any 6-digit random code logs in
    const anyPinRes = await request('POST', '/api/auth/login', { username: uniqueUser, pin: '999999' });
    if (anyPinRes.status !== 200) {
      throw new Error(`Expected testing mode any-PIN login to succeed, got ${anyPinRes.status}`);
    }
  }

  // Reset DB back to clean seed state after test
  await request('POST', '/api/settings/reset', null, { Authorization: `Bearer ${adminToken}` });

  console.log('\n🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! 🚀');
}

runTests().catch(err => {
  console.error('\n❌ Test Failure:', err);
  process.exit(1);
});
