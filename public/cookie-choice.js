// Chargé en defer dans <head> (la CSP interdit les scripts en ligne ; synchrone, il bloquerait le rendu) : si le visiteur
// a déjà fait son choix, la bannière cookies présente dans le HTML pré-rendu reste masquée.
try {
    if (localStorage.getItem('cookie-consent')) document.documentElement.classList.add('cookie-choice-made');
} catch (e) {}
