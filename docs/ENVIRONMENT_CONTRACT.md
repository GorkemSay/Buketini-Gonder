# Environment & Runtime Contract — Buketini Gönder

This document defines the platform-agnostic runtime environment variables, HTTP endpoints, OAuth callback URLs, payment webhooks, and bot-protection contract.

> **Security boundary:** Never commit real secrets, tokens, or cloud resource IDs to this repository. Copy `.env.example` to a local `.env` (gitignored) for development, or inject values through your hosting platform's secret manager in production.

## 1. Environment Variables

| Variable | Local Dev | Production | Description |
| --- | --- | --- | --- |
| `APP_URL` | `http://localhost:5173` | `https://<your-domain>` | Public base URL used for OAuth callbacks & checkout return URLs. |
| `SHARE_ORIGIN` | Optional (empty) | Optional (`https://<neutral-domain>`) | Optional neutral secondary domain pointed at the same app so masked `/m/:slug` share links hide the brand domain. |
| `NODE_ENV` | `development` | `production` | Enables strict security defaults (Secure cookies, disables dev mocks, enforces Turnstile). |
| `API_PORT` | `8788` | N/A (serverless) | Local Node dev API listen port (`127.0.0.1`). |
| `LOCAL_DB_PATH` | `.local-db/buketini-gonder.sqlite` | N/A | Local SQLite file path (gitignored). |
| `SESSION_SECRET` | Required for auth | **Required** (32+ random bytes) | HMAC-SHA256 signing key for `bk_session` and `bk_oauth_state` cookies. |
| `GOOGLE_CLIENT_ID` | Optional | Required for Google login | Google OAuth 2.0 Client ID. |
| `GOOGLE_CLIENT_SECRET` | Optional | Required for Google login | Google OAuth 2.0 Client Secret. |
| `APPLE_CLIENT_ID` | Optional | Required for Apple login | Apple Services ID (`client_id`). |
| `APPLE_TEAM_ID` | Optional | Required for Apple login | Apple Developer Team ID. |
| `APPLE_KEY_ID` | Optional | Required for Apple login | Sign in with Apple Key ID. |
| `APPLE_PRIVATE_KEY` | Optional | Required for Apple login | Sign in with Apple `.p8` private key (secret store only). |
| `DEV_MOCK_AUTH` | `false` (`true` for local mock) | **Ignored / blocked** | Enables `POST /api/auth/dev-login` only when `NODE_ENV !== 'production'`. |
| `PAYMENT_PROVIDER` | `mock` or empty | `iyzico`, `lemonsqueezy`, or `paddle` | Active hosted checkout & webhook provider (`mock` is blocked in production). |
| `PAYMENT_API_KEY` | Optional | Required for live checkout | Provider API key. |
| `PAYMENT_SECRET_KEY` | Optional | Required for iyzico | Provider secret key (used by iyzico `IYZWSv2` & webhook signing). |
| `PAYMENT_WEBHOOK_SECRET` | Optional | **Required** for webhooks | Cryptographic HMAC secret for verifying incoming payment webhooks. |
| `TURNSTILE_SITE_KEY` | Optional | Required for bot widget | Public Turnstile widget site key. |
| `TURNSTILE_SECRET_KEY` | Optional (skipped if empty) | **Required** (fails closed `503`) | Server-side Siteverify secret key. |
| `TURNSTILE_HOSTNAMES` | Optional | **Required** (comma-separated) | Allowed production hostnames (`localhost`/`127.0.0.1` are stripped in production). |

## 2. OAuth Callback URLs

Register these exact redirect URIs with your OAuth providers:

- **Google:** `https://<your-domain>/api/auth/callback/google`
- **Apple (form_post):** `https://<your-domain>/api/auth/callback/apple`

## 3. Payment Webhook Endpoints

Configure your payment provider to send signed `POST` webhooks to:

- **iyzico (`X-IYZ-Signature-V3`):** `https://<your-domain>/api/payments/webhook/iyzico`
- **Lemon Squeezy (`X-Signature`):** `https://<your-domain>/api/payments/webhook/lemonsqueezy`
- **Paddle (`Paddle-Signature`):** `https://<your-domain>/api/payments/webhook/paddle`

All webhook handlers verify the raw request body signature before JSON parsing, process `provider_event_id` idempotently, and immediately grant `entitlements` when `status === 'paid'`.

## 4. Bot Protection (Turnstile) Contract

- **Protected endpoints:** `POST /api/gifts` (`action: "create_gift"`) and `POST /api/reports` (`action: "report_gift"`).
- **Token transport:** `X-Turnstile-Token` header, `cf-turnstile-response` header, or JSON body field `turnstileToken` / `cf-turnstile-response` (stripped before Zod validation).
- **Behavior:** Gracefully skipped when `TURNSTILE_SECRET_KEY` is absent in `development`; strictly fails closed (`503` if unconfigured, `403` on missing/invalid token, action mismatch, or hostname mismatch) in `production`.
