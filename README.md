# Swiss Ecogestes – site web

Site vitrine de Swiss Ecogestes Sàrl (efficacité énergétique, Suisse romande), destiné à remplacer le site actuel sur `swissecogestes.ch`.

## Stack

- React 18, TypeScript, Vite 6, Tailwind CSS 4
- `react-router-dom` : URLs préfixées par la langue (`/fr`, `/en`, `/de`)
- i18next : textes dans `public/locales/{fr,en,de}/common.json`
- Sanity (CMS, projet `btjdqrld`) : Studio dans `studio/`, requêtes dans `src/sanity/client.ts`
- Production : Hébergement Web Infomaniak (Apache + PHP), formulaire `infomaniak/contact.php` (servi à `/api/contact`), déployé par
  `.github/workflows/deploy-infomaniak.yml` (voir `docs/MISE-EN-LIGNE.md`)
- Aperçus des pull requests : Vercel, formulaire `api/contact.ts` (fonction serverless)

## Commandes

```bash
npm install
npm run dev        # serveur de développement (port 4000)
npm run typecheck  # vérification TypeScript
npm run build      # build + pré-rendu SEO (dist/)
npm run studio     # Sanity Studio
```

## SEO : pré-rendu

`npm run build` enchaîne trois étapes :

1. `vite build` : l'application navigateur.
2. `vite build --ssr src/entry-server.tsx` : la même application, exécutable sous Node.
3. `scripts/prerender.ts` : génère un fichier HTML complet par page et par langue
   (`dist/fr.html`, `dist/en/services/villa.html`, …), plus `sitemap.xml` et `robots.txt`.

Google reçoit ainsi le contenu, le titre, la description, les balises `hreflang` et canoniques
sans exécuter de JavaScript. Dans le navigateur, React reprend la main sur ce HTML (hydratation).

- Les pages à pré-rendre sont listées dans `src/app/seo/site.ts` (`STATIC_PAGES`). Toute nouvelle page
  doit y être ajoutée pour figurer dans le sitemap.
- Les balises SEO de chaque page passent par le composant `src/app/components/SEO.tsx`.
- Le pré-rendu interroge Sanity (`src/sanity/useSanityContent.tsx`) : le HTML contient le contenu
  publié dans le Studio au moment du build. Les réponses sont injectées dans la page
  (bloc JSON `#sanity-data`, non exécuté, ce qui permet une CSP sans script en ligne) et le navigateur
  recharge ensuite le contenu à jour.
  Si Sanity est injoignable, la section garde le contenu local (`src/app/data`, `public/locales`).
- Pour charger du contenu Sanity dans un composant, utiliser `useSanityContent` ou `useSanityData`
  (et non `useEffect` + `fetch`), sinon ce contenu n'apparaîtra pas dans le HTML pré-rendu.
- Le code exécuté pendant le rendu ne doit pas toucher à `window`, `document` ou `localStorage`
  en dehors d'un `useEffect`.
- Pas de réécriture « SPA » sur Vercel : une URL qui n'a pas été pré-rendue reçoit `404.html`
  (statut 404, page « introuvable » dans la langue de l'URL). Un article publié dans Sanity n'existe
  donc qu'après le déploiement suivant (d'où le webhook de republication ci-dessous).
- `vercel.json` contient aussi les redirections 301 de l'ancien site WordPress (`/home-2`, flux,
  sitemaps Yoast, `wp-admin`…) et des chemins sans préfixe de langue vers `/fr/…`.
- `vercel.json` est l'unique source des redirections et en-têtes : `scripts/build-infomaniak.ts`
  en tire `dist-infomaniak/` à chaque build pour Apache (pages sous `pages/`, `.htaccess` généré). Ne jamais
  modifier ce `.htaccess` à la main.

## Sanity

- Projet `btjdqrld`, jeu de données **`dev`** : c'est celui du site en ligne et du Studio.
- **Republication automatique** : comme le HTML est généré au build, une modification publiée
  dans le Studio doit relancer un déploiement : un webhook Sanity appelle l'API GitHub
  (`repository_dispatch` de type `sanity-publish`), qui lance le workflow de déploiement Infomaniak.
  Réglages pas à pas : `docs/MISE-EN-LIGNE.md`, section « Hébergement Infomaniak ».
