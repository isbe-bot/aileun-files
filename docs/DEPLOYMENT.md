# Deployment Guide

This guide deploys `aileun-files` as a Phase 1 CLI/SQLite ledger tool on a VPS.

## 1. Clone

```bash
sudo mkdir -p /opt/aileun
sudo chown "$USER":"$USER" /opt/aileun
git clone https://github.com/isbe-bot/aileun-files.git /opt/aileun/aileun-files
cd /opt/aileun/aileun-files
```

For ISBE internal SSH deployments, the equivalent remote is `git@github-isbe:isbe-bot/aileun-files.git`.

## 2. Verify

```bash
npm run format:check
npm test
npm run build
npm run smoke
```

## 3. Prepare runtime directory

```bash
sudo mkdir -p /srv/aileun/runtime/files
sudo chown -R "$USER":"$USER" /srv/aileun/runtime/files
export AILEUN_FILES_RUNTIME=/srv/aileun/runtime/files
node bin/filectl.js init --json
```

## 4. Install CLI symlink

```bash
sudo ln -sf /opt/aileun/aileun-files/bin/filectl.js /usr/local/bin/filectl
filectl --help
```

## Current deployment boundary

Phase 1 is safe to deploy as a CLI/ledger utility. It does not install a daemon, systemd unit, upload endpoint, OpenClaw plugin, or network listener.

## Backup

Back up the runtime directory:

```bash
tar -C /srv/aileun/runtime/files -czf aileun-files-runtime-backup.tgz .
```

## Upgrade

```bash
cd /opt/aileun/aileun-files
git pull --ff-only
npm test
export AILEUN_FILES_RUNTIME=/srv/aileun/runtime/files
node bin/filectl.js init --json
```
