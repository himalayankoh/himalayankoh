import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const readMock = vi.hoisted(() => vi.fn());

vi.mock('@/lib/cart/cartClient', () => ({
  CartRequestError: class CartRequestError extends Error {
    code: string;
    constructor(message: string, code: string) {
      super(message);
      this.code = code;
    }
  },
  STORE_UNAVAILABLE: 'store_unavailable',
  cartClient: {
    read: readMock,
    add: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
    setCoupon: vi.fn(),
    updateCustomer: vi.fn(),
  },
}));

import * as cartStoreModule from './cartStore';

function CartProbe() {
  const { items, appliedCoupons } = cartStoreModule.useCart();
  return (
    <div>
      <span data-items={items.map((i) => `${i.id}:${i.quantity}`).join(',')} />
      <span data-coupons={appliedCoupons.join(',')} />
    </div>
  );
}

describe('reloadCart after customer sign-in', () => {
  beforeEach(() => {
    readMock.mockReset();
  });

  it('re-reads the server cart and updates items and appliedCoupons even after initial load', async () => {
    expect(typeof (cartStoreModule as { reloadCart?: unknown }).reloadCart).toBe('function');
    const reloadCart = (cartStoreModule as unknown as { reloadCart: () => Promise<void> }).reloadCart;

    readMock.mockResolvedValueOnce({
      items: [
        {
          key: 'guest-line-1',
          productId: '101',
          name: 'Fine Pink Salt',
          unitPrice: 12.5,
          quantity: 1,
          image: '/salt.jpg',
        },
      ],
      couponCodes: [],
      totalTax: 0,
      totalDiscount: 0,
      totalPrice: 12.5,
      hasFreeShipping: false,
      issues: [],
    });

    await reloadCart();
    const beforeHtml = renderToStaticMarkup(<CartProbe />);
    expect(beforeHtml).toContain('data-items="101:1"');
    expect(beforeHtml).toContain('data-coupons=""');

    readMock.mockResolvedValueOnce({
      items: [
        {
          key: 'acct-line-1',
          productId: '101',
          name: 'Fine Pink Salt',
          unitPrice: 12.5,
          quantity: 3,
          image: '/salt.jpg',
        },
      ],
      couponCodes: ['WELCOME10'],
      totalTax: 1.5,
      totalDiscount: 3.75,
      totalPrice: 35.25,
      hasFreeShipping: false,
      issues: [],
    });

    await reloadCart();
    const afterHtml = renderToStaticMarkup(<CartProbe />);
    expect(readMock).toHaveBeenCalledTimes(2);
    expect(afterHtml).toContain('data-items="101:3"');
    expect(afterHtml).toContain('data-coupons="WELCOME10"');
  });

  it('refreshes the cart store inside AuthContext after customer sign-in adopts the account cart', () => {
    const authSource = readFileSync(
      fileURLToPath(new URL('../context/AuthContext.tsx', import.meta.url)),
      'utf8'
    );
    expect(authSource).toMatch(/reloadCart\s*\(/);
  });
});
