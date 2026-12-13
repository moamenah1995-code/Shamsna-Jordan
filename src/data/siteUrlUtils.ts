export const CANONICAL_SITE_ORIGIN = 'https://engpvjo.com';

export const HOME_SEO_META = {
  title: 'شمسنا الأردن | حاسبة الطاقة الشمسية وتكلفة التركيب وصافي الفوترة',
  description:
    'حاسبة الطاقة الشمسية في الأردن للمنازل والمصانع: احسب تكلفة التركيب بالدينار، أسعار الألواح والبطاريات، نظام صافي الفوترة، وفترة الاسترداد لدى JEPCO وIDECO وEDCO.',
} as const;

/**
 * Normalizes browser or server paths:
 * - strips query strings & hashes
 * - strips `/index.html` or `.html` suffixes
 * - removes trailing slashes (except `/`)
 */
export function normalizeSitePath(pathname: string): string {
  const withoutQuery = pathname.split('?')[0].split('#')[0] || '/';
  let clean = withoutQuery.trim();
  if (!clean.startsWith('/')) {
    clean = `/${clean}`;
  }
  if (clean === '/index.html' || clean === '/index') {
    return '/';
  }
  if (clean.endsWith('/index.html')) {
    clean = clean.slice(0, -'/index.html'.length) || '/';
  } else if (clean.endsWith('.html')) {
    clean = clean.slice(0, -'.html'.length) || '/';
  }
  clean = clean.replace(/\/+$/, '') || '/';
  return clean;
}

export function resolveClientCanonicalOrigin(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return window.location.origin;
    }
  }
  return CANONICAL_SITE_ORIGIN;
}
