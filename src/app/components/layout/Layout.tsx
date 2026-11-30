import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LazyMotion, MotionConfig } from 'motion/react';
import Navbar from './Navbar';
import Footer from './Footer';
import ScrollToTop from './ScrollToTop';
import { CookieBanner } from '../ui/CookieBanner';
import CTABanner from '../sections/CTABanner';

interface LayoutProps {
    children: React.ReactNode;
}

// Helper to get path without language prefix
const getPathWithoutLang = (path: string) => {
    const langPrefixes = ['/fr', '/en', '/de'];
    for (const prefix of langPrefixes) {
        if (path === prefix || path.startsWith(prefix + '/')) {
            return path.slice(prefix.length) || '/';
        }
    }
    return path;
};

// Les composants `m` sont légers ; leurs fonctions d'animation arrivent dans un fichier séparé, après l'hydratation
const loadMotionFeatures = () => import('../animations/motionFeatures').then((module) => module.default);

const Layout: React.FC<LayoutProps> = ({ children }) => {
    const { pathname, hash } = useLocation();
    const { t } = useTranslation('common');
    const prevPathRef = useRef<string>(getPathWithoutLang(pathname));

    // Scroll to top on route change, but respect hash navigation and language switches
    useEffect(() => {
        const currentPathWithoutLang = getPathWithoutLang(pathname);

        // Only scroll to top if the actual page changed (not just language prefix)
        if (!hash && currentPathWithoutLang !== prevPathRef.current) {
            window.scrollTo(0, 0);
        }

        prevPathRef.current = currentPathWithoutLang;
    }, [pathname, hash]);

    // Don't show CTA banner on contact page (already there) or home page (has its own contact section)
    const currentPathWithoutLang = getPathWithoutLang(pathname);
    const hideCTABanner = currentPathWithoutLang === '/contact' || currentPathWithoutLang === '/';

    return (
        // Les animations motion suivent le réglage « réduire les animations » du système
        <LazyMotion features={loadMotionFeatures}>
            <MotionConfig reducedMotion="user">
                <div className="min-h-svh font-sans text-gray-900 bg-white selection:bg-green-100 selection:text-green-900 flex flex-col">
                    {/* Premier dans l'ordre de tabulation : le choix des cookies est proposé avant tout le reste */}
                    <CookieBanner />
                    <a
                        href="#contenu"
                        onClick={(event) => {
                            event.preventDefault();
                            const main = document.getElementById('contenu');
                            main?.focus();
                            main?.scrollIntoView();
                        }}
                        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-(--z-skip-link) focus:bg-white focus:text-[var(--primary)] focus:font-bold focus:px-5 focus:py-3 focus:rounded-lg focus:shadow-lg"
                    >
                        {t('a11y.skip_to_content')}
                    </a>
                    <Navbar />
                    <main id="contenu" tabIndex={-1} className="flex-grow outline-none">
                        {children}
                    </main>
                    {!hideCTABanner && <CTABanner />}
                    <Footer />
                    <ScrollToTop />
                </div>
            </MotionConfig>
        </LazyMotion>
    );
};

export default Layout;
