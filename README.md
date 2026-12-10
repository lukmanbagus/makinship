![Makinship banner](banner.jpeg)

# Makinship

**Makinship v2.0** *(formerly Shopilliate)* is a self-hosted, multi-purpose platform on Cloudflare Workers that combines three toggleable capabilities in one lightweight deployment:

1. **Simple Digital E-Commerce (Direct Checkout)** — Sell your own digital products (e-books, templates, presets, source code, external access links, or license notes), accept payments using **Dynamic QRIS converted locally from your static DANA QRIS**, and automatically deliver protected R2 download links via email.
2. **Affiliate Link Catalog (No Transactions)** — Curate Shopee products (via Shopee Affiliate API, public-page fallback, or manual entry) and general affiliate links from any platform with categories, search, TOP badges, and click tracking.
3. **Creator Donation Hub (Buy Me a Coffee / Saweria-style)** — Accept web-based tips and support messages via Dynamic QRIS, complete with creator profile, preset or treat-unit pricing (e.g., Coffee), supporter feed with creator replies, leaderboards, and donation milestones.

Everything runs on a single Cloudflare Worker: API (`/api/*`), public images (`/img/*`), private digital downloads (`/api/downloads/*`), payment notification webhook (`/api/webhooks/payment-notification`), and the React single-page app.

[Bahasa Indonesia](docs/id-ID.md) · [PRD v2.0](docs/PRD.md)

## Features

- **Multi-Purpose Module Toggles**: Enable any combination of Digital Store, Affiliate Catalog, and Donations, and choose your homepage mode (`combined`, `commerce`, `affiliate`, or `donation`).
- **Static-to-Dynamic QRIS Converter (EMVCo MPM)**: Upload your static DANA QRIS image (decoded locally in the browser) or paste the raw QRIS string. Makinship automatically converts it into a valid Dynamic QRIS per order/donation with exact unique amount (Tag `54`), optional order reference (Tag `62`), recalculated CRC-16/CCITT-FALSE (Tag `63`), built-in Rp 100 scan tester, and downloadable QRIS PNG card for mobile gallery scanning.
- **Flexible Payment Verification**:
  - **Manual 1-click confirmation** (default out-of-the-box) with optional transfer proof upload and instant Telegram / Email admin alerts.
  - **Optional Auto-Confirm Webhook** (`POST /api/webhooks/payment-notification`) compatible with Android notification forwarders (MacroDroid, Tasker, etc.) to automatically match incoming DANA notifications and deliver files in seconds.
- **Private Digital Delivery via Email & R2**: Digital files are stored under a private `digital/` R2 prefix (blocked from public `/img/*`), delivered using SHA-256 hashed download tokens with download count & expiry limits via **Resend**, **Brevo**, **Mailgun**, or a **Custom HTTP Webhook**.
- **Seamless Upgrade from Shopilliate v1**: Automatic idempotent schema migration (`ensureSchema()`) preserves all existing v1 categories, products, clicks, users, and settings.
- **One-color theming, Bilingual (EN / ID), and Zero Manual Migrations**.

## Tech stack

- Cloudflare Workers + Hono (TypeScript)
- Cloudflare D1 (SQLite) + Cloudflare R2 object storage
- React 19 + Vite + Tailwind CSS v4 + React Router
- Zod validation, local QR encoding/decoding (`qrcode`, `jsqr`)
- PBKDF2-SHA256 password hashing (100,000 iterations)

## Quick Start (Local Development)

```bash
npm install
cp .dev.vars.example .dev.vars
npm run dev
```

Open `http://localhost:5173`, finish `/setup`, then configure your modules, static DANA QRIS, and email provider in **Admin → Settings**.

## Deploy

```bash
npm install
npm run setup
```

Or build & deploy directly:

```bash
npm run publish
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run Vite and Cloudflare Worker locally |
| `npm run build` | Build frontend for production |
| `npm run deploy` | Deploy Worker with Wrangler |
| `npm run publish` | Build and deploy in one step |
| `npm run setup` | Interactive Cloudflare setup and deploy |
| `npm run update` | Update from latest GitHub Release and deploy |
| `npm run reset-password` | Reset the admin password |
| `npm test` | Run unit tests |
| `npm run typecheck` | Type-check Worker and Web apps |

## License

This project is licensed under the [MIT License](LICENSE).

