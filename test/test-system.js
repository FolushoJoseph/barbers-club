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
  console.log('1. Testing Owner Login (PIN 0000)...');
  const adminLogin = await request('POST', '/api/auth/login', { pin: '0000' });
  console.log('Admin Login status:', adminLogin.status, 'User:', adminLogin.data.user.name, 'Role:', adminLogin.data.user.role);
  if (adminLogin.status !== 200 || adminLogin.data.user.role !== 'admin') {
    throw new Error('Admin login failed');
  }
  const adminToken = adminLogin.data.token;

  // 2. Test Login - Barber (Anthony, PIN 1111)
  console.log('\n2. Testing Barber Login (Anthony, PIN 1111)...');
  const barberLogin = await request('POST', '/api/auth/login', { pin: '1111' });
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

  console.log('\n🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! 🚀');
}

runTests().catch(err => {
  console.error('\n❌ Test Failure:', err);
  process.exit(1);
});
