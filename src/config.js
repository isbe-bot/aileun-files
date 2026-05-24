import path from 'node:path';

export function loadConfig(overrides = {}) {
  const cwd = process.cwd();
  const runtimeDir = overrides.runtimeDir || process.env.AILEUN_FILES_RUNTIME || path.join(cwd, 'runtime');

  return {
    runtimeDir,
    dbPath: path.join(runtimeDir, 'files.sqlite'),
    inboxDir: path.join(runtimeDir, 'inbox'),
    rawDir: path.join(runtimeDir, 'raw'),
    stagedDir: path.join(runtimeDir, 'staged'),
    canonicalDir: path.join(runtimeDir, 'canonical'),
    processedDir: path.join(runtimeDir, 'processed'),
    documentsDir: path.join(runtimeDir, 'documents'),
    quarantineDir: path.join(runtimeDir, 'quarantine'),
    exportsDir: path.join(runtimeDir, 'exports'),
    auditDir: path.join(runtimeDir, 'audit'),
    healthDir: path.join(runtimeDir, 'health'),
  };
}
