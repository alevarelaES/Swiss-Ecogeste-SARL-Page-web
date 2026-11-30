/**
 * Corrections de contenu issues de l'audit SEO (novembre 2026), à appliquer dans Sanity :
 * - titres SEO trop courts ou en double (contact, actualités, pages légales, communes en anglais) :
 *   50 à 60 caractères une fois « | Swiss Ecogestes » ajouté par le site, mot-clé au début ;
 * - descriptions SEO trop courtes (contact, pages légales, entreprises, communes en anglais) :
 *   120 à 160 caractères ;
 * - description de la page villa : ligature « ﬁ » (copiée d'un PDF) remplacée par « fi » en français,
 *   suisse-allemand remplacé par de l'allemand standard.
 *
 * Usage :
 *   npx tsx scripts/fix-seo-content-2.ts           # aperçu (avant → après), n'écrit rien
 *   SANITY_WRITE_TOKEN=sk... npx tsx scripts/fix-seo-content-2.ts --apply
 */

import 'dotenv/config'
import { createClient } from '@sanity/client'

// Jeu de données lu par le site (voir src/sanity/client.ts)
const dataset = 'dev'
const apply = process.argv.includes('--apply')

const client = createClient({
  projectId: process.env.VITE_SANITY_PROJECT_ID || 'btjdqrld',
  dataset,
  apiVersion: '2024-01-01',
  token: process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
})

type Fix = { query: string; set: Record<string, string> }
type SanityDocument = { _id: string; _type: string; pageSlug?: string; pageType?: string; [key: string]: unknown }

