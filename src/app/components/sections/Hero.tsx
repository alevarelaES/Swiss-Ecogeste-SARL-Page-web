import { useState, useEffect, useCallback, type CSSProperties, type HTMLAttributes } from 'react';
import { Helmet } from 'react-helmet-async';
import Autoplay from "embla-carousel-autoplay";
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from "../ui/button";
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    type CarouselApi,
} from "../ui/carousel";
import { useTranslation } from 'react-i18next';
import { FULL_WIDTHS, croppedSrcSetFor, srcSetFor, withWidth } from '../ui/responsiveImage';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';
import { getHeroSlides as getHardcodedHeroSlides } from '../../data/homePageContent';
import { getHeroSlides } from '../../../sanity/client';
import { useSanityContent } from '../../../sanity/useSanityContent';

// Un seul titre H1 par page : la première diapo ; les suivantes utilisent un H2 au même style
const SlideHeading = ({ first, ...props }: { first: boolean } & HTMLAttributes<HTMLHeadingElement>) =>
    first ? <h1 {...props} /> : <h2 {...props} />;

// L'image couvre la section : en portrait, sa largeur affichée dépasse celle de l'écran (photos en 3:2)
const HERO_SIZES = '(max-aspect-ratio: 3/2) 150vh, 100vw';

// Téléphone en portrait : seule une bande centrale de la photo est visible. On sert ce recadrage
// (9:16, même rendu en object-cover), à la même définition que la photo entière, pour bien moins d'octets.
const PORTRAIT_MEDIA = '(max-aspect-ratio: 9/16)';
const LANDSCAPE_MEDIA = 'not all and (max-aspect-ratio: 9/16)';
const PORTRAIT_RATIO = 9 / 16;
const PORTRAIT_WIDTHS = [480, 720] as const;
const PORTRAIT_SIZES = '57vh';

const rise = (delay: number, distance = 20): CSSProperties =>
    ({ animationDelay: `${delay}s`, '--hero-rise': `${distance}px` }) as CSSProperties;

/** Diapos du Hero (Sanity, sinon contenu local). Lues par la page d'accueil, qui en tire aussi son image de partage. */
export function useHeroSlides() {
    const { i18n } = useTranslation('common');
    const lang = i18n.language.startsWith('de') ? 'de' : i18n.language.startsWith('en') ? 'en' : 'fr';
    return useSanityContent(
        `heroSlides:${lang}`,
        () => getHeroSlides(lang),
        getHardcodedHeroSlides(lang),
        (data: any[]) => (data.length > 0 ? data : null)
    );
}

