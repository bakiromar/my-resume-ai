import {getRequestConfig} from 'next-intl/server';

export default getRequestConfig(async ({requestLocale}) => {
  // Locale comes from the URL segment set by next-intl middleware.
  const locale = await requestLocale; // "en" | "ar" | undefined
  // Fall back to English for unknown/undefined locales.
  const safeLocale = locale === 'ar' ? 'ar' : 'en';

  return {
    locale: safeLocale,
    // Load the translation messages for this locale on the server.
    messages: (await import(`../messages/${safeLocale}.json`)).default
  };
});