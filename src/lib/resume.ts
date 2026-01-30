export type Locale = 'en' | 'ar';

export async function getResume(locale: Locale) {
  // Guard against unexpected input and keep the import path constrained.
  const safeLocale: Locale = locale === 'ar' ? 'ar' : 'en';
  // Dynamic import keeps each locale JSON as a separate chunk.
  return (await import(`../data/resume.${safeLocale}.json`)).default;
}