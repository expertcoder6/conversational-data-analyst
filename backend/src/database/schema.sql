PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS branches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  branch_code TEXT NOT NULL UNIQUE,
  branch_name TEXT NOT NULL,
  region TEXT NOT NULL,
  city TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  segment TEXT NOT NULL CHECK (segment IN ('Retail', 'SME')),
  branch_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE TABLE IF NOT EXISTS onboarding_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_code TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL,
  branch_id INTEGER NOT NULL,
  segment TEXT NOT NULL CHECK (segment IN ('Retail', 'SME')),
  status TEXT NOT NULL CHECK (status IN ('Approved', 'Rejected', 'Pending')),
  rejection_reason TEXT,
  submitted_at TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transaction_code TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL,
  branch_id INTEGER NOT NULL,
  amount REAL NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('Credit', 'Debit')),
  transacted_at TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE INDEX IF NOT EXISTS idx_customers_segment ON customers(segment);
CREATE INDEX IF NOT EXISTS idx_customers_branch_id ON customers(branch_id);
CREATE INDEX IF NOT EXISTS idx_onboarding_submitted_at ON onboarding_applications(submitted_at);
CREATE INDEX IF NOT EXISTS idx_onboarding_segment ON onboarding_applications(segment);
CREATE INDEX IF NOT EXISTS idx_onboarding_branch_status ON onboarding_applications(branch_id, status);
CREATE INDEX IF NOT EXISTS idx_transactions_customer_id ON transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_transacted_at ON transactions(transacted_at);