- **CORS** : sanity.io/manage → API → CORS origins doit contenir chaque domaine du site
  (`https://swissecogestes.ch`, `https://www.swissecogestes.ch`, le domaine Vercel).
- Après une modification des schémas (`studio/schemaTypes`), redéployer le Studio :
  `cd studio && npm install && npx sanity deploy`.
- `scripts/apply-client-pdf.ts` écrit dans Sanity les demandes du client : liens « programme » des
  pages services et prestations des cartes de l'accueil (aperçu par défaut, `--apply` pour écrire,
  nécessite `SANITY_WRITE_TOKEN`).
- `scripts/fix-seo-content.ts` applique les corrections de contenu de l'audit SEO (titres SEO
  raccourcis, carrousel allemand en allemand standard, « SIG visit », description de la page
  confidentialité). Même fonctionnement : aperçu par défaut, `--apply` pour écrire.
- `scripts/update-amu-partners.ts` renomme l'AMU en « Assistance à maîtrise d’usage (AMU) » et ajoute
  les partenaires SIL et Equiwatt au carrousel (logos lus dans `public/partners/`). Même fonctionnement.
- **Partenaires** : le carrousel de l'accueil et la colonne « Partenaires » du pied de page affichent la même
  liste, celle des documents « Partenaire » du Studio (`src/app/hooks/usePartners.ts`). SIL et Equiwatt sont
  ajoutés par le code tant qu'ils n'existent pas dans le Studio.
- **Articles** : le champ « Auteur » remplace « Expert Swiss Ecogestes » sous le titre de l'article.
- Les images Sanity sont demandées redimensionnées et au format WebP/AVIF via les paramètres du CDN
  (`?w=…&auto=format`, voir `src/sanity/client.ts`) : inutile de les réduire avant de les importer.

## Formulaire de contact

Le formulaire envoie les demandes à `/api/contact`. En production (Infomaniak), `infomaniak/contact.php` (copié dans `dist-infomaniak/api/`)
les transmet par le SMTP Infomaniak avec les identifiants de `contact-config.php`, déposé à la main
sur le site et jamais versionné (voir `docs/MISE-EN-LIGNE.md`) ; les deux versions ont le même contrat (champs,
limites, réponses JSON). Sur Vercel, `api/contact.ts` passe par le SMTP Infomaniak, avec ces variables
(Settings → Environment Variables) :

| Variable     | Valeur                                              |
|--------------|-----------------------------------------------------|
| `SMTP_USER`  | adresse complète de la boîte d'envoi                |
| `SMTP_PASS`  | mot de passe de la boîte (ou mot de passe d'application) |
| `SMTP_HOST`  | optionnel, défaut `mail.infomaniak.com`             |
| `SMTP_PORT`  | optionnel, défaut `465`                             |
| `CONTACT_TO` | optionnel, destinataire (défaut : `SMTP_USER`)      |

En production, après la notification à `info@`, le visiteur reçoit un accusé de réception dans la
langue du site (fr, en, de ; textes dans `ACK_TEXTS` de `infomaniak/contact.php`). Il ne reprend que
son nom, aucun autre texte saisi. Si la notification échoue, rien n'est envoyé au visiteur ; si seul
l'accusé échoue, la demande est quand même confirmée et le journal PHP indique
`[contact] accusé non envoyé`. La version Vercel n'envoie pas d'accusé.

## Sécurité

Les en-têtes et la CSP sont dans `vercel.json` (repris dans `dist-infomaniak/.htaccess` pour Apache). `script-src 'self'` : aucun script en ligne n'est permis.
Google Analytics n'est pas configuré (`VITE_GA_MEASUREMENT_ID` absent) : pour l'activer, ajouter aussi
`https://www.googletagmanager.com` (script, img, connect) et `https://www.google-analytics.com` (img, connect)
à la CSP, et citer Google dans la politique de confidentialité.

## Variables d'environnement

Voir `.env.example`. Toute variable préfixée `VITE_` est incluse dans le JavaScript public :
ne jamais y mettre de secret (le jeton d'écriture Sanity s'appelle `SANITY_WRITE_TOKEN` et
n'est utilisé que par les scripts de `scripts/`).

## Documentation

Les notes de migration Sanity et le texte de référence du site sont dans `docs/`.
