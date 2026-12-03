# Security and privacy launch checklist

This repository is a demo application. The measures below reduce risk, but do not make it certified, penetration-tested, or legally compliant by themselves.

## Security changes in this codebase

- Browser sessions use an `HttpOnly` cookie; the frontend no longer stores or sends the JWT from `localStorage`.
- Cookie-authenticated writes require an allowed `Origin`. CORS uses exact configured origins and credentials.
- Login and registration have per-process attempt limits. They are a backstop only: configure equivalent limits at the trusted proxy/WAF, especially when running multiple API workers or replicas.
- API responses are not cacheable; the API sets common security headers and HSTS in production.
- Production startup rejects weak JWT secrets, non-HTTPS/localhost frontend origins, frozen demo time, and seeded demo accounts. API documentation is disabled in production.
- Existing demo membership/payment simulation is browser-only. It is not a payment, subscription, authorization, or source of truth for any real entitlement.

## Production configuration

Set these as hosting-provider secrets/environment variables. Do not put production secrets in the repository, frontend variables, build arguments, or logs.

```text
APP_ENV=production
DATABASE_URL=<private production MySQL URL>
JWT_SECRET=<at least 32 random bytes; generate with Python: python -c "import secrets; print(secrets.token_urlsafe(48))">
CORS_ORIGINS=https://app.example.com
SESSION_COOKIE_SECURE=true
SESSION_COOKIE_SAMESITE=lax
JWT_EXPIRE_HOURS=2
APP_NOW=
```

Prefer serving the frontend and API on the same site (for example `app.example.com` and `api.example.com`) so `SameSite=Lax` works. If they must be cross-site, configure `SESSION_COOKIE_SAMESITE=none` and HTTPS, then verify browser third-party-cookie behavior; a same-site custom domain or reverse proxy is more reliable. Never set cookie security off in production.

Set `VITE_API_URL` in the frontend's production build environment to the HTTPS API base ending in `/api` (or a same-origin `/api` reverse-proxy path). The production Vite build now fails if this is missing or points to plain HTTP. Configure HTTPS redirects and HSTS on the frontend host as well; backend response headers do not configure the static frontend host.

Set `VITE_SUPPORT_PHONE` in the frontend build environment to the public assistance phone in international format. It appears as a tap-to-call link in Settings → Help & Support and on the privacy notice. It is public build-time information, not a secret.

The production frontend build also requires accurate values for `VITE_PRIVACY_CONTROLLER_NAME`, `VITE_PRIVACY_CONTACT_EMAIL`, `VITE_PRIVACY_PURPOSES`, `VITE_PRIVACY_LEGAL_BASIS`, `VITE_PRIVACY_RECIPIENTS`, `VITE_PRIVACY_HOSTING_LOCATION`, `VITE_PRIVACY_RETENTION`, `VITE_PRIVACY_TRANSFERS`, `VITE_PRIVACY_CNDP_REFERENCE`, and `VITE_PRIVACY_EFFECTIVE_DATE` (`YYYY-MM-DD`). These are public build-time notice text, not secrets. Get the facts and legal wording reviewed for the actual deployment; do not fill them with guesses.

Use HTTPS at the public edge, keep the database private, create a dedicated database account with only the permissions needed by the running app, restrict database ingress, rotate secrets, and maintain encrypted backups with tested restoration. The runtime account needs data operations, not schema-changing privileges. For a local MySQL setup, create it after initializing the demo database and replace the password with a unique value:

```sql
CREATE USER 'airport_app'@'localhost' IDENTIFIED BY 'replace-with-a-unique-password';
GRANT SELECT, INSERT, UPDATE, DELETE ON airport_manager.* TO 'airport_app'@'localhost';
```

Use the narrowest host/network rule available for production instead of `localhost`. Configure edge rate limits for `/api/auth/login` and `/api/auth/register`. The in-memory app limiter resets on restart and is not shared across workers. It keys off the connection address seen by the API; configure trusted proxy forwarding correctly, and never trust arbitrary client-supplied `X-Forwarded-For` values. If the host does not expose a verified client address, rely on its managed edge limiter rather than treating all proxied users as one client.

**Do not run the demo SQL scripts against production.** `database/01_schema.sql` drops and recreates the database, and scripts 05–06 insert fictitious passenger records and accounts with publicly documented passwords. Production needs a reviewed, non-destructive migration and a clean database. The API intentionally refuses to start in production if the demo account emails are present.

## Before collecting real passenger information

- The app provides a French privacy-notice page at `/confidentialite` and a signed-in account-data export under Paramètres → Mes informations. The export covers the account, passenger or employee profile, bookings and baggage, favorites, saved locations, notifications, and browser alert preferences; it excludes the password hash and session credentials.
- A signed-in user can immediately delete their account after confirming the current password. MySQL cascades deletion through the account, profile, booking, baggage, favorites, saved-location, and notification records; shared broadcast alerts and flight audit entries remain with the creator reference removed. The demo has no automatic time-based purge, so account data otherwise remain until the user deletes the account or the operator cleans the demo database.
- The production frontend build requires the notice metadata listed in the production environment configuration. Supply reviewed, accurate values; these build-time variables are public page content, never secrets. The notice is a technical starting point and does not establish legal compliance.

- Decide the legal entity/controller, privacy contact, user countries, data purposes, fields, retention periods, hosting locations, and all processors/subprocessors.
- Publish an accurate privacy notice before collection. It must identify the controller, purposes, recipients, mandatory/optional fields, applicable rights, how to exercise them, and the applicable CNDP receipt/authorization reference where required. Do not publish a placeholder as if it were final.
- Determine and complete the applicable CNDP declaration/authorization and any cross-border transfer procedure before processing real data. Obtain Moroccan privacy/legal advice for the specific deployment and contracts.
- Minimize the data collected. Keep nationality and phone optional unless a documented purpose requires them. Define deletion/retention handling, access/rectification requests, incident response, vendor agreements, and support contact.
- Do not enter real passenger, employee, flight-booking, payment, or identity data in the demo database. Do not collect or store payment-card details; use a compliant payment provider if a real paid plan is introduced, and confirm entitlements only from verified server-side provider events.
- Review consumer-facing claims, prices, cancellation/refund terms, and any airport/airline branding or affiliation with qualified counsel before launch.

The CNDP states that personal-data processing generally requires prior notification, with authorization/transfer procedures in specific cases. Requirements depend on the actual processing and hosting arrangement; this checklist is not legal advice.

## Sources

- [CNDP: notifying a processing activity](https://www.cndp.ma/notifier-un-traitement/)
- [CNDP: website compliance and information to users](https://www.cndp.ma/conformite-des-sites-web/)
- [CNDP: conditions and controller obligations](https://www.cndp.ma/conditions/)
- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
