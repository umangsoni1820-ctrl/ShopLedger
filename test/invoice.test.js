'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function calculateBoth(items, coupon, storedAmounts) {
  return {
    invoice: invoice.computeInvoiceFigures(Object.assign({ items: items, coupon: coupon }, storedAmounts || {})),
    checkout: pricing.computeTotals(items, coupon)
  };
}

function invoiceSummary(result) {
  return {
    subtotal: result.subtotal,
    discount: result.discount,
    tax: result.tax,
    cgst: result.cgst,
    sgst: result.sgst,
    total: result.total,
    rows: result.rows.map(function (row) {
      return {
        gstPercent: row.gstPercent,
        line: row.line,
        lineTax: row.lineTax
      };
    })
  };
}

function checkoutSummary(result) {
  return {
    subtotal: result.subtotal,
    discount: result.discount,
    tax: result.tax,
    cgst: result.cgst,
    sgst: result.sgst,
    total: result.total
  };
}

// In-memory fixtures carry both HSN and gstRate so both calculators use the stated slabs.
const order1001 = [
  { name: '5% item', sku: 'TEST-5', hsn: '1006', gstRate: 5, price: 140, qty: 2 },
  { name: '12% item', sku: 'TEST-12', hsn: '0405', gstRate: 12, price: 165, qty: 2 }
];

const order1002 = [
  { name: '5% item A', sku: 'TEST-5A', hsn: '1006', gstRate: 5, price: 640, qty: 1 },
  { name: '5% item B', sku: 'TEST-5B', hsn: '1512', gstRate: 5, price: 190, qty: 2 }
];

const order1004 = [
  { name: '5% wholesale item', sku: 'TEST-5W', hsn: '1508', gstRate: 5, price: 1120, qty: 2 }
];

const order1008 = [
  { name: '18% item A', sku: 'TEST-18A', hsn: '0902', gstRate: 18, price: 140, qty: 1 },
  { name: '18% item B', sku: 'TEST-18B', hsn: '2106', gstRate: 18, price: 180, qty: 2 }
];

test('CURRENT BEHAVIOUR: #1001 mixed 5% and 12% slabs without a coupon', function () {
  const result = calculateBoth(order1001, '');

  assert.deepEqual(invoiceSummary(result.invoice), {
    subtotal: 610,
    discount: 0,
    tax: 53.6,
    cgst: 26.8,
    sgst: 26.8,
    total: 663.6,
    rows: [
      { gstPercent: 5, line: 280, lineTax: 14 },
      { gstPercent: 12, line: 330, lineTax: 39.6 }
    ]
  });
  assert.deepEqual(checkoutSummary(result.checkout), {
    subtotal: 610,
    discount: 0,
    tax: 53.6,
    cgst: 26.8,
    sgst: 26.8,
    total: 663.6
  });
});

test('CURRENT BEHAVIOUR: #1002 SAVE10 applies checkout discount before tax', function () {
  const result = calculateBoth(order1002, 'SAVE10');

  assert.deepEqual(invoiceSummary(result.invoice), {
    subtotal: 1020,
    discount: 102,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9,
    rows: [
      { gstPercent: 5, line: 640, lineTax: 28.8 },
      { gstPercent: 5, line: 380, lineTax: 17.1 }
    ]
  });
  assert.deepEqual(checkoutSummary(result.checkout), {
    subtotal: 1020,
    discount: 102,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9
  });
});

test('CURRENT BEHAVIOUR: #1004 invoice honors checkout HSN slab and SAVE10 cap', function () {
  const result = calculateBoth(order1004, 'SAVE10');

  assert.deepEqual(invoiceSummary(result.invoice), {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [{ gstPercent: 5, line: 2240, lineTax: 104.5 }]
  });
  assert.deepEqual(checkoutSummary(result.checkout), {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5
  });
});

test('CURRENT BEHAVIOUR: #1008 all 18% slabs without a coupon', function () {
  const result = calculateBoth(order1008, '');

  assert.deepEqual(invoiceSummary(result.invoice), {
    subtotal: 500,
    discount: 0,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590,
    rows: [
      { gstPercent: 18, line: 140, lineTax: 25.2 },
      { gstPercent: 18, line: 360, lineTax: 64.8 }
    ]
  });
  assert.deepEqual(checkoutSummary(result.checkout), {
    subtotal: 500,
    discount: 0,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590
  });
});

// Matches the fields saved on an order line: HSN is present; gstRate is not.
const storedOrder1004 = [
  { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2 }
];

test('CORRECT BEHAVIOUR: #1004 matches checkout and saved orders retain billed coupon totals', function () {
  const result = calculateBoth(storedOrder1004, 'SAVE10');

  assert.deepEqual(checkoutSummary(result.checkout), {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5
  });
  assert.deepEqual(invoiceSummary(result.invoice), {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [{ gstPercent: 5, line: 2240, lineTax: 104.5 }]
  });

  const historicalItems = [
    { name: 'Rice', sku: 'TEST-RICE', hsn: '1006', price: 1000, qty: 1 }
  ];
  const historical = calculateBoth(historicalItems, 'DIWALI20', {
    subtotal: 1000,
    discount: 200,
    tax: 40,
    total: 840
  });

  assert.deepEqual(checkoutSummary(historical.checkout), {
    subtotal: 1000,
    discount: 0,
    tax: 50,
    cgst: 25,
    sgst: 25,
    total: 1050
  });
  assert.deepEqual(invoiceSummary(historical.invoice), {
    subtotal: 1000,
    discount: 200,
    tax: 40,
    cgst: 20,
    sgst: 20,
    total: 840,
    rows: [{ gstPercent: 5, line: 1000, lineTax: 40 }]
  });

  const adjustedHistorical = invoice.computeInvoiceFigures({
    items: [
      { name: 'Legacy 5% item', sku: 'LEGACY-5', hsn: '1006', price: 100, qty: 1 },
      { name: 'Legacy 18% item', sku: 'LEGACY-18', hsn: '0902', price: 100, qty: 1 }
    ],
    coupon: '',
    subtotal: 200,
    discount: 0,
    tax: 36,
    total: 236
  });
  assert.equal(adjustedHistorical.rows.reduce(function (sum, row) {
    return sum + row.lineTax;
  }, 0), adjustedHistorical.tax);
  assert.deepEqual(adjustedHistorical.rows.map(function (row) {
    return row.lineTax;
  }), [7.83, 28.17]);

  const fractionalRate = calculateBoth([
    { name: 'Fractional-rate item', sku: 'TEST-12.5', hsn: '0405', gstRate: 12.5, price: 100, qty: 1 }
  ], '');

  assert.deepEqual(checkoutSummary(fractionalRate.checkout), {
    subtotal: 100,
    discount: 0,
    tax: 12.5,
    cgst: 6.25,
    sgst: 6.25,
    total: 112.5
  });
  assert.deepEqual(invoiceSummary(fractionalRate.invoice), {
    subtotal: 100,
    discount: 0,
    tax: 12.5,
    cgst: 6.25,
    sgst: 6.25,
    total: 112.5,
    rows: [{ gstPercent: 13, line: 100, lineTax: 12.5 }]
  });
});
