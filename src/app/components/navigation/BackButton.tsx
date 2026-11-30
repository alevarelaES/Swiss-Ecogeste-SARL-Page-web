import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';

interface BackButtonProps {
    /** Chemin sans préfixe de langue (par défaut : l'accueil de la langue courante). */
    to?: string;
    label?: string;
}

export const BackButton = ({ to = '/', label }: BackButtonProps) => {
    const { t } = useTranslation('common');
    const { getLocalizedPath } = useLocalizedPath();

    return (
        <div className="mb-8">
            <Link
                to={getLocalizedPath(to)}
                className="inline-flex items-center gap-2 min-h-11 text-gray-700 hover:text-[var(--primary)] transition-colors duration-300 font-medium group"
            >
                <ArrowLeft size={20} aria-hidden="true" className="group-hover:-translate-x-1 transition-transform duration-300" />
                {label || t('buttons.back')}
            </Link>
        </div>
    );
};
