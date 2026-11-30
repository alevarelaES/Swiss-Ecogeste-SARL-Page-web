import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { m, AnimatePresence } from 'motion/react';
import { Button } from '@/app/components/ui/button';
import { ShieldCheck, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';

/** Événement émis par le lien « Paramètres des cookies » du pied de page pour rouvrir la bannière. */
export const COOKIE_SETTINGS_EVENT = 'cookie-settings-open';

export const CookieBanner = () => {
    const { t } = useTranslation('common');
    const { getLocalizedPath } = useLocalizedPath();
    // Présente dans le HTML pré-rendu : affichée dès le premier affichage, sans attendre le JavaScript.
    // Si un choix existe déjà, le script de index.html l'a masquée en CSS avant l'affichage.
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        if (localStorage.getItem('cookie-consent')) setIsVisible(false);
    }, []);

    useEffect(() => {
        const open = () => {
            document.documentElement.classList.remove('cookie-choice-made');
            setIsVisible(true);
        };
        window.addEventListener(COOKIE_SETTINGS_EVENT, open);
        return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, open);
    }, []);

    const handleAccept = () => {
        localStorage.setItem('cookie-consent', 'accepted');
        setIsVisible(false);
        window.dispatchEvent(new Event('cookie-consent-updated'));
    };

    const handleDecline = () => {
        localStorage.setItem('cookie-consent', 'declined');
        setIsVisible(false);
        window.dispatchEvent(new Event('cookie-consent-updated'));
    };

    return (
        <AnimatePresence initial={false}>
            {isVisible && (
                <m.div
                    data-cookie-banner
                    initial={{ y: '100%', opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: '100%', opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    role="region"
                    aria-labelledby="cookie-banner-titre"
                    className="fixed inset-x-0 bottom-0 z-(--z-cookie)"
                >
                    {/* Barre pleine largeur et compacte ; le Hero se raccourcit d'autant (--cookie-banner-reserve, theme.css) */}
                    <div className="bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-[0_-8px_32px_rgba(0,0,0,0.12)]">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 md:py-4 flex flex-col gap-2 md:flex-row md:items-center md:gap-8">
                            <div className="flex items-start gap-3 md:flex-1 min-w-0">
                                <div className="hidden md:block p-2 bg-[var(--primary)]/10 rounded-lg shrink-0">
                                    <ShieldCheck aria-hidden="true" className="w-6 h-6 text-[var(--primary)]" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    {/* Titre masqué visuellement sur mobile (le bandeau reste compact), toujours lu comme nom du bandeau */}
                                    <h2 id="cookie-banner-titre" className="sr-only sm:not-sr-only text-sm md:text-base font-semibold text-gray-900">
                                        {t('cookie_banner.title')}
                                    </h2>
                                    <p className="text-sm text-gray-800 leading-normal">
                                        {t('cookie_banner.text')}{' '}
                                        <Link
                                            to={getLocalizedPath('/cookies')}
                                            className="underline underline-offset-2 text-gray-700 hover:text-[var(--primary)] whitespace-nowrap"
                                        >
                                            {t('cookie_banner.policy')}
                                        </Link>
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleDecline}
                                    aria-label={t('buttons.close')}
                                    className="md:hidden inline-flex items-center justify-center w-11 h-11 -mt-2 -mr-2 rounded-lg text-gray-800 hover:bg-gray-100 transition-colors shrink-0"
                                >
                                    <X aria-hidden="true" className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="flex gap-3 md:shrink-0">
                                <Button
                                    onClick={handleAccept}
                                    className="bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 flex-1 md:flex-none min-h-11 shadow-lg shadow-[var(--primary)]/20"
                                >
                                    {t('cookie_banner.accept')}
                                </Button>
                                <Button
                                    onClick={handleDecline}
                                    variant="outline"
                                    className="border-gray-300 text-gray-700 hover:bg-gray-50 flex-1 md:flex-none min-h-11"
                                >
                                    {t('cookie_banner.decline')}
                                </Button>
                            </div>
                        </div>
                    </div>
                </m.div>
            )}
        </AnimatePresence>
    );
};
