import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { inferCategory } from './schema.js';

function nowIso() {
  return new Date().toISOString();
}

function safeName(name) {
  const ext = path.extname(name).toLowerCase();
  const base = path.basename(name, ext).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
  return `${base}${ext}`;
}

export function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  const data = fs.readFileSync(filePath);
  hash.update(data);
  return hash.digest('hex');
}

export function makeFileId(hash, stat) {
  return `file_${hash.slice(0, 16)}_${stat.size}`;
}

function managedDirFor(config, stage, category) {
  if (stage === 'quarantine') return config.quarantineDir;
  if (stage === 'staged') return config.stagedDir;
  if (stage === 'canonical') return config.canonicalDir;
  if (stage === 'processed') return config.processedDir;
  if (stage === 'exported') return config.exportsDir;
  if (category === 'document') return config.documentsDir;
  return config.rawDir;
}

export function registerFile(db, config, input) {
  const abs = path.resolve(process.cwd(), input.path);
  if (!fs.existsSync(abs)) throw new Error(`file not found: ${abs}`);
  const stat = fs.statSync(abs);
  if (!stat.isFile()) throw new Error(`path is not a file: ${abs}`);

  const hash = sha256File(abs);
  const fileId = makeFileId(hash, stat);
  const originalName = path.basename(abs);
  const category = input.category || inferCategory(originalName, input.mime_type);
  const stage = input.lifecycle_stage;
  const currentName = `${fileId}-${safeName(originalName)}`;
  const targetDir = managedDirFor(config, stage, category);
  const managedPath = path.join(targetDir, currentName);
  const now = nowIso();

  if (input.copy && abs !== managedPath) {
    fs.mkdirSync(targetDir, { recursive: true });
    if (!fs.existsSync(managedPath)) fs.copyFileSync(abs, managedPath);
  }

  const finalPath = input.copy ? managedPath : abs;
  const existsOnDisk = fs.existsSync(finalPath) ? 1 : 0;

  db.exec('BEGIN');
  try {
    const existing = db.prepare('SELECT file_id, hash_sha256 FROM managed_files WHERE file_id = ?').get(fileId);
    db.prepare(
      `INSERT INTO managed_files (
        file_id, original_name, current_name, category, lifecycle_stage, source_type, source_ref,
        original_path, managed_path, mime_type, size_bytes, hash_sha256, status, retention_policy,
        metadata_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(file_id) DO UPDATE SET
        current_name=excluded.current_name,
        category=excluded.category,
        lifecycle_stage=excluded.lifecycle_stage,
        source_type=excluded.source_type,
        source_ref=excluded.source_ref,
        managed_path=excluded.managed_path,
        mime_type=excluded.mime_type,
        status=excluded.status,
        retention_policy=excluded.retention_policy,
        metadata_json=excluded.metadata_json,
        updated_at=excluded.updated_at`,
    ).run(
      fileId,
      originalName,
      currentName,
      category,
      stage,
      input.source_type,
      input.source_ref,
      abs,
      finalPath,
      input.mime_type,
      stat.size,
      hash,
      'registered',
      input.retention_policy,
      JSON.stringify(input.metadata),
      now,
      now,
    );

    db.prepare(
      `INSERT INTO file_locations (file_id, location_type, path, exists_on_disk, observed_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(fileId, input.copy ? 'managed_copy' : 'original', finalPath, existsOnDisk, now);

    db.prepare('DELETE FROM file_tags WHERE file_id = ?').run(fileId);
    for (const tag of input.tags) {
      db.prepare('INSERT OR IGNORE INTO file_tags (file_id, tag, created_at) VALUES (?, ?, ?)').run(fileId, tag, now);
    }

    db.prepare(
      `INSERT INTO file_events (
        event_id, resource_type, resource_id, action, actor_id, actor_type, reason,
        before_hash, after_hash, metadata_json, created_at
      ) VALUES (?, 'file', ?, ?, 'system', 'service', ?, ?, ?, ?, ?)`,
    ).run(
      `evt_${crypto.randomUUID()}`,
      fileId,
      existing ? 'file_reindexed' : 'file_registered',
      input.copy ? 'registered_with_copy' : 'registered_in_place',
      existing?.hash_sha256 || null,
      hash,
      JSON.stringify({ original_path: abs, managed_path: finalPath, source_type: input.source_type }),
      now,
    );

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return getFile(db, fileId);
}

export function listFiles(db, filters = {}) {
  const where = [];
  const params = [];
  if (filters.category) {
    where.push('category = ?');
    params.push(filters.category);
  }
  if (filters.stage) {
    where.push('lifecycle_stage = ?');
    params.push(filters.stage);
  }
  if (filters.sourceType) {
    where.push('source_type = ?');
    params.push(filters.sourceType);
  }

  return db
    .prepare(
      `SELECT file_id, original_name, category, lifecycle_stage, source_type, source_ref,
              managed_path, mime_type, size_bytes, hash_sha256, status, created_at, updated_at
       FROM managed_files
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY updated_at DESC, file_id ASC`,
    )
    .all(...params);
}

export function getFile(db, fileId) {
  const row = db
    .prepare(
      `SELECT file_id, original_name, current_name, category, lifecycle_stage, source_type, source_ref,
              original_path, managed_path, mime_type, size_bytes, hash_sha256, status,
              retention_policy, metadata_json, created_at, updated_at
       FROM managed_files WHERE file_id = ?`,
    )
    .get(fileId);
  if (!row) return null;

  const locations = db
    .prepare('SELECT location_type, path, exists_on_disk, observed_at FROM file_locations WHERE file_id = ? ORDER BY observed_at DESC')
    .all(fileId)
    .map((loc) => ({ ...loc, exists_on_disk: Boolean(loc.exists_on_disk) }));
  const tags = db.prepare('SELECT tag FROM file_tags WHERE file_id = ? ORDER BY tag').all(fileId).map((r) => r.tag);

  return { ...row, metadata: JSON.parse(row.metadata_json), locations, tags };
}

export function getStats(db) {
  const total = db.prepare('SELECT COUNT(1) AS c FROM managed_files').get().c;
  const totalBytes = db.prepare('SELECT COALESCE(SUM(size_bytes), 0) AS c FROM managed_files').get().c;
  const categories = db.prepare('SELECT category, COUNT(1) AS count FROM managed_files GROUP BY category ORDER BY category').all();
  const stages = db.prepare('SELECT lifecycle_stage, COUNT(1) AS count FROM managed_files GROUP BY lifecycle_stage ORDER BY lifecycle_stage').all();
  return { total_files: total, total_bytes: totalBytes, categories, lifecycle_stages: stages };
}

export function getMigrationsCount(db) {
  return db.prepare('SELECT COUNT(1) AS c FROM schema_migrations').get().c;
}
