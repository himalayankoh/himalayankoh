# AGENT-HANDOFF — Himalayan Koh

This is the canonical handoff file for all coding agents (**Freebuff**, **Codex**, **Antigravity**).
Every coding agent must read this file **FIRST** before touching any code.
Every completed task must update this file **BEFORE** final commit.

---

## 1. Project Metadata & Deployment State

* **PROJECT PATH**: `C:\Users\basco\Downloads\hk\himalayan-koh`
* **BRANCH**: `integration/cloudflare-workers-migration`
* **LOCAL HEAD**: Synced with GitHub origin
* **GITHUB HEAD**: Synced with origin/integration/cloudflare-workers-migration
* **LIVE WORKER SHA**: Cloudflare staging deployment
* **LAST VERIFIED DATE**: September 19, 2026
* **PRIMARY STAGING URL**: `https://preview.himalayankoh.com`
* **ROLLBACK / REFERENCE URL**: `https://himalayan-koh.vercel.app`
* **PRODUCTION STATUS**: `https://himalayankoh.com` is **STRICT READ-ONLY / UNTOUCHED**.

---

## 2. Current Architecture

* **WooCommerce (`https://himalayankoh.com/staging`)**: Source of truth for products, categories, orders, coupons, and inventory. All public catalog and checkout actions flow through WooCommerce REST v3 APIs (`/api/catalog`, `/api/orders/*`, `/api/admin/catalog`).
* **Supabase**: Source of truth for customer authentication, user accounts/profiles, session management, and application-specific state (e.g. blog, reviews, CRM leads). Admin role is determined via `app_metadata.role` or authorized admin emails (`8002salman@gmail.com`, `basco.pk@gmail.com`).
* **OpenRouter**: Server-side AI provider powering customer-facing chat (`/api/openrouter`) and Admin SEO (`/api/admin/seo/*`) with model `google/gemini-2.5-flash`.
* **Cloudflare Workers (`vinext-cloudflare`)**: Primary hosting infrastructure serving `preview.himalayankoh.com` via KV cache (`VINEXT_KV_CACHE: 7e62970fbe5049dfb678409d6f28d064`).
* **Vercel**: Preserved strictly as rollback / visual reference.

---

## 3. Last Completed Work

* **2026-12-17 — Preview test-cart link for guest checkout sign-in QA** (`feat/checkout-amount-guard-address-suggestions`):
  * Added staging-only `GET /preview/cart` (`src/app/(main)/preview/cart/route.ts`, `src/lib/cart/previewSeed.ts`): starts a fresh guest WooCommerce cart with 2 × 16 oz jar (`2653`) and 1 × 45 lb livestock bag (`2716`), applies the welcome coupon `HKWELCOME10`, writes the cart session cookies and redirects to `/checkout`. A production build or production host answers 404; no order, payment or fulfilment is created.
  * Tests: `src/lib/cart/previewSeed.test.ts`, `src/app/(main)/preview/cart/route.test.ts`; full Vitest suite 255 files / 2,613 tests passed, `tsc --noEmit` clean, eslint 0 errors. Committed `2173226` and pushed to `origin/feat/checkout-amount-guard-address-suggestions`.
  * Deployed to staging Worker `himalayan-koh-ecommerce` (version `c16d341d-d247-41bc-8382-097390f26aff`), served at `https://preview.himalayankoh.com/preview/cart`. Build stamped `21732266a551359cf1f931357eb709231f32c656-dirty` because pre-existing tax work remains uncommitted in the working tree.
  * Verified on preview via curl and headless Chrome: link returns 303 to `/checkout`, sets `hk_wc_cart`/`hk_wc_cart_nonce`, cart reads `2653 x2` and `2716 x1` with coupon `hkwelcome10` (discount $6.98, total $62.87); checkout shows `Contact information` → `Already have an account? Sign in` (`/login?from=%2Fcheckout`) → `Checking out as a guest? No account needed.` → `Email address`; `/products` shows Add to Cart instead of `Ordering unavailable`. Preview Stripe charging remains blocked (`configured: false`). No order or payment was submitted.
  * Live `himalayankoh.com` untouched: `/api/version` still `94296c84874d74fba16a7c365b4dfd069c428c82-dirty`, `/preview/cart` → 404. Signed-in cart/coupon preservation is covered by the checkout/adoption tests, but not exercised on preview against a real customer account (no QA customer credentials in the workspace).

