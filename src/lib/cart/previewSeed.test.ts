import { describe, expect, it } from 'vitest';

import { SITE_ORIGIN_LOCAL, SITE_ORIGIN_PRODUCTION, SITE_ORIGIN_STAGING } from '@/lib/site/origin';
import {
  PREVIEW_SEED_COUPON,
  PREVIEW_SEED_DESTINATION,
  PREVIEW_SEED_ITEMS,
  PREVIEW_SEED_PATH,
  isPreviewSeedAllowed,
} from './previewSeed';

describe('preview test-cart gate', () => {
  it('is allowed on the staging preview origin', () => {
    expect(
      isPreviewSeedAllowed({
        siteOrigin: SITE_ORIGIN_STAGING,
        requestHost: 'preview.himalayankoh.com',
        nodeEnv: 'production',
      })
    ).toBe(true);
  });

  it('refuses a production build and a production host', () => {
    expect(
      isPreviewSeedAllowed({
        siteOrigin: SITE_ORIGIN_PRODUCTION,
        requestHost: 'himalayankoh.com',
        nodeEnv: 'production',
      })
    ).toBe(false);
    expect(
      isPreviewSeedAllowed({
        siteOrigin: SITE_ORIGIN_PRODUCTION,
        requestHost: 'preview.himalayankoh.com',
        nodeEnv: 'production',
      })
    ).toBe(false);
    expect(
      isPreviewSeedAllowed({
        siteOrigin: SITE_ORIGIN_STAGING,
        requestHost: 'himalayankoh.com',
        nodeEnv: 'production',
      })
    ).toBe(false);
    expect(
      isPreviewSeedAllowed({
        siteOrigin: SITE_ORIGIN_STAGING,
        requestHost: 'www.himalayankoh.com',
        nodeEnv: 'production',
      })
    ).toBe(false);
  });

  it('refuses unknown origins and a production loopback build', () => {
    expect(isPreviewSeedAllowed({ siteOrigin: '', requestHost: 'preview.himalayankoh.com' })).toBe(
      false
    );
    expect(
      isPreviewSeedAllowed({
        siteOrigin: 'https://example.com',
        requestHost: 'preview.himalayankoh.com',
        nodeEnv: 'production',
      })
    ).toBe(false);
    expect(
      isPreviewSeedAllowed({
        siteOrigin: SITE_ORIGIN_LOCAL,
        requestHost: 'localhost:3000',
        nodeEnv: 'production',
      })
    ).toBe(false);
    expect(
      isPreviewSeedAllowed({
        siteOrigin: SITE_ORIGIN_LOCAL,
        requestHost: 'localhost:3000',
        nodeEnv: 'development',
      })
    ).toBe(true);
  });

  it('seeds two real lines with distinct quantities and the welcome coupon', () => {
    expect(PREVIEW_SEED_PATH).toBe('/preview/cart');
    expect(PREVIEW_SEED_DESTINATION).toBe('/checkout');
    expect(PREVIEW_SEED_ITEMS).toEqual([
      { productId: '2653', quantity: 2 },
      { productId: '2716', quantity: 1 },
    ]);
    expect(PREVIEW_SEED_COUPON).toBe('HKWELCOME10');
  });
});
