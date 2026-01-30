'use client';

import {useTheme} from 'next-themes';
import {useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';

export default function ThemeToggle() {
  const {theme, setTheme, systemTheme} = useTheme();
  const t = useTranslations();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  // Avoid hydration mismatch: `systemTheme` is only reliable after mount.
  if (!mounted) return null;

  const current = theme === 'system' ? systemTheme : theme;
  const isDark = current === 'dark';

  return (
    <button
      type="button"
      className="rounded-md border px-2 py-1 text-sm"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? t('theme.light') : t('theme.dark')}
    </button>
  );
}