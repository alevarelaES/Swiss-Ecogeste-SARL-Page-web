import { useState, useEffect } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import AutoScroll from 'embla-carousel-auto-scroll';
import { useTranslation } from 'react-i18next';
import { usePartners, type Partner } from '../../hooks/usePartners';
import { PauseButton } from '../ui/PauseButton';
import { useCarouselPause } from '../ui/useCarouselPause';

// Les copies servent seulement à la boucle visuelle : masquées aux lecteurs d'écran et hors tabulation
const PartnerLogo = ({ partner, isCopy }: { partner: Partner; isCopy: boolean }) => {
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        setImgError(false);
    }, [partner.logoUrl]);

    const showImage = !!partner.logoUrl && !imgError;

    const img = (
        <div
            aria-hidden={isCopy && !partner.url ? true : undefined}
            className="mx-3 md:mx-5 h-24 md:h-28 w-48 md:w-60 px-6 flex items-center justify-center select-none group bg-white rounded-xl border border-gray-200/70 shadow-sm transition-shadow duration-300 hover:shadow-md"
        >
            {showImage ? (
                <img
                    src={partner.logoUrl}
                    alt={partner.url ? '' : partner.name}
                    loading="lazy"
                    decoding="async"
                    // Proportions indicatives (logos de 2:1 en moyenne), corrigées dès le chargement
                    width={256}
                    height={128}
                    className="max-h-14 md:max-h-16 w-auto max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                    onError={() => setImgError(true)}
                />
            ) : (
                <span className="font-bold text-gray-800 text-lg pointer-events-none whitespace-nowrap">
                    {partner.name}
                </span>
            )}
        </div>
    );

    if (partner.url) {
        return (
            <a
                href={partner.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={partner.name}
                aria-hidden={isCopy ? true : undefined}
                tabIndex={isCopy ? -1 : undefined}
                className="block rounded-xl"
            >
                {img}
            </a>
        );
    }

    return img;
};

const Partners = ({ sectionTitle }: { sectionTitle?: string }) => {
    const { t } = useTranslation('common');
    const partners = usePartners();

    const [emblaRef, emblaApi] = useEmblaCarousel(
        { loop: true, dragFree: true },
        [
            AutoScroll({
                playOnInit: false,
                stopOnInteraction: false,
                speed: 1,
                startDelay: 0
            })
        ]
    );
    const { paused, toggle } = useCarouselPause(emblaApi, 'autoScroll');


    return (
        <section id="partners" className="py-8 md:py-10 bg-[#f0f4f2] border-y border-gray-200/60 overflow-hidden relative">
            <div className="absolute inset-0 opacity-40 pointer-events-none">
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"></div>
                <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"></div>
            </div>
            <div className="max-w-7xl mx-auto px-6 text-center mb-6 md:mb-8 relative z-10">
                <div className="flex flex-col items-center gap-3">
                    <span className="h-1.5 w-12 bg-amber-500 rounded-full"></span>
                    <h3 className="text-[var(--primary)] font-bold text-lg md:text-xl leading-snug text-balance">
                        {sectionTitle || t('partners.title')}
                    </h3>
                </div>
            </div>

            <div className="relative">
                <div className="absolute left-0 top-0 bottom-0 w-12 md:w-48 bg-gradient-to-r from-[#f0f4f2] via-[#f0f4f2]/80 to-transparent z-10 pointer-events-none"></div>
                <div className="absolute right-0 top-0 bottom-0 w-12 md:w-48 bg-gradient-to-l from-[#f0f4f2] via-[#f0f4f2]/80 to-transparent z-10 pointer-events-none"></div>

                <div
                    className="overflow-hidden cursor-grab active:cursor-grabbing"
                    ref={emblaRef}
                    role="region"
                    aria-label={t('a11y.partners_carousel')}
                >
                    {/* Chaque logo sur une carte blanche : les logos à fond blanc s'intègrent comme les autres */}
                    <div className="flex touch-pan-y py-2">
                        {[...partners, ...partners, ...partners, ...partners].map((partner, index) => (
                            <div className="flex-[0_0_auto]" key={index}>
                                <PartnerLogo partner={partner} isCopy={index >= partners.length} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 mt-2 flex justify-end relative z-10">
                <PauseButton
                    paused={paused}
                    onToggle={toggle}
                    className="bg-white text-[#1b5e39] border border-gray-200 shadow-sm hover:bg-gray-50"
                />
            </div>
        </section>
    );
};

export default Partners;
