CREATE TABLE IF NOT EXISTS houses (
  id SERIAL PRIMARY KEY,
  house_no VARCHAR(50) NOT NULL UNIQUE,
  tenant_name VARCHAR(120) NOT NULL,
  tenant_phone VARCHAR(30) DEFAULT '',
  monthly_rent NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (monthly_rent >= 0),
  collection_day INTEGER NOT NULL DEFAULT 5 CHECK (collection_day BETWEEN 1 AND 31),
  photo_url TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rent_payments (
  id SERIAL PRIMARY KEY,
  house_id INTEGER NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  billing_month DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'overdue', 'partial')),
  amount_due NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (amount_due >= 0),
  amount_paid NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  collection_date DATE,
  payment_method VARCHAR(40) DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_house_billing_month UNIQUE (house_id, billing_month)
);

CREATE INDEX IF NOT EXISTS idx_rent_payments_house_month
  ON rent_payments (house_id, billing_month DESC);

CREATE INDEX IF NOT EXISTS idx_houses_house_no
  ON houses (house_no);
