import { useId } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/button';
import { useTranslation } from 'react-i18next';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';

interface CTABannerProps {
    title?: string;
    subtitle?: string;
    note?: string;
    buttonText?: string;
    buttonLink?: string;
}

const CTABanner = ({
    title,
    subtitle,
    note,
    buttonText,
    buttonLink = "/contact"
}: CTABannerProps) => {
    const { t } = useTranslation('common');
    const { getLocalizedPath } = useLocalizedPath();
    // Section nommée par son titre : un repère (region) entre le contenu principal et le pied de page
    const titleId = useId();

    const displayTitle = title || t('cta_banner.title');
    const displaySubtitle = subtitle || t('cta_banner.subtitle');
    const displayButtonText = buttonText || t('cta_banner.button');
    const displayNote = note !== undefined ? note : t('cta_banner.note');

    return (
        <section aria-labelledby={titleId} className="bg-[#1b5e39] py-12 md:py-16">
            <div className="max-w-7xl mx-auto px-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                    <div className="text-center md:text-left">
                        <h2 id={titleId} className="text-2xl md:text-3xl font-extrabold text-white mb-2">
                            {displayTitle}
                        </h2>
                        <p className="text-white/85 text-base md:text-lg">
                            {displaySubtitle}
                        </p>
                        {displayNote && (
                            <p className="text-white/80 text-sm mt-2 italic">{displayNote}</p>
                        )}
                    </div>
                    <Button
                        asChild
                        className="bg-white hover:bg-gray-100 text-[#1b5e39] font-bold px-8 h-12 rounded-md transition-colors text-base"
                    >
                        <Link to={getLocalizedPath(buttonLink)}>{displayButtonText}</Link>
                    </Button>
                </div>
            </div>
        </section>
    );
};

export default CTABanner;
