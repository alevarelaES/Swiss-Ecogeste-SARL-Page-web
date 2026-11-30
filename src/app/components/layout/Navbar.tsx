import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { m, AnimatePresence } from 'motion/react';
import { Menu, X, ChevronDown, Search } from 'lucide-react';
import { Button } from "../ui/button";
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../ui/LanguageSwitcher';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';
import { BRAND_IMAGES } from '../../config/images';
import NavLink from './NavLink';
import { useModalDialog } from '../ui/useModalDialog';

// Recherche chargée à la première ouverture : son index (contenu de toutes les pages) n'alourdit pas le premier affichage
const loadSearchModal = () => import('../sections/SearchModal');
const SearchModal = lazy(loadSearchModal);

const Navbar = () => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isServicesOpen, setIsServicesOpen] = useState(false); // For mobile dropdown
    const [isDesktopServicesOpen, setIsDesktopServicesOpen] = useState(false); // For tablet/desktop dropdown
    const [isSearchOpen, setIsSearchOpen] = useState(false); // For search modal
    const [searchLoaded, setSearchLoaded] = useState(false); // Monte la recherche après sa première ouverture (animation de fermeture)
    const dropdownRef = useRef<HTMLDivElement>(null);
    const servicesButtonRef = useRef<HTMLButtonElement>(null);
    const mobileMenuRef = useRef<HTMLDivElement>(null);
    const location = useLocation();
    const { getLocalizedPath } = useLocalizedPath();
    const isHome = location.pathname === getLocalizedPath('/') || location.pathname === '/';
    const { t } = useTranslation('common');
    // Barre transparente posée sur la photo du Hero : textes clairs
    const onDark = !isScrolled && isHome;

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 10);
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        setIsScrolled(window.scrollY > 10);
    }, [location.pathname]);

    // Body scroll lock with iOS rubber-banding prevention
    useEffect(() => {
        if (isMobileMenuOpen) {
            document.body.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.width = '100%';
            document.body.style.top = `-${window.scrollY}px`;
            document.documentElement.style.overscrollBehavior = 'none';
        } else {
            const scrollY = document.body.style.top;
            document.body.style.overflow = '';
            document.body.style.position = '';
            document.body.style.width = '';
            document.body.style.top = '';
            document.documentElement.style.overscrollBehavior = '';
            if (scrollY) {
                window.scrollTo(0, parseInt(scrollY || '0', 10) * -1);
            }
        }
        return () => {
            document.body.style.overflow = '';
            document.body.style.position = '';
            document.body.style.width = '';
            document.body.style.top = '';
            document.documentElement.style.overscrollBehavior = '';
        };
    }, [isMobileMenuOpen]);

    useModalDialog(mobileMenuRef, isMobileMenuOpen, () => {
        setIsMobileMenuOpen(false);
        setIsServicesOpen(false);
    });

    // Close mobile menu on route change
    useEffect(() => {
        setIsMobileMenuOpen(false);
        setIsServicesOpen(false);
    }, [location.pathname]);

    const serviceLinks = [
        { name: t('nav.gerance'), path: getLocalizedPath('/services/gerance') },
        { name: t('nav.entreprise'), path: getLocalizedPath('/services/entreprise') },
        { name: t('nav.villa'), path: getLocalizedPath('/services/villa') },
        { name: t('nav.communes'), path: getLocalizedPath('/services/communes') },
    ];

    return (
        <header>
            {/* Lien d'évitement : dans le repère d'en-tête, juste après le bandeau cookies dans l'ordre de tabulation */}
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
            <nav aria-label={t('a11y.main_nav')} className={`fixed top-0 left-0 right-0 z-(--z-header) transition-[background-color,box-shadow] duration-300 ${isScrolled || !isHome ? 'bg-white/80 backdrop-blur-md shadow-md py-3' : 'py-5'}`}>
                {/* Dark gradient overlay for better readability on transparent background */}
                {!isScrolled && isHome && (
                    <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />
                )}

                <div className="max-w-7xl mx-auto px-6 flex justify-between items-center relative z-10">
                    <Link
                        to={getLocalizedPath('/')}
                        className="flex items-center gap-3 relative z-[60]"
                        onClick={() => setIsMobileMenuOpen(false)}
                    >
                        <img
                            src={BRAND_IMAGES.logo}
                            srcSet={BRAND_IMAGES.logoSrcSet}
                            sizes="(min-width: 1024px) 80px, (min-width: 768px) 64px, 56px"
                            alt=""
                            width={240}
                            height={240}
                            className="h-14 md:h-16 lg:h-20 w-auto drop-shadow-lg hover:scale-105 transition-transform duration-300"
                        />
                        <span className={`text-lg md:text-xl font-bold tracking-tight whitespace-nowrap ${isMobileMenuOpen ? 'text-gray-900' : (isScrolled || !isHome ? 'text-[var(--primary)]' : 'text-white drop-shadow-md')}`}>
                            {t('common.swissecogestes')}
                        </span>
                    </Link>

                    {/* Desktop Menu - Now lg:flex for better tablet support */}
                    <div className={`hidden lg:flex items-center gap-5 xl:gap-8 whitespace-nowrap font-medium ${isScrolled || !isHome ? 'text-gray-700' : 'text-white/90 drop-shadow-md'}`}>
                        <NavLink to={getLocalizedPath('/')} onDark={onDark}>
                            {t('nav.home')}
                        </NavLink>

                        {/* Services Dropdown Group */}
                        <div
                            ref={dropdownRef}
                            className="relative group h-full flex items-center"
                            onMouseEnter={() => setIsDesktopServicesOpen(true)}
                            onMouseLeave={() => setIsDesktopServicesOpen(false)}
                            onBlur={(e) => {
                                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDesktopServicesOpen(false);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Escape' && isDesktopServicesOpen) {
                                    setIsDesktopServicesOpen(false);
                                    servicesButtonRef.current?.focus();
                                }
                            }}
                        >
                            <button
                                ref={servicesButtonRef}
                                type="button"
                                aria-expanded={isDesktopServicesOpen}
                                aria-controls="menu-services"
                                onClick={() => setIsDesktopServicesOpen(!isDesktopServicesOpen)}
                                className={`flex items-center gap-1 min-h-11 font-medium transition-colors ${onDark ? 'hover:text-amber-400' : 'hover:text-amber-700'} ${location.pathname.includes('/services/') ? (onDark ? 'text-amber-400' : 'text-amber-700') : ''}`}
                            >
                                {t('nav.services')} <ChevronDown size={16} aria-hidden="true" className={`transition-transform duration-200 ${isDesktopServicesOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {/* Dropdown Content */}
                            <div id="menu-services" className={`absolute top-full left-1/2 -translate-x-1/2 pt-4 transition-[opacity,translate,visibility] duration-200 min-w-[240px] ${isDesktopServicesOpen ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible -translate-y-2'}`}>
                                <div className="bg-white rounded-lg shadow-xl border border-gray-100 overflow-hidden py-2 flex flex-col">
                                    {serviceLinks.map((link) => (
                                        <Link
                                            key={link.path}
                                            to={link.path}
                                            className="px-4 py-2 text-gray-700 hover:bg-gray-50 hover:text-[var(--primary)] text-left whitespace-nowrap"
                                            onClick={() => setIsDesktopServicesOpen(false)}
                                        >
                                            {link.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        </div>


                        <NavLink to={getLocalizedPath('/actualites')} onDark={onDark}>
                            {t('nav.journal')}
                        </NavLink>

                        <NavLink to={getLocalizedPath('/a-propos')} onDark={onDark}>
                            {t('nav.about')}
                        </NavLink>

                        <Button asChild className="bg-[var(--primary)] hover:bg-[#0b2e24] text-white rounded-lg px-6 transition-colors shadow-lg shadow-green-900/20">
                            <Link to={getLocalizedPath('/contact')}>{t('nav.contact')}</Link>
                        </Button>

                        <div className="flex items-center gap-3 pl-2 border-l border-white/20 ml-2">
                            {/* Search Button */}
                            <button
                                type="button"
                                onPointerEnter={loadSearchModal}
                            onFocus={loadSearchModal}
                            onClick={() => {
                                setSearchLoaded(true);
                                setIsSearchOpen(true);
                            }}
                                className={`inline-flex items-center justify-center w-11 h-11 rounded-lg transition-colors ${onDark ? 'hover:bg-white/10' : 'hover:bg-gray-100'}`}
                                aria-label={t('search.open')}
                            >
                                <Search size={20} aria-hidden="true" className={isScrolled || !isHome ? 'text-gray-700' : 'text-white/90'} />
                            </button>

                            <LanguageSwitcher isScrolled={isScrolled} isHome={isHome} />
                        </div>
                    </div>

                    {/* Mobile Toggle - Now lg:hidden */}
                    <button
                        type="button"
                        className="lg:hidden p-2 rounded-lg transition-colors relative z-[60] active:scale-95"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        aria-label={isMobileMenuOpen ? t('a11y.menu_close') : t('a11y.menu_open')}
                        aria-expanded={isMobileMenuOpen}
                        aria-controls="menu-mobile"
                    >
                        <AnimatePresence mode="wait" initial={false}>
                            {isMobileMenuOpen ? (
                                <m.div
                                    key="close"
                                    initial={{ opacity: 0, rotate: -90 }}
                                    animate={{ opacity: 1, rotate: 0 }}
                                    exit={{ opacity: 0, rotate: 90 }}
                                    transition={{ duration: 0.15 }}
                                >
                                    <X size={28} aria-hidden="true" className="text-gray-900" />
                                </m.div>
                            ) : (
                                <m.div
                                    key="menu"
                                    initial={{ opacity: 0, rotate: 90 }}
                                    animate={{ opacity: 1, rotate: 0 }}
                                    exit={{ opacity: 0, rotate: -90 }}
                                    transition={{ duration: 0.15 }}
                                >
                                    <Menu size={28} aria-hidden="true" className={isScrolled || !isHome ? 'text-[var(--primary)]' : 'text-white drop-shadow-md'} />
                                </m.div>
                            )}
                        </AnimatePresence>
                    </button>
                </div>

                {/* Premium Mobile Menu Overlay */}
                <AnimatePresence mode="wait">
                    {isMobileMenuOpen && (
                        <m.div
                            ref={mobileMenuRef}
                            id="menu-mobile"
                            role="dialog"
                            aria-modal="true"
                            aria-label={t('a11y.mobile_menu')}
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                            className="fixed inset-x-0 top-0 z-50 min-h-[100dvh] h-[100dvh] bg-white/98 backdrop-blur-2xl flex flex-col p-8 pt-24 overflow-y-auto overscroll-none touch-pan-y lg:hidden"
                            style={{ WebkitOverflowScrolling: 'touch' }}
                            onClick={(e) => e.target === e.currentTarget && setIsMobileMenuOpen(false)}
                        >
                            {/* Close Button - Top Right */}
                            <button
                                type="button"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="absolute top-8 right-8 p-2 rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-colors z-[60]"
                                aria-label={t('a11y.menu_close')}
                            >
                                <X size={28} aria-hidden="true" className="text-gray-900" />
                            </button>

                            <div className="flex flex-col h-full max-w-lg mx-auto w-full">
                                {/* Navigation Links */}
                                <nav className="flex flex-col gap-4">
                                    <Link
                                        to={getLocalizedPath('/')}
                                        className="text-gray-900 text-3xl font-black tracking-tighter py-2 block hover:text-[var(--primary)] transition-colors"
                                        onClick={() => setIsMobileMenuOpen(false)}
                                    >
                                        {t('nav.home')}
                                    </Link>

                                    {/* Services Accordion */}
                                    <div className="flex flex-col gap-2">
                                        <button
                                            type="button"
                                            aria-expanded={isServicesOpen}
                                            aria-controls="menu-services-mobile"
                                            onClick={() => setIsServicesOpen(!isServicesOpen)}
                                            className="flex justify-between items-center text-gray-900 text-3xl font-black tracking-tighter text-left w-full group py-2"
                                        >
                                            <span className={isServicesOpen ? 'text-[var(--primary)]' : ''}>{t('nav.services')}</span>
                                            <ChevronDown size={28} aria-hidden="true" className={`transition-transform duration-300 text-gray-500 ${isServicesOpen ? 'rotate-180 text-[var(--primary)]' : ''}`} />
                                        </button>

                                        <AnimatePresence mode="wait">
                                            {isServicesOpen && (
                                                <m.div
                                                    id="menu-services-mobile"
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                                                    className="flex flex-col gap-4 pl-4 border-l-2 border-gray-100 overflow-hidden mb-4"
                                                >
                                                    {serviceLinks.map((link, idx) => (
                                                        <m.div
                                                            key={link.path}
                                                            initial={{ x: -20, opacity: 0 }}
                                                            animate={{ x: 0, opacity: 1 }}
                                                            transition={{ delay: idx * 0.05 }}
                                                        >
                                                            <Link
                                                                to={link.path}
                                                                className="text-gray-700 text-xl font-bold py-1 flex items-center min-h-11 hover:text-[var(--primary)] transition-colors"
                                                                onClick={() => setIsMobileMenuOpen(false)}
                                                            >
                                                                {link.name}
                                                            </Link>
                                                        </m.div>
                                                    ))}
                                                </m.div>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    {[
                                        { to: '/actualites', label: t('nav.journal') },
                                        { to: '/a-propos', label: t('nav.about') }
                                    ].map((item, idx) => (
                                        <m.div
                                            key={item.to}
                                            initial={{ y: 20, opacity: 0 }}
                                            animate={{ y: 0, opacity: 1 }}
                                            transition={{ delay: 0.1 + idx * 0.05 }}
                                        >
                                            <Link
                                                to={getLocalizedPath(item.to)}
                                                className="text-gray-900 text-3xl font-black tracking-tighter py-3 block hover:text-[var(--primary)] transition-colors"
                                                onClick={() => setIsMobileMenuOpen(false)}
                                            >
                                                {item.label}
                                            </Link>
                                        </m.div>
                                    ))}
                                </nav>

                                {/* Bottom Actions */}
                                <m.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 0.4 }}
                                    className="mt-auto flex flex-col gap-10 pt-10 border-t border-gray-100"
                                >
                                    <div className="flex flex-col gap-4">
                                        <p id="menu-langue" className="text-sm font-black text-gray-800 uppercase tracking-[0.2em]">{t('nav.choose_language')}</p>
                                        <LanguageSwitcher mobile={true} labelledBy="menu-langue" />
                                    </div>

                                    <Button asChild className="w-full bg-[var(--primary)] hover:bg-[#0b2e24] text-white text-xl font-bold py-8 rounded-2xl shadow-2xl shadow-green-900/10 active:scale-[0.98] transition">
                                        <Link to={getLocalizedPath('/contact')} onClick={() => setIsMobileMenuOpen(false)}>
                                            {t('nav.contact')}
                                        </Link>
                                    </Button>
                                </m.div>
                            </div>
                        </m.div>
                    )}
                </AnimatePresence>

                {/* Search Modal */}
                {searchLoaded && (
                    <Suspense fallback={null}>
                        <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
                    </Suspense>
                )}
            </nav>
        </header>
    );
};

export default Navbar;

