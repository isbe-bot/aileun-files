# AILEUN Files

> Local-first uploaded file ledger for VPS file provenance and categorization.

AILEUN Files is part of the AILEUN local resource management suite: small, auditable tools that sit between OpenClaw, Mission Control, and a VPS runtime.

## Why it exists

Users upload documents, screenshots, audio notes, datasets, PDFs, archives, and business files into the AI system. Those files need more than a random folder path. AILEUN Files records:

- what file arrived;
- where it physically lives on disk;
- who/what it came from;
- what category it belongs to;
- what lifecycle stage it is in;
- what hash proves its identity;
- what tags or metadata help Mission Control display it.

## Current status

This repository is a **Phase 1 baseline**. It is safe to deploy as a CLI/SQLite ledger utility. It is not yet a daemon, upload server, or OpenClaw plugin.

Safety note: Phase 1 can copy files into the managed runtime when `--copy` is used, but it does not delete, mutate, publish, or transmit user files.

## Requirements

- Linux/macOS VPS or workstation
- Node.js `>=22.0.0`
- No npm dependencies required in Phase 1

`node:sqlite` is still marked experimental by Node.js, so commands may print an experimental warning on stderr.

## Install from source

```bash
git clone https://github.com/isbe-bot/aileun-files.git
cd aileun-files
npm test
npm run build
```

Optional local symlink:

```bash
mkdir -p ~/.local/bin
ln -sf "$PWD/bin/filectl.js" ~/.local/bin/filectl
filectl --help
```

## VPS runtime layout

By default, runtime data is written to `./runtime` inside the repo for development. For VPS deployment:

```bash
export AILEUN_FILES_RUNTIME=/srv/aileun/runtime/files
node bin/filectl.js init --json
```

Runtime data is ignored by Git and should be backed up separately.

## CLI commands

- `filectl init`
- `filectl status`
- `filectl register --path <file>`
- `filectl list`
- `filectl show <file_id>`
- `filectl locate <file_id>`

Every command supports `--json` for automation.

## Quickstart

```bash
npm run format
npm run format:check
npm test
npm run build
npm run smoke
```

Try the CLI:

```bash
printf 'hello upload\n' > /tmp/hello-upload.txt
node bin/filectl.js init --json
node bin/filectl.js register --path /tmp/hello-upload.txt --source-type upload --source-ref telegram:4907 --tag demo --copy --json
node bin/filectl.js list --json
node bin/filectl.js show <file_id> --json
node bin/filectl.js locate <file_id> --json
```

## Categories

Phase 1 supports:

- `document`
- `image`
- `audio`
- `video`
- `archive`
- `data`
- `code`
- `report`
- `unknown`

If no category is provided, `filectl` infers it from MIME type and filename extension.

## Lifecycle stages

Phase 1 supports AILEUN's data/file lifecycle language:

- `inbound`
- `raw`
- `staged`
- `canonical`
- `processed`
- `approved`
- `published`
- `exported`
- `archived`
- `quarantine`

Default registration stage is `raw`.

## SQLite ledger tables

- `managed_files`
- `file_locations`
- `file_events`
- `file_tags`
- `file_health_snapshots`

All schemas are applied through deterministic migrations in `migrations/`.

## Repository map

```text
.
├── bin/                 # executable CLI entrypoint
├── migrations/          # SQLite migrations
├── src/                 # CLI, config, DB, file logic
├── test/                # node:test coverage
├── testdata/            # valid/invalid metadata fixtures
├── scripts/             # format/build/smoke gates
├── docs/                # deployment/security docs
└── packaging/           # VPS install helper
```

## Deployment posture

Phase 1 is ready to deploy as a CLI/ledger bootstrap tool on a VPS. It opens no network port and installs no daemon. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

Recommended VPS path:

```text
/opt/aileun/aileun-files/       # source checkout
/srv/aileun/runtime/files/      # runtime DB/files
/usr/local/bin/filectl          # symlink to CLI
```

## Testing and quality gates

```bash
npm run format
npm run format:check
npm test
npm run build
npm run smoke
```

## Security model

- Do not commit runtime DBs, `.env`, secrets, private keys, or uploaded files.
- Runtime directories are ignored by Git.
- Secret values should never be stored in file metadata.
- Use `quarantine` for suspicious or untrusted uploads.
- See [`docs/SECURITY.md`](docs/SECURITY.md).

## Roadmap

- Phase 2: intake policy, quarantine workflow, retention, duplicate reports.
- Phase 3: `filed` daemon and Mission Control report API.
- Phase 4: OpenClaw plugin and upload source adapters.
- Phase 5: systemd packaging, backup/restore, import/export.

## License

MIT. See [`LICENSE`](LICENSE).
