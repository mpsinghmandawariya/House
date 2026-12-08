import { Router } from 'express';
import { pool } from '../config/db.js';
import { uploadHousePhoto, removeLocalPhotoIfOwned } from '../middleware/upload.js';
import {
  getSevenMonthWindow,
  getScheduledCollectionDate,
  toIsoDateOnly,
} from '../utils/months.js';
import {
  validateHousePayload,
  validatePaymentPayload,
  ValidationError,
} from '../utils/validation.js';

const router = Router();

function buildMonthPaymentEntry(house, monthInfo, paymentRow) {
  const scheduledDate = getScheduledCollectionDate(monthInfo.billingMonth, house.collection_day);
  const monthlyRent = Number(house.monthly_rent || 0);

  if (!paymentRow) {
    return {
      id: null,
      billing_month: monthInfo.billingMonth,
      month_key: monthInfo.monthKey,
      label: monthInfo.label,
      short_label: monthInfo.shortLabel,
      status: 'pending',
      amount_due: monthlyRent,
      amount_paid: 0,
      collection_date: null,
      scheduled_collection_date: scheduledDate,
      payment_method: '',
      notes: '',
      recorded: false,
    };
  }

  return {
    id: paymentRow.id,
    billing_month: monthInfo.billingMonth,
    month_key: monthInfo.monthKey,
    label: monthInfo.label,
    short_label: monthInfo.shortLabel,
    status: paymentRow.status,
    amount_due: Number(paymentRow.amount_due),
    amount_paid: Number(paymentRow.amount_paid),
    collection_date: toIsoDateOnly(paymentRow.collection_date),
    scheduled_collection_date: scheduledDate,
    payment_method: paymentRow.payment_method || '',
    notes: paymentRow.notes || '',
    recorded: true,
  };
}

function hydrateHouse(houseRow, paymentsByMonth, window) {
  const pastSixMonths = window.pastSixMonths.map((m) =>
    buildMonthPaymentEntry(houseRow, m, paymentsByMonth.get(m.monthKey))
  );
  const currentMonthPayment = buildMonthPaymentEntry(
    houseRow,
    window.currentMonth,
    paymentsByMonth.get(window.currentMonth.monthKey)
  );

  // Find latest actual collection date across current & past months
  const allEntries = [currentMonthPayment, ...[...pastSixMonths].reverse()];
  const latestPaidEntry = allEntries.find((entry) => entry.collection_date);

  return {
    id: houseRow.id,
    house_no: houseRow.house_no,
    tenant_name: houseRow.tenant_name,
    tenant_phone: houseRow.tenant_phone || '',
    monthly_rent: Number(houseRow.monthly_rent),
    collection_day: Number(houseRow.collection_day),
    photo_url: houseRow.photo_url || '',
    notes: houseRow.notes || '',
    created_at: houseRow.created_at,
    updated_at: houseRow.updated_at,
    current_month_payment: currentMonthPayment,
    past_six_months: pastSixMonths,
    last_collection_date: latestPaidEntry ? latestPaidEntry.collection_date : null,
  };
}

async function fetchHousesWithPayments({ houseId = null } = {}) {
  const window = getSevenMonthWindow(new Date());
  const earliestMonth = window.pastSixMonths[0].billingMonth;
  const latestMonth = window.currentMonth.billingMonth;

  const houseParams = [];
  let houseWhere = '';
  if (houseId !== null) {
    houseParams.push(houseId);
    houseWhere = 'WHERE id = $1';
  }

  const housesResult = await pool.query(
    `SELECT id, house_no, tenant_name, tenant_phone, monthly_rent, collection_day, photo_url, notes, created_at, updated_at
     FROM houses
     ${houseWhere}
     ORDER BY house_no ASC`,
    houseParams
  );

  if (housesResult.rows.length === 0) {
    return { window, houses: [] };
  }

  const houseIds = housesResult.rows.map((h) => h.id);
  const paymentsResult = await pool.query(
    `SELECT id, house_id, TO_CHAR(billing_month, 'YYYY-MM') AS month_key, status,
            amount_due, amount_paid, collection_date, payment_method, notes
     FROM rent_payments
     WHERE house_id = ANY($1::int[])
       AND billing_month BETWEEN $2::date AND $3::date`,
    [houseIds, earliestMonth, latestMonth]
  );

  const paymentMapByHouse = new Map();
  for (const row of paymentsResult.rows) {
    if (!paymentMapByHouse.has(row.house_id)) {
      paymentMapByHouse.set(row.house_id, new Map());
    }
    paymentMapByHouse.get(row.house_id).set(row.month_key, row);
  }

  const houses = housesResult.rows.map((houseRow) =>
    hydrateHouse(houseRow, paymentMapByHouse.get(houseRow.id) || new Map(), window)
  );

  return { window, houses };
}

