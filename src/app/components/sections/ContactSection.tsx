import React, { useId, useRef, useState } from 'react';
import { Mail, MapPin, Linkedin, Instagram, Facebook, ArrowRight, Phone } from 'lucide-react';
import { XLogo } from '../ui/XLogo';
import { Button } from "../ui/button";
import { cn } from '../ui/utils';
import Reveal from '../animations/Reveal';
import { notify } from '../ui/notify';
import { useTranslation } from 'react-i18next';
import { getContactPage, getSettings } from '../../../sanity/client';
import { useSanityData } from '../../../sanity/useSanityContent';

const FALLBACK_IMAGE = "/images/photos/photo-1509391366360-2e959784a276-1280.webp";

export type ContactPageData = {
    tag?: string;
    title?: string;
    subtitle?: string;
    quote?: string;
    youAreLabel?: string;
    typeVilla?: string;
    typeEntreprise?: string;
    typeRegie?: string;
    typeProprio?: string;
    typeOther?: string;
    nameLabel?: string;
    emailLabel?: string;
    phoneLabel?: string;
    messageLabel?: string;
    messagePlaceholder?: string;
    submitButton?: string;
    sendingButton?: string;
    imageUrl?: string;
};

const ContactSection = ({ compact = false, pageData }: { compact?: boolean; pageData?: ContactPageData }) => {
    const { t, i18n } = useTranslation('common');
    const language = i18n.language.split('-')[0];
    const [currentType, setCurrentType] = useState('Villa');
    const contactPage = useSanityData<ContactPageData | null>(`contactPage:${language}`, () => getContactPage(language));
    const settings = useSanityData<any>('settings', () => getSettings());
    const sanityData: ContactPageData = contactPage ?? pageData ?? {};
    const contactImage = sanityData.imageUrl || FALLBACK_IMAGE;
    const email = settings?.contactInfo?.email || 'info@swissecogestes.ch';
    const phone = settings?.contactInfo?.phone || '078 628 77 38';
    const address = settings?.contactInfo?.address || 'Route de Chavannes 207, 1007 Lausanne';
    const linkedinUrl = settings?.socialMedia?.linkedin || 'https://www.linkedin.com/company/swissecogestes/';
    const instagramUrl = settings?.socialMedia?.instagram || 'https://www.instagram.com/swissecogestes/';
    const facebookUrl = settings?.socialMedia?.facebook || 'https://www.facebook.com/swissecogestes';
    const twitterUrl = settings?.socialMedia?.twitter || 'https://twitter.com/swissecogestes';
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phone: '',
        message: ''
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    // Nombre de champs à corriger, annoncé par les lecteurs d'écran après un envoi refusé
    const [errorSummary, setErrorSummary] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);
    const formId = useId();
    const fieldId = (name: string) => `${formId}-${name}`;
    const errorId = (name: string) => `${formId}-${name}-erreur`;
    const fieldA11y = (name: string) => ({
        id: fieldId(name),
        'aria-invalid': errors[name] ? true : undefined,
        'aria-describedby': errors[name] ? errorId(name) : undefined,
    });

    // Moment où le formulaire est affiché : sert à repérer les robots qui l'envoient instantanément
    const [startedAt] = useState(() => Date.now());
    const [honeypot, setHoneypot] = useState('');

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        const name = formData.fullName.trim();
        const mail = formData.email.trim();
        const message = formData.message.trim();

        if (!name) {
            newErrors.fullName = t('contact_section.errors.name_required');
        } else if (name.length < 2 || name.length > 100) {
            newErrors.fullName = t('contact_section.errors.name_invalid');
        }

        if (!mail) {
            newErrors.email = t('contact_section.errors.email_required');
        } else if (!/^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/.test(mail)) {
            newErrors.email = t('contact_section.errors.email_invalid');
        }

        if (formData.phone) {
            const sanitizedPhone = formData.phone.replace(/\s/g, '');
            if (!/^\+?[0-9]\d{6,14}$/.test(sanitizedPhone)) {
                newErrors.phone = t('contact_section.errors.phone_invalid');
            }
        }

        if (!message) {
            newErrors.message = t('contact_section.errors.message_required');
        } else if (message.length < 10) {
            newErrors.message = t('contact_section.errors.message_short');
        } else if (message.length > 2000) {
            newErrors.message = t('contact_section.errors.message_long');
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length;
    };

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value;

        // Automatically replace "00" with "+" at the beginning
        if (value.startsWith('00')) {
            value = '+' + value.slice(2);
        }

        // Only allow numbers and the "+" character
        if (/^[\d+]*$/.test(value)) {
            setFormData(prev => ({ ...prev, phone: value }));
            if (errors.phone) setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.phone;
                return newErrors;
            });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const errorCount = validateForm();
        // Vidé puis rempli : le même nombre est annoncé à nouveau à chaque tentative
        setErrorSummary('');
        if (errorCount === 0) {
            setIsSubmitting(true);
            try {
                const response = await fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ...formData,
                        requestType: currentType,
                        language,
                        website: honeypot,
                        startedAt,
                    }),
                });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                notify('success', t('contact_section.success'));
                setFormData({
                    fullName: '',
                    email: '',
                    phone: '',
                    message: ''
                });
                setErrors({});
            } catch {
                notify('error', t('contact_section.send_error', { email }));
            } finally {
                setIsSubmitting(false);
            }
        } else {
            // Le focus va au premier champ en erreur, une fois les messages affichés
            requestAnimationFrame(() => {
                setErrorSummary(t('contact_section.errors.summary', { count: errorCount }));
                formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
            });
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        // Clear error when user start typing
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const clientRequestTypes = [
        { label: sanityData.typeVilla || t('contact_section.types.villa'), value: 'Villa' },
        { label: sanityData.typeEntreprise || t('contact_section.types.entreprise'), value: 'Entreprise' },
        { label: sanityData.typeRegie || t('contact_section.types.regie'), value: 'Gérance/Régie' },
        { label: sanityData.typeProprio || t('contact_section.types.proprio'), value: 'Propriétaire' },
        { label: sanityData.typeOther || t('contact_section.types.other'), value: 'Autre' },
    ];

    return (
        <section id="contact" className={`${compact ? 'py-8 md:pb-20 md:pt-4' : 'py-10 md:py-16'} bg-white relative overflow-hidden`}>
                {/* Yellow Line SVG Path */}
                <svg className="absolute w-full h-full" viewBox="0 0 1440 800" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
                    <path 
                        d="M-50 400 C 100 300, 300 100, 600 300 C 800 433, 750 600, 900 600 C 1050 600, 1000 450, 1100 400 C 1200 350, 1350 400, 1500 450" 
                        stroke="#FBBF24" 
                        strokeWidth="12" 
                        strokeLinecap="round" 
                        strokeOpacity="0.8"
                        vectorEffect="non-scaling-stroke"
                    />
                    {/* Secondary lighter line for depth effect (optional, keeps it flat but interesting) */}
                    <path 
                        d="M-50 415 C 100 315, 300 115, 600 315 C 800 448, 750 615, 900 615 C 1050 615, 1000 465, 1100 415 C 1200 365, 1350 415, 1500 465" 
                        stroke="#FDE68A" 
                        strokeWidth="4" 
                        strokeLinecap="round" 
                        strokeOpacity="0.4"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
                <Reveal>
                    <div className="bg-[#F4F7F5] rounded-[2.5rem] overflow-hidden flex flex-col lg:flex-row min-h-[640px] shadow-sm ring-1 ring-gray-100 mb-8">

                        {/* Form Side */}
                        <div className="w-full lg:w-1/2 p-8 sm:p-16 flex flex-col justify-center">
                            <div className="max-w-lg mx-auto w-full">
                                <span className="inline-block text-[#1b5e39] font-bold tracking-wider text-sm uppercase mb-4 bg-[#e8f5e9] px-4 py-1.5 rounded-full">
                                    {sanityData.tag || t('contact_section.tag')}
                                </span>
                                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#0f1f1a] mb-6 tracking-tight font-sans">
                                    {sanityData.title || t('contact_section.title')}
                                </h2>
                                <p className="text-gray-800 mb-10 text-lg leading-relaxed">
                                    {sanityData.subtitle || t('contact_section.subtitle')}
                                </p>

                                <form ref={formRef} onSubmit={handleSubmit} className="space-y-8" noValidate>
                                    {/* Champ piège invisible : seuls les robots le remplissent */}
                                    <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                                        <label>
                                            Website
                                            <input
                                                type="text"
                                                name="website"
                                                tabIndex={-1}
                                                autoComplete="off"
                                                value={honeypot}
                                                onChange={(e) => setHoneypot(e.target.value)}
                                            />
                                        </label>
                                    </div>
                                    <div className="space-y-4">
                                        <p id={fieldId('type')} className="text-sm font-bold text-[#0f1f1a] uppercase tracking-wide">{sanityData.youAreLabel || t('contact_section.you_are')}</p>
                                        <div role="group" aria-labelledby={fieldId('type')} className="flex flex-wrap gap-3">
                                            {clientRequestTypes.map((type) => (
                                                <Button
                                                    key={type.value}
                                                    type="button"
                                                    variant={currentType === type.value ? 'default' : 'outline'}
                                                    size="sm"
                                                    rounded="lg"
                                                    aria-pressed={currentType === type.value}
                                                    onClick={() => setCurrentType(type.value)}
                                                    className={cn(
                                                        "min-h-11 px-6 py-2.5 text-sm transition duration-300",
                                                        currentType === type.value
                                                            ? 'bg-[#1b5e39] text-white shadow-lg shadow-[#1b5e39]/20 transform scale-105'
                                                            : 'bg-white text-gray-800 hover:bg-gray-50 border-gray-200'
                                                    )}
                                                >
                                                    {type.label}
                                                </Button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex justify-between items-center">
                                            <label htmlFor={fieldId('fullName')} className="text-sm font-bold text-[#0f1f1a] uppercase tracking-wide">{sanityData.nameLabel || t('contact_section.name')}</label>
                                            {errors.fullName && <span id={errorId('fullName')} className="text-sm text-red-700 font-medium">{errors.fullName}</span>}
                                        </div>
                                        <input
                                            type="text"
                                            name="fullName"
                                            autoComplete="name"
                                            aria-required="true"
                                            {...fieldA11y('fullName')}
                                            value={formData.fullName}
                                            onChange={handleChange}
                                            className={`w-full bg-white border border-gray-500 rounded-none px-5 py-4 text-[#0f1f1a] placeholder:text-gray-500 focus:ring-2 focus:ring-[#1b5e39]/20 transition shadow-md ${errors.fullName ? 'ring-1 ring-red-500' : ''}`}
                                            placeholder={t('contact_section.placeholder_name')}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <label htmlFor={fieldId('email')} className="text-sm font-bold text-[#0f1f1a] uppercase tracking-wide">{sanityData.emailLabel || t('contact_section.email')}</label>
                                                {errors.email && <span id={errorId('email')} className="text-sm text-red-700 font-medium">{errors.email}</span>}
                                            </div>
                                            <input
                                                type="email"
                                                name="email"
                                                autoComplete="email"
                                                aria-required="true"
                                                {...fieldA11y('email')}
                                                value={formData.email}
                                                onChange={handleChange}
                                                className={`w-full bg-white border border-gray-500 rounded-none px-5 py-4 text-[#0f1f1a] placeholder:text-gray-500 focus:ring-2 focus:ring-[#1b5e39]/20 transition shadow-md ${errors.email ? 'ring-1 ring-red-500' : ''}`}
                                                placeholder={t('contact_section.placeholder_email')}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <label htmlFor={fieldId('phone')} className="text-sm font-bold text-[#0f1f1a] uppercase tracking-wide">{sanityData.phoneLabel || t('contact_section.phone')}</label>
                                                {errors.phone && <span id={errorId('phone')} className="text-sm text-red-700 font-medium">{errors.phone}</span>}
                                            </div>
                                            <div className="relative">
                                                <div aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-800">
                                                    <Phone size={16} />
                                                </div>
                                                <input
                                                    type="tel"
                                                    name="phone"
                                                    autoComplete="tel"
                                                    {...fieldA11y('phone')}
                                                    value={formData.phone}
                                                    onChange={handlePhoneChange}
                                                    className={`w-full bg-white border border-gray-500 rounded-none pl-12 pr-5 py-4 text-[#0f1f1a] placeholder:text-gray-500 focus:ring-2 focus:ring-[#1b5e39]/20 transition shadow-md ${errors.phone ? 'ring-1 ring-red-500' : ''}`}
                                                    placeholder={t('contact_section.placeholder_phone')}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex justify-between items-center">
                                            <label htmlFor={fieldId('message')} className="text-sm font-bold text-[#0f1f1a] uppercase tracking-wide">{sanityData.messageLabel || t('contact_section.message')}</label>
                                            {errors.message && <span id={errorId('message')} className="text-sm text-red-700 font-medium">{errors.message}</span>}
                                        </div>
                                        <textarea
                                            rows={4}
                                            name="message"
                                            aria-required="true"
                                            {...fieldA11y('message')}
                                            value={formData.message}
                                            onChange={handleChange}
                                            className={`w-full bg-white border border-gray-500 rounded-none px-5 py-4 text-[#0f1f1a] placeholder:text-gray-500 focus:ring-2 focus:ring-[#1b5e39]/20 transition shadow-md resize-none ${errors.message ? 'ring-1 ring-red-500' : ''}`}
                                            placeholder={sanityData.messagePlaceholder || t('contact_section.placeholder_message')}
                                        ></textarea>
                                    </div>

                                    <div>
                                        <div role="status" aria-live="polite">
                                            {errorSummary && Object.keys(errors).length > 0 && (
                                                <p className="mb-4 text-sm font-medium text-red-700">{errorSummary}</p>
                                            )}
                                        </div>
                                        <Button
                                            type="submit"
                                            variant="dark"
                                            size="lg"
                                            rounded="lg"
                                            disabled={isSubmitting}
                                            className="w-full h-14 bg-[#1b5e39] hover:bg-[#144a2d] text-white text-lg font-bold shadow-xl shadow-[#1b5e39]/20 transition hover:-translate-y-1 group disabled:opacity-70 disabled:hover:translate-y-0"
                                        >
                                            <span>{isSubmitting ? (sanityData.sendingButton || t('contact_section.sending')) : (sanityData.submitButton || t('contact_section.submit'))}</span>
                                            {!isSubmitting && <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />}
                                        </Button>
                                    </div>
                                </form>
                            </div>
                        </div>

                        {/* Image Side */}
                        <div className="hidden lg:block lg:w-1/2 relative lg:min-h-full overflow-hidden">
                            <img
                                src={contactImage}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                width={1200}
                                height={800}
                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-[#1b5e39]/80 mix-blend-multiply opacity-60"></div>
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0f1f1a] via-transparent to-transparent"></div>

                            <div className="absolute bottom-0 left-0 right-0 p-12 text-white">
                                <div className="mb-6 w-12 h-1 bg-[#4ade80]"></div>
                                <blockquote className="text-2xl md:text-3xl font-medium leading-normal mb-8 tracking-tight font-sans">
                                    {sanityData.quote || t('contact_section.quote')}
                                </blockquote>
                                <div className="flex items-center gap-3 opacity-90">
                                    <span className="font-bold tracking-widest uppercase text-sm">{t('common.swissecogestes')}</span>
                                </div>
                            </div>
                        </div>

                    </div>

                    {/* INFO ROW - Updated: No Container, Simple & Clean */}
                    <div className="flex flex-col md:flex-row md:flex-wrap justify-center items-center gap-x-10 gap-y-6 text-gray-800">
                        <a href={`mailto:${email}`} className="flex items-center gap-4 min-h-11 group transition-colors">
                            <div className="shrink-0 w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-[#1b5e39] group-hover:bg-[#e8f5e9] transition-colors">
                                <Mail size={18} />
                            </div>
                            <span className="text-lg font-medium border-b-2 border-transparent group-hover:border-[#1b5e39] group-hover:text-[#1b5e39] transition-colors pb-0.5 whitespace-nowrap">
                                {email}
                            </span>
                        </a>

                        <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-center gap-4 min-h-11 group transition-colors">
                            <div className="shrink-0 w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-[#1b5e39] group-hover:bg-[#e8f5e9] transition-colors">
                                <Phone size={18} />
                            </div>
                            <span className="text-lg font-medium border-b-2 border-transparent group-hover:border-[#1b5e39] group-hover:text-[#1b5e39] transition-colors pb-0.5 whitespace-nowrap">
                                {phone}
                            </span>
                        </a>

                        <div className="flex items-center gap-4 cursor-default">
                            <div className="shrink-0 w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-[#1b5e39]">
                                <MapPin size={18} />
                            </div>
                            <span className="text-lg font-medium md:whitespace-nowrap">{address}</span>
                        </div>

                        <div className="flex gap-4">
                            <a href={linkedinUrl} aria-label="LinkedIn" target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-full bg-[#0077b5]/10 flex items-center justify-center text-[#0077b5] hover:-translate-y-1.5 transition-transform duration-300 ease-spring">
                                <Linkedin size={18} aria-hidden="true" />
                            </a>
                            <a href={instagramUrl} aria-label="Instagram" target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-full bg-[#E4405F]/10 flex items-center justify-center text-[#E4405F] hover:-translate-y-1.5 transition-transform duration-300 ease-spring">
                                <Instagram size={18} aria-hidden="true" />
                            </a>
                            <a href={facebookUrl} aria-label="Facebook" target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-full bg-[#1877F2]/10 flex items-center justify-center text-[#1877F2] hover:-translate-y-1.5 transition-transform duration-300 ease-spring">
                                <Facebook size={18} aria-hidden="true" />
                            </a>
                            <a href={twitterUrl} aria-label="X" target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-full bg-gray-900/10 flex items-center justify-center text-gray-900 hover:-translate-y-1.5 transition-transform duration-300 ease-spring">
                                <XLogo size={16} />
                            </a>
                        </div>
                    </div>

                </Reveal>
            </div>
        </section>
    );
};
export default ContactSection;
