import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const cli = path.join(root, 'bin', 'filectl.js');

function run(runtime, args, expect = 0) {
  const res = spawnSync('node', [cli, ...args], {
    cwd: root,
    env: { ...process.env, AILEUN_FILES_RUNTIME: runtime },
    encoding: 'utf8',
  });
  assert.equal(res.status, expect, `filectl ${args.join(' ')} failed: ${res.stderr}`);
  return res;
}

test('CLI lifecycle: init -> register -> status/list/show/locate -> missing file JSON error', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aileun-files-cli-'));
  const runtime = path.join(tmp, 'runtime');
  const sample = path.join(tmp, 'sample.txt');
  fs.writeFileSync(sample, 'sample upload\n');
  try {
    assert.equal(JSON.parse(run(runtime, ['init', '--json']).stdout).ok, true);
    const reg = JSON.parse(run(runtime, ['register', '--path', sample, '--source-type', 'telegram', '--source-ref', 'msg:1', '--tag', 'invoice', '--copy', '--json']).stdout);
    assert.equal(reg.file.category, 'document');
    assert.equal(fs.existsSync(reg.file.managed_path), true);
    assert.equal(JSON.parse(run(runtime, ['status', '--json']).stdout).stats.total_files, 1);
    assert.equal(JSON.parse(run(runtime, ['list', '--category', 'document', '--json']).stdout).count, 1);
    assert.equal(JSON.parse(run(runtime, ['show', reg.file.file_id, '--json']).stdout).file.file_id, reg.file.file_id);
    assert.equal(JSON.parse(run(runtime, ['locate', reg.file.file_id, '--json']).stdout).managed_path, reg.file.managed_path);
    const missing = run(runtime, ['register', '--path', '/definitely/missing/file.txt', '--json'], 1);
    assert.equal(JSON.parse(missing.stderr).ok, false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
