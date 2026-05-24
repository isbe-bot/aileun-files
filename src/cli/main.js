import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from '../config.js';
import { ensureRuntimeDirs, openDatabase, applyMigrations } from '../db.js';
import { printResult, fail } from '../output.js';
import { validateRegisterInput } from '../files/schema.js';
import { getFile, getMigrationsCount, getStats, listFiles, registerFile } from '../files/store.js';

function parseArgs(argv) {
  const args = [...argv];
  const flags = { json: false };
  const positionals = [];
  while (args.length) {
    const token = args.shift();
    if (token === '--json') flags.json = true;
    else if (token === '--help' || token === '-h') flags.help = true;
    else if (token === '--path') flags.path = args.shift();
    else if (token === '--category') flags.category = args.shift();
    else if (token === '--stage') flags.lifecycle_stage = args.shift();
    else if (token === '--source-type') flags.source_type = args.shift();
    else if (token === '--source-ref') flags.source_ref = args.shift();
    else if (token === '--mime') flags.mime_type = args.shift();
    else if (token === '--tag') (flags.tags ||= []).push(args.shift());
    else if (token === '--copy') flags.copy = true;
    else positionals.push(token);
  }
  return { flags, positionals };
}

function migrationsDirFromHere() {
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../migrations');
}

function ensureDb(config) {
  ensureRuntimeDirs(config);
  const db = openDatabase(config.dbPath);
  const migrationResult = applyMigrations(db, migrationsDirFromHere());
  return { db, migrationResult };
}

function usage() {
  return [
    'filectl init [--json]',
    'filectl status [--json]',
    'filectl register --path <file> [--category c] [--stage raw] [--source-type upload] [--source-ref id] [--mime type] [--tag tag] [--copy] [--json]',
    'filectl list [--category c] [--stage raw] [--source-type upload] [--json]',
    'filectl show <file_id> [--json]',
    'filectl locate <file_id> [--json]',
  ].join('\n');
}

function formatValidationErrors(errors) {
  return errors.map((e) => `${e.path}: ${e.message}`).join('\n');
}

export async function main(argv) {
  const { flags, positionals } = parseArgs(argv);
  const command = positionals[0];

  if (flags.help || command === 'help') {
    printResult(usage());
    return;
  }
  if (!command) fail(`missing command\n${usage()}`, 2, flags.json);

  const config = loadConfig();
  if (command === 'init') {
    const { db, migrationResult } = ensureDb(config);
    db.close();
    printResult({ ok: true, command: 'init', runtime_dir: config.runtimeDir, db_path: config.dbPath, migrations: migrationResult }, flags.json);
    return;
  }

  const { db } = ensureDb(config);

  if (command === 'status') {
    const stats = getStats(db);
    const migrations = getMigrationsCount(db);
    db.close();
    printResult({ ok: true, command: 'status', runtime_dir: config.runtimeDir, db_path: config.dbPath, schema_migrations: migrations, stats }, flags.json);
    return;
  }

  if (command === 'register') {
    const input = { ...flags, path: flags.path || positionals[1] };
    const validation = validateRegisterInput(input);
    if (!validation.ok) fail(`file registration failed validation\n${formatValidationErrors(validation.errors)}`, 2, flags.json, { errors: validation.errors });
    const file = registerFile(db, config, validation.value);
    db.close();
    printResult({ ok: true, command: 'register', file }, flags.json);
    return;
  }

  if (command === 'list') {
    const files = listFiles(db, { category: flags.category, stage: flags.lifecycle_stage, sourceType: flags.source_type });
    db.close();
    if (flags.json) printResult({ ok: true, command: 'list', count: files.length, files }, true);
    else if (!files.length) printResult('No files registered.');
    else for (const file of files) printResult(`${file.file_id}\t${file.category}\t${file.lifecycle_stage}\t${file.size_bytes}\t${file.managed_path}`);
    return;
  }

  if (command === 'show' || command === 'locate') {
    const fileId = positionals[1];
    if (!fileId) fail(`${command} requires <file_id>`, 2, flags.json);
    const file = getFile(db, fileId);
    db.close();
    if (!file) fail(`file not found: ${fileId}`, 3, flags.json);
    if (command === 'locate') {
      printResult({ ok: true, command: 'locate', file_id: fileId, managed_path: file.managed_path, original_path: file.original_path, locations: file.locations }, flags.json);
    } else {
      printResult({ ok: true, command: 'show', file }, flags.json);
    }
    return;
  }

  db.close();
  fail(`unknown command: ${command}\n${usage()}`, 2, flags.json);
}
