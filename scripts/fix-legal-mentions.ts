/**
 * Mentions légales (document Sanity « legalPage-mentions ») : numéro IDE et raison sociale
 * tirés du registre du commerce (Zefix), responsable du site, hébergement au présent.
 *
 * Usage :
 *   npx tsx scripts/fix-legal-mentions.ts           # aperçu (avant → après), n'écrit rien
 *   SANITY_WRITE_TOKEN=sk... npx tsx scripts/fix-legal-mentions.ts --apply
 */

import 'dotenv/config'
import { createClient } from '@sanity/client'

const dataset = 'dev'
const apply = process.argv.includes('--apply')
const DOCUMENT_ID = 'legalPage-mentions'

const client = createClient({
  projectId: process.env.VITE_SANITY_PROJECT_ID || 'btjdqrld',
  dataset,
  apiVersion: '2024-01-01',
  token: process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
})

type Lang = 'fr' | 'en' | 'de'
type Localized<T> = Record<Lang, T>

// Source : registre du commerce du canton de Vaud (Zefix), Swiss Ecogestes Sàrl, CHE-300.544.721
const EDITOR: Localized<string[]> = {
  fr: [
    'Swiss Ecogestes Sàrl',
    'Adresse : Route de Chavannes 207, 1007 Lausanne, Suisse',
    'Téléphone : 078 628 77 38',
    'Email : info@swissecogestes.ch',
    'IDE : CHE-300.544.721',
    'Forme juridique : société à responsabilité limitée (Sàrl), inscrite au registre du commerce du canton de Vaud',
  ],
  en: [
    'Swiss Ecogestes Sàrl',
    'Address: Route de Chavannes 207, 1007 Lausanne, Switzerland',
    'Phone: +41 78 628 77 38',
    'Email: info@swissecogestes.ch',
    'UID: CHE-300.544.721',
    'Legal form: limited liability company (Sàrl), registered in the Commercial Register of the Canton of Vaud',
  ],
  de: [
    'Swiss Ecogestes Sàrl',
    'Adresse: Route de Chavannes 207, 1007 Lausanne, Schweiz',
    'Telefon: 078 628 77 38',
    'E-Mail: info@swissecogestes.ch',
    'UID: CHE-300.544.721',
    'Rechtsform: Gesellschaft mit beschränkter Haftung (Sàrl), eingetragen im Handelsregister des Kantons Waadt',
  ],
}

const MANAGER_TITLE: Localized<string> = {
  fr: 'Responsable du site',
  en: 'Website manager',
  de: 'Verantwortlich für die Website',
}
const MANAGER: Localized<string[]> = {
  fr: ['Alexandre Varela Tavares'],
  en: ['Alexandre Varela Tavares'],
  de: ['Alexandre Varela Tavares'],
}

const HOSTING: Localized<string[]> = {
  fr: ['Ce site est hébergé par Infomaniak Network SA', 'Rue Eugène-Marziano 25, 1227 Les Acacias (Genève), Suisse', 'Site web : infomaniak.com'],
  en: ['This site is hosted by Infomaniak Network SA', 'Rue Eugène-Marziano 25, 1227 Les Acacias (Geneva), Switzerland', 'Website: infomaniak.com'],
  de: ['Diese Website wird von Infomaniak Network SA gehostet', 'Rue Eugène-Marziano 25, 1227 Les Acacias (Genf), Schweiz', 'Website: infomaniak.com'],
}

const CHANGES: Record<string, unknown> = {
  'sections[_key=="sec-editor"].content': EDITOR,
  'sections[_key=="sec-director"].title': MANAGER_TITLE,
  'sections[_key=="sec-director"].content': MANAGER,
  'sections[_key=="sec-hosting"].content': HOSTING,
  lastUpdated: new Date().toISOString().slice(0, 10),
}

type Section = { _key: string; title?: Localized<string>; content?: Localized<string[]> }

async function main() {
  const doc = await client.fetch<{ sections?: Section[]; lastUpdated?: string } | null>('*[_id == $id][0]{sections, lastUpdated}', { id: DOCUMENT_ID })
  if (!doc) throw new Error(`Document ${DOCUMENT_ID} introuvable dans le dataset "${dataset}"`)

  const keys = new Set((doc.sections ?? []).map((s) => s._key))
  for (const key of ['sec-editor', 'sec-director', 'sec-hosting']) {
    if (!keys.has(key)) throw new Error(`Section ${key} absente de ${DOCUMENT_ID} : rien n'est modifié`)
  }

  const byKey = new Map((doc.sections ?? []).map((s) => [s._key, s]))
  console.log(`Éditeur (fr)\n    avant : ${byKey.get('sec-editor')?.content?.fr?.join(' | ')}\n    après : ${EDITOR.fr.join(' | ')}`)
  console.log(`Responsable (fr)\n    avant : ${byKey.get('sec-director')?.title?.fr} – ${byKey.get('sec-director')?.content?.fr?.join(' | ')}\n    après : ${MANAGER_TITLE.fr} – ${MANAGER.fr.join(' | ')}`)
  console.log(`Hébergement (fr)\n    avant : ${byKey.get('sec-hosting')?.content?.fr?.[0]}\n    après : ${HOSTING.fr[0]}`)
  console.log(`Dernière mise à jour\n    avant : ${doc.lastUpdated ?? '(vide)'}\n    après : ${CHANGES.lastUpdated}`)

  if (!apply) {
    console.log('\nAperçu seulement. Relancer avec --apply pour écrire dans Sanity.')
    return
  }
  if (!process.env.SANITY_WRITE_TOKEN) throw new Error('SANITY_WRITE_TOKEN manquant (jeton "Editor" créé sur https://www.sanity.io/manage)')

  await client.patch(DOCUMENT_ID).set(CHANGES).commit()
  console.log(`\n✓ Mentions légales mises à jour dans le dataset "${dataset}" (fr, en, de).`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