* **2026-12-16 — Checkout sign-in prompt, guest coupon carry-over & SPA cart reload** (`feat/checkout-amount-guard-address-suggestions`):
  * Added the signed-out **Contact information** sign-in prompt on `/checkout` (`src/views/CheckoutPage.tsx`) in exact top-to-bottom order (`Contact information` → `Already have an account? Sign in` linking to `/login?from=%2Fcheckout` → `Checking out as a guest? No account needed.` → `Email address`), keeping guest checkout directly usable without any interstitial screen and prefilling email/name/phone when auth state resolves.
  * Updated `adoptAccountCart` (`src/lib/cart/accountCart.ts`) so a guest cart's applied coupon is carried over to the adopted account cart on sign-in without discarding merged line items if the store rejects the coupon.
  * Added `reloadCart()` (`src/store/cartStore.ts`) and called it after `signInWithCustomerPassword` in `src/context/AuthContext.tsx` so in-SPA sign-in refreshes the browser's cart lines, quantities, and applied coupons before returning to `/checkout`.
  * Verified with TDD tests (`CheckoutContactSignIn.test.tsx`, `cartStore.reload.test.tsx`, `accountCart.test.ts`), full Vitest suite (253 files, 2,603 passing tests), `tsc --noEmit`, and a clean staging `vinext build` (`dist/` verified via `assert-staging-config.mjs`). `CLOUDFLARE_API_TOKEN` is absent in this workspace, so pushing `dist/` to `preview.himalayankoh.com` awaits `npm run deploy:staging` with Cloudflare credentials.

* **2026-12-14 — Checkout saved-address picker, honest Stripe mode, reset-mail sender** (`feat/checkout-amount-guard-address-suggestions`, Worker `7d670c4d-4798-4601-b834-ac09bb850500`):
  * `/checkout` now loads the signed-in customer's saved addresses, fills the form from the default shipping address when the form is still empty, and renders a "Saved addresses" picker with a "Use a different address" control. Guest checkout is unchanged.
  * The payment blurb used to default `stripeMode` to `'test'`, so "Test mode — Stripe test cards only" flashed on the live checkout before `/api/stripe/config` answered. The default is now `null`; the notice renders only when the server positively reports test mode (live reports `mode: live`).
  * **2026-12-15 correction — live plugin is newer than the repo copy.** The live WordPress plugin is `himalayan-koh-storefront` **1.6.2** (`.freebuff/plugins-admin-fresh.html`, 2026-12-08; source matches workspace-root `himalayan-koh-storefront.zip`, 2026-12-07). That version already carries the reset-mail fix: HTML reset/confirmation emails with `From: Himalayan Koh <support@himalayankoh.com>`, `Reply-To`, and a `phpmailer_init` hook that aligns the envelope `Sender` to the `@himalayankoh.com` From for SPF/DMARC on Outlook/MSN. The repo copy (1.5.8) was stale; uploading it would have regressed live. The repo copy and `deploy/himalayan-koh-storefront.zip` were updated to the live 1.6.2 source (sha256 `155bdf959022e50c6ecc7d8a724f46d5de507278305fe1f274c7077793153c19`). No plugin upload was needed or done.
  * One password-reset request for `ayazbashir@msn.com` was sent through `POST https://himalayankoh.com/api/auth/customer/forgot-password` on 2026-12-15 and returned `{"sent":true}` (HTTP 200). Inbox delivery to the msn.com mailbox cannot be read from this workspace; the owner must confirm receipt (including spam/junk).
  * Re-checked live: Worker bundle still has `Saved addresses`, `Use a different address`, and `mode ?? null` (no `mode ?? 'test'`); `/api/stripe/config` reports `mode: live`. WordPress admin still redirects to `wp-login.php?...reauth=1`; application passwords cannot log into wp-admin, and no FTP/cPanel credential or owner-secrets file is present in this workspace.

