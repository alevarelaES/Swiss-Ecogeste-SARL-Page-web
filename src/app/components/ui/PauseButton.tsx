import { Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from './utils';

interface PauseButtonProps {
    paused: boolean;
    onToggle: () => void;
    className?: string;
}

/** Bouton Pause / Lecture d'un défilement automatique (WCAG 2.2.2). */
export const PauseButton = ({ paused, onToggle, className }: PauseButtonProps) => {
    const { t } = useTranslation('common');
    const label = paused ? t('a11y.carousel_play') : t('a11y.carousel_pause');

    return (
        <button
            type="button"
            onClick={onToggle}
            aria-label={label}
            title={label}
            className={cn('inline-flex items-center justify-center w-11 h-11 rounded-full transition-colors', className)}
        >
            {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
        </button>
    );
};
