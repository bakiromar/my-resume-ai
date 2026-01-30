'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';

function getSwitchedPath(pathname: string, nextLocale: 'en' | 'ar') {
  const parts = pathname.split('/');
  // pathname starts with /en or /ar (because of middleware)
  // Keep the rest of the path intact (only swap the locale segment).
  parts[1] = nextLocale;
  return parts.join('/') || `/${nextLocale}`;
}

export default function LocaleSwitcher() {
  const pathname = usePathname();
  const safePath = pathname || '/en';

  return (
    <div className="flex items-center gap-2 text-sm">
      <Link
        className="underline"
        href={getSwitchedPath(safePath, 'en')}
      >
        EN
      </Link>
      <span className="opacity-50">/</span>
      <Link
        className="underline"
        href={getSwitchedPath(safePath, 'ar')}
      >
        AR
      </Link>
    </div>
  );
}