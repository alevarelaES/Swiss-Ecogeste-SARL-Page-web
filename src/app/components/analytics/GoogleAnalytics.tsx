import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined

type GtagConfig = {
  page_path?: string
}

type Gtag = (command: 'js' | 'config', targetOrDate: string | Date, config?: GtagConfig) => void

declare global {
  interface Window {
    gtag?: Gtag
    dataLayer: unknown[]
  }
}

export const GoogleAnalytics = () => {
  const location = useLocation()

  const initGA = () => {
    if (!GA_MEASUREMENT_ID || document.getElementById('google-analytics')) return

    const script = document.createElement('script')
    script.id = 'google-analytics'
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
    document.head.appendChild(script)

    window.dataLayer = window.dataLayer || []
    function gtag(...args: unknown[]) {
      window.dataLayer.push(args)
    }
    window.gtag = gtag as Gtag
    window.gtag('js', new Date())
    window.gtag('config', GA_MEASUREMENT_ID)
  }

  // Refus après acceptation : Google Analytics est coupé et ses cookies supprimés, sans recharger la page
  const disableGA = () => {
    if (!GA_MEASUREMENT_ID) return
    ;(window as unknown as Record<string, unknown>)[`ga-disable-${GA_MEASUREMENT_ID}`] = true
    const domains = ['', `; domain=.${window.location.hostname}`]
    document.cookie
      .split(';')
      .map((cookie) => cookie.split('=')[0].trim())
      .filter((name) => name.startsWith('_ga'))
      .forEach((name) => domains.forEach((domain) => {
        document.cookie = `${name}=; Max-Age=0; path=/${domain}`
      }))
  }

  const checkConsentAndInit = () => {
    const consent = localStorage.getItem('cookie-consent')
    if (consent === 'accepted') {
      ;(window as unknown as Record<string, unknown>)[`ga-disable-${GA_MEASUREMENT_ID}`] = false
      initGA()
    } else {
      disableGA()
    }
  }

  useEffect(() => {
    checkConsentAndInit()

    const handleConsentUpdate = () => checkConsentAndInit()
    window.addEventListener('cookie-consent-updated', handleConsentUpdate)

    return () => {
      window.removeEventListener('cookie-consent-updated', handleConsentUpdate)
    }
  }, [])

  useEffect(() => {
    if (!GA_MEASUREMENT_ID) return

    const consent = localStorage.getItem('cookie-consent')
    if (consent === 'accepted' && window.gtag) {
      window.gtag('config', GA_MEASUREMENT_ID, {
        page_path: location.pathname + location.search,
      })
    }
  }, [location])

  return null
}