* **Loading / Flash / Dead-Endpoint Pass (this pass)** — measured on the deployed Worker, not inferred:
  * *Admin first paint*: cold `GET /admin` renders the admin shell's own skeleton (`Loading the admin console…` at ~120ms), then the dashboard's data at ~330ms; the legacy `Loading admin panel` screen never reaches the DOM (`legacyLoader: false` at 25ms sampling from document-start). No animation-frame stall > 200ms on `/`, `/products`, `/blog`, `/admin`.
  * *Route walk* `/admin → products → seo → orders → /admin`: no full-screen loader flash, no Server Components error, console errors 0, exceptions 0. Cold loads were TTFB 91–1502ms (WooCommerce reads dominate; `/blog` 352ms).
  * *Top progress bar*: instrumented at 25ms; it goes 12% → 100% and hides within ~200ms of a route change, with **0ms spent crawling in 90–99%** — the old hang is gone.
  * *Duplicate reads removed*. Two real duplications were found and fixed:
    - `GET /api/admin/orders` made **two** WooCommerce list calls per request (page + a separate stats window). It now reuses the page read when that page already *is* the window (`src/lib/admin/orderStatsWindow.ts`, unit-tested) — the dashboard and orders screen no longer pay two ~1.2–1.8s round trips for one answer.
    - The products screen read the catalog **twice** per mount, because `listCategories()` derives its list from `listProducts()`. Concurrent reads now share one in-flight call (`src/lib/admin/singleFlight.ts`, unit-tested; deliberately not a cache, so a reload after a save still re-reads).
  * *Dead endpoints retired*. The Orders screen called `/api/checkout?action=orders` and `/api/admin/erp` on every visit — neither route exists, so opening it produced two 404s and an empty list. The list now reads the console's real WooCommerce route (`/api/admin/orders?limit=100`), and the ERP panel (Save/Test/Push buttons that could never succeed) is replaced by an honest status card that keeps the working CSV export.
  * *Public category rail*: `Bulk & Wholesale` is withheld from the storefront filter (`visibleInStorefront: false` in `src/lib/categoryContent/keys.ts`), verified live — its pill is absent and no footer link points at it. The remaining shelves were clicked with trusted mouse events on the deployed build: Edible Pink Salt → 8 products, Cooking & Serving → 2, Salt Licks & Blocks → 4, All → 18, each updating the URL, the active state, and the card list with 0 console errors.
* **Admin Loading & Flicker Root-Cause Fix**:
  Moved `<AppProvider>` to `src/app/admin/layout.tsx` so the entire admin section shares a single persistent context across client-side route transitions. Stripped 28 redundant `<AppProvider>` wrappers from `src/views/admin/*`, eliminating context destruction, state resets, and loading/flicker cascades on admin navigation.
* **Admin AI SEO Engine Rebuilt**:
  Updated `src/lib/ai/gemini.ts` to seamlessly power `/api/admin/seo/generate` and `/api/admin/seo/status` using the verified server-side OpenRouter provider (`google/gemini-2.5-flash`) with safe `max_tokens: 1000` to eliminate 402 credit errors.
  Enforced 100% English-only copy validation with non-Latin script rejection. Grounded copy strictly in real WooCommerce facts and scanned for prohibited claims.
* **Admin SEO Interface (`src/views/admin/AdminSeo.tsx`)**:
  Created full Himalayan Koh SEO Engine featuring source selector (**Product** vs **Category**), live WooCommerce catalog grounding, side-by-side **Generate → Review → Apply** workflow with character counters and copy buttons, and safe disabled Apply state explaining that staging Yoast REST write access requires custom meta registration.
* **AI SEO Connection Test**:
  Created `/api/admin/seo/status` returning connection state (`CONNECTED`, `NOT CONFIGURED`, `INVALID KEY`, etc.) and configured model name (`google/gemini-2.5-flash`) without exposing keys.
* **Blog Editorial Cleanliness**:
  Updated `src/admin/BlogManager.tsx` to Himalayan Koh editorial team and prompt, removing remaining off-brand references. Verified public `/blog` and `/blog/[slug]` match storefront aesthetics with AdSense placeholders disabled on staging.
* **Policy & Footer Canonicalization**:
  Verified `/privacy`, `/terms`, `/shipping`, `/returns`, `/faqs`, and `/contact`. Updated footer policy links to point directly to canonical `/returns` (200 OK) without 308 redirect hops.
