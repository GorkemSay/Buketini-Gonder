<div align="center">

# 🌷 Buketini Gönder

**Send someone a LEGO bouquet that never wilts, inside a glass conservatory you can spin, light and fill with snow.**

Buketini Gönder ("send your bouquet") is a free web gift platform. Pick or design interactive 360° 3D LEGO flower bouquets, write a sealed letter, hide little notes between the petals, and share it as a private link or QR code.

[**Live site →**](https://www.buketgonder.workers.dev) · [Support the project ♥](https://kreosus.com/gorkemsay)

![Landing page](docs/screenshots/landing.jpg)

</div>

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [API](#api)
- [Security and privacy](#security-and-privacy)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Support](#support)

## Features

**For the sender**

- 🛍️ **Bouquet shop.** 12 curated bouquets plus 4 glowing, crystal and collector **Special Editions**, all free.
- 🎨 **Custom bouquet builder.** Mix 28 LEGO flowers (up to 5 main and 3 filler varieties, 25 stems), 3 kinds of foliage, 5 wraps and any satin ribbon colour, with a live 3D preview.
- ✉️ **Gift studio.** Combine up to 4 bouquets in one gift and edit the envelope, an opening letter, a personal note per bouquet, a hidden secret note and up to 5 ✦ pins attached to the 3D flowers.
- 🔒 **Optional PIN lock** with a hint, so only the intended person can open the gift.
- 🔗 **Private sharing.** An unguessable link, a downloadable QR code, and an optional "surprise link" mode whose previews never mention a bouquet.
- 👤 **Accounts (optional).** Sign in with Google to edit or delete sent gifts and see how often they were opened.

**For the recipient**

- 💌 A wax-sealed envelope that opens into the letter.
- 🌐 A glass conservatory with bouquets you can drag to rotate 360° and zoom.
- 🌅 Three sky moods (*Sabah Sisi*, *Altın Saat*, *Yıldız Işığı*), snowfall and wind chimes.
- 🧱 A "build it brick by brick" animation that assembles each bouquet piece by piece.

**Everywhere**

- 🇹🇷 Turkish first, with a full 🇬🇧 English translation and a one-tap language switch.
- 📱 Built for phones: 44 px touch targets, lazy-loaded 3D chunks and self-hosted fonts.

## Screenshots

| Bouquet shop | Special Edition preview |
| :---: | :---: |
| ![Shop](docs/screenshots/shop.jpg) | ![Special Edition preview](docs/screenshots/preview.jpg) |
| **Custom builder** | **The recipient's envelope** |
| ![Builder](docs/screenshots/builder.jpg) | ![Envelope](docs/screenshots/envelope.jpg) |
| **Opening letter** | **The opened gift (Yıldız Işığı mood)** |
| ![Letter](docs/screenshots/letter.jpg) | ![Gift](docs/screenshots/gift.jpg) |

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | Vanilla JavaScript (ES modules), [Vite 6](https://vite.dev), [three.js](https://threejs.org) |
| Validation | [zod 4](https://zod.dev), with schemas shared by the browser and the server |
| Backend | A small framework-free API on the standard Web `Request`/`Response` and a minimal SQL adapter |
| Hosting | Cloudflare Workers + Static Assets, D1 (SQLite) and the Workers Rate Limiting binding |
| Local dev | Node's built-in `node:sqlite` and `node:test`, with no extra test framework |
| Bot protection | Cloudflare Turnstile |

The API code has no dependency on any hosting platform. It runs on Cloudflare Workers in production and on a plain Node HTTP server with SQLite locally.

## Getting started

### Requirements

- **Node.js 22.5 or newer**, because the local API uses the built-in `node:sqlite` module.
- npm

### Run it locally

```bash
git clone https://github.com/GorkemSay/Buketini-Gonder.git
```

```bash
cd Buketini-Gonder && npm install
```

```bash
cp .env.example .env
```

In `.env`, set `SESSION_SECRET` to a long random string. To skip OAuth locally, also set `DEV_MOCK_AUTH=true`, which enables a development-only login button.

Start the API (port 8788, local SQLite database in `.local-db/`):

```bash
npm run dev:api
```

In a second terminal, start the frontend (port 5173, `/api` is proxied to the API):

```bash
npm run dev
```

Then open http://localhost:5173.

Turnstile and the OAuth providers are optional locally. Bot checks are skipped when `TURNSTILE_SECRET_KEY` is empty in development. Every variable is described in [docs/ENVIRONMENT_CONTRACT.md](docs/ENVIRONMENT_CONTRACT.md).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server for the frontend |
| `npm run dev:api` | Local API server on Node + SQLite |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run test:api` | Full test suite (API, auth, security, Turnstile, i18n, 3D geometry, social previews, hardening) |
| `npm run safety-check` | Scan the repo for secrets and private cloud config before committing |
| `npm run verify` | Safety check + tests + build |

## Project structure

```text
├── db/schema.sql          # Database schema (users, sessions, gifts, abuse reports)
├── docs/                  # Environment contract and README screenshots
├── public/                # Static files, including security headers (_headers)
├── scripts/               # Public-repo safety scanner
├── server/
│   ├── app.js             # Router: origin checks, rate limits, security headers
│   ├── routes/            # gifts.js, auth.js
│   ├── security/          # Turnstile, OAuth/PKCE, sessions, hashing, body limits
│   ├── db/                # SQL adapters (D1 + node:sqlite) and repository
│   ├── seo/               # Generic, privacy-safe OpenGraph tags for gift links
│   └── localDev.js        # Local Node server
├── shared/
│   ├── catalog/           # Flowers, wraps, foliage and curated bouquet data
│   └── schemas.js         # zod schemas used by both client and server
├── src/
│   ├── three/             # Conservatory scene, flower builders, bouquet blueprints
│   ├── ui/                # Views: landing, shop, builder, studio, recipient, account
│   ├── state/             # Gift draft and bouquet tray
│   ├── i18n/              # Turkish and English dictionaries
│   └── styles/
└── tests/                 # node:test suites
```

Each 3D flower and each curated bouquet lives in its own small module, under `src/three/flowers/` and `src/three/bouquets/`.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/public-config` | Public settings (Turnstile site key, whether Google sign-in is enabled) |
| `POST` | `/api/gifts` | Create a gift (Turnstile protected) |
| `GET` | `/api/gifts/:slug` | Open a gift. Locked gifts return only the envelope and hint. |
| `POST` | `/api/gifts/:slug/unlock` | Unlock a PIN-protected gift (throttled) |
| `PATCH` / `DELETE` | `/api/gifts/:slug` | Edit or delete a gift (owner only) |
| `GET` | `/api/me/gifts`, `/api/me/gifts/:slug` | The signed-in user's gifts |
| `GET` | `/api/auth/google` | Start Google sign-in |
| `GET` | `/api/auth/me` · `POST /api/auth/logout` | Session info and sign-out |
| `POST` | `/api/reports` | Report an abusive gift (Turnstile protected) |

## Security and privacy

- **Private links.** Gift URLs use 128-bit random slugs and are served with `X-Robots-Tag: noindex, nofollow`. Link previews (WhatsApp, iMessage…) only show a generic title, never names or letter text.
- **No HTML injection.** All user text is rendered with `textContent`, and a strict Content-Security-Policy, HSTS and `frame-ancestors 'none'` are set on every response.
- **Validated input.** Every request body is size-capped while streaming and validated with strict zod schemas, which reject unknown fields.
- **PIN locks.** PINs are stored only as salted PBKDF2 hashes, and unlock attempts are rate-limited per IP.
- **Sessions.** HMAC-signed, `HttpOnly`, `Secure`, `SameSite` cookies. OAuth uses PKCE and signed state, and mutating requests require a trusted `Origin`.
- **Abuse protection.** Cloudflare Turnstile on gift creation and reports, per-route rate limits in the database, and an edge rate-limit gate that turns away floods before any database work.
- **Special Editions can't be copied.** The server only accepts builder flowers, foliage and wraps in custom recipes, so a Special Edition can't be rebuilt in the builder.
- **No third-party requests.** Fonts are self-hosted; the only outside script is Turnstile.
- **No secrets in the repo.** The repository is public, so `npm run safety-check` blocks Cloudflare config, `.env` files and key-like strings from being committed.

## Deployment

Production runs on **Cloudflare Workers** with static assets and a **D1** database. Cloudflare configuration (`wrangler.*`), resource IDs and secrets are deliberately **not** in this public repository.

To deploy your own copy:

1. Create a D1 database and apply [`db/schema.sql`](db/schema.sql).
2. Write a local, gitignored `wrangler.jsonc` that binds the database as `DB` and serves `dist/` as `ASSETS`. Optionally add a rate-limit binding named `API_RATE_LIMITER`.
3. Add a small Worker entry that hands `/api/*` to `createApiApp({ db: env.DB, env })` from `server/app.js` and serves `/g/:slug` and `/m/:slug` through `createGiftHtmlResponse` from `server/seo/metaTags.js`.
4. Set `APP_URL`, and add `SESSION_SECRET`, the Turnstile keys/hostnames and (optionally) `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` as secrets. See [docs/ENVIRONMENT_CONTRACT.md](docs/ENVIRONMENT_CONTRACT.md).
5. Run `npm run build`, then deploy with Wrangler.

## Contributing

Issues and pull requests are welcome. Before opening a PR, run:

```bash
npm run verify
```

Please keep modules small, render user text with `textContent`, and never commit credentials or cloud configuration.

## Support

Every bouquet on Buketini Gönder is free, and the site doesn't take payments. If you enjoy it, you can help keep it running with a one-time contribution on **[Kreosus](https://kreosus.com/gorkemsay)** ♥

---

<div align="center">
Made with 🧱 and 🌸 by <a href="https://github.com/GorkemSay">Görkem Say</a>
</div>
