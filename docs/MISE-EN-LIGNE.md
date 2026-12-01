# Mise en ligne de swissecogestes.ch

Étapes à faire dans l'ordre. Elles demandent les accès au compte Vercel, à Infomaniak et à Sanity :
aucune ne se fait depuis le code. Ne jamais toucher aux enregistrements MX, SPF (TXT `v=spf1`),
DKIM ni DMARC chez Infomaniak : ils font fonctionner les e-mails.

Le site de production est hébergé chez Infomaniak (section « Hébergement Infomaniak » ci-dessous).
Vercel reste utilisé pour les aperçus des pull requests : les sections 1 et 2 ne concernent que le
cas où la production resterait chez Vercel.

## Hébergement Infomaniak

Le site est entièrement statique : `npm run build` produit `dist/` (servi par Vercel), puis
`dist-infomaniak/`, la version envoyée chez Infomaniak. Celle-ci range les pages sous `pages/`
(`pages/fr.html`, `pages/fr/actualites.html`…) : le frontal d'Infomaniak ajoute une barre finale à
toute adresse qui correspond à un dossier, ce qui ferait boucler `/fr` si `fr.html` côtoyait un dossier
`fr/`. Elle contient aussi `.htaccess` (généré depuis `vercel.json` : redirections, en-têtes de
sécurité, cache, adresses sans `.html` servies depuis `pages/`, HTTPS, `www` → domaine nu, `noindex`
hors production) et `api/contact.php` (le formulaire, envoyé par le SMTP Infomaniak avec les
identifiants de `contact-config.php`, voir l'étape 4).
Le workflow GitHub `Déploiement Infomaniak` compile le site et l'envoie par FTPS à chaque push sur
`main`, à chaque publication dans Sanity, ou à la demande. Tant que ses secrets ne sont pas
renseignés, il se termine en vert sans rien envoyer.

L'ancien WordPress n'est ni modifié ni supprimé : il reste dans son dossier, comme sauvegarde.

### 1. Créer le nouveau site

1. Manager Infomaniak → Hébergement Web → l'hébergement actuel → **Ajouter un site**.
2. Choisir un sous-domaine de test, par exemple `nouveau.swissecogestes.ch` (Infomaniak crée l'entrée
   DNS), sans installer d'application (ni WordPress ni autre CMS).
3. Dans les réglages du site : **PHP 8.4** (le formulaire fonctionne dès PHP 8.1), certificat
   **Let's Encrypt** activé.
4. Noter le **dossier** du site affiché par le Manager (ici `/sites/nouveau.swissecogestes.ch`).
   C'est la racine web, où le déploiement écrit. Le formulaire y crée lui-même un dossier
   `.contact-rate-limit` (compteurs anti-abus), interdit en HTTP et jamais effacé par le déploiement.

### 2. Utilisateur FTP pour le déploiement

Pas de SSH : chez Infomaniak, un utilisateur SSH accède à tout l'hébergement (ancien WordPress
compris). Seul un utilisateur **FTP** peut être limité à un dossier ; le déploiement passe donc par
FTPS (FTP chiffré par TLS, certificat du serveur vérifié).

1. Manager → Hébergement Web → **FTP / SSH** → **Ajouter un utilisateur FTP** réservé au
   déploiement, **sans accès SSH** (ici `bb9o2_Swiss_Ecogeste`) :
   - accès **limité au dossier du site** noté à l'étape 1 (`/sites/nouveau.swissecogestes.ch`) ;
   - droits en lecture et écriture ;
   - un mot de passe long et aléatoire (généré par un gestionnaire de mots de passe), utilisé
     nulle part ailleurs.
2. Vérifier le chemin vu par cet utilisateur, avec un client FTP (FileZilla : protocole « FTP »,
   chiffrement « Connexion FTP explicite sur TLS », hôte `bb9o2.ftp.infomaniak.com`). À la connexion,
   l'utilisateur restreint voit directement le contenu de `/sites/nouveau.swissecogestes.ch` : pour
   lui, la racine du site est `/`, et c'est la valeur de `INFOMANIAK_TARGET_DIR`.
   FileZilla doit accepter le certificat sans avertissement : s'il en affiche un, le signaler avant
   d'aller plus loin (le déploiement refuse un certificat non vérifié).

### 3. Secrets GitHub

GitHub → dépôt → Settings → Environments → **New environment** `production` (s'il n'existe pas), puis :

