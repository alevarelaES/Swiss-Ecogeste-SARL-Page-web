import { useId, useRef } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { X, CheckCircle2, ArrowRight, ExternalLink } from 'lucide-react';
import { Button } from "../ui/button";
import { Link } from 'react-router-dom';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';
import type { ServiceItem } from '../../hooks/useServicePageContent';
import { SmartLink, resolveServiceLink } from './SmartLink';
import { useModalDialog } from './useModalDialog';
import { CARD_WIDTHS, srcSetFor, withWidth } from './responsiveImage';

interface ServiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    service: ServiceItem;
    t: (key: string) => string;
}

const ServiceModal = ({ isOpen, onClose, service, t }: ServiceModalProps) => {
    const { getLocalizedPath } = useLocalizedPath();
    const { link, note } = resolveServiceLink(service);
    const dialogRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    useModalDialog(dialogRef, isOpen, onClose);
    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop with Blur Effect */}
                    <m.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 z-(--z-modal) bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        {/* Modal Container */}
                        <m.div
                            ref={dialogRef}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby={titleId}
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden relative flex flex-col md:flex-row max-h-[90dvh]"
                        >
                            {/* Close Button */}
                            <Button
                                variant="flat"
                                size="icon"
                                rounded="full"
                                onClick={onClose}
                                aria-label={t('buttons.close')}
                                className="absolute top-4 right-4 z-10 bg-white/80 backdrop-blur-md hover:bg-white transition-colors text-gray-800 shadow-sm"
                            >
                                <X size={20} aria-hidden="true" />
                            </Button>

                            {/* Left Side: Image & Blur Effect */}
                            <div className="md:w-2/5 relative h-48 md:h-auto overflow-hidden">
                                {service.image && (
                                    <img
                                        src={withWidth(service.image, 800)}
                                        srcSet={srcSetFor(service.image, CARD_WIDTHS)}
                                        sizes="(min-width: 768px) 360px, 100vw"
                                        alt=""
                                        width={800}
                                        height={600}
                                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                                    />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-black/10" />

                                {/* Blurred Background Overlay for Premium Feel */}
                                <div className="absolute inset-0 bg-[var(--primary)]/10 mix-blend-overlay" />
                            </div>

                            {/* Right Side: Content */}
                            <div className="md:w-3/5 p-8 md:p-10 flex flex-col overflow-y-auto">
                                <div className="mb-6">
                                    <h2 id={titleId} className="text-3xl font-bold text-gray-900 mb-2">{service.title}</h2>
                                    <div className="w-20 h-1.5 bg-[var(--primary)] rounded-full mb-6"></div>
                                    <p className="text-gray-800 text-lg leading-relaxed">
                                        {service.description}
                                    </p>
                                </div>

                                {service.features && service.features.length > 0 && (
                                    <div className="mb-8 bg-gray-50 rounded-xl p-6 border border-gray-100">
                                        <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                            <span aria-hidden="true" className="text-[var(--primary)]">★</span> {t('service_detail.what_we_offer')}
                                        </h3>
                                        <ul className="space-y-3">
                                            {service.features.map((feature, index) => (
                                                <li key={index} className="flex items-start gap-3 text-gray-800 text-base">
                                                    <CheckCircle2 aria-hidden="true" className="w-5 h-5 text-[var(--primary)] shrink-0 mt-0.5" />
                                                    {service.featureLinks?.[index]?.trim() ? (
                                                        <SmartLink
                                                            href={service.featureLinks[index]}
                                                            onClick={onClose}
                                                            className="text-[var(--primary)] font-medium underline underline-offset-2 hover:no-underline"
                                                        >
                                                            {feature}
                                                        </SmartLink>
                                                    ) : (
                                                        <span>{feature}</span>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {(note || link) && (
                                    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                                        {note && <p className="text-sm text-gray-500 italic">{note}</p>}
                                        {link && (
                                            <SmartLink
                                                href={link}
                                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--primary)] hover:underline"
                                            >
                                                {service.linkLabel || t('service_detail.program_link')}
                                                <ExternalLink size={14} aria-hidden="true" />
                                            </SmartLink>
                                        )}
                                    </div>
                                )}

                                <div className="mt-auto pt-6 border-t border-gray-100 flex flex-col sm:flex-row gap-4">
                                    <Button asChild variant="default" rounded="lg" className="flex-1 h-auto py-6 text-lg shadow-lg shadow-green-900/20 transition hover:-translate-y-0.5">
                                        <Link to={getLocalizedPath('/contact')} onClick={onClose}>
                                            {t('buttons.contact_us')} <ArrowRight aria-hidden="true" className="ml-2 w-5 h-5" />
                                        </Link>
                                    </Button>
                                    <Button
                                        variant="outline"
                                        rounded="lg"
                                        onClick={onClose}
                                        className="sm:w-auto h-auto py-6 text-gray-700 hover:text-gray-700 hover:bg-gray-50 border-gray-200"
                                    >
                                        {t('buttons.close')}
                                    </Button>
                                </div>
                            </div>
                        </m.div>
                    </m.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default ServiceModal;