const FIXES: Fix[] = [
  {
    query: '*[_type == "contactPage"][0]',
    set: {
      'seo.title.fr': "Contact : demande d'audit énergétique",
      'seo.title.en': 'Contact: request an energy audit',
      'seo.title.de': 'Kontakt: Energieaudit und GEAK anfragen',
      'seo.description.fr':
        'Estimez vos économies en 48h et identifiez les actions prioritaires. Contactez Swiss Ecogestes à Lausanne pour un audit énergétique, un CECB ou un calcul IDC.',
      'seo.description.en':
        'Estimate your savings within 48 hours and identify priority actions. Contact Swiss Ecogestes in Lausanne for an energy audit, a CECB or an IDC calculation.',
      'seo.description.de':
        'Schätzen Sie Ihre Einsparungen in 48 Stunden und erkennen Sie vorrangige Massnahmen. Swiss Ecogestes in Lausanne berät Sie zu Energieaudit, GEAK und IDC.',
    },
  },
  {
    query: '*[_type == "blogPage"][0]',
    set: {
      'seo.title.fr': 'Actualités : énergie et subventions',
      'seo.title.en': 'News: energy savings and subsidies',
      'seo.title.de': 'Aktuelles: Energie und Fördergelder',
    },
  },
  {
    query: '*[_type == "legalPage" && pageType == "mentions-legales"][0]',
    set: {
      'seo.title.fr': 'Mentions légales et éditeur du site',
      'seo.title.en': 'Legal notice and website publisher',
      'seo.title.de': 'Impressum und Herausgeber der Website',
      'seo.description.fr':
        'Mentions légales du site Swiss Ecogestes : éditeur, directeur de la publication, hébergement, propriété intellectuelle, limitation de responsabilité et crédits.',
      'seo.description.en':
        'Legal notice of the Swiss Ecogestes website: publisher, publication director, hosting, intellectual property, limitation of liability and credits.',
      'seo.description.de':
        'Impressum der Website von Swiss Ecogestes: Herausgeber, verantwortlicher Redakteur, Hosting, geistiges Eigentum, Haftungsausschluss und Urheberschaft.',
    },
  },
  {
    query: '*[_type == "legalPage" && pageType == "confidentialite"][0]',
    set: {
      'seo.title.fr': 'Confidentialité et données personnelles',
      'seo.title.en': 'Privacy policy and personal data',
      'seo.title.de': 'Datenschutzerklärung und Personendaten',
      'seo.description.fr':
        'Politique de confidentialité de Swiss Ecogestes : données personnelles collectées, utilisation, durée de conservation et exercice de vos droits.',
      'seo.description.de':
        'Datenschutzerklärung von Swiss Ecogestes: welche Personendaten wir erheben, wie wir sie verwenden und aufbewahren und wie Sie Ihre Rechte ausüben.',
    },
  },
  {
    query: '*[_type == "legalPage" && pageType == "cookies"][0]',
    set: {
      'seo.title.fr': 'Politique des cookies et vos préférences',
      'seo.title.en': 'Cookie policy and your preferences',
      'seo.title.de': 'Cookie-Richtlinie und Ihre Präferenzen',
      'seo.description.fr':
        'Politique des cookies du site Swiss Ecogestes : définition, cookies essentiels, de préférences et analytiques, cookies tiers et gestion de vos préférences.',
      'seo.description.en':
        'Cookie policy of the Swiss Ecogestes website: what a cookie is, essential, preference and analytics cookies, third-party cookies and managing your preferences.',
      'seo.description.de':
        'Cookie-Richtlinie der Website von Swiss Ecogestes: was ein Cookie ist, verwendete Cookie-Typen, Cookies von Drittanbietern und Verwaltung Ihrer Präferenzen.',
    },
  },
  {
    query: '*[_type == "servicePage" && pageSlug == "villa"][0]',
    set: {
      'seo.description.fr':
        'Visite Villa SIG : un audit complet pour identifier rapidement les économies possibles et les améliorations les plus pertinentes pour votre maison.',
      'seo.description.de':
        'SIG-Villenbesuch: ein umfassendes Audit, das rasch Ihr Sparpotenzial und die wirksamsten Verbesserungen für Ihr Haus aufzeigt.',
    },
  },
  {
    query: '*[_type == "servicePage" && pageSlug == "entreprise"][0]',
    set: {
      'seo.description.fr':
        "Optimisation énergétique pour PME et entreprises : visite conseil SIG, audit PEIK, audit chauffage et calcul IDC pour réduire vos coûts d'énergie.",
      'seo.description.en':
        'Energy optimisation for SMEs and businesses: free SIG advisory visit, PEIK audit, heating audit and IDC calculation to reduce your energy costs.',
    },
  },
  {
    query: '*[_type == "servicePage" && pageSlug == "communes"][0]',
    set: {
      'seo.title.en': 'Municipalities: local energy strategy',
      'seo.description.en':
        'Support for municipalities and industrial services (local utilities) to define and implement their territorial energy strategy in Vaud and Geneva.',
    },
  },
]

const get = (doc: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], doc)

async function main() {
  if (apply && !process.env.SANITY_WRITE_TOKEN) {
    throw new Error('SANITY_WRITE_TOKEN manquant (jeton "Editor" créé sur https://www.sanity.io/manage)')
  }

  const tx = client.transaction()
  let changes = 0

  for (const fix of FIXES) {
    const doc = await client.fetch<SanityDocument | null>(fix.query)
    if (!doc?._id) {
      console.log(`⚠ introuvable : ${fix.query}`)
      continue
    }
    const set: Record<string, string> = {}
    for (const [path, value] of Object.entries(fix.set)) {
      const before = get(doc, path)
      if (before === value) continue
      set[path] = value
      console.log(`${doc._type} ${doc.pageSlug || doc.pageType || ''} · ${path}`)
      console.log(`    avant : ${before ?? '(vide)'}`)
      console.log(`    après : ${value}`)
    }
    if (Object.keys(set).length) {
      tx.patch(client.patch(doc._id).set(set))
      changes += Object.keys(set).length
    }
  }

  if (!apply) {
    console.log(`\n${changes} champs à modifier dans le dataset "${dataset}". Relancer avec --apply pour écrire.`)
    return
  }
  if (changes) await tx.commit()
  console.log(`\n✓ ${changes} champs mis à jour dans le dataset "${dataset}".`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
