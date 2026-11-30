import type { Any, QueryParams } from '@sanity/client'

// Les images Sanity sont demandées redimensionnées et au format moderne (WebP/AVIF)
// via les paramètres du CDN (?w=…&auto=format), au lieu des originaux de 2000 px.

// Configuration du client Sanity
export const config = {
  projectId: import.meta.env.VITE_SANITY_PROJECT_ID || 'btjdqrld',
  // 'dev' est le jeu de données modifié dans le Studio. Volontairement fixe : une variable
  // VITE_SANITY_DATASET=production dans Vercel affichait l'ancienne copie (février 2026).
  dataset: 'dev',
  apiVersion: import.meta.env.VITE_SANITY_API_VERSION || '2024-01-01',
  useCdn: false,
}

/**
 * Requête GROQ sur l'API HTTP de Sanity, sans la bibliothèque @sanity/client (une trentaine de Ko) :
 * le site ne fait que lire du contenu publié. Même résultat que client.fetch (champ `result`) et
 * même typage (non typé par défaut). Sert au pré-rendu et, dans le navigateur, à la mise à jour
 * du contenu une fois la page affichée (voir useSanityContent.tsx).
 */
async function fetchQuery<R = Any>(query: string, params: QueryParams = {}): Promise<R> {
  const host = config.useCdn ? 'apicdn.sanity.io' : 'api.sanity.io'
  const url = new URL(`https://${config.projectId}.${host}/v${config.apiVersion}/data/query/${config.dataset}`)
  url.searchParams.set('query', query)
  for (const [name, value] of Object.entries(params)) url.searchParams.set('$' + name, JSON.stringify(value))
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Sanity : ${response.status} ${response.statusText}`)
  return ((await response.json()) as { result: R }).result
}

export const client = { fetch: fetchQuery }

// ─────────────────────────────────────────────
// Équipe
// ─────────────────────────────────────────────

export async function getTeamMembers() {
  return client.fetch(`
    *[_type == "teamMember"] | order(order asc) {
      _id,
      name,
      role,
      initials,
      photo {
        asset->{ _id, url }
      },
      color,
      items,
      email,
      phone,
      order
    }
  `)
}

// ─────────────────────────────────────────────
// Hero Slides
// ─────────────────────────────────────────────

export async function getHeroSlides(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "heroSlide"] | order(order asc) {
      _id,
      isMain,
      "label": label.${lang},
      "title": title.${lang},
      "sub": subtitle.${lang},
      "description": description.${lang},
      "featuresLabel": featuresLabel.${lang},
      "features": features.${lang},
      "buttonText": buttonText.${lang},
      buttonLink,
      "secondButtonText": secondButtonText.${lang},
      secondButtonLink,
      "img": image.asset->url + "?w=1920&q=75&auto=format",
      order
    }
  `)
}

// ─────────────────────────────────────────────
// Statistiques
// ─────────────────────────────────────────────

export async function getSanityStats(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "stat"] | order(order asc) [0...4] {
      _id,
      value,
      "text": text.${lang},
      "prefix": prefix.${lang},
      "suffix": suffix.${lang},
      "label": label.${lang},
      icon,
      order
    }
  `)
}

export async function getSanityStatsContent(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "homePage"][0] {
      "label": statsSection.label.${lang},
      "title": statsSection.title.${lang},
      "description": statsSection.description.${lang}
    }
  `)
}

// ─────────────────────────────────────────────
// Types de clients (cartes solutions accueil)
// ─────────────────────────────────────────────

export async function getSanityClientTypes(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "clientType"] | order(order asc) {
      _id,
      slug,
      "title": title.${lang},
      "subtitle": subtitle.${lang},
      "description": description.${lang},
      "highlights": highlights.${lang},
      link,
      "imageUrl": image.asset->url + "?w=900&q=75&auto=format",
      order
    }
  `)
}

// ─────────────────────────────────────────────
// Section À Propos (accueil)
// ─────────────────────────────────────────────

export async function getSanityAboutContent(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "aboutPage"][0] {
      "sectionLabel": sectionLabel.${lang},
      "title": title.${lang},
      "paragraph1": paragraph1.${lang},
      "paragraph2": paragraph2.${lang},
      "values": values[] {
        "title": title.${lang},
        "subtitle": subtitle.${lang}
      },
      "ctaText": cta.text.${lang},
      "ctaLink": cta.link,
      "quote": quote.${lang},
      "quoteAuthor": quoteAuthor.${lang},
      "imageUrl": image.asset->url + "?w=900&q=75&auto=format"
    }
  `)
}


// ─────────────────────────────────────────────
// Pages de service (villa, gérance, entreprise, communes)
// ─────────────────────────────────────────────

export async function getSanityServicePage(pageSlug: string, lang: string = 'fr') {
  return client.fetch(`
    *[_type == "servicePage" && pageSlug == $pageSlug][0] {
      pageSlug,
      "seo": {
        "title": seo.title.${lang},
        "description": seo.description.${lang},
        "canonical": seo.canonical
      },
      "sectionLabel": sectionLabel.${lang},
      "title": title.${lang},
      "description": description.${lang},
      "heroImage": heroImage.asset->url + "?w=1600&q=75&auto=format",
      "buttonText": buttonText.${lang},
      buttonLink,
      "backLink": backLink.${lang},
      "services": services[] {
        "title": title.${lang},
        "titleFr": title.fr,
        "description": description.${lang},
        "image": image.asset->url + "?w=900&q=75&auto=format",
        "features": features.${lang},
        "featuresFr": features.fr,
        featureLinks,
        "note": note.${lang},
        link,
        "linkLabel": linkLabel.${lang}
      }
    }
  `, { pageSlug })
}

