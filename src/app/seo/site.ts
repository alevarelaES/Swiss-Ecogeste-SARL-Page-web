// Données SEO partagées entre le site et le script de pré-rendu (scripts/prerender.ts).

export const SITE_URL = (import.meta.env?.VITE_SITE_URL as string | undefined) || 'https://swissecogestes.ch';

export const SUPPORTED_LANGUAGES = ['fr', 'en', 'de'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const isLanguage = (value: string | undefined): value is Language =>
    !!value && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);

/** Sépare "/en/services/villa" en { lang: 'en', path: '/services/villa' }. */
export function splitLanguage(pathname: string): { lang: Language; path: string } {
    const [, first, ...rest] = pathname.replace(/\/+$/, '').split('/');
    if (isLanguage(first)) {
        return { lang: first, path: rest.length ? `/${rest.join('/')}` : '/' };
    }
    return { lang: 'fr', path: pathname || '/' };
}

/** Pages statiques à pré-rendre et à lister dans le sitemap (chemins sans préfixe de langue). */
/**
 * Pages légales : accessibles depuis le pied de page mais exclues de Google (noindex, hors sitemap),
 * pour qu'elles ne remontent pas dans les résultats ni dans les sous-liens sous le résultat principal.
 */
export const NOINDEX_PAGES = ['/mentions-legales', '/confidentialite', '/cookies'];

export const STATIC_PAGES: { path: string; priority: number; changefreq: string }[] = [
    { path: '/', priority: 1.0, changefreq: 'weekly' },
    { path: '/services/gerance', priority: 0.9, changefreq: 'monthly' },
    { path: '/services/entreprise', priority: 0.9, changefreq: 'monthly' },
    { path: '/services/villa', priority: 0.9, changefreq: 'monthly' },
    { path: '/services/communes', priority: 0.9, changefreq: 'monthly' },
    { path: '/a-propos', priority: 0.7, changefreq: 'monthly' },
    { path: '/contact', priority: 0.8, changefreq: 'yearly' },
    { path: '/actualites', priority: 0.6, changefreq: 'weekly' },
    { path: '/mentions-legales', priority: 0.2, changefreq: 'yearly' },
    { path: '/confidentialite', priority: 0.2, changefreq: 'yearly' },
    { path: '/cookies', priority: 0.2, changefreq: 'yearly' },
];

/** Image de partage par défaut (Open Graph, X), au format 1200 × 630 recommandé. */
export const DEFAULT_OG_IMAGE = { url: '/og/partage-swiss-ecogestes.jpg', width: 1200, height: 630 };

const absolute = (url: string) => (url.startsWith('/') ? `${SITE_URL}${url}` : url);

/**
 * Image de partage au format 1200 × 630 : les images Sanity sont recadrées par leur CDN ;
 * les autres sont reprises telles quelles, sans dimensions déclarées.
 */
export function shareImage(url: string | undefined): { url: string; width?: number; height?: number } {
    if (!url) return { ...DEFAULT_OG_IMAGE, url: absolute(DEFAULT_OG_IMAGE.url) };
    const { width, height } = DEFAULT_OG_IMAGE;
    if (/^https:\/\/cdn\.sanity\.io\//.test(url)) {
        return { url: `${url.split('?')[0]}?w=${width}&h=${height}&fit=crop&q=80&fm=jpg`, width, height };
    }
    return { url: absolute(url) };
}

export const BRAND_NAME = 'Swiss Ecogestes';
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** Profils sociaux affichés dans le pied de page. */
export const SOCIAL_PROFILES = [
    'https://www.linkedin.com/company/swissecogestes/',
    'https://www.facebook.com/swissecogestes',
    'https://www.instagram.com/swissecogestes/',
    'https://x.com/swissecogestes',
];
