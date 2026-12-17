import { renderToStaticMarkup } from 'react-dom/server';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const authState = vi.hoisted(() => ({
  user: null as { id: string; email: string } | null,
  profile: null as { full_name?: string; phone?: string } | null,
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  Link: ({
    to,
    children,
    ...props
  }: { to: string; children?: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('../context/AuthContext', () => ({
  useAuthContext: () => ({
    user: authState.user,
    profile: authState.profile,
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ error: vi.fn(), success: vi.fn(), info: vi.fn() }),
}));

vi.mock('../store/cartStore', () => ({
  useCart: () => ({
    items: [
      {
        id: '2461',
        cartItemId: 'line-1',
        name: 'Himalayan Edible Pink Salt',
        price: 19.95,
        image: '/salt.jpg',
        quantity: 2,
      },
    ],
    clearCart: vi.fn(),
    isLoaded: true,
    isLoading: false,
    updateCustomerAddress: vi.fn(async () => null),
    serverTax: null,
    setCoupon: vi.fn(),
    serverDiscount: 2,
    serverFreeShipping: false,
    appliedCoupons: ['WELCOME10'],
  }),
}));

import CheckoutPage from './CheckoutPage';

describe('CheckoutPage Contact information sign-in option', () => {
  beforeEach(() => {
    authState.user = null;
    authState.profile = null;
  });

  it('renders the sign-in prompt, guest reassurance, and direct email field in exact top-to-bottom order when signed out', () => {
    const html = renderToStaticMarkup(<CheckoutPage retailOnly />);

    const headingIdx = html.indexOf('Contact information');
    const promptIdx = html.indexOf('Already have an account?');
    const linkMatch = html.match(/<a[^>]*href="\/login\?from=%2Fcheckout"[^>]*>Sign in<\/a>/);
    const linkIdx = linkMatch?.index ?? -1;
    const guestIdx = html.indexOf('Checking out as a guest? No account needed.');
    const emailLabelIdx = html.indexOf('Email address');
    const emailInputIdx = html.indexOf('name="email"');

    expect(headingIdx).toBeGreaterThan(-1);
    expect(promptIdx).toBeGreaterThan(headingIdx);
    expect(linkIdx).toBeGreaterThan(promptIdx);
    expect(guestIdx).toBeGreaterThan(linkIdx);
    expect(emailLabelIdx).toBeGreaterThan(guestIdx);
    expect(emailInputIdx).toBeGreaterThan(emailLabelIdx);

    // Visible link styling for both mobile and desktop, and guest email input stays directly usable.
    expect(linkMatch?.[0]).toContain('underline');
    expect(linkMatch?.[0]).toContain('text-himalayan');
    expect(html).not.toContain('Guest checkout · No account needed.');
    expect(html).toMatch(/<input[^>]*type="email"[^>]*name="email"/);
  });

  it('hides the sign-in and guest prompts and prefills email when already signed in', () => {
    authState.user = { id: '42', email: 'shopper@example.com' };
    authState.profile = { full_name: 'Ayaz Bashir', phone: '(832) 224-6466' };

    const html = renderToStaticMarkup(<CheckoutPage retailOnly />);

    expect(html).toContain('Contact information');
    expect(html).not.toContain('Already have an account?');
    expect(html).not.toContain('Checking out as a guest? No account needed.');
    expect(html).toContain('value="shopper@example.com"');
  });
});
