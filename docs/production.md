# Running PeakSift in production (V1.0)

The deployment itself — images, HTTPS proxy, Compose stack, start-up — is in
[deploy/README.md](../deploy/README.md). This page is the operator's reference for what the
application expects and provides once it runs.

## Configuration that production enforces

`APP_ENV=production` makes the API **and** the workers refuse to start (naming the setting,
never its value) unless:

- `SECRET_KEY` is a real random secret (not a placeholder; enough variety);
- `FRONTEND_URL` is an explicit `https://` origin — **HTTPS is required** (Secure cookies,
  OAuth redirects);
- `ALLOWED_HOSTS` lists the host names the API answers to (no wildcards);
- `TRUSTED_PROXIES` (if set) lists IPs/CIDRs only — only those may set `X-Forwarded-For` /
  `-Proto`, which also decide the client address used by rate limits;
- `DATABASE_URL`, `REDIS_URL` and `STORAGE_BACKEND` are set explicitly; with local storage
  `MEDIA_ROOT` is absolute; `WORK_ROOT`, if set, is absolute;
- eager Celery is off, rate limiting is on, and the publishing provider is `youtube`.

Validation errors never echo values (`hide_input_in_errors`), and an empty variable means
"unset". Interactive API docs are off in production.

## Storage

- **Media storage** (`STORAGE_BACKEND=local|s3`) holds only finished, persistent media:
  source videos, audio assets, rendered clips and edited shorts. With `s3`, use a
  **private** bucket (never public, no ACLs) and a key limited to that bucket; MinIO, AWS S3
  and Cloudflare R2 work (`S3_PATH_STYLE=true` for MinIO). The HTTP API — owner checks,
  `200`/`206`/`416`, Range — is identical on both backends. An unreachable storage service
  is a `503`, never a "missing file".
- **Scratch** (`WORK_ROOT`, owner-only) holds what a job needs while it runs; each attempt
  has its own directory, removed when it ends. Never back it up.
- **Moving to S3:** `python -m app.cli.media migrate --from local --to s3 --dry-run`, then
  without `--dry-run`, then `verify --checksum`, then switch `STORAGE_BACKEND` (copy-first,
  resumable, never deletes the source). Details in backend/README.md.
- **Deleting:** a project (confirmed by its exact name), an edit or an unused audio file
  removes its rows, then its files; failures are counted and left for
  `python -m app.cli.media cleanup --apply` (run it daily on every worker host; it also
  removes stale scratch and interrupted writes, never anything younger than the job time
  limit). On AWS, add a lifecycle rule aborting incomplete multipart uploads.

## Health

- `GET /health/live` — the process is up (no dependency is touched).
- `GET /health/ready` — PostgreSQL, Redis and storage answer within 5 s; `503` names only the
  unavailable component. External providers (OpenAI, Google) are deliberately not checked.
- `python -m app.cli.health [--ping]` — the worker's equivalent (database, Redis, storage,
  scratch, FFmpeg/ffprobe with libass; `--ping`: a live worker answers over the broker).

## Daily report

`python -m app.cli.report [--hours 24] [--send]` (on a worker host; in the production stack,
`docker compose exec worker …`) answers "is PeakSift working, and does anything need a
person?" for the last day:

- accounts: new, all, suspended;
- for each kind of background work (transcripts, finding moments, clips, Shorts, word timing,
  reframing, B-roll ideas, Auto Edit, visual search, publishing, analytics syncs, data
  downloads): how many finished, failed and are **stuck**: waiting or working with nothing
  happening for longer than that kind's stale setting (`*_STALE_AFTER_SECONDS`). Stuck work is
  not restarted from here: the creator's retry does that;
- scheduled posts past their time by 15 minutes and still waiting (Celery beat is not running);
- storage kept for creators, the worker health checks, and the age of the newest backup in the
  `BACKUP_S3_*` bucket (`backups/<name>/manifest.json`).

**Needs attention** lists stuck work, overdue posts, failed health checks and a missing backup
or one older than `OPS_BACKUP_MAX_HOURS` (26). Failures are counted but not flagged, since a
creator's unreadable upload fails normally. The exit status is 1 when something needs attention,
so cron or an uptime monitor can run it. With `OPS_REPORT_EMAIL` set (it needs an email
provider), Celery beat emails the report every day at `OPS_REPORT_HOUR` (UTC, default 7);
`--send` emails it now. It holds counts, sizes and ages only: never addresses, ids, file names
or errors.

## Logs

JSON lines in production (`ts`, `level`, `logger`, `message`, `request_id`, `task`, `job_id`,
`exception`). Every response carries `X-Request-ID` (kept from the proxy when well formed),
and jobs carry the id of the request that started them, so one id follows a click to the
worker. Credentials, OAuth codes and tokens, signed-URL and upload-session parameters,
cookies and local paths are redacted from every logger; access lines omit query strings.

## Rate limits

