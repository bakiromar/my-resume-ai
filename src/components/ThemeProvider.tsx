'use client';

import {ThemeProvider as NextThemesProvider} from 'next-themes';
import type {ReactNode} from 'react';

export default function ThemeProvider({children}: {children: ReactNode}) {
  return (
    <NextThemesProvider
      // Use a `class` on <html> (e.g. `.dark`) so Tailwind's dark mode works.
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}