* **Catalog & Duplicate Audit**:
  Verified live WooCommerce catalog on staging has exactly 18 published products with 0 duplicate SKUs, 0 duplicate slugs, and 1 draft SKU (`HK-LFH-6lbs`).
* **Comprehensive Regression Suite**:
  Added `src/lib/ai/adminSeoRegression.test.ts`, bringing the test suite to 34 test files, 474 passing tests. Verified clean TypeScript build (`tsc --noEmit`) and production vinext bundle (`npm run build:deploy`).
* **Hermes Ingest Backend & Evidence Store**:
  - Implemented authenticated `POST /api/hermes/ingest` accepting research evidence only, protected by `HERMES_INGEST_TOKEN` or `SALMAN_OS_TOKEN` (via `Authorization: Bearer <token>` or `x-hermes-token`).
  - Strict payload validation against the 12 whitelisted research types, confidence (0-100), ISO observed_at, and required stable dedupe_key.
  - Dedicated Supabase storage table `public.hermes_evidence` with unique DB-level index on `dedupe_key`. Idempotent response: returns 201 `CREATED` on first submission, 200 `ALREADY_EXISTS` on duplicate submission.
  - Rate limiting (120 req/min) and payload size limit (100KB) enforced.
* **Salman OS Himalayan Koh Bridge**:
  - Corrected project slug from stale `luxedge` to `himalayan-koh` in `src/services/salmanOs/contract.ts` and `types.ts` via dynamic `SALMAN_OS_PROJECT_SLUG`.
  - Stored target `project_slug = 'himalayan-koh'` in Supabase `site_settings`.
  - Added safe integration health endpoint at `GET /api/hermes/health`.
* **Admin AI Intelligence Interface (`src/admin/HermesIntel.tsx`)**:
  - Connected `/admin/ai-intelligence` to read live stored evidence via protected `GET & PATCH /api/admin/ai-intelligence`.
  - Added full tab filtering across all 8 tabs: Products, SEO, Free Marketing, Free Listings, Market, Marketing, Ads, and Catalog QA.
  - Added contextual navigation links (Open in Admin Products, Open SEO Engine, Open Blog) and review qualification status updates (`new`, `reviewed`, `accepted`, `dismissed`).
* **Integration Documentation**:
  - Created `docs/HERMES-SALMAN-OS-N8N.md` detailing architecture, security boundary, payload schema, dedupe behavior, and n8n workflow contract.

---

## 4. Current Known Issues & Safeguards

* **Admin Product Writes Blocked by Policy**: Direct write access in `CatalogAdmin.tsx` / `ProductEditorModal.tsx` remains intentionally blocked until a dedicated, fully audited WooCommerce REST write pipeline is validated for mutations (to avoid stale Supabase writes).
* **Draft Products in WooCommerce**: 14 legacy draft products without SKUs exist in WooCommerce staging (these do not display on the public storefront).
* **Salt Lamps & Décor Shelf**: Footer contains Salt Lamps & Décor but current shelf has zero products. Reported as `OWNER DECISION REQUIRED` without altering approved footer.
* **Admin Orders screen reads WooCommerce, but its Stripe-era extras do not**: the list, totals and statuses are the store's own records. The legacy per-order tabs (provider filter, gift-drop inclusion, ERP push) were removed in this pass because they described a payment pipeline the store does not have.
* **Catalog read latency is the dominant cost on admin screens**: `/api/admin/catalog` ~1.2–1.4s and `/api/admin/orders?limit=100` ~1.2–1.8s are WooCommerce reads. They are now issued once instead of twice per screen; making them *faster* means a short-TTL server cache with write invalidation, which is not done yet.

---

## 5. Owner Dependencies & Actions

* **OPENROUTER KEY ROTATION: OWNER ACTION REQUIRED BEFORE PRODUCTION**: The OpenRouter API key should be rotated prior to production launch.
* Final owner approval required before executing production cutover or DNS changes.
* Shippo and Stripe live credentials must remain in test mode on staging.
* Dedicated return facility address instructions: policy directs customers to contact `sales@himalayankoh.com` or `(832) 224-6466` for RMA authorization prior to return shipments.
