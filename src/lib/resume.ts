export type Locale = 'en' | 'ar';

export async function getResume(locale: Locale) {
  const safeLocale: Locale = locale === 'ar' ? 'ar' : 'en';
  return (await import(`../data/resume.${safeLocale}.json`)).default;
}