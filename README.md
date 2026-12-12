# template-saas

A containerized starting point for new SaaS projects. It includes a React frontend, an Express API, PostgreSQL, email registration with double opt-in, login, logout, and a local email inbox. All runtime components run in containers. Docker Compose or Podman with a Compose provider is required on the host.

> **Built for Nova Factory**
>
> This template is a perfect match for [Nova Factory](https://github.com/startwind/dark-factory-app).

## Quick start

1. Copy `.env.example` to `.env` and replace `POSTGRES_PASSWORD` with a long random value.
2. Start the services:

   ```sh
   podman compose --profile dev up --build -d
   # Or: docker compose --profile dev up --build -d
   ```

3. Open the application at <http://localhost:8080>, register, and open the confirmation link in the local inbox at <http://localhost:8025>. Then sign in.

The health endpoint is available at <http://localhost:8080/api/health>. Confirmation links expire after 24 hours and can be requested again from the login screen. Sessions expire after seven days. The `postgres_data` volume persists database data between restarts.

```sh
podman compose --profile dev logs -f
podman compose --profile dev down
```

Replace `podman compose` with `docker compose` when using Docker. `down -v` also deletes the database. Podman requires a running machine and an installed Compose provider; profile support may vary by provider.

## First changes

- Update the application name, design and workspace in `frontend/`.
- Set `APP_URL` to the externally accessible origin, including protocol and port. This is used for confirmation links and request-origin validation. If `WEB_PORT` changes, update `APP_URL` too.
- Configure a real SMTP provider and sender in `.env` for deployed environments. `SMTP_SECURE=true` enables implicit TLS (typically port 465); use `false` for STARTTLS (typically port 587). Mailpit starts only with the `dev` profile.
- Add product-specific features, permissions, password reset, account deletion and legal content as needed.

Use a long random alphanumeric database password: it is embedded in a connection URL, so URL-special characters require additional encoding. Changing PostgreSQL credentials in `.env` after the database volume has been initialized does not change existing database credentials.

## Before production

- Provide HTTPS using a reverse proxy, set `APP_URL` to the public HTTPS address and set `COOKIE_SECURE=true`. Restrict access to the web port as appropriate.
- Set `TRUST_PROXY=true` only when exactly one trusted proxy is in front of the API. The included Nginx container is one proxy; review the configuration if additional proxies are used. Rate limits are stored per API process and are not distributed.
- Configure SMTP credentials and a verified sender domain. Mail delivery failures are logged by the API; users can request another confirmation email.
- Set up database backups, monitoring, updates and secret management. The API creates its initial schema on startup; add versioned migrations for future schema changes. Expired sessions and confirmation tokens are rejected but are not automatically deleted.

## Structure

- `frontend/`: React application built with Vite and served by Nginx; `/api/` is proxied internally. `src/` follows Atomic Design: `atoms`, `molecules`, `organisms`, `templates`, and `pages`, with API access in `services`.
- `.agents/skills/frontend/`: shared frontend guidance for Codex and Claude; `.claude/skills/frontend` links to the same skill.
- `backend/`: Express API, bcrypt password hashing, SMTP mail, and random confirmation and session tokens stored as hashes.
- `compose.yaml`: services and persistent PostgreSQL volume. Only the web application and local Mailpit interface are exposed on the host.

The frontend and API use the same origin. State-changing requests must send the matching `Origin` header. Passwords must be at least 12 characters and at most 72 UTF-8 bytes because of bcrypt. Registration and resend responses do not disclose whether an address exists. Sessions use an HttpOnly, SameSite cookie.
