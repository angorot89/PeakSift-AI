# Launch readiness

Written 2 December 2026. This lists what PeakSift needs before real creators can sign up and use it,
what is done, and what only the owner can supply. It complements `docs/production.md` (how the
server runs) and `deploy/README.md` (how to deploy it).

## Already in place

- **Production server.** Strict configuration when `APP_ENV=production`, health checks, redacted
  JSON logs with request ids, Redis rate limits, security headers, a non-root container stack
  behind HTTPS, private S3-compatible storage, and verifiable backups with restore tests
  (`docs/production.md`).
- **Security.** Argon2id passwords, an HttpOnly session cookie, owner checks on every resource,
  encrypted platform tokens, upload-only YouTube access with read-only analytics as a separate,
  optional permission.
- **Product.** Upload → transcript → moments → Shorts → editor → publishing, plus scheduling,
  analytics, brands, templates and the assistant. All are tested, and the editor passes an
  accessibility audit.
- **Your data.** A data page (`/privacy`), a privacy policy, terms, project deletion with every
  file, analytics deletion, and platform disconnects that revoke access.
- **Repository.** `main` requires the four CI checks, and pull requests can auto-merge.

## Built for launch

1. **Account controls**: built 2 December 2026.
   - **Password change:** Settings → Password changes the password and signs out every other
     device. A new `session_version` is carried in the session token and raised by every
     password change.
   - **Account deletion:** Settings → Delete your account is confirmed with the password. Every
     row and file is removed, rows first and files second, as for a project; leftovers go to
     `app.cli.media cleanup`. Platform tokens are revoked (best effort). Nothing is changed on
     YouTube, TikTok or Instagram. This makes the privacy policy's "until you delete … your
     account" true, and it is what Google's API data policy expects from apps that hold YouTube
     access.
2. **Forgotten passwords**: built 2 December 2026. "Forgot password?" on the login page emails a
   reset link that works once, for 30 minutes, and replaces any earlier link. Only a hash of its
   secret is stored, and the secret travels in the link's fragment, so it never reaches a log.
   The answer is the same whether or not an account exists, and the email is sent after the
   response, so timing doesn't tell either. Using the link signs out every session. It needs an
   email provider configured by the operator (`docs/production.md#email`); without one, the page
   says resets are not set up.
3. **Legal details from configuration**: built 2 December 2026. The Terms of Service and the
   Privacy Policy take their company facts from the operator's `LEGAL_*` settings
   (`frontend/lib/legal.ts`), which are compiled into those static pages:
   - `LEGAL_ENTITY`: the company's name
   - `LEGAL_CONTACT_EMAIL` and `LEGAL_POSTAL_ADDRESS`
   - `LEGAL_COUNTRY` and `LEGAL_COURTS`: the governing law and the city of the courts
   - `LEGAL_MINIMUM_AGE`: 13 to 21
   - `LEGAL_LIABILITY_CAP`
   - `LEGAL_BACKUP_DAYS`: how long backups are kept
   - `LEGAL_HOSTING_PROVIDER` and `LEGAL_STORAGE_PROVIDER`
   - `LEGAL_AI_PROVIDERS`: the AI providers used in production

   A missing or unusable fact shows as a labelled `[placeholder]`. The production image refuses
   to build until every fact is set (`frontend/scripts/check-legal.mts`, run when
   `LEGAL_REQUIRED=true`, as in the production Compose file), and it names the settings only.
   The pages keep their "Draft for legal review" notice until `LEGAL_REVIEWED=true`, which only
   takes effect once every fact is set. `LEGAL_UPDATED` is their "last updated" date.
4. **Email confirmation**: built 2 December 2026. After sign-up, and on request, PeakSift emails a
   confirmation link (`/verify-email#token=…`). It works once, for 48 hours
   (`EMAIL_VERIFICATION_HOURS`), and replaces earlier links. As with resets, only a hash is stored
   and the secret travels in the fragment. The link works signed in or not, on any device.
   Confirming is never required to use PeakSift. While the address isn't confirmed, Home shows a
   quiet note and Settings → Email shows its status, each with "Email me a link". Nothing is shown
   when the server can't send email.
