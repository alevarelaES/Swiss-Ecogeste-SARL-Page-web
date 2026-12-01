import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { m, useReducedMotion } from 'motion/react';
import { getProcessSteps } from '../../../sanity/client';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';
import { useSanityContent } from '../../../sanity/useSanityContent';

interface ProcessStep {
    stepNumber: number;
    title: string;
    description: string;
}

const FALLBACK_STEPS: Record<string, ProcessStep[]> = {
    fr: [
        { stepNumber: 1, title: "Analyse de votre situation", description: "Identification des consommations et des enjeux" },
        { stepNumber: 2, title: "Audit énergétique", description: "Analyse détaillée de vos installations et de vos usages" },
        { stepNumber: 3, title: "Recommandations concrètes", description: "Actions priorisées avec estimation des économies" },
        { stepNumber: 4, title: "Accompagnement", description: "Suivi et mise en œuvre des solutions" },
    ],
    en: [
        { stepNumber: 1, title: "Analysis of your situation", description: "Identification of consumption and key issues" },
        { stepNumber: 2, title: "Energy audit", description: "Detailed analysis of your installations and usage" },
        { stepNumber: 3, title: "Concrete recommendations", description: "Prioritised actions with estimated savings" },
        { stepNumber: 4, title: "Support", description: "Follow-up and implementation of solutions" },
    ],
    de: [
        { stepNumber: 1, title: "Analyse Ihrer Situation", description: "Identifizierung von Verbrauch und Herausforderungen" },
        { stepNumber: 2, title: "Energieaudit", description: "Detaillierte Analyse Ihrer Anlagen und Nutzung" },
        { stepNumber: 3, title: "Konkrete Empfehlungen", description: "Priorisierte Maßnahmen mit Einsparungsschätzung" },
        { stepNumber: 4, title: "Begleitung", description: "Umsetzung und Begleitung der Lösungen" },
    ],
};

const ProcessSection = () => {
    const { t, i18n } = useTranslation('common');
    const lang = i18n.language?.slice(0, 2) || 'fr';
    const navigate = useNavigate();
    const { getLocalizedPath } = useLocalizedPath();
    const reduceMotion = useReducedMotion();
    const steps = useSanityContent<ProcessStep[], ProcessStep[]>(
        `processSteps:${lang}`,
        () => getProcessSteps(lang),
        FALLBACK_STEPS[lang] ?? FALLBACK_STEPS.fr,
        (data) => (data.length > 0 ? data : null)
    );

    return (
        <section id="process" className="py-12 md:py-16 bg-white">
            <div className="max-w-6xl mx-auto px-6">
                {/* Header */}
                <div className="flex flex-col items-start md:items-center gap-3 md:text-center mb-8 md:mb-12">
                    <span className="h-1.5 w-12 bg-amber-500 rounded-full"></span>
                    <h2 className="text-[1.75rem] md:text-4xl font-extrabold text-[var(--primary)] leading-tight">
                        {t('process.title', 'Une méthode simple et efficace')}
                    </h2>
                </div>

                {/* Steps */}
                <div className="relative">
                    {/* Connector line — desktop only */}
                    <div className="hidden md:block absolute top-8 left-[calc(12.5%+1rem)] right-[calc(12.5%+1rem)] h-0.5 bg-emerald-100 z-0" />

                    <ol className="grid grid-cols-1 md:grid-cols-4 gap-6 md:gap-6 relative z-10">
                        {steps.map((step, index) => (
                            <m.li
                                key={step.stepNumber}
                                initial={{ opacity: 0, y: 24 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={reduceMotion ? { duration: 0 } : { duration: 0.4, delay: index * 0.1 }}
                                className="flex flex-row md:flex-col items-start md:items-center text-left md:text-center gap-4"
                            >
                                {/* Step number circle */}
                                <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-[var(--primary)] text-white flex items-center justify-center font-display text-xl md:text-2xl font-extrabold ring-4 ring-white flex-shrink-0">
                                    {step.stepNumber}
                                </div>

                                {/* Content */}
                                <div className="flex flex-col gap-1 pt-1 md:pt-0">
                                    <h3 className="text-base font-bold text-gray-900 leading-snug">
                                        {step.title}
                                    </h3>
                                    {step.description && (
                                        <p className="text-base text-gray-700 leading-snug">
                                            {step.description}
                                        </p>
                                    )}
                                </div>
                            </m.li>
                        ))}
                    </ol>
                </div>

                {/* CTA */}
                <div className="flex md:justify-center mt-8 md:mt-12">
                    <button
                        type="button"
                        onClick={() => navigate(getLocalizedPath('/contact'))}
                        className="group inline-flex items-center gap-2 min-h-12 bg-[var(--primary)] hover:bg-[#164d2f] text-white font-bold px-7 rounded-md transition-colors duration-200"
                    >
                        {t('process.cta', 'Démarrer mon analyse')}
                        <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                    </button>
                </div>
            </div>
        </section>
    );
};

export default ProcessSection;
