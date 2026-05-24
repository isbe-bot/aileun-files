import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig } from '../src/config.js';
import { ensureRuntimeDirs, openDatabase, applyMigrations } from '../src/db.js';

const migrationsDir = path.join(process.cwd(), 'migrations');

test('init creates runtime dirs and applies migrations idempotently', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aileun-files-test-'));
  const config = loadConfig({ runtimeDir: path.join(tmp, 'runtime') });
  try {
    ensureRuntimeDirs(config);
    assert.equal(fs.existsSync(config.inboxDir), true);
    assert.equal(fs.existsSync(config.rawDir), true);
    assert.equal(fs.existsSync(config.auditDir), true);
    const db = openDatabase(config.dbPath);
    assert.ok(applyMigrations(db, migrationsDir).appliedNow >= 1);
    assert.equal(applyMigrations(db, migrationsDir).appliedNow, 0);
    const table = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='managed_files'").get();
    assert.equal(table.name, 'managed_files');
    db.close();
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
