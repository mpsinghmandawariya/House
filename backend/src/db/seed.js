import { pool } from '../config/db.js';
import { getSevenMonthWindow, getScheduledCollectionDate } from '../utils/months.js';

const SAMPLE_HOUSES = [
  {
    house_no: 'H-101',
    tenant_name: 'Aarav Sharma',
    tenant_phone: '+91 98765 43210',
    monthly_rent: 18500,
    collection_day: 5,
    photo_url: '/sample-assets/house-1.svg',
    notes: '2BHK ground floor corner house with covered parking.',
    statuses: ['paid', 'paid', 'paid', 'paid', 'paid', 'paid', 'paid'],
  },
  {
    house_no: 'H-102',
    tenant_name: 'Priya Nair',
    tenant_phone: '+91 98201 11450',
    monthly_rent: 22000,
    collection_day: 3,
    photo_url: '/sample-assets/house-2.svg',
    notes: '3BHK villa unit, prefers UPI bank transfer.',
    statuses: ['paid', 'paid', 'paid', 'partial', 'paid', 'paid', 'pending'],
  },
  {
    house_no: 'H-103',
    tenant_name: 'Rohan Verma',
    tenant_phone: '+91 99104 77812',
    monthly_rent: 15000,
    collection_day: 7,
    photo_url: '/sample-assets/house-3.svg',
    notes: '1BHK garden cottage.',
    statuses: ['paid', 'paid', 'overdue', 'paid', 'paid', 'overdue', 'overdue'],
  },
  {
    house_no: 'H-201',
    tenant_name: 'Meera Kapoor',
    tenant_phone: '+91 97112 65009',
    monthly_rent: 25000,
    collection_day: 1,
    photo_url: '/sample-assets/house-4.svg',
    notes: 'Duplex residence, annual lease renewed.',
    statuses: ['paid', 'paid', 'paid', 'paid', 'paid', 'paid', 'paid'],
  },
  {
    house_no: 'H-202',
    tenant_name: 'Vikram Deshmukh',
    tenant_phone: '+91 98450 33921',
    monthly_rent: 19500,
    collection_day: 10,
    photo_url: '/sample-assets/house-5.svg',
    notes: '2BHK first floor with balcony.',
    statuses: ['paid', 'partial', 'paid', 'paid', 'paid', 'pending', 'pending'],
  },
  {
    house_no: 'H-203',
    tenant_name: 'Ananya Iyer',
    tenant_phone: '+91 96321 88410',
    monthly_rent: 21000,
    collection_day: 5,
    photo_url: '/sample-assets/house-6.svg',
    notes: '2BHK east-facing house.',
    statuses: ['paid', 'paid', 'paid', 'paid', 'overdue', 'paid', 'paid'],
  },
];

export async function seedIfEmpty() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM houses');
  if (rows[0].count > 0) {
    return false;
  }

  const { allMonths } = getSevenMonthWindow(new Date());
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    for (const house of SAMPLE_HOUSES) {
      const insertHouse = await client.query(
        `INSERT INTO houses (house_no, tenant_name, tenant_phone, monthly_rent, collection_day, photo_url, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          house.house_no,
          house.tenant_name,
          house.tenant_phone,
          house.monthly_rent,
          house.collection_day,
          house.photo_url,
          house.notes,
        ]
      );

      const houseId = insertHouse.rows[0].id;

      for (let idx = 0; idx < allMonths.length; idx += 1) {
        const month = allMonths[idx];
        const status = house.statuses[idx] || 'pending';
        const scheduledDate = getScheduledCollectionDate(month.billingMonth, house.collection_day);
        const amountPaid =
          status === 'paid'
            ? house.monthly_rent
            : status === 'partial'
              ? Math.round(house.monthly_rent * 0.5)
              : 0;
        const collectionDate = status === 'paid' || status === 'partial' ? scheduledDate : null;
        const paymentMethod = status === 'paid' || status === 'partial' ? 'Bank Transfer' : '';

        await client.query(
          `INSERT INTO rent_payments
            (house_id, billing_month, status, amount_due, amount_paid, collection_date, payment_method, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            houseId,
            month.billingMonth,
            status,
            house.monthly_rent,
            amountPaid,
            collectionDate,
            paymentMethod,
            status === 'partial' ? 'Half rent received; balance promised next week.' : '',
          ]
        );
      }
    }

    await client.query('COMMIT');
    console.log('Seeded initial houses and 6-month rent payment history.');
    return true;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Allow running `npm run seed` directly
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  import('./init.js').then(async ({ initializeDatabase }) => {
    try {
      await initializeDatabase({ seed: true });
      process.exit(0);
    } catch (err) {
      console.error('Seed failed:', err);
      process.exit(1);
    }
  });
}
