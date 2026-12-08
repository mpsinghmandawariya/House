import { normalizeMonthInput } from './months.js';

export const ALLOWED_STATUSES = ['paid', 'pending', 'overdue', 'partial'];

export class ValidationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
    this.details = details;
  }
}

export function validateHousePayload(body, { partial = false } = {}) {
  const errors = [];
  const data = {};

  if (!partial || body.house_no !== undefined) {
    const houseNo = typeof body.house_no === 'string' ? body.house_no.trim() : '';
    if (!houseNo) {
      errors.push('house_no is required');
    } else if (houseNo.length > 50) {
      errors.push('house_no must be 50 characters or fewer');
    } else {
      data.house_no = houseNo;
    }
  }

  if (!partial || body.tenant_name !== undefined) {
    const tenantName = typeof body.tenant_name === 'string' ? body.tenant_name.trim() : '';
    if (!tenantName) {
      errors.push('tenant_name is required');
    } else if (tenantName.length > 120) {
      errors.push('tenant_name must be 120 characters or fewer');
    } else {
      data.tenant_name = tenantName;
    }
  }

  if (body.tenant_phone !== undefined) {
    const phone = typeof body.tenant_phone === 'string' ? body.tenant_phone.trim() : '';
    if (phone.length > 30) {
      errors.push('tenant_phone must be 30 characters or fewer');
    } else {
      data.tenant_phone = phone;
    }
  }

  if (!partial || body.monthly_rent !== undefined) {
    const rent = Number(body.monthly_rent);
    if (Number.isNaN(rent) || rent < 0) {
      errors.push('monthly_rent must be a non-negative number');
    } else {
      data.monthly_rent = Number(rent.toFixed(2));
    }
  }

  if (!partial || body.collection_day !== undefined) {
    const day = Number(body.collection_day ?? 5);
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      errors.push('collection_day must be an integer between 1 and 31');
    } else {
      data.collection_day = day;
    }
  }

  if (body.photo_url !== undefined) {
    const photoUrl = typeof body.photo_url === 'string' ? body.photo_url.trim() : '';
    data.photo_url = photoUrl;
  }

  if (body.notes !== undefined) {
    data.notes = typeof body.notes === 'string' ? body.notes.trim() : '';
  }

  if (errors.length > 0) {
    throw new ValidationError('Invalid house payload', errors);
  }

  return data;
}

export function validatePaymentPayload(body) {
  const errors = [];
  const data = {};

  const billingMonth = normalizeMonthInput(body.billing_month);
  if (!billingMonth) {
    errors.push('billing_month must be in YYYY-MM or YYYY-MM-DD format');
  } else {
    data.billing_month = billingMonth;
  }

  const status = typeof body.status === 'string' ? body.status.trim().toLowerCase() : '';
  if (!ALLOWED_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${ALLOWED_STATUSES.join(', ')}`);
  } else {
    data.status = status;
  }

  if (body.amount_due !== undefined && body.amount_due !== '') {
    const due = Number(body.amount_due);
    if (Number.isNaN(due) || due < 0) {
      errors.push('amount_due must be a non-negative number');
    } else {
      data.amount_due = Number(due.toFixed(2));
    }
  }

  if (body.amount_paid !== undefined && body.amount_paid !== '') {
    const paid = Number(body.amount_paid);
    if (Number.isNaN(paid) || paid < 0) {
      errors.push('amount_paid must be a non-negative number');
    } else {
      data.amount_paid = Number(paid.toFixed(2));
    }
  }

  if (body.collection_date !== undefined && body.collection_date !== null && body.collection_date !== '') {
    const dateStr = String(body.collection_date).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      errors.push('collection_date must be in YYYY-MM-DD format');
    } else {
      data.collection_date = dateStr;
    }
  } else {
    data.collection_date = null;
  }

  data.payment_method = typeof body.payment_method === 'string' ? body.payment_method.trim().slice(0, 40) : '';
  data.notes = typeof body.notes === 'string' ? body.notes.trim() : '';

  if (errors.length > 0) {
    throw new ValidationError('Invalid payment payload', errors);
  }

  return data;
}
