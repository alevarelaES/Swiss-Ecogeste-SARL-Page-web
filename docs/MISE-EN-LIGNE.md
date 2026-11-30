# Mise en ligne de swissecogestes.ch

Étapes à faire dans l'ordre. Elles demandent les accès au compte Vercel, à Infomaniak et à Sanity :
aucune ne se fait depuis le code. Ne jamais toucher aux enregistrements MX, SPF (TXT `v=spf1`),
DKIM ni DMARC chez Infomaniak : ils font fonctionner les e-mails.

## 1. Formulaire de contact

1. Vercel → projet → Settings → Environment Variables, environnement **Production** (et Preview pour
   tester) :

   | Variable     | Valeur                                                        |
   |--------------|---------------------------------------------------------------|
   | `SMTP_USER`  | adresse complète de la boîte d'envoi, ex. `info@swissecogestes.ch` |
   | `SMTP_PASS`  | mot de passe de cette boîte (ou mot de passe d'application)    |
   | `CONTACT_TO` | facultatif : destinataire des demandes (défaut : `SMTP_USER`)   |

   `SMTP_HOST` (`mail.infomaniak.com`) et `SMTP_PORT` (`465`) ont déjà les bonnes valeurs par défaut.
2. Redéployer (Deployments → dernier déploiement → Redeploy) : les variables ne s'appliquent qu'aux
   nouveaux déploiements.
3. Envoyer un message de test depuis la page Contact et vérifier sa réception.
4. Limitation des envois, recommandée : Vercel → Firewall → règle personnalisée sur le chemin
   `/api/contact`, méthode `POST`, limite de débit d'environ 5 requêtes par 10 minutes et par IP.
   Le compteur interne de `api/contact.ts` reste en place, mais il ne vaut que par instance.

## 2. Bascule du domaine

1. Vercel → projet → Settings → Domains : ajouter `swissecogestes.ch`, puis `www.swissecogestes.ch`
   avec une redirection vers `swissecogestes.ch` (le site déclare l'adresse sans `www` comme
   officielle).
2. Vercel affiche alors les enregistrements DNS à créer (en général un enregistrement `A` pour
   `swissecogestes.ch` et un `CNAME` pour `www`). Recopier exactement les valeurs affichées par Vercel.
3. Infomaniak → Domaines → swissecogestes.ch → Zone DNS :
   - remplacer l'enregistrement `A` de `@` (qui pointe vers l'hébergement WordPress) par la valeur
     Vercel ; supprimer un éventuel `AAAA` de `@` ;
   - remplacer l'enregistrement de `www` par le `CNAME` Vercel ;
   - ne rien toucher d'autre (MX, TXT, autodiscover…).
4. Attendre que Vercel affiche « Valid Configuration » pour les deux domaines (quelques minutes à
   quelques heures) ; le certificat HTTPS est créé automatiquement.
5. Sanity → manage → projet btjdqrld → API → CORS origins : ajouter `https://swissecogestes.ch` et
   `https://www.swissecogestes.ch` (sans « Allow credentials »).
6. Vérifier : `https://swissecogestes.ch/fr` affiche le nouveau site, `https://www.swissecogestes.ch`
   redirige vers lui, les anciennes adresses WordPress (`/home-2`, `/contact`…) redirigent vers les
   nouvelles pages, et `curl -sI https://swissecogestes.ch/fr` ne contient **pas** `X-Robots-Tag`
   (l'en-tête `noindex` est réservé aux adresses `*.vercel.app`).
7. Garder l'hébergement WordPress d'Infomaniak quelques semaines (sauvegarde), puis le résilier.

## 3. Google et Bing

1. [Search Console](https://search.google.com/search-console) : ajouter une propriété **Domaine**
   `swissecogestes.ch`, validée par un enregistrement DNS TXT chez Infomaniak (à ajouter, sans
   modifier les TXT existants).
2. Sitemaps → soumettre `https://swissecogestes.ch/sitemap.xml`.
3. Inspection d'URL → `https://swissecogestes.ch/fr` → « Demander l'indexation » (une fois).
4. [Bing Webmaster Tools](https://www.bing.com/webmasters) : importer la propriété depuis Search Console.
5. [Google Business Profile](https://business.google.com) de l'entreprise : adresse, téléphone,
   horaires et lien vers `https://swissecogestes.ch`.
6. Les sous-liens sous le nom du site (sitelinks) sont choisis par Google : compter quelques semaines
   après l'indexation. Ils dépendent de recherches sur la marque, d'un menu stable et de titres
   distincts, ce que le site fournit déjà.

## 4. Contenu Sanity en attente

Depuis la racine du projet, avec un jeton Sanity « Editor » dans `.env` (`SANITY_WRITE_TOKEN=…`,
jamais dans un fichier du dépôt) :

```
cd studio
npx sanity deploy
cd ..
npx tsx scripts/fix-seo-content-2.ts
npx tsx scripts/fix-seo-content-2.ts --apply
npx tsx scripts/fix-seo-articles.ts
npx tsx scripts/fix-seo-articles.ts --apply
```

Chaque script affiche d'abord un aperçu ; la version `--apply` écrit dans Sanity, et le webhook
relance le déploiement.

## 5. Informations à demander au client

- Numéro IDE (CHE-…) pour les mentions légales.
- Hébergement : les mentions légales indiquent Infomaniak alors que le site est servi par Vercel
  (États-Unis, réseau mondial) ; la politique de confidentialité doit citer Vercel, Sanity et
  Infomaniak (e-mails) avec leurs pays. Si le client exige un hébergement en Suisse, le signaler avant
  la mise en ligne.
- Ces textes se modifient dans le Studio (pages légales).