const Hero = ({ slides: heroSlides }: { slides: ReturnType<typeof useHeroSlides> }) => {
    const { t } = useTranslation('common');
    const { getLocalizedPath } = useLocalizedPath();
    const [api, setApi] = useState<CarouselApi>();
    const [currentSlide, setCurrentSlide] = useState(0);
    // Les photos des diapos suivantes attendent la fin du chargement de la page
    const [loadAllSlides, setLoadAllSlides] = useState(false);

    useEffect(() => {
        const load = () => setLoadAllSlides(true);
        if (document.readyState === 'complete') load();
        else window.addEventListener('load', load, { once: true });
        return () => window.removeEventListener('load', load);
    }, []);

    useEffect(() => {
        if (!api) return;
        const onSelect = () => setCurrentSlide(api.selectedScrollSnap());
        api.on('select', onSelect);
        return () => { api.off('select', onSelect); };
    }, [api]);

    const goToSlide = useCallback((index: number) => {
        api?.scrollTo(index);
        const autoplay = api?.plugins()?.autoplay;
        if (autoplay) autoplay.reset();
    }, [api]);

    const firstImage = Array.isArray(heroSlides) ? heroSlides[0]?.img : undefined;
    const firstPortraitSrcSet = firstImage ? croppedSrcSetFor(firstImage, PORTRAIT_WIDTHS, PORTRAIT_RATIO) : undefined;

    return (
        <section className="relative min-h-(--hero-height) w-full overflow-hidden bg-gray-950 select-none">
            {/* Image de la première diapo chargée en priorité : elle est l'élément le plus visible au chargement */}
            {firstImage && (
                <Helmet>
                    <link
                        rel="preload"
                        as="image"
                        href={withWidth(firstImage, 1920)}
                        imageSrcSet={srcSetFor(firstImage, FULL_WIDTHS)}
                        imageSizes={HERO_SIZES}
                        media={firstPortraitSrcSet ? LANDSCAPE_MEDIA : undefined}
                        fetchPriority="high"
                    />
                    {firstPortraitSrcSet && (
                        <link
                            rel="preload"
                            as="image"
                            imageSrcSet={firstPortraitSrcSet}
                            imageSizes={PORTRAIT_SIZES}
                            media={PORTRAIT_MEDIA}
                            fetchPriority="high"
                        />
                    )}
                </Helmet>
            )}
            <Carousel
                opts={{ loop: true }}
                plugins={[Autoplay({ delay: 7000, stopOnInteraction: false })]}
                setApi={setApi}
                aria-label={t('a11y.hero_carousel')}
                className="w-full h-full select-none"
            >
                <CarouselContent className="h-full select-none">
                    {Array.isArray(heroSlides) && heroSlides.map((slide, index) => (
                        <CarouselItem
                            key={index}
                            aria-label={t('a11y.slide', { current: index + 1, total: heroSlides.length })}
                            className="relative min-h-(--hero-height) w-full flex items-center select-none"
                        >
                            {/* Background */}
                            <div className="absolute inset-0">
                                {(index === 0 || loadAllSlides) && (
                                    <picture>
                                        {/* Sans srcset (image non redimensionnable), le navigateur ignore cette source */}
                                        <source
                                            media={PORTRAIT_MEDIA}
                                            srcSet={croppedSrcSetFor(slide.img, PORTRAIT_WIDTHS, PORTRAIT_RATIO)}
                                            sizes={PORTRAIT_SIZES}
                                        />
                                        <img
                                            src={withWidth(slide.img, 1920)}
                                            srcSet={srcSetFor(slide.img, FULL_WIDTHS)}
                                            sizes={HERO_SIZES}
                                            alt=""
                                            fetchPriority={index === 0 ? 'high' : 'low'}
                                            decoding={index === 0 ? 'sync' : 'async'}
                                            width={1920}
                                            height={1280}
                                            className="absolute inset-0 w-full h-full object-cover brightness-[0.75]"
                                        />
                                    </picture>
                                )}
                                <div className="absolute inset-0 bg-gradient-to-r from-gray-950/90 via-gray-900/65 to-transparent" />
                            </div>

                            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 w-full pt-24 sm:pt-28 md:pt-32 pb-14 md:pb-16 lg:pb-28 select-none">
                                <div className="max-w-2xl text-left select-none">
                                    <SlideHeading
                                        first={index === 0}
                                        style={rise(0.1, 30)}
                                        className="hero-rise text-[clamp(2rem,1.25rem+2.6vw,3.25rem)] font-extrabold text-white mb-4 md:mb-5 leading-[1.08] tracking-tight drop-shadow-lg"
                                    >
                                        {slide.title}
                                    </SlideHeading>

                                    <p
                                        style={rise(0.2)}
                                        className="hero-rise text-base md:text-lg text-white/95 mb-5 leading-relaxed drop-shadow-md max-w-xl"
                                    >
                                        {slide.sub}
                                    </p>

                                    {slide.description && (
                                        <p
                                            style={rise(0.28)}
                                            className="hero-rise hidden md:block text-base text-white/90 mb-5 leading-relaxed drop-shadow-md"
                                        >
                                            {slide.description}
                                        </p>
                                    )}

                                    <div
                                        style={rise(0.35, 0)}
                                        className="hero-rise hidden md:flex flex-wrap items-center gap-x-5 gap-y-2 mb-7 border-l-2 border-[var(--primary)] pl-4"
                                    >
                                        {slide.featuresLabel && (
                                            <span className="w-full text-white/80 text-sm italic mb-1">{slide.featuresLabel}</span>
                                        )}
                                        {Array.isArray(slide.features) && slide.features.map((feature: string, fIdx: number) => (
                                            <div key={fIdx} className="flex items-center gap-1.5 text-white/95 text-base font-medium">
                                                <CheckCircle2 size={13} aria-hidden="true" className="text-[var(--primary)] shrink-0" />
                                                {feature}
                                            </div>
                                        ))}
                                    </div>

                                    <div
                                        style={rise(0.45)}
                                        className="hero-rise flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-6"
                                    >
                                        <Button asChild className="group h-12 px-7 text-base font-bold bg-[var(--primary)] hover:bg-[#164d2f] text-white rounded-md transition-colors shadow-lg w-full sm:w-auto">
                                            <Link to={getLocalizedPath(slide.buttonLink)}>
                                                {slide.buttonText}
                                                <ArrowRight className="ml-2 w-5 h-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                                            </Link>
                                        </Button>
                                        {slide.secondButtonText && slide.secondButtonLink && (
                                            <Link
                                                to={getLocalizedPath(slide.secondButtonLink)}
                                                className="group inline-flex items-center justify-center sm:justify-start gap-2 min-h-11 px-2 sm:px-0 text-base font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
                                            >
                                                {slide.secondButtonText}
                                                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </CarouselItem>
                    ))}
                </CarouselContent>
            </Carousel>

            {/* Sous 1024 px, la barre des solutions est masquée : des points permettent de voir et choisir chaque diapo */}
            {heroSlides.length > 1 && (
                <div className="lg:hidden absolute bottom-1 inset-x-0 z-30 flex justify-center">
                    {heroSlides.map((slide, idx) => {
                        const isActive = currentSlide === idx;
                        const position = t('a11y.slide', { current: idx + 1, total: heroSlides.length });
                        return (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => goToSlide(idx)}
                                aria-label={slide.label ? `${slide.label}, ${position}` : position}
                                aria-current={isActive ? 'true' : undefined}
                                className="group flex items-center justify-center w-11 h-11 rounded-full"
                            >
                                <span
                                    aria-hidden="true"
                                    className={`block h-2.5 rounded-full transition-[width,background-color] duration-200 ${
                                        isActive ? 'w-6 bg-white' : 'w-2.5 bg-white/50 group-hover:bg-white/80'
                                    }`}
                                />
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Barre des solutions, dès 1024 px : en dessous, les libellés longs ne tiennent pas sur une ligne */}
            <div className="hidden lg:block absolute bottom-0 left-0 right-0 z-30 bg-black/50 backdrop-blur-md border-t border-white/10">
                <div className="max-w-7xl mx-auto flex">
                    {heroSlides.map((slide, idx) => {
                        const isActive = currentSlide === idx;
                        return (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => goToSlide(idx)}
                                aria-current={isActive ? 'true' : undefined}
                                className={`flex-1 py-4 px-3 text-sm font-semibold transition-colors duration-200 border-t-2 text-center ${
                                    isActive
                                        ? 'text-white border-[var(--primary)] bg-white/10'
                                        : 'text-white/75 border-transparent hover:text-white/85 hover:bg-white/5'
                                }`}
                            >
                                {slide.label}
                            </button>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default Hero;
