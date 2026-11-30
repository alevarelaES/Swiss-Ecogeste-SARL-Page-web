import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Linkedin, Instagram, Facebook, Mail, MapPin, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocalizedPath } from '../../hooks/useLocalizedPath'
import { BRAND_IMAGES } from '../../config/images'
import { XLogo } from '../ui/XLogo'
import { getSettings } from '../../../sanity/client'
import { useSanityData } from '../../../sanity/useSanityContent'
import type { Settings } from '../../../sanity/types'
import { usePartners } from '../../hooks/usePartners'
import { COOKIE_SETTINGS_EVENT } from '../ui/CookieBanner'

const Footer = () => {
  const { t, i18n } = useTranslation('common')
  const { getLocalizedPath } = useLocalizedPath()
  const settings = useSanityData<Settings | null>('settings', () => getSettings())
  // Mêmes partenaires que le carrousel de l'accueil (gérés dans Sanity)
  const partners = usePartners()

  const currentLang = useMemo(() => {
    const lang = i18n.language.split('-')[0]
    if (lang === 'en' || lang === 'de') return lang
    return 'fr'
  }, [i18n.language])


  const footerSlogan = settings?.footerInfo?.slogan?.[currentLang] || t('footer.slogan')
  const footerCopyright = settings?.footerInfo?.copyright?.[currentLang] || t('footer.rights')
  const footerEmail = settings?.contactInfo?.email || 'info@swissecogestes.ch'
  const footerPhone = settings?.contactInfo?.phone || '078 628 77 38'
  const footerAddress = settings?.contactInfo?.address || 'Route de Chavannes 207, 1007 Lausanne'
  const legacyLinkedin = settings?.socialLinks?.find((x) => x.platform?.toLowerCase().includes('linkedin'))?.url
  const legacyInstagram = settings?.socialLinks?.find((x) => x.platform?.toLowerCase().includes('instagram'))?.url
  const linkedinUrl = settings?.socialMedia?.linkedin || legacyLinkedin || 'https://www.linkedin.com/company/swissecogestes/'
  const instagramUrl = settings?.socialMedia?.instagram || legacyInstagram || 'https://www.instagram.com/swissecogestes/'
  const facebookUrl = settings?.socialMedia?.facebook || 'https://www.facebook.com/swissecogestes'
  const twitterUrl = settings?.socialMedia?.twitter || 'https://twitter.com/swissecogestes'

  return (
    <footer className="bg-gray-50 text-gray-900 pt-10 sm:pt-12 md:pt-16 pb-6 sm:pb-8 font-sans overflow-hidden border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-8 md:mb-12 border-b border-gray-200 pb-8 md:pb-12">
          <div className="md:col-span-4 max-w-sm">
            <Link to={getLocalizedPath('/')} className="flex items-center gap-2 min-h-11 mb-4 group">
              <img
                src={BRAND_IMAGES.logo}
                srcSet={BRAND_IMAGES.logoSrcSet}
                sizes="32px"
                alt=""
                width={240}
                height={240}
                loading="lazy"
                className="h-8 w-auto group-hover:scale-105 transition-transform"
              />
              <span className="text-lg font-black tracking-tighter">{t('common.swissecogestes')}</span>
            </Link>
            <p className="text-gray-700 text-base leading-relaxed mb-6">{footerSlogan}</p>

            <div className="space-y-3">
              <a
                href={`mailto:${footerEmail}`}
                className="flex items-center gap-3 min-h-11 text-base md:text-sm text-gray-700 hover:text-[var(--primary)] transition-colors"
              >
                <Mail size={16} strokeWidth={2.5} aria-hidden="true" className="text-gray-800" />
                {footerEmail}
              </a>

              {footerPhone ? (
                <a
                  href={`tel:${footerPhone.replace(/\s/g, '')}`}
                  className="flex items-center gap-3 min-h-11 text-base md:text-sm text-gray-700 hover:text-[var(--primary)] transition-colors"
                >
                  <Phone size={16} strokeWidth={2.5} aria-hidden="true" className="text-gray-800" />
                  {footerPhone}
                </a>
              ) : null}

              <div className="flex items-start gap-3 text-base md:text-sm text-gray-700">
                <MapPin size={16} strokeWidth={2.5} aria-hidden="true" className="text-gray-800 mt-1 shrink-0" />
                <span>{footerAddress}</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8 text-left">
            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-gray-900 mb-4 leading-normal">{t('footer.services')}</h2>
              <ul className="md:space-y-2 text-base md:text-sm font-bold text-gray-800">
                <li><Link to={getLocalizedPath('/services/villa')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('nav.villa')}</Link></li>
                <li><Link to={getLocalizedPath('/services/gerance')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('nav.gerance')}</Link></li>
                <li><Link to={getLocalizedPath('/services/entreprise')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('nav.entreprise')}</Link></li>
                <li><Link to={getLocalizedPath('/services/communes')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('nav.communes')}</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-gray-900 mb-4 leading-normal">{t('footer.company')}</h2>
              <ul className="md:space-y-2 text-base md:text-sm font-bold text-gray-800">
                <li><Link to={getLocalizedPath('/a-propos')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('nav.about')}</Link></li>
                <li><Link to={getLocalizedPath('/actualites')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('footer.blog')}</Link></li>
                <li><Link to={getLocalizedPath('/contact')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('nav.contact')}</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-black uppercase tracking-widest text-gray-900 mb-4 leading-normal">{t('footer.partners')}</h2>
              <ul className="md:space-y-2 text-base md:text-sm font-bold text-gray-800">
                {partners.filter((partner) => partner.url).map((partner) => (
                  <li key={partner.name}>
                    <a href={partner.url} target="_blank" rel="noopener noreferrer" title={partner.title || partner.name} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">
                      {partner.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-sm font-bold text-gray-800 order-2 md:order-1 text-center md:text-left">
            {footerCopyright.trim().startsWith('©') ? footerCopyright : `© ${new Date().getFullYear()} ${t('common.swissecogestes')} - ${footerCopyright}`}
          </p>

          <div className="flex flex-wrap justify-center gap-x-6 text-sm font-bold text-gray-800 order-3 md:order-2">
            <Link to={getLocalizedPath('/mentions-legales')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('footer.mentions')}</Link>
            <Link to={getLocalizedPath('/confidentialite')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('footer.privacy')}</Link>
            <Link to={getLocalizedPath('/cookies')} className="flex md:inline-flex items-center min-h-11 md:min-h-0 hover:text-[var(--primary)] transition-colors">{t('footer.cookies')}</Link>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT))}
              className="flex md:inline-flex items-center min-h-11 md:min-h-0 font-bold hover:text-[var(--primary)] transition-colors"
            >
              {t('a11y.cookie_settings')}
            </button>
          </div>

          <div className="flex items-center gap-1 order-1 md:order-3">
            <a href={linkedinUrl} aria-label="LinkedIn" target="_blank" rel="noopener noreferrer" className="text-[#0077b5] transition-transform hover:-translate-y-1 hover:scale-110 inline-flex items-center justify-center w-11 h-11">
              <Linkedin size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            </a>
            <a href={instagramUrl} aria-label="Instagram" target="_blank" rel="noopener noreferrer" className="text-[#E4405F] transition-transform hover:-translate-y-1 hover:scale-110 inline-flex items-center justify-center w-11 h-11">
              <Instagram size={18} aria-hidden="true" />
            </a>
            <a href={facebookUrl} aria-label="Facebook" target="_blank" rel="noopener noreferrer" className="text-[#1877F2] transition-transform hover:-translate-y-1 hover:scale-110 inline-flex items-center justify-center w-11 h-11">
              <Facebook size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            </a>
            <a href={twitterUrl} aria-label="X" target="_blank" rel="noopener noreferrer" className="text-gray-900 transition-transform hover:-translate-y-1 hover:scale-110 inline-flex items-center justify-center w-11 h-11">
              <XLogo />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
