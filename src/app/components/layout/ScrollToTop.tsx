import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ScrollToTop = () => {
    const { t } = useTranslation('common');
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const toggleVisibility = () => {
            // Show button when page is scrolled down 400px
            setIsVisible(window.scrollY > 400);
        };

        window.addEventListener('scroll', toggleVisibility, { passive: true });
        return () => window.removeEventListener('scroll', toggleVisibility);
    }, []);

    const scrollToTop = () => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        // Le focus repart du haut de la page, comme le défilement
        document.getElementById('contenu')?.focus({ preventScroll: true });
    };

    return (
        <>
            {isVisible && (
                <button
                    type="button"
                    onClick={scrollToTop}
                    className="fixed bottom-6 right-6 z-(--z-floating) w-12 h-12 bg-[var(--primary)]/90 hover:bg-[var(--primary)] text-white rounded-lg shadow-lg shadow-[var(--primary)]/25 flex items-center justify-center backdrop-blur-sm transition hover:scale-110 active:scale-95"
                    aria-label={t('a11y.scroll_to_top')}
                >
                    <ArrowUp size={20} aria-hidden="true" />
                </button>
            )}
        </>
    );
};

export default ScrollToTop;
