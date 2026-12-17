/**
 * A staging-only preview link with a preloaded test cart and coupon.
 *
 * GET /preview/cart starts a fresh guest WooCommerce cart, adds the fixed preview
 * lines, applies the store's welcome coupon, stores the new cart session in the
 * httpOnly cookies and redirects to /checkout. The link is available only on the
 * staging preview build (see `@/lib/cart/previewSeed`); production answers 404.
 *
 * No order is created, no payment is taken and no fulfilment is triggered.
 */

import { NextResponse } from 'next/server';

import { checkRateLimit } from '@/lib/rateLimit';
import { writeCartSession } from '@/lib/cart/cookies';
import {
  PREVIEW_SEED_COUPON,
  PREVIEW_SEED_DESTINATION,
  PREVIEW_SEED_ITEMS,
  isPreviewSeedAllowed,
} from '@/lib/cart/previewSeed';
import { SITE_ORIGIN } from '@/lib/site/origin';
import {
  addStoreCartItem,
  mapStoreCart,
  readStoreCart,
  setStoreCartCoupon,
} from '@/lib/woo/storeCart';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function plain(body: string, status: number): NextResponse {
  return new NextResponse(body, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function GET(request: Request): Promise<NextResponse> {
  if (
    !isPreviewSeedAllowed({
      siteOrigin: SITE_ORIGIN,
      requestHost: request.headers.get('host'),
      nodeEnv: process.env.NODE_ENV,
    })
  ) {
    return plain('Not found', 404);
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const limit = checkRateLimit(`preview-cart-seed:${ip}`, { limit: 30, windowMs: 60_000 });
  if (!limit.allowed) {
    return plain('Too many preview cart requests. Please wait a minute and try again.', 429);
  }

  try {
    // Ignore any previous cart cookie: every visit gets a fresh guest cart so the
    // link always lands with the same lines, quantities and coupon.
    let { cart, session } = await readStoreCart({ cartToken: null, nonce: null });

    for (const item of PREVIEW_SEED_ITEMS) {
      const added = await addStoreCartItem(session, item.productId, item.quantity);
      cart = added.cart;
      session = added.session;
    }

    const applied = await setStoreCartCoupon(session, PREVIEW_SEED_COUPON);
    cart = applied.cart;
    session = applied.session;

    const view = mapStoreCart(cart);
    const expectedItems = PREVIEW_SEED_ITEMS.reduce((sum, item) => sum + item.quantity, 0);
    const couponApplied = view.couponCodes.some(
      (code) => code.toLowerCase() === PREVIEW_SEED_COUPON.toLowerCase()
    );
    if (view.itemsCount !== expectedItems || !couponApplied) {
      throw new Error(
        `Preview cart check failed: items=${view.itemsCount}/${expectedItems} coupons=${view.couponCodes.join(',') || 'none'}`
      );
    }

    await writeCartSession(session);
    return NextResponse.redirect(new URL(PREVIEW_SEED_DESTINATION, request.url), 303);
  } catch (error) {
    console.error('Preview test cart could not be prepared:', error);
    return plain('The preview test cart could not be prepared. Please try the link again.', 502);
  }
}
