# Mise en ligne de swissecogestes.ch

Étapes à faire dans l'ordre. Elles demandent les accès au compte Vercel, à Infomaniak et à Sanity :
aucune ne se fait depuis le code. Ne jamais toucher aux enregistrements MX, SPF (TXT `v=spf1`),
DKIM ni DMARC chez Infomaniak : ils font fonctionner les e-mails.

Le site de production est hébergé chez Infomaniak (section « Hébergement Infomaniak » ci-dessous).
Vercel reste utilisé pour les aperçus des pull requests : les sections 1 et 2 ne concernent que le
cas où la production resterait chez Vercel.

## Hébergement Infomaniak

Le site est entièrement statique : `npm run build` produit `dist/`, servi tel quel par Apache. Le
build y ajoute `dist/.htaccess` (généré depuis `vercel.json` : redirections, en-têtes de sécurité,
cache, adresses sans `.html`, HTTPS, `www` → domaine nu, `noindex` hors production) et
`dist/api/contact.php` (le formulaire, envoyé avec la fonction `mail()` de PHP, sans mot de passe).
Le workflow GitHub `Déploiement Infomaniak` compile le site et l'envoie par SSH à chaque push sur
`main`, à chaque publication dans Sanity, ou à la demande. Tant que ses secrets ne sont pas
renseignés, il se termine en vert sans rien envoyer.

L'ancien WordPress n'est ni modifié ni supprimé : il reste dans son dossier, comme sauvegarde.

### 1. Créer le nouveau site

1. Manager Infomaniak → Hébergement Web → l'hébergement actuel → **Ajouter un site**.
2. Choisir un sous-domaine de test, par exemple `nouveau.swissecogestes.ch` (Infomaniak crée l'entrée
   DNS), sans installer d'application (ni WordPress ni autre CMS).
3. Dans les réglages du site : **PHP 8.1** (ou plus récent), certificat **Let's Encrypt** activé.
4. Noter le **dossier** du site affiché par le Manager (par exemple `sites/nouveau.swissecogestes.ch`).
   C'est la racine web, où le déploiement écrit ; le formulaire range ses compteurs anti-abus dans le
   dossier parent (`.contact-rate-limit`), jamais servi ni effacé par le déploiement.

### 2. Accès SSH pour le déploiement

1. Manager → Hébergement Web → **FTP / SSH** → créer un utilisateur réservé au déploiement, avec
   l'accès SSH activé et limité au dossier du site noté plus haut.
2. Sur votre PC, générer une paire de clés dédiée (sans phrase de passe, elle sera utilisée par GitHub) :

   ```
   ssh-keygen -t ed25519 -C "deploiement-github" -f deploiement_infomaniak -N ""
   ```

   Cela crée `deploiement_infomaniak` (clé **privée**) et `deploiement_infomaniak.pub` (clé publique).
3. Ajouter le contenu de `deploiement_infomaniak.pub` à cet utilisateur SSH dans le Manager (clés SSH).
   À défaut, se connecter une fois avec son mot de passe et l'ajouter à la fin de
   `~/.ssh/authorized_keys`.
4. Récupérer l'empreinte du serveur :

   ```
   ssh-keyscan bb9o2.ftp.infomaniak.com
   ```

   Garder toutes les lignes affichées. Pour s'assurer qu'elles viennent bien d'Infomaniak, se connecter
   une fois à la main (`ssh utilisateur@bb9o2.ftp.infomaniak.com`) et vérifier que l'empreinte
   annoncée correspond (`ssh-keygen -lf` sur les lignes copiées).
5. Vérifier le chemin de destination : une fois connecté, `pwd` puis `ls` indiquent où se trouve le
   dossier du site par rapport au dossier de connexion. Le chemin peut être relatif à ce dossier
   (par exemple `sites/nouveau.swissecogestes.ch`) ou absolu.

### 3. Secrets GitHub

GitHub → dépôt → Settings → Environments → **New environment** `production` (s'il n'existe pas), puis :

| Type     | Nom                          | Valeur                                                      |
|----------|------------------------------|-------------------------------------------------------------|
| Secret   | `INFOMANIAK_SSH_HOST`        | `bb9o2.ftp.infomaniak.com`                                   |
| Secret   | `INFOMANIAK_SSH_USER`        | l'utilisateur SSH créé à l'étape 2                           |
| Secret   | `INFOMANIAK_SSH_KEY`         | tout le contenu du fichier `deploiement_infomaniak` (privé)  |
| Secret   | `INFOMANIAK_SSH_KNOWN_HOSTS` | les lignes affichées par `ssh-keyscan`                       |
| Secret   | `INFOMANIAK_TARGET_DIR`      | le dossier du site, ex. `sites/nouveau.swissecogestes.ch`    |
| Variable | `INFOMANIAK_SITE_URL`        | `https://nouveau.swissecogestes.ch` (plus tard : `https://swissecogestes.ch`) |

