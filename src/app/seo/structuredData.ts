// Données structurées schema.org, construites à partir des mêmes données que les pages affichées.

import {
    BRAND_NAME,
    DEFAULT_OG_IMAGE,
    ORGANIZATION_ID,
    SITE_URL,
    SOCIAL_PROFILES,
    WEBSITE_ID,
    shareImage,
    type Language,
} from './site';

type JsonLd = Record<string, unknown>;

const CONTEXT = 'https://schema.org';

/** Référence courte vers l'organisation décrite sur l'accueil. */
const organizationRef = { '@type': 'ProfessionalService', '@id': ORGANIZATION_ID, name: BRAND_NAME, url: SITE_URL };

/** Entreprise (accueil) : le nom de marque et les coordonnées affichées sur le site. */
export function organizationJsonLd(description: string): JsonLd {
    return {
        '@context': CONTEXT,
        '@type': 'ProfessionalService',
        '@id': ORGANIZATION_ID,
        name: BRAND_NAME,
        legalName: 'Swiss Ecogestes Sàrl',
        url: SITE_URL,
        logo: `${SITE_URL}/Logo/Logo_EcoGeste_Avec_Fond.png`,
        image: `${SITE_URL}${DEFAULT_OG_IMAGE.url}`,
        description,
        email: 'info@swissecogestes.ch',
        telephone: '+41786287738',
        address: {
            '@type': 'PostalAddress',
            streetAddress: 'Route de Chavannes 207',
            postalCode: '1007',
            addressLocality: 'Lausanne',
            addressRegion: 'VD',
            addressCountry: 'CH',
        },
        areaServed: [
            { '@type': 'AdministrativeArea', name: 'Genève' },
            { '@type': 'AdministrativeArea', name: 'Vaud' },
            { '@type': 'AdministrativeArea', name: 'Suisse romande' },
        ],
        sameAs: SOCIAL_PROFILES,
    };
}

/** Site (accueil) : son `name` est le « nom du site » que Google affiche dans les résultats. */
export function websiteJsonLd(lang: Language): JsonLd {
    return {
        '@context': CONTEXT,
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: BRAND_NAME,
        alternateName: ['Swiss Ecogestes Sàrl', 'SEG'],
        url: `${SITE_URL}/`,
        inLanguage: lang,
        publisher: { '@id': ORGANIZATION_ID },
    };
}

/** Page service : la prestation et les offres listées sur la page. */
export function serviceJsonLd(service: {
    name: string;
    description: string;
    url: string;
    audience: string;
    offers: string[];
}): JsonLd {
    return {
        '@context': CONTEXT,
        '@type': 'Service',
        name: service.name,
        description: service.description,
        url: service.url,
        serviceType: service.name,
        audience: { '@type': 'Audience', audienceType: service.audience },
        provider: organizationRef,
        areaServed: [
            { '@type': 'AdministrativeArea', name: 'Genève' },
            { '@type': 'AdministrativeArea', name: 'Vaud' },
        ],
        hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: service.name,
            itemListElement: service.offers.map((name) => ({
                '@type': 'Offer',
                itemOffered: { '@type': 'Service', name },
            })),
        },
    };
}

/** Article : dates ISO (AAAA-MM-JJ) seulement quand elles sont connues. */
export function articleJsonLd(article: {
    headline: string;
    description: string;
    url: string;
    image: string;
    lang: Language;
    datePublished?: string;
    dateModified?: string;
    author?: string;
}): JsonLd {
    return {
        '@context': CONTEXT,
        '@type': 'Article',
        headline: article.headline,
        description: article.description,
        mainEntityOfPage: { '@type': 'WebPage', '@id': article.url },
        url: article.url,
        image: [shareImage(article.image).url],
        inLanguage: article.lang,
        ...(article.datePublished ? { datePublished: article.datePublished } : {}),
        ...((article.dateModified ?? article.datePublished) ? { dateModified: article.dateModified ?? article.datePublished } : {}),
        author: article.author ? { '@type': 'Person', name: article.author } : organizationRef,
        publisher: {
            ...organizationRef,
            logo: { '@type': 'ImageObject', url: `${SITE_URL}/Logo/Logo_EcoGeste_Avec_Fond.png` },
        },
    };
}
