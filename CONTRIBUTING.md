# Contribuer

## Prérequis

- Node.js, version indiquée dans `.nvmrc` (`nvm use`).
- Une copie de `.env.example` en `.env` pour les scripts de migration. Le site lui-même n'a besoin d'aucune variable.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm ci` | Installer les dépendances |
| `npm run dev` | Lancer le site en local |
| `npm run typecheck` | Vérifier les types (site, API et tests) |
| `npm run lint` | Analyser le code avec ESLint |
| `npm run format:check` | Vérifier la mise en forme Prettier des fichiers suivis (API, tests) |
| `npm run build` | Compiler et pré-rendre les pages dans `dist/` |
| `npm run test:e2e` | Lancer les tests Playwright sur `dist/` (faire `npm run build` avant) |
| `npm run studio` | Lancer le Sanity Studio |

La première fois, installez Chromium pour Playwright : `npx playwright install chromium`.

## Branches et pull requests

- Une branche par sujet, depuis `main` (`feat/…`, `fix/…`, `chore/…`).
- Ouvrez une pull request et remplissez le modèle. La CI doit être verte avant la fusion.

## Commits

- En français, à l'impératif, courts : « Corriger le menu mobile », « Ajouter la page contact ».
- Un commit par changement logique.
- Jamais de secret dans le dépôt : les mots de passe et jetons vont dans les variables d'environnement de Vercel.

## Tests e2e

- Ciblez les éléments par rôle ou par texte (`getByRole`, `getByText`), jamais par classe CSS.
- Pas de `waitForTimeout` : attendez un état (`expect(...).toBeVisible()`).
