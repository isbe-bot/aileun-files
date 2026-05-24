# Security

## Data handled

`aileun-files` stores local operational metadata in SQLite and, when `--copy` is used, copies uploaded files into the managed runtime directory.

## Do not commit

- `runtime/`
- uploaded files
- `*.sqlite`, `*.db`, WAL/SHM files
- `.env`
- `.secrets/`
- private keys or certificates
- logs containing private operational data

## Network exposure

Phase 1 has no daemon and opens no network port. It is CLI-only.

## Secrets

Secret values must not be stored in file metadata, tags, source refs, or filenames.

## Suspicious uploads

Use lifecycle stage `quarantine` for suspicious files. Future phases will add policy gates, file type rules, malware scanning hooks, and retention workflows.
