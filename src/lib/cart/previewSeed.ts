/**
 * The staging-only preview cart link.
 *
 * QA needs to reach checkout without adding items by hand while preview ordering
 * controls are being verified. This describes one deterministic guest cart — two
 * lines with different quantities and the store's welcome coupon — and the gate
 * that lets the link work on the staging preview only.
 *
 * The gate is a build-time origin check, so a production artifact refuses the
 * route even if someone knows the path. Request hosts on the live store are
 * refused too. Nothing here touches payments, orders or fulfilment.
 */

import { isLoopbackOrigin, SITE_ORIGIN_STAGING } from '@/lib/site/origin';
import { PRODUCTION_HOSTS } from '@/lib/seo/indexing';

/** Where the preview cart link lives. */
export const PREVIEW_SEED_PATH = '/preview/cart';

/** Where a prepared preview cart lands. */
export const PREVIEW_SEED_DESTINATION = '/checkout';

/** The store's existing 10% welcome coupon, applied to the preview cart only. */
export const PREVIEW_SEED_COUPON = 'HKWELCOME10';

/**
 * Two real, in-stock lines from the preview catalogue, with distinct quantities:
 * the 16 oz jar (x2) and the 45 lb livestock bag (x1).
 */
export const PREVIEW_SEED_ITEMS: ReadonlyArray<{ productId: string; quantity: number }> = [
  { productId: '2653', quantity: 2 },
  { productId: '2716', quantity: 1 },
];

function normalizeOrigin(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/\/+$/, '').toLowerCase();
}

function hostnameOf(value: string | null | undefined): string {
  const raw = (value ?? '').trim();
  if (!raw) return '';
  try {
    return new URL(raw.includes('://') ? raw : `https://${raw}`).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function isProductionName(value: string | null | undefined): boolean {
  const host = hostnameOf(value);
  return host !== '' && PRODUCTION_HOSTS.includes(host);
}

/**
 * May this deployment serve the preview cart link?
 *
 * Yes only for a staging build (or a local development build), and never when
 * the request or build origin names the live store.
 */
export function isPreviewSeedAllowed(input: {
  siteOrigin?: string | null;
  requestHost?: string | null;
  nodeEnv?: string;
}): boolean {
  const siteOrigin = normalizeOrigin(input.siteOrigin);
  if (!siteOrigin) return false;
  if (isProductionName(siteOrigin)) return false;
  if (isProductionName(input.requestHost)) return false;
  if (siteOrigin === normalizeOrigin(SITE_ORIGIN_STAGING)) return true;
  return input.nodeEnv !== 'production' && isLoopbackOrigin(siteOrigin);
}
