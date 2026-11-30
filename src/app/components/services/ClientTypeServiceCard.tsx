import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../ui/button'
import ServiceModal from '../ui/ServiceModal'
import { useLocalizedPath } from '../../hooks/useLocalizedPath'
import type { ServiceItem } from '../../hooks/useServicePageContent'
import { SmartLink, resolveServiceLink } from '../ui/SmartLink'
import { ExternalLink } from 'lucide-react'
import { CARD_WIDTHS, srcSetFor, withWidth } from '../ui/responsiveImage'

export interface ClientTypeServiceCardProps {
  service: ServiceItem
  t: (key: string) => string
  /** Première carte, visible dès l'arrivée : image chargée en priorité. */
  priority?: boolean
}

const ClientTypeServiceCard = ({ service, t, priority = false }: ClientTypeServiceCardProps) => {
  const { getLocalizedPath } = useLocalizedPath()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { link, note } = resolveServiceLink(service)

  return (
    <>
      <div className="bg-white rounded-lg border border-gray-100 shadow-sm hover:shadow-xl transition-shadow overflow-hidden group h-full flex flex-col">
        {/* Raccourci souris : le bouton « En savoir plus » ouvre le même détail au clavier */}
        <div
          aria-hidden="true"
          className="h-40 sm:h-48 overflow-hidden relative cursor-pointer"
          onClick={() => setIsModalOpen(true)}
        >
          {service.image && (
            <img
              src={withWidth(service.image, 800)}
              srcSet={srcSetFor(service.image, CARD_WIDTHS)}
              sizes="(min-width: 1280px) 390px, (min-width: 1024px) calc((100vw - 7rem) / 3), (min-width: 768px) calc((100vw - 5rem) / 2), calc(100vw - 3rem)"
              alt=""
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : undefined}
              decoding="async"
              width={800}
              height={600}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/50 to-transparent" />
        </div>

        <div className="p-5 sm:p-8 flex-grow flex flex-col">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">{service.title}</h2>
          <div className="text-gray-800 leading-relaxed line-clamp-3 mb-4">{service.description}</div>

          <div className="mt-auto flex gap-2">
            <Button
              onClick={() => setIsModalOpen(true)}
              className="flex-1 bg-[var(--primary)] hover:bg-[#1a4d3e] text-white shadow-md transition hover:-translate-y-0.5 text-sm px-2 h-auto min-h-11 py-2 whitespace-normal text-center"
            >
              {t('buttons.learn_more') || 'En savoir plus'}
            </Button>

            <Button
              asChild
              variant="outline"
              className="flex-1 border-[var(--primary)] text-[var(--primary)] hover:bg-gray-50 transition text-sm px-2 h-auto min-h-11 py-2 whitespace-normal text-center"
            >
              <Link to={getLocalizedPath('/contact')}>{t('buttons.contact_us') || 'Contact'}</Link>
            </Button>
          </div>

          {(note || link) && (
            <div className="mt-4 pt-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              {note && <p className="text-sm text-gray-500 italic">{note}</p>}
              {link && (
                <SmartLink
                  href={link}
                  className="inline-flex items-center gap-1 min-h-11 text-sm font-semibold text-[var(--primary)] hover:underline"
                >
                  {service.linkLabel || t('service_detail.program_link')}
                  <ExternalLink size={12} aria-hidden="true" />
                </SmartLink>
              )}
            </div>
          )}
        </div>
      </div>

      <ServiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        service={service}
        t={t}
      />
    </>
  )
}

export default ClientTypeServiceCard
