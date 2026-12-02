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

## Still to build (ranked)

3. **Legal details from configuration.** The terms and the privacy policy are drafts with
   placeholders such as `[PeakSift legal entity]`, `[contact email]`, `[country]`, the minimum
   age, the liability cap and the AI and hosting providers. They should be filled from the
   operator's settings, and a production check should refuse to start while any is missing.
4. **Email verification** (optional for launch): confirm the address on sign-up, so password
   resets reach the real owner.
5. **Data export** (optional for launch): download a copy of your projects and media. The privacy
   policy currently asks creators to write in for a copy.

## Only the owner can do

- **Legal entity, contact email, country and courts, minimum age, liability cap, backup retention
  days and the list of providers**: the facts that fill the legal pages. A lawyer should review
  both drafts.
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
- **Monitoring**: someone watching the health checks, logs and backups after launch.