router.get('/', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const statusFilter =
      typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'all';

    const { window, houses } = await fetchHousesWithPayments();

    const summary = houses.reduce(
      (acc, house) => {
        const cur = house.current_month_payment;
        acc.totalHouses += 1;
        acc.totalExpectedRent += house.monthly_rent;
        acc.totalCollectedRent += cur.amount_paid;
        if (cur.status === 'paid') {
          acc.paidThisMonth += 1;
        } else if (cur.status === 'overdue') {
          acc.overdueThisMonth += 1;
        } else if (cur.status === 'partial') {
          acc.partialThisMonth += 1;
        } else {
          acc.pendingThisMonth += 1;
        }

        const hasPastOverdue = house.past_six_months.some((m) => m.status === 'overdue');
        if (hasPastOverdue) {
          acc.housesWithPastOverdue += 1;
        }
        return acc;
      },
      {
        totalHouses: 0,
        paidThisMonth: 0,
        pendingThisMonth: 0,
        overdueThisMonth: 0,
        partialThisMonth: 0,
        housesWithPastOverdue: 0,
        totalExpectedRent: 0,
        totalCollectedRent: 0,
      }
    );

    let filtered = houses;
    if (search) {
      filtered = filtered.filter(
        (h) =>
          h.house_no.toLowerCase().includes(search) ||
          h.tenant_name.toLowerCase().includes(search) ||
          h.tenant_phone.toLowerCase().includes(search)
      );
    }

    if (statusFilter && statusFilter !== 'all') {
      if (statusFilter === 'past_overdue') {
        filtered = filtered.filter((h) => h.past_six_months.some((m) => m.status === 'overdue'));
      } else {
        filtered = filtered.filter((h) => h.current_month_payment.status === statusFilter);
      }
    }

    res.json({
      meta: {
        currentMonth: window.currentMonth,
        pastSixMonths: window.pastSixMonths,
      },
      summary,
      houses: filtered,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError('Invalid house id');
    }

    const { window, houses } = await fetchHousesWithPayments({ houseId: id });
    if (houses.length === 0) {
      return res.status(404).json({ error: 'Not Found', message: 'House not found' });
    }

    res.json({
      meta: {
        currentMonth: window.currentMonth,
        pastSixMonths: window.pastSixMonths,
      },
      house: houses[0],
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', uploadHousePhoto.single('photo'), async (req, res, next) => {
  try {
    const data = validateHousePayload(req.body, { partial: false });
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : data.photo_url || '';

    const insertResult = await pool.query(
      `INSERT INTO houses (house_no, tenant_name, tenant_phone, monthly_rent, collection_day, photo_url, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        data.house_no,
        data.tenant_name,
        data.tenant_phone || '',
        data.monthly_rent,
        data.collection_day,
        photoUrl,
        data.notes || '',
      ]
    );

    const newId = insertResult.rows[0].id;
    const { houses } = await fetchHousesWithPayments({ houseId: newId });

    res.status(201).json({ house: houses[0] });
  } catch (err) {
    if (req.file) {
      removeLocalPhotoIfOwned(`/uploads/${req.file.filename}`);
    }
    next(err);
  }
});

router.put('/:id', uploadHousePhoto.single('photo'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError('Invalid house id');
    }

    const existingResult = await pool.query('SELECT * FROM houses WHERE id = $1', [id]);
    if (existingResult.rows.length === 0) {
      if (req.file) removeLocalPhotoIfOwned(`/uploads/${req.file.filename}`);
      return res.status(404).json({ error: 'Not Found', message: 'House not found' });
    }

    const existing = existingResult.rows[0];
    const data = validateHousePayload(req.body, { partial: true });

    let nextPhotoUrl = existing.photo_url;
    if (req.file) {
      nextPhotoUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.remove_photo === 'true') {
      nextPhotoUrl = '';
    } else if (data.photo_url !== undefined) {
      nextPhotoUrl = data.photo_url;
    }

    await pool.query(
      `UPDATE houses
       SET house_no = $1,
           tenant_name = $2,
           tenant_phone = $3,
           monthly_rent = $4,
           collection_day = $5,
           photo_url = $6,
           notes = $7,
           updated_at = NOW()
       WHERE id = $8`,
      [
        data.house_no ?? existing.house_no,
        data.tenant_name ?? existing.tenant_name,
        data.tenant_phone ?? existing.tenant_phone,
        data.monthly_rent ?? existing.monthly_rent,
        data.collection_day ?? existing.collection_day,
        nextPhotoUrl,
        data.notes ?? existing.notes,
        id,
      ]
    );

    if ((req.file || req.body.remove_photo === 'true') && existing.photo_url !== nextPhotoUrl) {
      removeLocalPhotoIfOwned(existing.photo_url);
    }

    const { houses } = await fetchHousesWithPayments({ houseId: id });
    res.json({ house: houses[0] });
  } catch (err) {
    if (req.file) {
      removeLocalPhotoIfOwned(`/uploads/${req.file.filename}`);
    }
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError('Invalid house id');
    }

    const result = await pool.query('DELETE FROM houses WHERE id = $1 RETURNING photo_url', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Not Found', message: 'House not found' });
    }

    removeLocalPhotoIfOwned(result.rows[0].photo_url);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.put('/:id/payments', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError('Invalid house id');
    }

    const houseResult = await pool.query('SELECT id, monthly_rent FROM houses WHERE id = $1', [id]);
    if (houseResult.rows.length === 0) {
      return res.status(404).json({ error: 'Not Found', message: 'House not found' });
    }

    const monthlyRent = Number(houseResult.rows[0].monthly_rent || 0);
    const data = validatePaymentPayload(req.body);

    const amountDue = data.amount_due ?? monthlyRent;
    let amountPaid = data.amount_paid;
    if (amountPaid === undefined) {
      amountPaid = data.status === 'paid' ? amountDue : 0;
    }

    let collectionDate = data.collection_date;
    if ((data.status === 'paid' || data.status === 'partial') && !collectionDate) {
      collectionDate = new Date().toISOString().slice(0, 10);
    } else if (data.status === 'pending' || data.status === 'overdue') {
      collectionDate = data.collection_date;
    }

    await pool.query(
      `INSERT INTO rent_payments
        (house_id, billing_month, status, amount_due, amount_paid, collection_date, payment_method, notes, updated_at)
       VALUES ($1, $2::date, $3, $4, $5, $6::date, $7, $8, NOW())
       ON CONFLICT (house_id, billing_month)
       DO UPDATE SET
         status = EXCLUDED.status,
         amount_due = EXCLUDED.amount_due,
         amount_paid = EXCLUDED.amount_paid,
         collection_date = EXCLUDED.collection_date,
         payment_method = EXCLUDED.payment_method,
         notes = EXCLUDED.notes,
         updated_at = NOW()`,
      [
        id,
        data.billing_month,
        data.status,
        amountDue,
        amountPaid,
        collectionDate,
        data.payment_method,
        data.notes,
      ]
    );

    const { houses } = await fetchHousesWithPayments({ houseId: id });
    res.json({ house: houses[0] });
  } catch (err) {
    next(err);
  }
});

export default router;