Supprimer ensuite la clé privée de votre PC, ou la ranger dans un gestionnaire de mots de passe.
Le déploiement efface de la racine du site tout fichier absent de `dist/` : ne rien y déposer à la main.

### 4. Premier déploiement et tests

1. GitHub → Actions → **Déploiement Infomaniak** → Run workflow (branche `main`).
2. Le job se termine par un contrôle de `/fr`, `/fr/contact`, `/de`, `/sitemap.xml` (200 attendu) et
   de `/api/contact` (405 attendu en GET, preuve que PHP répond).
3. Tester à la main sur `https://nouveau.swissecogestes.ch` :
   - `https://nouveau.swissecogestes.ch/` redirige vers `/fr`, `/contact` vers `/fr/contact`,
     `/fr/` vers `/fr` ;
   - une adresse inconnue affiche la page « Page introuvable » ;
   - `curl -sI https://nouveau.swissecogestes.ch/fr` affiche `X-Robots-Tag: noindex, nofollow`
     (le site de test n'est pas indexé) et les en-têtes de sécurité (`Content-Security-Policy`…) ;
   - envoyer un message depuis la page Contact et vérifier sa réception dans `info@swissecogestes.ch`
     (regarder aussi les indésirables). « Répondre » doit viser l'adresse saisie dans le formulaire.

Si toutes les pages répondent « 500 Internal Server Error », un module Apache utilisé par `.htaccess`
n'est pas disponible : consulter le journal d'erreurs du site dans le Manager.

### 5. Reconstruire à chaque publication Sanity

1. GitHub → Settings (de votre compte) → Developer settings → Personal access tokens →
   **Fine-grained tokens** → Generate new token :
   - Repository access : *Only select repositories* → ce seul dépôt ;
   - Permissions → Repository permissions → **Contents : Read and write** (rien d'autre) ;
   - noter la date d'expiration et la renouveler avant échéance.
2. Sanity → manage → projet `btjdqrld` → API → **Webhooks** → Create webhook :
   - URL : `https://api.github.com/repos/alevarelaes/swiss-ecogeste-sarl-page-web/dispatches`
   - Dataset : `dev` ; Trigger on : Create, Update, Delete ;
   - HTTP method : `POST` ;
   - HTTP Headers : `Authorization` = `Bearer <le jeton>` et `Accept` = `application/vnd.github+json` ;
   - Projection : `{"event_type": "sanity-publish"}` (c'est le corps envoyé à GitHub).
3. Publier une modification dans le Studio : un run « Déploiement Infomaniak » démarre dans Actions.
4. L'ancien webhook vers Vercel (deploy hook) : le supprimer si Vercel ne sert plus que les aperçus,
   le garder si la production y reste.

### 6. Bascule de swissecogestes.ch

1. Manager → Hébergement Web → le nouveau site → **Domaines** : lier `swissecogestes.ch` et
   `www.swissecogestes.ch` au nouveau site (en les retirant de l'ancien site WordPress, qui garde son
   dossier). Infomaniak met à jour le DNS et le certificat lui-même.
2. Ne toucher ni aux enregistrements MX, ni au SPF, ni à DKIM/DMARC, ni à la boîte mail.
3. Dans GitHub, passer la variable `INFOMANIAK_SITE_URL` à `https://swissecogestes.ch`.

### 7. Après la bascule

1. `curl -sI https://swissecogestes.ch/fr` ne doit **pas** contenir `X-Robots-Tag` ;
   `curl -sI https://www.swissecogestes.ch/fr` doit rediriger (301) vers `https://swissecogestes.ch/fr`.
2. Sanity → API → CORS origins : ajouter `https://swissecogestes.ch` et `https://www.swissecogestes.ch`
   (sans « Allow credentials »).
3. Envoyer un message de test depuis `https://swissecogestes.ch/fr/contact`.
4. Search Console : voir la section 3 (« Google et Bing »).
5. Garder l'ancien WordPress quelques semaines, puis supprimer son site dans le Manager.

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
- Hébergement : le site et les e-mails sont chez Infomaniak (Suisse) ; la politique de
  confidentialité doit citer Infomaniak et Sanity (contenu) avec leurs pays.
- Ces textes se modifient dans le Studio (pages légales).
