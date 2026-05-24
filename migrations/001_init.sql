CREATE TABLE IF NOT EXISTS managed_files (
  file_id TEXT PRIMARY KEY,
  original_name TEXT NOT NULL,
  current_name TEXT NOT NULL,
  category TEXT NOT NULL,
  lifecycle_stage TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_ref TEXT,
  original_path TEXT NOT NULL,
  managed_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  hash_sha256 TEXT NOT NULL,
  status TEXT NOT NULL,
  retention_policy TEXT NOT NULL DEFAULT 'standard',
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_managed_files_hash_path ON managed_files(hash_sha256, managed_path);
CREATE INDEX IF NOT EXISTS idx_managed_files_category ON managed_files(category, lifecycle_stage);
CREATE INDEX IF NOT EXISTS idx_managed_files_source ON managed_files(source_type, source_ref);
CREATE INDEX IF NOT EXISTS idx_managed_files_status ON managed_files(status, updated_at DESC);

CREATE TABLE IF NOT EXISTS file_locations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_id TEXT NOT NULL,
  location_type TEXT NOT NULL,
  path TEXT NOT NULL,
  exists_on_disk INTEGER NOT NULL,
  observed_at TEXT NOT NULL,
  FOREIGN KEY (file_id) REFERENCES managed_files(file_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_file_locations_file ON file_locations(file_id, observed_at DESC);

CREATE TABLE IF NOT EXISTS file_events (
  event_id TEXT PRIMARY KEY,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  action TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  actor_type TEXT NOT NULL,
  reason TEXT,
  before_hash TEXT,
  after_hash TEXT,
  metadata_json TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_file_events_resource ON file_events(resource_type, resource_id, created_at DESC);

CREATE TABLE IF NOT EXISTS file_tags (
  file_id TEXT NOT NULL,
  tag TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (file_id, tag),
  FOREIGN KEY (file_id) REFERENCES managed_files(file_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS file_health_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT NOT NULL,
  details_json TEXT,
  observed_at TEXT NOT NULL
);
