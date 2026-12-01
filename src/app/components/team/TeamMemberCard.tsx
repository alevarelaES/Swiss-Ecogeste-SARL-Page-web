import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const MAX_EXPERTISE_ITEMS = 3;

interface TeamMemberCardProps {
    name: string;
    role: string;
    initials?: string;
    items: string[];
    image?: string;
    loading?: 'lazy' | 'eager';
}

export const TeamMemberCard = ({ name, role, initials, items, image, loading = 'lazy' }: TeamMemberCardProps) => {
    const { t } = useTranslation('common');

    return (
        <div className="flex flex-col bg-white border border-gray-200 rounded-none overflow-hidden h-full">
            {/* Téléphone : photo en vignette à côté du nom ; dès 640 px, photo carrée au-dessus */}
            <div className="flex items-center gap-4 p-4 sm:p-0 sm:block">
                <div className="relative w-20 h-20 sm:w-full sm:h-auto sm:aspect-square shrink-0 bg-gray-100 overflow-hidden">
                    {image ? (
                        <img
                            src={image}
                            alt={name}
                            width={600}
                            height={600}
                            className="w-full h-full object-cover object-top"
                            loading={loading}
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#e8f5e9]">
                            {initials && (
                                <span className="font-display text-2xl sm:text-4xl font-extrabold text-[#1b5e39]/60">{initials}</span>
                            )}
                        </div>
                    )}
                </div>
                <div className="sm:px-5 sm:pt-5">
                    <h3 className="text-lg sm:text-xl font-bold text-gray-900 leading-tight mb-1">
                        {name}
                    </h3>
                    <p className="text-[#1b5e39] font-medium text-sm">
                        {role}
                    </p>
                </div>
            </div>

            <div className="px-4 pb-4 sm:px-5 sm:pb-5 sm:pt-4 flex-grow">
                <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2 pt-3 border-t border-gray-100">
                    {t('team.expertise')}
                </p>
                <ul className="space-y-1.5">
                    {items.slice(0, MAX_EXPERTISE_ITEMS).map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-gray-800 leading-snug">
                            <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-[#1b5e39]/60 shrink-0 mt-0.5" />
                            <span>{item}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};
