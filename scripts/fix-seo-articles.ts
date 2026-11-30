/**
 * Titres et descriptions SEO des articles (champ « SEO (Google) » du Studio) :
 * titres de 50 à 60 caractères, descriptions de 120 à 160, tirés du contenu des articles.
 *
 * Usage :
 *   npx tsx scripts/fix-seo-articles.ts           # aperçu (avant → après), n'écrit rien
 *   SANITY_WRITE_TOKEN=sk... npx tsx scripts/fix-seo-articles.ts --apply
 */

import 'dotenv/config'
import { createClient } from '@sanity/client'

const dataset = 'dev'
const apply = process.argv.includes('--apply')

const client = createClient({
  projectId: process.env.VITE_SANITY_PROJECT_ID || 'btjdqrld',
  dataset,
  apiVersion: '2024-01-01',
  token: process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
})

type Texts = Record<'fr' | 'en' | 'de', string>

const ARTICLES: Record<string, { title: Texts; description: Texts }> = {
  'reduire-facture-electricite': {
    title: {
      fr: "Réduire sa facture d'électricité de 20 % : 4 leviers",
      en: 'Cut your electricity bill by 20%: four practical levers',
      de: 'Stromrechnung um 20 % senken: vier wirksame Massnahmen',
    },
    description: {
      fr: "Éclairage LED, appareils efficaces, gestes simples et investissements durables : les leviers pour baisser votre facture d'électricité en Suisse.",
      en: 'LED lighting, efficient appliances, simple habits and long-term investments: the levers that lower your electricity bill in Switzerland.',
      de: 'LED-Beleuchtung, effiziente Geräte, einfache Gewohnheiten und nachhaltige Investitionen: So senken Sie Ihre Stromrechnung in der Schweiz.',
    },
  },
  'subventions-2026-guide': {
    title: {
      fr: 'Subventions énergie 2026 à Vaud et Genève : le guide',
      en: '2026 energy subsidies in Vaud and Geneva: the guide',
      de: 'Energie-Fördergelder 2026 in Waadt und Genf: Leitfaden',
    },
    description: {
      fr: 'Programme Bâtiments, Équiwatt et aides cantonales : isolation, chauffage, solaire. Les subventions 2026 pour rénover en Suisse romande.',
      en: 'Buildings Programme, Équiwatt and cantonal grants for insulation, heating and solar: the 2026 renovation subsidies in French-speaking Switzerland.',
      de: 'Gebäudeprogramm, Équiwatt und kantonale Beiträge für Dämmung, Heizung und Solar: die Fördergelder 2026 für Sanierungen in der Westschweiz.',
    },
  },
  'comparatif-pac-gaz': {
    title: {
      fr: 'Pompe à chaleur ou chaudière à gaz : le comparatif',
      en: 'Heat pump or gas boiler: costs and subsidies compared',
      de: 'Wärmepumpe oder Gasheizung: Kosten und Fördergelder',
    },
    description: {
      fr: "Prix d'achat, subventions, coûts d'usage et impact environnemental : pompe à chaleur et chaudière à gaz comparées point par point pour votre villa.",
      en: 'Purchase price, subsidies, running costs and environmental impact: heat pump and gas boiler compared point by point for your home.',
      de: 'Anschaffung, Fördergelder, Betriebskosten und Umweltwirkung: Wärmepumpe und Gasheizung Punkt für Punkt verglichen für Ihr Einfamilienhaus.',
    },
  },
}

async function main() {
  if (apply && !process.env.SANITY_WRITE_TOKEN) {
    throw new Error('SANITY_WRITE_TOKEN manquant (jeton "Editor" créé sur https://www.sanity.io/manage)')
  }

  const tx = client.transaction()
  let changes = 0

  for (const [slug, texts] of Object.entries(ARTICLES)) {
    const doc = await client.fetch(`*[_type == "article" && slug.current == $slug][0]{ _id, seo }`, { slug })
    if (!doc?._id) {
      console.log(`⚠ article introuvable : ${slug}`)
      continue
    }
    const set: Record<string, string> = {}
    for (const field of ['title', 'description'] as const) {
      for (const lang of ['fr', 'en', 'de'] as const) {
        const value = texts[field][lang]
        const before = doc.seo?.[field]?.[lang]
        if (before === value) continue
        set[`seo.${field}.${lang}`] = value
        console.log(`${slug} · seo.${field}.${lang} (${value.length} car.)`)
        console.log(`    avant : ${before ?? '(vide)'}`)
        console.log(`    après : ${value}`)
      }
    }
    if (Object.keys(set).length) {
      tx.patch(client.patch(doc._id).setIfMissing({ seo: {} }).set(set))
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
