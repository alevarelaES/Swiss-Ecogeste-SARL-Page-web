import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Reveal from '../animations/Reveal';
import { BACKGROUND_IMAGES } from '../../config/images';
import { CARD_WIDTHS, srcSetFor } from '../ui/responsiveImage';
import { useTranslation } from 'react-i18next';
import { getAboutContent as getHardcodedAboutContent } from '../../data/homePageContent';
import { getSanityAboutContent } from '../../../sanity/client';
import { useSanityContent } from '../../../sanity/useSanityContent';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';

const About = () => {
    const { t, i18n } = useTranslation('common');
    const { getLocalizedPath } = useLocalizedPath();
    const lang = i18n.language.startsWith('de') ? 'de' : i18n.language.startsWith('en') ? 'en' : 'fr';

    const aboutContent = useSanityContent(
        `about:${lang}`,
        () => getSanityAboutContent(lang),
        getHardcodedAboutContent(lang),
        (data: any, fallback) => ({
            sectionLabel: data.sectionLabel || fallback.sectionLabel,
            title: data.title || fallback.title,
            paragraph1: data.paragraph1 || fallback.paragraph1,
            paragraph2: data.paragraph2 || fallback.paragraph2,
            values: (data.values && data.values.length > 0)
                ? data.values
                : fallback.values,
            ctaText: data.ctaText || fallback.ctaText,
            ctaLink: data.ctaLink || fallback.ctaLink,
            quote: data.quote || fallback.quote,
            quoteAuthor: data.quoteAuthor || fallback.quoteAuthor,
            image: data.imageUrl || fallback.image,
        })
    );

    const values = aboutContent.values;

    return (
        <section id="about" className="py-12 md:py-16 lg:py-20 bg-cover bg-center relative overflow-hidden bg-[url('/images/fond_a_propos-800.webp')] md:bg-[url('/images/fond_a_propos.webp')]">
            {/* Fond en 800 px sur mobile (il apparaît dès le premier écran, voilé à 60 %), 1920 px dès 768 px */}
            <div className="absolute inset-0 bg-[#e8f5e9]/60"></div>

            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="flex flex-col lg:grid lg:grid-cols-[7fr_5fr] gap-14 lg:gap-16 items-center">
                    <div className="relative bg-white/90 p-5 sm:p-8 md:p-10 rounded-none border border-white text-left w-full shadow-sm">
                        {/* Coins décoratifs jaunes */}
                        <div className="absolute top-4 right-4 w-8 h-[1px] bg-amber-500 opacity-60 hidden sm:block"></div>
                        <div className="absolute top-4 right-4 w-[1px] h-8 bg-amber-500 opacity-60 hidden sm:block"></div>
                        <div className="absolute bottom-4 left-4 w-8 h-[1px] bg-amber-500 opacity-60"></div>
                        <div className="absolute bottom-4 left-4 w-[1px] h-8 bg-amber-500 opacity-60"></div>

                        <Reveal>
                            <div className="flex items-center gap-4 mb-4">
                                <span className="h-[2px] w-12 bg-amber-500"></span>
                                <span className="text-amber-700 font-bold tracking-widest uppercase text-sm">
                                    {aboutContent.sectionLabel}
                                </span>
                            </div>
                            <h2 className="text-[1.75rem] md:text-4xl font-extrabold text-gray-900 mt-3 mb-5 leading-tight">
                                {aboutContent.title}
                            </h2>
                            <p className="text-gray-900 text-base md:text-lg leading-relaxed mb-4 font-semibold">
                                {aboutContent.paragraph1}
                            </p>
                            <p className="text-gray-700 text-base leading-relaxed mb-8">
                                {aboutContent.paragraph2}
                            </p>

                            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
                                {values.map((value, index) => (
                                    <li key={index} className="border-l-2 border-[var(--primary)]/30 pl-3">
                                        <span className="block font-display text-xl md:text-2xl font-extrabold text-[var(--primary)] mb-1">{value.title}</span>
                                        <span className="block text-gray-700 font-medium text-sm leading-snug">{value.subtitle}</span>
                                    </li>
                                ))}
                            </ul>

                            <Link to={getLocalizedPath(aboutContent.ctaLink)} className="inline-flex items-center gap-2 min-h-11 text-[var(--primary)] font-bold uppercase tracking-wider text-sm hover:gap-4 transition-colors group">
                                {aboutContent.ctaText} <ArrowRight size={18} aria-hidden="true" />
                            </Link>
                        </Reveal>
                    </div>

                    <div className="relative flex justify-center w-full">
                        <Reveal delay={0.2}>
                            {/* La citation se place par rapport à la photo, pas à la colonne : elle ne sort plus de la section */}
                            <div className="relative w-full max-w-md mx-auto">
                                <div className="relative aspect-[4/3] md:aspect-square bg-white shadow-lg border border-gray-100 w-full max-w-md mx-auto rounded-none overflow-hidden">
                                    <img src={BACKGROUND_IMAGES.aboutMain} srcSet={srcSetFor(BACKGROUND_IMAGES.aboutMain, CARD_WIDTHS)} sizes="(min-width: 768px) 448px, calc(100vw - 3rem)" alt={t('a11y.about_image')} width={1000} height={1000} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                                </div>
                                <div className="absolute -bottom-6 right-0 left-0 mx-auto md:left-auto md:-bottom-10 md:-right-10 lg:-right-4 bg-white p-5 md:p-7 rounded-none shadow-lg max-w-[88%] md:max-w-xs border border-gray-100 text-left">
                                    {/* Coins décoratifs jaunes */}
                                    <div className="absolute top-3 right-3 w-6 h-[1px] bg-amber-500 opacity-60"></div>
                                    <div className="absolute top-3 right-3 w-[1px] h-6 bg-amber-500 opacity-60"></div>
                                    <div className="absolute bottom-3 left-3 w-6 h-[1px] bg-amber-500 opacity-60"></div>
                                    <div className="absolute bottom-3 left-3 w-[1px] h-6 bg-amber-500 opacity-60"></div>

                                    <p className="text-gray-900 font-semibold text-base italic leading-relaxed mb-3">"{aboutContent.quote}"</p>
                                    <p className="text-gray-700 text-sm font-bold tracking-wide">{aboutContent.quoteAuthor}</p>
                                </div>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default About;
