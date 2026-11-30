/**
 * Notification (succès ou erreur) affichée par sonner. La bibliothèque n'est chargée
 * qu'au premier message : elle ne pèse pas sur le premier affichage des pages.
 */
export function notify(type: 'success' | 'error', message: string) {
    import('sonner').then(({ toast }) => toast[type](message));
}