5. **Download your data**: built 2 December 2026. Settings → Download your data makes one ZIP in
   the background (`services/data_export.py`). It holds the account, every project's facts
   (videos, transcripts, moments, clips, Shorts and their settings, audio, visuals, Auto Edit
   plans), brands, templates, publishing history, analytics, conversations and every media file,
   with a README. Columns that could hold a secret or an internal handle are left out by name:
   passwords, tokens, ciphertext, session URIs, storage keys, task ids, fingerprints and
   vectors. The archive is private (`exports/<id>.zip`) and only its owner can download it, for
   `DATA_EXPORT_DAYS` (7). A newer one replaces it, and it's deleted when it expires, with the
   account, or by `app.cli.media cleanup`. Missing media is listed in the README rather than
   hidden.

6. **A storage allowance per creator**: built 2 December 2026. `CREATOR_STORAGE_BYTES` (50 GiB
   by default, `0` for no limit) caps what each creator keeps: source videos, clips, Shorts,
   music, sounds and visuals, summed from their recorded sizes
   (`services/storage_allowance.py`). Files PeakSift makes for itself (transcription audio,
   thumbnails, the temporary data archive) don't count. A new upload or library import is
   refused (`413`) before its body arrives when the creator is already full, or when its
   announced size would take them past the allowance; the message says how much is used and how
   to make room. Renders are never refused, since they finish the creator's own work, but they
   count towards the next upload. Settings → Storage shows usage by kind with a meter, a note
   from 90%, and what still works when full (`GET /me/storage`).

7. **Who can sign up**: built 7 December 2026. `SIGNUP_MODE` is `open` (the default), `invite`
   or `closed`, so the launch can start with invited creators only. Invite links name one
   address and work once, for `SIGNUP_INVITE_DAYS` (14); the operator makes, lists and
   withdraws them with `python -m app.cli.invites` (`--send` emails them). Only a hash is stored
   and the secret travels in the fragment, as for resets. The sign-up page says plainly when
   sign-ups are closed or invite-only, and fills in the invited address. Signing in is never
   affected, and deleting an account removes the invites for its address
   (`docs/production.md#who-can-sign-up`).
8. **Error pages**: built 3 December 2026. A page that fails shows "This page stopped working"
   with Try again, a way home and the server's reference for support, never the error's message.
9. **Looking after accounts**: built 8 December 2026. `python -m app.cli.accounts` lists
   accounts (joined, storage, status), shows one, suspends or unsuspends it, and deletes it on
   request (the address repeated with `--confirm`). A suspension ends every session, refuses
   sign-in and the API, and holds the account's scheduled posts; nothing is deleted
   (`docs/production.md#accounts`).
10. **A daily report for the operator**: built 8 December 2026. `python -m app.cli.report`
    counts the last day's sign-ups and finished, failed and stuck work of every kind, and flags
    stuck jobs, scheduled posts beat never released, failed health checks and a missing or old
    backup. It exits 1 when something needs attention, and with `OPS_REPORT_EMAIL` set it is
    emailed every morning (`docs/production.md#daily-report`).

All the build items are done; what's left is the owner's.

## Only the owner can do

- **Legal entity, contact email, postal address, country and courts, minimum age, liability cap,
  backup retention days, and the hosting, storage and AI providers**: the `LEGAL_*` settings in
  `deploy/.env` (item 3). Then have a lawyer review both pages and set `LEGAL_REVIEWED=true`.
- **A domain and hosting**: the server, a managed PostgreSQL, Redis, S3-compatible storage, and
  the HTTPS certificate (`deploy/README.md`).
- **Google OAuth verification** for the `youtube.upload` scope, and for the read-only analytics
  scopes if offered. Google requires the app's home page, privacy policy and terms URLs, a
  demonstration video, and usually a security assessment for restricted scopes. Until verified,
  only test users can connect.
- **TikTok and Meta app review** before TikTok or Instagram publishing is switched on for
  everyone. Each stays off until its own setting enables it.
- **An email provider** for password resets (item 2), with SPF and DKIM set up for the sender's
  domain.
- **The storage allowance**: set `CREATOR_STORAGE_BYTES` to what your storage budget allows per
  creator (item 6).
- **Who can sign up at launch**: `SIGNUP_MODE` (item 7), and the invites to send.
- **Monitoring**: set `OPS_REPORT_EMAIL` (item 10) and read the report each morning, point an
  uptime monitor at `/health/ready`, and schedule `app.cli.backup create --upload` and
  `app.cli.media cleanup --apply` daily.
