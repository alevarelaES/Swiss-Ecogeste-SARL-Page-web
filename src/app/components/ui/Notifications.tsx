import { lazy, Suspense, useSyncExternalStore } from 'react';

const Toaster = lazy(() => import('sonner').then((module) => ({ default: module.Toaster })));

const subscribe = () => () => {};

/**
 * Zone des notifications (sonner), montée dans le navigateur seulement, après l'hydratation :
 * absente du HTML pré-rendu, son code est chargé à part. En haut de l'écran, sous la
 * navigation, pour ne pas masquer les champs du formulaire de contact sur mobile.
 */
export function Notifications() {
    const isBrowser = useSyncExternalStore(subscribe, () => true, () => false);
    if (!isBrowser) return null;
    const offset = { top: 'calc(var(--nav-height) + 8px)' };
    return (
        <Suspense fallback={null}>
            <Toaster position="top-center" offset={offset} mobileOffset={offset} richColors />
        </Suspense>
    );
}
