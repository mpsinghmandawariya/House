import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSevenMonthWindow,
  getScheduledCollectionDate,
  normalizeMonthInput,
} from '../src/utils/months.js';
import {
  validateHousePayload,
  validatePaymentPayload,
  ValidationError,
} from '../src/utils/validation.js';

test('getSevenMonthWindow returns 6 past months in chronological order plus current month', () => {
  const ref = new Date(Date.UTC(2026, 11, 8)); // Dec 8, 2026
  const window = getSevenMonthWindow(ref);

  assert.equal(window.currentMonth.monthKey, '2026-12');
  assert.equal(window.pastSixMonths.length, 6);
  assert.deepEqual(
    window.pastSixMonths.map((m) => m.monthKey),
    ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']
  );
});

test('getScheduledCollectionDate clamps day to end of month', () => {
  assert.equal(getScheduledCollectionDate('2026-02-01', 31), '2026-02-28');
  assert.equal(getScheduledCollectionDate('2024-02-01', 31), '2024-02-29');
  assert.equal(getScheduledCollectionDate('2026-12-01', 5), '2026-12-05');
});

test('normalizeMonthInput normalizes YYYY-MM and YYYY-MM-DD', () => {
  assert.equal(normalizeMonthInput('2026-07'), '2026-07-01');
  assert.equal(normalizeMonthInput('2026-07-15'), '2026-07-01');
  assert.equal(normalizeMonthInput('2026-13'), null);
});

test('validateHousePayload validates required fields and rejects invalid collection_day', () => {
  const valid = validateHousePayload({
    house_no: ' H-301 ',
    tenant_name: ' Kiran Rao ',
    monthly_rent: '24000',
    collection_day: '5',
  });
  assert.equal(valid.house_no, 'H-301');
  assert.equal(valid.tenant_name, 'Kiran Rao');
  assert.equal(valid.monthly_rent, 24000);
  assert.equal(valid.collection_day, 5);

  assert.throws(
    () =>
      validateHousePayload({
        house_no: '',
        tenant_name: 'Kiran',
        monthly_rent: -5,
        collection_day: 40,
      }),
    ValidationError
  );
});

test('validatePaymentPayload validates status and month', () => {
  const valid = validatePaymentPayload({
    billing_month: '2026-11',
    status: 'paid',
    amount_paid: 18500,
    collection_date: '2026-11-05',
    payment_method: 'UPI',
  });
  assert.equal(valid.billing_month, '2026-11-01');
  assert.equal(valid.status, 'paid');
  assert.equal(valid.collection_date, '2026-11-05');

  assert.throws(
    () =>
      validatePaymentPayload({
        billing_month: 'invalid',
        status: 'unknown',
      }),
    ValidationError
  );
});
