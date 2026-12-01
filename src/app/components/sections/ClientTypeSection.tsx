import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import Reveal from '../animations/Reveal';
import { useTranslation } from 'react-i18next';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';
import { getClientTypes as getHardcodedClientTypes, getClientTypesSectionHeader } from '../../data/homePageContent';
import { getSanityClientTypes } from '../../../sanity/client';
import { useSanityContent } from '../../../sanity/useSanityContent';
import { CARD_WIDTHS, srcSetFor, withWidth } from '../ui/responsiveImage';

const ClientTypeSection = () => {
    const { t, i18n } = useTranslation('common');
    const { getLocalizedPath } = useLocalizedPath();
    const lang = i18n.language.startsWith('de') ? 'de' : i18n.language.startsWith('en') ? 'en' : 'fr';

    const header = getClientTypesSectionHeader(lang);
    const clientTypes = useSanityContent(
        `clientTypes:${lang}`,
        () => getSanityClientTypes(lang),
        getHardcodedClientTypes(lang),
        (data: any[], fallback) => data.length === 0 ? null : data.map((ct: any) => ({
            id: ct.slug || ct._id,
            // Liste saisie dans Sanity, sinon celle du contenu local pour la même page
            highlights: ct.highlights?.length ? ct.highlights : fallback.find((f) => f.link === ct.link)?.highlights,
            title: ct.title || '',
            subtitle: ct.subtitle || '',
            description: ct.description || '',
            link: ct.link || '/',
            image: ct.imageUrl || '',
        }))
    );

    const fallbackImages = [
        '/images/photos/photo-1486406146926-c627a92ad1ab-1920.webp',
        '/images/photos/photo-1600585154340-be6161a56a0c-1920.webp',
        '/images/photos/photo-1497366754035-f200968a6e72-1280.webp',
        '/images/photos/photo-1477959858617-67f85cf4f1df-1280.webp'
    ];

    return (
        <section id="nos-solutions" className="py-12 md:py-16 bg-gray-100 bg-[url('/images/gray-lines.webp')]">
            <div className="max-w-7xl mx-auto px-6">
                <Reveal>
                    <div className="flex flex-col md:flex-row justify-between md:items-end mb-6 md:mb-10 gap-4 md:gap-8 border-b border-gray-200 pb-5">
                        <div className="max-w-2xl">
                            <div className="flex items-center gap-4 mb-4">
                                <span className="h-[2px] w-12 bg-amber-500"></span>
                                <span className="text-amber-700 font-bold tracking-widest uppercase text-sm">{header.label}</span>
                            </div>
                            <h2 className="text-[1.75rem] md:text-4xl font-extrabold text-gray-900 leading-tight">
                                {header.titlePrefix} {header.titleConnector} <span className="text-[var(--primary)]">{header.titleHighlight}</span>
                            </h2>
                        </div>
                        <p className="text-gray-800 font-medium text-lg leading-relaxed max-w-md text-right md:text-right hidden md:block">
                            {header.description}
                        </p>
                    </div>
                </Reveal>

                {/* Téléphone : rangée qui défile au doigt (la carte suivante dépasse) au lieu de quatre cartes empilées */}
                <ul className="-mx-6 px-6 scroll-px-6 flex md:grid md:mx-0 md:px-0 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {clientTypes.map((client, index) => (
                        <li key={client.id} className="w-[82%] max-w-80 md:w-auto md:max-w-none shrink-0 snap-start">
                            <Link to={getLocalizedPath(client.link)} className="block h-full group">
                                <div className="bg-white h-full flex flex-col border border-gray-200 transition-colors group-hover:border-[var(--primary)]/40">
                                    <div className="h-36 md:h-44 overflow-hidden relative">
                                        <img
                                            src={withWidth(client.image || fallbackImages[index % fallbackImages.length], 800)}
                                            srcSet={srcSetFor(client.image || fallbackImages[index % fallbackImages.length], CARD_WIDTHS)}
                                            sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw"
                                            alt=""
                                            loading="lazy"
                                            decoding="async"
                                            width={800}
                                            height={600}
                                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                        />
                                    </div>

                                    <div className="p-5 md:p-6 flex flex-col flex-grow">
                                        <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-1">
                                            {client.title}
                                        </h3>
                                        <span className="text-xs font-bold text-[var(--primary)] uppercase tracking-widest mb-3 block">
                                            {client.subtitle}
                                        </span>
                                        <p className="text-gray-700 text-base leading-relaxed mb-4">
                                            {client.description}
                                        </p>
                                        {client.highlights && client.highlights.length > 0 && (
                                            <ul className="space-y-1.5 mb-6">
                                                {client.highlights.map((item) => (
                                                    <li key={item} className="flex items-start gap-2 text-sm text-gray-800">
                                                        <Check size={16} className="text-[var(--primary)] shrink-0 mt-0.5" aria-hidden="true" />
                                                        <span>{item}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                        <div className="flex-grow" />
                                        <div className="mt-auto min-h-11 border text-[var(--primary)] border-[var(--primary)]/30 px-5 text-sm font-bold uppercase tracking-widest flex items-center justify-between group-hover:bg-[var(--primary)] group-hover:border-[var(--primary)] group-hover:text-white transition-colors">
                                            {t('buttons.explore')}
                                            <ArrowRight size={14} aria-hidden="true" />
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

export default ClientTypeSection;
