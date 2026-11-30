import { lazy, useState, type ComponentType } from 'react';
import { matchPath } from 'react-router-dom';
import { splitLanguage } from '../seo/site';

/**
 * Pages chargées chacune dans son propre fichier JS (découpage par route).
 *
 * `React.lazy` seul ne convient pas au pré-rendu : `renderToString` afficherait le repli au
 * lieu de la page. Chaque page est donc chargée AVANT le rendu (`preloadAllPages` au pré-rendu,
 * `preloadPageFor` dans le navigateur avant l'hydratation) et rendue directement : le HTML
 * est identique et l'hydratation ne suspend pas. Seules les navigations vers une page pas
 * encore chargée passent par `React.lazy` (la page précédente reste affichée pendant le chargement).
 */

type PageModule = { default: ComponentType };

export type LazyPage = ComponentType & {
    /** Fichier source, clé du manifeste Vite (préchargement par le pré-rendu). */
    file: string;
    preload: () => Promise<void>;
};

function page(name: string, load: () => Promise<PageModule>): LazyPage {
    let loaded: ComponentType | undefined;
    const preload = () =>
        load().then((module) => {
            loaded = module.default;
        });
    const Lazy = lazy(() => preload().then(() => ({ default: loaded! })));

    const Page = () => {
        // Choisi une fois par montage : une page déjà chargée est rendue sans suspendre
        const [Component] = useState<ComponentType>(() => loaded ?? Lazy);
        return <Component />;
    };
    return Object.assign(Page, { file: `src/app/pages/${name}.tsx`, preload });
}

export const Home = page('Home', () => import('./Home'));
export const TeamPage = page('TeamPage', () => import('./TeamPage'));
export const ContactPage = page('ContactPage', () => import('./ContactPage'));
export const ConseilsPage = page('ConseilsPage', () => import('./ConseilsPage'));
export const ArticleDetailPage = page('ArticleDetailPage', () => import('./ArticleDetailPage'));
export const VillaPage = page('VillaPage', () => import('./VillaPage'));
export const EntreprisePage = page('EntreprisePage', () => import('./EntreprisePage'));
export const GerancePage = page('GerancePage', () => import('./GerancePage'));
export const CommunesPage = page('CommunesPage', () => import('./CommunesPage'));
export const MentionsLegalesPage = page('MentionsLegalesPage', () => import('./MentionsLegalesPage'));
export const PrivacyPolicyPage = page('PrivacyPolicyPage', () => import('./PrivacyPolicyPage'));
export const CookiePolicyPage = page('CookiePolicyPage', () => import('./CookiePolicyPage'));
export const NotFoundPage = page('NotFoundPage', () => import('./NotFoundPage'));

/** Pages par chemin (sans préfixe de langue), dans l'ordre des routes de App.tsx. */
export const PAGE_ROUTES: { path: string; Page: LazyPage }[] = [
    { path: '/', Page: Home },
    { path: '/a-propos', Page: TeamPage },
    { path: '/contact', Page: ContactPage },
    { path: '/actualites', Page: ConseilsPage },
    { path: '/actualites/:slug', Page: ArticleDetailPage },
    { path: '/services/villa', Page: VillaPage },
    { path: '/services/entreprise', Page: EntreprisePage },
    { path: '/services/gerance', Page: GerancePage },
    { path: '/services/communes', Page: CommunesPage },
    { path: '/mentions-legales', Page: MentionsLegalesPage },
    { path: '/confidentialite', Page: PrivacyPolicyPage },
    { path: '/cookies', Page: CookiePolicyPage },
];

/** Page affichée pour une URL complète (ex. /de/services/gerance). */
export function pageFor(pathname: string): LazyPage {
    const { path } = splitLanguage(pathname);
    return PAGE_ROUTES.find((route) => matchPath(route.path, path))?.Page ?? NotFoundPage;
}

export const preloadPageFor = (pathname: string) => pageFor(pathname).preload();

export const preloadAllPages = () => Promise.all([...PAGE_ROUTES.map((r) => r.Page), NotFoundPage].map((P) => P.preload()));