// ─────────────────────────────────────────────
// Articles
// ─────────────────────────────────────────────

export async function getArticles(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "article"] | order(publishedAt desc) [0...3] {
      _id,
      "title": title.${lang},
      "excerpt": excerpt.${lang},
      "category": category.${lang},
      publishedAt,
      readTime,
      "imageUrl": image.asset->url + "?w=900&q=75&auto=format",
      "slug": slug.current,
      featured,
    }
  `)
}

export async function getArticleBySlug(slug: string, lang: string = 'fr') {
  return client.fetch(
    `
    *[_type == "article" && slug.current == $slug][0] {
      _id,
      "title": title.${lang},
      "slug": slug.current,
      "excerpt": excerpt.${lang},
      "category": category.${lang},
      publishedAt,
      _updatedAt,
      "seoTitle": seo.title.${lang},
      "seoDescription": seo.description.${lang},
      author,
      readTime,
      "imageUrl": image.asset->url + "?w=900&q=75&auto=format",
      "imageAlt": image.alt,
      "content": content.${lang},
      featured,
      tags
    }
  `,
    { slug }
  )
}

// ─────────────────────────────────────────────
// Page À propos
// ─────────────────────────────────────────────


export async function getSanityAProposPage(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "aProposPage"][0] {
      "heroLabel": heroLabel.${lang},
      "heroTitle": heroTitle.${lang},
      "heroIntro": heroIntro.${lang},
      "missionTitle": missionTitle.${lang},
      "missionText": missionText.${lang},
      "missionText2": missionText2.${lang},
      "presenceTitle": presenceTitle.${lang},
      "presenceText": presenceText.${lang},
      "companyStats": companyStats[] {
        value,
        "label": label.${lang}
      },
      "qualityTitle": qualityTitle.${lang},
      "qualityText": qualityText.${lang},
      "qualitySteps": qualitySteps.${lang},
      "groupPhotoUrl": groupPhoto.asset->url + "?w=1600&q=75&auto=format",
      "photoTitle": photoTitle.${lang},
      "photoSubtitle": photoSubtitle.${lang},
      "valeursTitle": valeursTitle.${lang},
      "valeursIntro": valeursIntro.${lang},
      "valeursItems": valeursItems[] {
        "title": title.${lang},
        "description": description.${lang}
      }
    }
  `)
}

// ─────────────────────────────────────────────
// Page Blog (Actualités)
// ─────────────────────────────────────────────

export async function getSanityBlogPage(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "blogPage"][0] {
      "seoTitle": seo.title.${lang},
      "seoDescription": seo.description.${lang},
      "title": hero.h1.${lang},
      "description": hero.intro.${lang}
    }
  `)
}

// ─────────────────────────────────────────────
// Page Contact
// ─────────────────────────────────────────────

export async function getContactPage(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "contactPage"][0] {
      "seoTitle": seo.title.${lang},
      "seoDescription": seo.description.${lang},
      "heroTitle": hero.title.${lang},
      "heroDescription": hero.description.${lang},
      "tag": formSection.tag.${lang},
      "title": formSection.title.${lang},
      "subtitle": formSection.subtitle.${lang},
      "quote": formSection.quote.${lang},
      "youAreLabel": formSection.youAreLabel.${lang},
      "typeVilla": formSection.typeVilla.${lang},
      "typeEntreprise": formSection.typeEntreprise.${lang},
      "typeRegie": formSection.typeRegie.${lang},
      "typeProprio": formSection.typeProprio.${lang},
      "typeOther": formSection.typeOther.${lang},
      "nameLabel": formSection.nameLabel.${lang},
      "emailLabel": formSection.emailLabel.${lang},
      "phoneLabel": formSection.phoneLabel.${lang},
      "messageLabel": formSection.messageLabel.${lang},
      "messagePlaceholder": formSection.messagePlaceholder.${lang},
      "submitButton": formSection.submitButton.${lang},
      "sendingButton": formSection.sendingButton.${lang},
      "imageUrl": formSection.image.asset->url + "?w=1200&q=75&auto=format"
    }
  `)
}

// ─────────────────────────────────────────────
// Partenaires
// ─────────────────────────────────────────────

export async function getPartners() {
  return client.fetch(`
    *[_type == "partner"] | order(order asc) {
      _id,
      name,
      logo {
        asset->{ _id, url }
      },
      url,
      order
    }
  `)
}

// ─────────────────────────────────────────────
// Étapes du processus
// ─────────────────────────────────────────────

export async function getProcessSteps(lang: string = 'fr') {
  return client.fetch(`
    *[_type == "processStep"] | order(stepNumber asc) [0...4] {
      _id,
      stepNumber,
      "title": title.${lang},
      "description": description.${lang}
    }
  `)
}

// ─────────────────────────────────────────────
// Paramètres du site
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// Pages légales
// ─────────────────────────────────────────────

export async function getLegalPage(pageType: string, lang: string = 'fr') {
  return client.fetch(`
    *[_type == "legalPage" && pageType == $pageType][0] {
      pageType,
      "seoTitle": seo.title.${lang},
      "seoDescription": seo.description.${lang},
      "title": title.${lang},
      lastUpdated,
      "sections": sections[] {
        "title": title.${lang},
        "content": content.${lang}
      }
    }
  `, { pageType })
}

export async function getSettings() {
  return client.fetch(`
    *[_type == "settings"][0] {
      _id,
      "siteName": siteTitle.fr,
      "siteDescription": siteDescription.fr,
      socialMedia,
      footerInfo,
      contactInfo,
      logo {
        asset->{ _id, url },
        alt
      },
      favicon {
        asset->{ _id, url }
      }
    }
  `)
}
