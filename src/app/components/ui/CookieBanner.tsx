import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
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
                <motion.div
                    data-cookie-banner
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    role="region"
                    aria-labelledby="cookie-banner-titre"
                    className="fixed bottom-4 left-4 right-4 mx-auto md:mx-0 md:left-auto md:right-4 md:bottom-6 z-50 max-w-md"
                >
                    <div className="bg-white/90 backdrop-blur-md border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.12)] p-6 rounded-2xl flex flex-col gap-4">
                        <div className="flex items-start gap-4">
                            <div className="p-2 bg-[var(--primary)]/10 rounded-lg shrink-0">
                                <ShieldCheck aria-hidden="true" className="w-6 h-6 text-[var(--primary)]" />
                            </div>
                            <div className="space-y-2">
                                <h2 id="cookie-banner-titre" className="text-base font-semibold text-gray-900">
                                    {t('cookie_banner.title', 'Confidentialité & Cookies')}
                                </h2>
                                <p className="text-base text-gray-800 leading-relaxed">
                                    {t('cookie_banner.text', 'Nous utilisons des cookies pour améliorer votre expérience et analyser notre trafic. Vous pouvez accepter ou refuser leur utilisation.')}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleDecline}
                                aria-label={t('buttons.close')}
                                className="inline-flex items-center justify-center w-11 h-11 -mt-2 -mr-2 rounded-lg text-gray-800 hover:bg-gray-100 transition-colors shrink-0"
                            >
                                <X aria-hidden="true" className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                            <Button
                                onClick={handleAccept}
                                className="bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 flex-1 shadow-lg shadow-[var(--primary)]/20"
                            >
                                {t('cookie_banner.accept', 'Accepter')}
                            </Button>
                            <Button
                                onClick={handleDecline}
                                variant="outline"
                                className="border-gray-200 text-gray-700 hover:bg-gray-50 flex-1"
                            >
                                {t('cookie_banner.decline', 'Refuser')}
                            </Button>
                            <Button
                                asChild
                                variant="ghost"
                                className="text-gray-700 hover:text-[var(--primary)] text-sm font-normal underline underline-offset-2 shrink-0"
                            >
                                <Link to={getLocalizedPath('/cookies')}>
                                    {t('cookie_banner.policy', 'Politique de cookies')}
                                </Link>
                            </Button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
