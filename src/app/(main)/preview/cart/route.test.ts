import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  siteOrigin: 'https://preview.himalayankoh.com',
  readStoreCart: vi.fn(),
  addStoreCartItem: vi.fn(),
  setStoreCartCoupon: vi.fn(),
  mapStoreCart: vi.fn(),
  writeCartSession: vi.fn(),
  checkRateLimit: vi.fn(),
}));

vi.mock('@/lib/site/origin', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/site/origin')>();
  return {
    ...actual,
    get SITE_ORIGIN() {
      return mocks.siteOrigin;
    },
  };
});

vi.mock('@/lib/rateLimit', () => ({
  checkRateLimit: mocks.checkRateLimit,
}));

vi.mock('@/lib/cart/cookies', () => ({
  writeCartSession: mocks.writeCartSession,
}));

vi.mock('@/lib/woo/storeCart', () => ({
  readStoreCart: mocks.readStoreCart,
  addStoreCartItem: mocks.addStoreCartItem,
  setStoreCartCoupon: mocks.setStoreCartCoupon,
  mapStoreCart: mocks.mapStoreCart,
}));

import { GET } from './route';

function request(host = 'preview.himalayankoh.com') {
  return new Request('https://preview.himalayankoh.com/preview/cart', {
    method: 'GET',
    headers: { host },
  });
}

describe('GET /preview/cart', () => {
  const fresh = { cartToken: 'fresh-cart', nonce: 'nonce-0' };
  const afterFirst = { cartToken: 'fresh-cart', nonce: 'nonce-1' };
  const afterSecond = { cartToken: 'fresh-cart', nonce: 'nonce-2' };
  const afterCoupon = { cartToken: 'fresh-cart', nonce: 'nonce-3' };

  beforeEach(() => {
    mocks.siteOrigin = 'https://preview.himalayankoh.com';
    mocks.checkRateLimit.mockReset().mockReturnValue({ allowed: true, remaining: 10, resetAt: 0 });
    mocks.readStoreCart.mockReset().mockResolvedValue({
      cart: { items: [], items_count: 0, coupons: [] },
      session: fresh,
    });
    mocks.addStoreCartItem
      .mockReset()
      .mockResolvedValueOnce({ cart: { items: [], items_count: 0 }, session: afterFirst })
      .mockResolvedValueOnce({ cart: { items: [], items_count: 0 }, session: afterSecond });
    mocks.setStoreCartCoupon.mockReset().mockResolvedValue({
      cart: { items: [], items_count: 0, coupons: [{ code: 'hkwelcome10' }] },
      session: afterCoupon,
    });
    mocks.mapStoreCart.mockReset().mockReturnValue({
      items: [],
      itemsCount: 3,
      couponCodes: ['hkwelcome10'],
      currency: 'USD',
      issues: [],
    });
    mocks.writeCartSession.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('seeds a fresh guest cart with both lines and the coupon, then redirects to checkout', async () => {
    const res = await GET(request());

    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('https://preview.himalayankoh.com/checkout');
    expect(mocks.readStoreCart).toHaveBeenCalledWith({ cartToken: null, nonce: null });
    expect(mocks.addStoreCartItem).toHaveBeenNthCalledWith(1, fresh, '2653', 2);
    expect(mocks.addStoreCartItem).toHaveBeenNthCalledWith(2, afterFirst, '2716', 1);
    expect(mocks.setStoreCartCoupon).toHaveBeenCalledWith(afterSecond, 'HKWELCOME10');
    expect(mocks.writeCartSession).toHaveBeenCalledWith(afterCoupon);
  });

  it('answers 404 on the production build without touching the store cart', async () => {
    mocks.siteOrigin = 'https://himalayankoh.com';

    const res = await GET(request('himalayankoh.com'));

    expect(res.status).toBe(404);
    expect(mocks.readStoreCart).not.toHaveBeenCalled();
    expect(mocks.addStoreCartItem).not.toHaveBeenCalled();
    expect(mocks.setStoreCartCoupon).not.toHaveBeenCalled();
    expect(mocks.writeCartSession).not.toHaveBeenCalled();
  });

  it('answers 404 when a production host reaches a staging build', async () => {
    const res = await GET(request('himalayankoh.com'));

    expect(res.status).toBe(404);
    expect(mocks.readStoreCart).not.toHaveBeenCalled();
  });

  it('does not write the cart cookie or redirect if an item cannot be added', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.addStoreCartItem.mockReset().mockRejectedValueOnce(new Error('out of stock'));

    const res = await GET(request());

    expect(res.status).toBe(502);
    expect(mocks.writeCartSession).not.toHaveBeenCalled();
    const text = await res.text();
    expect(text).toMatch(/could not be prepared/i);
    expect(text).not.toMatch(/out of stock/);
    expect(logged).toHaveBeenCalled();
  });

  it('does not redirect when the coupon was not applied', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.mapStoreCart.mockReturnValue({
      items: [],
      itemsCount: 3,
      couponCodes: [],
      currency: 'USD',
      issues: [],
    });

    const res = await GET(request());

    expect(res.status).toBe(502);
    expect(mocks.writeCartSession).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalled();
  });

  it('refuses once the preview rate limit is exhausted', async () => {
    mocks.checkRateLimit.mockReturnValueOnce({ allowed: false, remaining: 0, resetAt: 0 });

    const res = await GET(request());

    expect(res.status).toBe(429);
    expect(mocks.readStoreCart).not.toHaveBeenCalled();
  });
});
