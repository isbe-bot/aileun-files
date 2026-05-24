import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const cli = path.join(root, 'bin', 'filectl.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aileun-files-smoke-'));
const runtime = path.join(tmp, 'runtime');
const sample = path.join(tmp, 'hello.txt');
fs.writeFileSync(sample, 'hello file manager\n');

function run(args, expect = 0) {
  const res = spawnSync('node', [cli, ...args], {
    cwd: root,
    env: { ...process.env, AILEUN_FILES_RUNTIME: runtime },
    encoding: 'utf8',
  });
  if (res.status !== expect) {
    throw new Error(`command failed: filectl ${args.join(' ')}\nstatus=${res.status}\nstdout=${res.stdout}\nstderr=${res.stderr}`);
  }
  return res;
}

try {
  run(['init', '--json']);
  const registered = JSON.parse(run(['register', '--path', sample, '--source-type', 'upload', '--source-ref', 'smoke', '--tag', 'demo', '--copy', '--json']).stdout);
  run(['status', '--json']);
  run(['list', '--json']);
  run(['list', '--category', 'document', '--json']);
  run(['show', registered.file.file_id, '--json']);
  run(['locate', registered.file.file_id, '--json']);
  run(['register', '--path', '/definitely/missing/file.txt', '--json'], 1);
  console.log('smoke: ok');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
