import createMiddleware from 'next-intl/middleware';
import { NextResponse } from 'next/server';

const intlMiddleware = createMiddleware({
  locales: ['az', 'en', 'ru'],
  defaultLocale: 'az',
  localePrefix: 'always',
});

const futureCommerceRoutes = new Set([
  'cart',
  'checkout',
  'compare',
  'orders',
  'track',
  'pre-orders',
  'subscriptions',
  'gift-cards',
  'customer-groups',
  'promotions',
]);

export default function middleware(request) {
  const segments = request.nextUrl.pathname.split('/').filter(Boolean);
  const [locale, section, subsection] = segments;
  const localized = ['az', 'en', 'ru'].includes(locale);
  const isFutureCommercePage =
    localized && (
      futureCommerceRoutes.has(section) ||
      (section === 'dashboard' && ['gift-cards', 'notifications'].includes(subsection)) ||
      (section === 'farmer' && ['orders', 'analytics'].includes(subsection)) ||
      (section === 'admin' && ['orders', 'coupons', 'analytics', 'customer-groups'].includes(subsection))
    );

  if (isFutureCommercePage) {
    return NextResponse.redirect(new URL(`/${locale}/products`, request.url));
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
