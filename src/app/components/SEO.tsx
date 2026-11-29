import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BRAND_NAME, DEFAULT_OG_IMAGE, SITE_URL, SUPPORTED_LANGUAGES, type Language, splitLanguage } from '../seo/site';

interface SEOProps {
    title: string;
    description: string;
    ogType?: string;
    ogImage?: string;
    /** Chemin (sans préfixe de langue) de cette page dans chaque langue, quand il diffère du chemin courant (ex. articles). */
    alternatePaths?: Partial<Record<Language, string>>;
    /** Données structurées schema.org à injecter en JSON-LD. */
    jsonLd?: Record<string, unknown> | Record<string, unknown>[];
    /** Nom de la page dans le fil d'Ariane (par défaut : le titre). */
    breadcrumbName?: string;
    /** Page à exclure de Google (ex. page 404). */
    noindex?: boolean;
    /** Dates ISO d'un article, reprises dans les balises Open Graph. */
    article?: { publishedTime?: string; modifiedTime?: string };
}

const TITLE_SUFFIX = ` | ${BRAND_NAME}`;
// Google coupe vers 60 caractères : le nom du site n'est ajouté que s'il tient dans cette limite
const MAX_TITLE_FOR_SUFFIX = 60 - TITLE_SUFFIX.length;

const OG_LOCALES: Record<Language, string> = { fr: 'fr_CH', en: 'en_GB', de: 'de_CH' };

const absolute = (url: string) => (url.startsWith('/') ? `${SITE_URL}${url}` : url);

/**
 * Image de partage au format 1200 × 630 : les images Sanity et Unsplash sont recadrées par leur CDN ;
 * les autres sont reprises telles quelles, sans dimensions déclarées.
 */
function shareImage(url: string | undefined): { url: string; width?: number; height?: number } {
    if (!url) return { ...DEFAULT_OG_IMAGE, url: absolute(DEFAULT_OG_IMAGE.url) };
    const { width, height } = DEFAULT_OG_IMAGE;
    if (/^https:\/\/(cdn\.sanity\.io|images\.unsplash\.com)\//.test(url)) {
        const base = url.split('?')[0];
        return { url: `${base}?w=${width}&h=${height}&fit=crop&q=80&fm=jpg`, width, height };
    }
    return { url: absolute(url) };
}

const SEO: React.FC<SEOProps> = ({
    title,
    description,
    ogType = 'website',
    ogImage,
    alternatePaths,
    jsonLd,
    breadcrumbName,
    noindex = false,
    article,
}) => {
    const { t } = useTranslation('common');
    const { pathname } = useLocation();
    const { lang, path } = splitLanguage(pathname);
    const fullTitle = title.toLowerCase().includes(BRAND_NAME.toLowerCase()) || title.length > MAX_TITLE_FOR_SUFFIX
        ? title
        : `${title}${TITLE_SUFFIX}`;
    const image = shareImage(ogImage);

    const urlFor = (l: Language) => {
        const p = alternatePaths?.[l] ?? path;
        return `${SITE_URL}/${l}${p === '/' ? '' : p}`;
    };
    const canonical = urlFor(lang);

    // Fil d'Ariane pour Google : Accueil > (Actualités >) Page
    const crumbs: { name: string; url: string }[] = [];
    if (path !== '/' && !noindex) {
        crumbs.push({ name: t('nav.home'), url: `${SITE_URL}/${lang}` });
        if (path.startsWith('/actualites/')) {
            crumbs.push({ name: t('nav.journal'), url: `${SITE_URL}/${lang}/actualites` });
        }
        crumbs.push({ name: breadcrumbName || title.split(' | ')[0], url: canonical });
    }
    const structuredData = [
        ...(jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : []),
        ...(crumbs.length
            ? [{
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
            }]
            : []),
    ];

    return (
        <Helmet>
            <html lang={lang} />
            <title>{fullTitle}</title>
            <meta name="description" content={description} />
            {noindex && <meta name="robots" content="noindex" />}
            {!noindex && <link rel="canonical" href={canonical} />}
            {!noindex && SUPPORTED_LANGUAGES.map((l) => (
                <link key={l} rel="alternate" hrefLang={l} href={urlFor(l)} />
            ))}
            {!noindex && <link rel="alternate" hrefLang="x-default" href={urlFor('fr')} />}

            {/* Open Graph */}
            <meta property="og:site_name" content={BRAND_NAME} />
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={description} />
            <meta property="og:type" content={ogType} />
            <meta property="og:url" content={canonical} />
            <meta property="og:image" content={image.url} />
            {image.width && <meta property="og:image:width" content={String(image.width)} />}
            {image.height && <meta property="og:image:height" content={String(image.height)} />}
            <meta property="og:image:alt" content={fullTitle} />
            <meta property="og:locale" content={OG_LOCALES[lang]} />
            {SUPPORTED_LANGUAGES.filter((l) => l !== lang).map((l) => (
                <meta key={l} property="og:locale:alternate" content={OG_LOCALES[l]} />
            ))}
            {article?.publishedTime && <meta property="article:published_time" content={article.publishedTime} />}
            {article?.modifiedTime && <meta property="article:modified_time" content={article.modifiedTime} />}

            {/* Twitter */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={image.url} />
            <meta name="twitter:image:alt" content={fullTitle} />

            {structuredData.map((data, i) => (
                <script key={i} type="application/ld+json">{JSON.stringify(data)}</script>
            ))}
        </Helmet>
    );
};

export default SEO;