| Type     | Nom                        | Valeur                                                          |
|----------|----------------------------|-----------------------------------------------------------------|
| Secret   | `INFOMANIAK_FTP_HOST`      | `bb9o2.ftp.infomaniak.com`                                       |
| Secret   | `INFOMANIAK_FTP_USER`      | l'utilisateur FTP créé à l'étape 2 (`bb9o2_Swiss_Ecogeste`)      |
| Secret   | `INFOMANIAK_FTP_PASSWORD`  | son mot de passe                                                 |
| Secret   | `INFOMANIAK_TARGET_DIR`    | `/` (la racine du site, vue par l'utilisateur FTP restreint)     |
| Variable | `INFOMANIAK_SITE_URL`      | `https://nouveau.swissecogestes.ch` (plus tard : `https://swissecogestes.ch`) |

Le mot de passe n'apparaît jamais dans les journaux du workflow. Le déploiement efface du dossier
du site tout fichier absent de `dist-infomaniak/` (sauf `contact-config.php`, `.contact-rate-limit`,
`.well-known` et `.user.ini`) :
ne rien y déposer à la main. Il refuse de partir si le build est incomplet, pour ne jamais vider le site.

### 4. Identifiants du formulaire de contact

Le formulaire envoie les messages par le serveur d'envoi d'Infomaniak (`mail.infomaniak.com`, port
465, TLS), en s'identifiant avec la boîte `info@swissecogestes.ch`. Son mot de passe ne doit jamais
entrer dans le dépôt GitHub : il est lu dans un fichier `contact-config.php` que vous déposez
vous-même sur le site. Ce fichier n'est jamais servi aux visiteurs (bloqué par `.htaccess`) et le
déploiement ne l'efface pas.

1. Sur votre PC, créer un fichier texte nommé exactement `contact-config.php`, **en dehors** du
   dossier du projet (par exemple sur le Bureau), avec ce contenu, en remplaçant uniquement le mot
   de passe :

   ```php
   <?php
   return [
       'smtp_user' => 'info@swissecogestes.ch',
       'smtp_pass' => 'LE_MOT_DE_PASSE_DE_LA_BOITE',
   ];
   ```

   Options possibles, à ajouter dans le tableau seulement si besoin :
   `'to' => 'autre@swissecogestes.ch'` (destinataire des demandes, par défaut
   `info@swissecogestes.ch`), `'smtp_host'` (par défaut `mail.infomaniak.com`) et `'smtp_port'`
   (par défaut `465`).

   Si le compte Infomaniak a la **double authentification**, le mot de passe habituel ne fonctionne
   pas pour l'envoi : créer un **mot de passe d'application** pour la boîte `info@swissecogestes.ch`
   (dans le Manager, rubrique sécurité du compte ; l'aide Infomaniak « mot de passe d'application »
   indique le chemin exact) et le mettre à la place.
2. Manager → Hébergement Web → **WebFTP** (ou FileZilla avec l'utilisateur FTP de l'étape 2) :
   ouvrir le dossier `/sites/nouveau.swissecogestes.ch` et y envoyer `contact-config.php`, à la
   racine du site (à côté de `404.html` et du dossier `pages`).
3. Vérifier qu'il n'est pas lisible depuis Internet : `https://nouveau.swissecogestes.ch/contact-config.php`
   doit afficher une erreur (403).
4. Supprimer le fichier de votre PC (ou le ranger dans un gestionnaire de mots de passe). Ne jamais le
   placer dans le dossier du projet ni le committer : il figure dans `.gitignore` par sécurité.

Sans ce fichier, le formulaire essaie la fonction `mail()` de PHP ; si l'hébergement l'a désactivée,
chaque envoi échoue et le site affiche le message d'erreur avec l'adresse e-mail à contacter. Si le mot
de passe change, remplacer simplement le fichier par le WebFTP.

### 5. Premier déploiement et tests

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
     En cas d'échec, le journal d'erreurs PHP du site (Manager) indique l'étape en cause, par exemple
     `[contact] échec de l'envoi : AUTH mot de passe : code 535` (mot de passe refusé) ou
     `[contact] échec de l'envoi : configuration SMTP absente`.

Si toutes les pages répondent « 500 Internal Server Error », un module Apache utilisé par `.htaccess`
n'est pas disponible : consulter le journal d'erreurs du site dans le Manager.

### 6. Reconstruire à chaque publication Sanity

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

### 7. Bascule de swissecogestes.ch

1. Manager → Hébergement Web → le nouveau site → **Domaines** : lier `swissecogestes.ch` et
   `www.swissecogestes.ch` au nouveau site (en les retirant de l'ancien site WordPress, qui garde son
   dossier). Infomaniak met à jour le DNS et le certificat lui-même.
2. Ne toucher ni aux enregistrements MX, ni au SPF, ni à DKIM/DMARC, ni à la boîte mail.
3. Dans GitHub, passer la variable `INFOMANIAK_SITE_URL` à `https://swissecogestes.ch`.

### 8. Après la bascule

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
