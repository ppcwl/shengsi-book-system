CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TEXT,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE IF NOT EXISTS souls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  soul_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  species TEXT NOT NULL,
  gender TEXT NOT NULL,
  age INTEGER NOT NULL DEFAULT 0,
  birth_place TEXT NOT NULL,
  identity_title TEXT NOT NULL,
  current_region TEXT NOT NULL,
  life_status TEXT NOT NULL,
  initial_lifespan INTEGER NOT NULL,
  remaining_lifespan INTEGER NOT NULL,
  virtue_points INTEGER NOT NULL DEFAULT 0,
  sin_points INTEGER NOT NULL DEFAULT 0,
  moral_judgement TEXT NOT NULL,
  is_locked INTEGER NOT NULL DEFAULT 0,
  lock_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lifespan_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  soul_id INTEGER NOT NULL,
  change_type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  before_value INTEGER NOT NULL,
  after_value INTEGER NOT NULL,
  reason TEXT NOT NULL,
  operator_user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (soul_id) REFERENCES souls(id),
  FOREIGN KEY (operator_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS death_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  soul_id INTEGER NOT NULL,
  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  reason TEXT NOT NULL,
  operator_user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (soul_id) REFERENCES souls(id),
  FOREIGN KEY (operator_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS reincarnation_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  soul_id INTEGER NOT NULL UNIQUE,
  queue_status TEXT NOT NULL DEFAULT 'queued',
  target_realm TEXT,
  next_identity TEXT,
  next_birth_place TEXT,
  next_initial_lifespan INTEGER,
  scheduled_at TEXT,
  processed_by INTEGER,
  processed_at TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (soul_id) REFERENCES souls(id),
  FOREIGN KEY (processed_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS reincarnation_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  soul_id INTEGER NOT NULL,
  realm TEXT NOT NULL,
  new_identity TEXT NOT NULL,
  new_birth_place TEXT NOT NULL,
  new_initial_lifespan INTEGER NOT NULL,
  operator_user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (soul_id) REFERENCES souls(id),
  FOREIGN KEY (operator_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  module TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  detail_json TEXT NOT NULL,
  operator_user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (operator_user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS backup_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  created_by INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  note TEXT,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_souls_name ON souls(name);
CREATE INDEX IF NOT EXISTS idx_souls_status ON souls(life_status);
CREATE INDEX IF NOT EXISTS idx_souls_species ON souls(species);
CREATE INDEX IF NOT EXISTS idx_souls_region ON souls(current_region);
CREATE INDEX IF NOT EXISTS idx_audit_logs_module ON audit_logs(module);
