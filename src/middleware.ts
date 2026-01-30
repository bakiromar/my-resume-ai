import createMiddleware from 'next-intl/middleware';

export default createMiddleware({
  locales: ['en', 'ar'],
  defaultLocale: 'en'
});

export const config = {
  // Apply locale routing to "pages", but skip API routes, Next internals, and static files.
  matcher: ['/((?!api|_next|.*\\..*).*)']
};