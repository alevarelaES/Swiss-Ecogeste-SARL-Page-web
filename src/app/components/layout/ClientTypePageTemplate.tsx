import SEO from '../SEO';
import Reveal from '../animations/Reveal';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { Button } from "../ui/button";
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import ClientTypeServiceCard from '../services/ClientTypeServiceCard';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';
import { useSearchHighlight } from '../../hooks/useSearchHighlight';
import type { ServiceItem } from '../../hooks/useServicePageContent';
import { srcSetFor, withWidth } from '../ui/responsiveImage';

// Pixel transparent : sur mobile, où la photo est masquée, le navigateur ne la télécharge pas
const EMPTY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

interface ClientTypePageTemplateProps {
    content: {
        seo: { title: string; description: string; canonical: string };
        backLink: string;
        sectionLabel: string;
        title: string;
        description: string;
        buttonText: string;
        buttonLink: string;
        heroImage: string;
        services: ServiceItem[];
    };
}

export const ClientTypePageTemplate = ({ content }: ClientTypePageTemplateProps) => {
    useSearchHighlight();
    const { t } = useTranslation('common');
    const { getLocalizedPath } = useLocalizedPath();
    const location = useLocation();
    const backLinkPath = location.state?.from === 'services' ? '/services' : '/#nos-solutions';

    return (
        <div className="pt-24 md:pt-32 pb-12 md:pb-16">
            <SEO
                title={content.seo.title}
                description={content.seo.description}
                ogImage={content.heroImage}
            />

            <div className="max-w-7xl mx-auto px-6">
                {/* Back Link */}
                <Link to={getLocalizedPath(backLinkPath)} className="inline-flex items-center min-h-11 text-gray-800 hover:text-[var(--primary)] transition-colors mb-4 md:mb-6 font-medium">
                    <ArrowLeft size={16} aria-hidden="true" className="mr-2" /> {content.backLink}
                </Link>

                {/* Hero Section */}
                <Reveal>
                    <div className="flex flex-col md:flex-row gap-8 md:gap-12 items-center mb-8 md:mb-14">
                        <div className="md:w-1/2">
                            <h1 className="text-[2rem] md:text-5xl font-extrabold text-gray-900 mb-2 leading-tight">{content.sectionLabel}</h1>
                            <p className="text-lg font-semibold text-gray-600 mb-4">{content.title}</p>
                            <p className="text-gray-800 text-base md:text-lg leading-relaxed mb-6">
                                {content.description}
                            </p>
                            {/* Libellé long (ex. en allemand) : passe à la ligne au lieu de déborder sur mobile */}
                            <Button asChild size="lg" className="bg-[var(--primary)] hover:bg-[#1a4d3e] text-white rounded-md whitespace-normal text-center h-auto min-h-12 py-3">
                                <Link to={getLocalizedPath(content.buttonLink)}>
                                    {content.buttonText} <ArrowRight aria-hidden="true" className="ml-2 w-4 h-4" />
                                </Link>
                            </Button>
                        </div>
                        <div className="md:w-1/2 hidden md:block">
                            <div className="rounded-lg overflow-hidden border border-gray-100 h-64 md:h-96 relative">
                                <picture>
                                    <source media="(max-width: 767px)" srcSet={EMPTY_IMAGE} />
                                    <img
                                        src={withWidth(content.heroImage, 1200)}
                                        srcSet={srcSetFor(content.heroImage, [640, 960, 1280])}
                                        sizes="(min-width: 1280px) 600px, 50vw"
                                        alt=""
                                        fetchPriority="high"
                                        width={1200}
                                        height={800}
                                        className="absolute inset-0 w-full h-full object-cover"
                                    />
                                </picture>
                            </div>
                        </div>
                    </div>
                </Reveal>

                {/* Services Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
                    {content.services.map((service, index) => (
                        <Reveal key={index} delay={0.1 * (index + 1)}>
                            <ClientTypeServiceCard service={service} t={t} priority={index === 0} />
                        </Reveal>
                    ))}
                </div>
            </div>
        </div>
    );
};
