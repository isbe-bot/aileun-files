# AILEUN Files Manager Development Plan

AILEUN Files governs user-uploaded and system-ingested files on a VPS.

## Product positioning

Files Manager is the local-first file provenance and location ledger for AILEUN/OpenClaw/Mission Control environments. It records what was uploaded, where it physically lives, how it is categorized, what lifecycle stage it belongs to, and what evidence proves its identity.

## Non-negotiables

1. Raw uploads must have provenance.
2. Physical filesystem location must be queryable.
3. Every registered file gets a stable ID and SHA-256 hash.
4. Categories and lifecycle stages must be explicit.
5. Secret values are never stored in the ledger.
6. Runtime data is never committed to Git.
7. Mission Control should consume structured state instead of scraping upload folders.

## Phase 1 — CLI and ledger baseline

- Repo scaffold.
- Runtime directory model.
- SQLite migrations.
- `filectl init/status/register/list/show/locate`.
- File hash, size, MIME, category, lifecycle stage, source reference, tags, and location tracking.
- Optional copy into managed runtime folder.
- JSON output and automation-safe JSON errors.
- Tests, build, smoke, CI, docs, deployment guide.

## Phase 2 — Intake policies and quarantine

- File size/type allow/deny policies.
- Quarantine workflow.
- Duplicate detection reports.
- Retention policy model.
- Promotion between lifecycle stages.

## Phase 3 — API and Mission Control contracts

- `filed` daemon.
- `/v1/files`, `/v1/reports/summary`, `/v1/reports/recent-events`, `/v1/reports/needs-attention`.
- Scoped local API tokens.

## Phase 4 — OpenClaw plugin and upload integration

- OpenClaw tools for file registration, search, locate, and reports.
- Telegram/upload source adapters.
- Artifact provenance integration with CORTEX and ENGRAM.

## Phase 5 — Packaging and release hardening

- systemd unit.
- install/upgrade scripts.
- backup/restore/export/import.
