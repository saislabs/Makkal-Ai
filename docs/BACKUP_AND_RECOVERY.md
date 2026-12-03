# MAKKAL AI – Backup & Disaster Recovery Runbook

## Overview
MAKKAL AI stores public service metadata, welfare schemes, AI knowledge rules, feedback records, and audit trails in Cloud Firestore, plus binary uploads and import archives in Firebase Storage. Citizen AI chat messages remain strictly zero-retention and are never persisted.

## Automated & On-Demand Catalog Backups

### 1. API Snapshot Export & Catalog Export (Admin Portal)
- **Catalog Export (`GET /api/admin/export`)**: Available to `EDITOR`+ roles. Supports CSV (`?format=csv`, formula-neutralized with UTF-8 BOM and RFC-4180 quoting) and JSON (`?format=json`) for `services`, `schemes`, or `all`.
- **Full System Snapshot (`GET /api/admin/backup`)**: Restricted to `SUPER_ADMIN`. Exports versioned JSON across `services`, `schemes`, `categories`, `departments`, `documents`, `knowledgeBase`, `governmentSources`, and `systemSettings` and appends an immutable entry to `auditLogs`.
- **Snapshot Validation & Merge Restore (`POST /api/admin/backup`)**: Restricted to `SUPER_ADMIN` with CSRF + body validation. Always run `{ "dryRun": true, "snapshot": ... }` before committing `{ "dryRun": false }`.

### 2. CLI Snapshot Utility (`scripts/backup-firestore.mjs`)
Against local Firebase Emulators (`FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`):
```powershell
node scripts/backup-firestore.mjs export --out backups/staging-snapshot.json
node scripts/backup-firestore.mjs restore --in backups/staging-snapshot.json --dry-run
```

Against a dedicated **staging** GCP project (`makkal-ai-staging`, never production without explicit change window):
```powershell
gcloud firestore export gs://makkal-ai-staging-backups/$(Get-Date -Format "yyyy-MM-dd") --project=makkal-ai-staging
```

## Recovery Objectives & Procedure
- **Target RPO:** 24 hours (daily scheduled snapshot export prior to bulk imports or releases).
- **Target RTO:** < 30 minutes for catalog restore via `POST /api/admin/backup` or `gcloud firestore import`.
- **Rollback Steps:**
  1. Verify integrity of the latest snapshot with `--dry-run`.
  2. Restore catalog collections cleanly using `merge: true` or staged batch re-import.
  3. Confirm public `/api/public/services` and `/api/public/schemes` return only `status == "published"` records.
  4. Verify `auditLogs` preserves recovery audit trace.