Redis fixed windows, `429` with `Retry-After`: login per address (20/min) and per account
(10/15 min), registration per address (10/h), and per user for uploads, transcription,
detection, renders, framing, word timing, YouTube connection and publishing. Budgets are
configurable (`RATE_LIMITS`). If Redis is down, limited endpoints answer `503` instead of
running unlimited.

## Security headers

The frontend sends a Content-Security-Policy that allows only the app and its API (no
third-party origins, no framing, no `eval` in production), plus framing, sniffing, referrer,
permissions and opener protections. The API's responses forbid everything a page could do,
are `no-store` unless they are media, and carry HSTS in production; the proxy adds HSTS for
every page.

## Backups

`python -m app.cli.backup create <dir> --copy-media [--upload]`, `verify <dir>`,
`restore-test <dir>` — a pg_dump plus a manifest of revision, row counts and checksums,
optional media copies and an off-site bucket (`BACKUP_S3_*`), and a disposable restore into a
temporary database and bucket that proves the backup before removing everything. Run
`restore-test` regularly. Details and the disaster-recovery procedure: backend/README.md.

## Email

Password resets need an email provider. Set `MAIL_BACKEND=smtp`, `MAIL_FROM` (an address,
optionally with a name, such as `PeakSift <no-reply@your-domain>`), `SMTP_HOST`, `SMTP_PORT`
and, when the provider needs a login, `SMTP_USERNAME` and `SMTP_PASSWORD` together.
`SMTP_SECURITY` is `starttls` (port 587) or `tls` (port 465), and certificates are always
verified. Production refuses `none` and the development `outbox` backend. Without email,
"Forgot password?" tells people resets are not set up. Messages are plain text, and addresses,
subjects and links are never logged. A reset link works once, for `PASSWORD_RESET_MINUTES`
(30 by default), and only its hash is stored. Email confirmation links work the same way, for
`EMAIL_VERIFICATION_HOURS` (48 by default). The secret travels in the link's fragment, so it
never reaches a server log. Set up SPF and DKIM for the sender's domain with the provider, so
the emails are not marked as spam.

## Who can sign up

`SIGNUP_MODE` is `open` (anyone, the default), `invite` or `closed`. Signing in is never affected.
While sign-ups are invite-only, an account can be created only from an invite link, which names
one email address and works once, for `SIGNUP_INVITE_DAYS` (14 by default). The operator makes
and manages them on the API host:

```bash
python -m app.cli.invites create person@example.com --send   # prints the link; --send emails it
python -m app.cli.invites list                               # invites that can still be used
python -m app.cli.invites revoke person@example.com          # withdraw unused invites
```

Inviting an address again replaces its unused invite. Only a hash of each link's secret is
stored, and the secret travels in the link's fragment. Deleting an account removes the invites
for its address.

## Accounts

The operator looks after accounts on the API host (in the production stack, prefix each command
with `docker compose exec api`):

```bash
python -m app.cli.accounts list [--suspended] [--limit 50]   # newest first: joined, storage, status
python -m app.cli.accounts show person@example.com           # projects, storage, platforms, status
python -m app.cli.accounts suspend person@example.com        # ends every session, refuses sign-in
python -m app.cli.accounts unsuspend person@example.com
python -m app.cli.accounts delete person@example.com --confirm person@example.com
```

A suspended account can't sign in or use the API, and its scheduled posts aren't published when
they come due (they fail with "The account was suspended…"). Nothing is deleted, and lifting the
suspension gives everything back. Only someone who knows the password is told the account is
suspended; a wrong password gets the usual answer. `delete` is the same as the creator's own
"Delete your account" and can't be undone. The commands print addresses, dates, counts and sizes,
never passwords, tokens or storage keys.

## Publishing

Off until configured: [youtube-setup.md](youtube-setup.md). Design and OAuth security:
[publishing.md](publishing.md).

## Performance analytics (V1.4)

Off unless `YOUTUBE_ANALYTICS_ENABLED=true` (requires publishing, the YouTube Analytics API and
the two read-only scopes on the consent screen; see [youtube-setup.md](youtube-setup.md)).
Production refuses `PERFORMANCE_PROVIDER=fake`. Run exactly one Celery **beat** process for the
scheduler (the Compose `beat` service); `python -m app.cli.performance status` shows synced
videos and syncs by status (counts only). Creators can delete collected metrics themselves.

## Known limitations (V1.0)

- Single host with Docker Compose; no Kubernetes, multi-region, CDN, GPU autoscaling or
  custom-domain UI. Scale by raising `WEB_CONCURRENCY` / `CELERY_CONCURRENCY` or adding
  worker replicas.
- Each render on S3 downloads its input into scratch (no worker-side cache); media files are
  copied sequentially by the migration, cleanup and backup tools.
- YouTube only; videos from unverified Google projects stay private; processing completion is
  not observable with the upload-only scope.
- Pattern-based log redaction cannot recognise a secret without a recognisable shape or key
  name — code still never logs secrets in the first place.
