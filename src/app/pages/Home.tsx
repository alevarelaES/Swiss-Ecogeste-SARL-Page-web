import React from 'react';
import { useLocation } from 'react-router-dom';
import { SEO } from '../components';
import { About, Partners, ContactSection, StatsSection, ArticlesSection, ClientTypeSection, ProcessSection } from '../components/sections';
import Hero, { useHeroSlides } from '../components/sections/Hero';
import { useSearchHighlight } from '../hooks/useSearchHighlight';
import { useTranslation } from 'react-i18next';
import { splitLanguage } from '../seo/site';
import { organizationJsonLd, websiteJsonLd } from '../seo/structuredData';

const Home = () => {
    useSearchHighlight();
    const { hash, pathname } = useLocation();
    const { lang } = splitLanguage(pathname);
    const { t } = useTranslation('common');
    const heroSlides = useHeroSlides();

    React.useEffect(() => {
        if (hash) {
            const element = document.querySelector(hash);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }, [hash]);

    return (
        <>
            <SEO
                title={t('home_seo.title')}
                description={t('home_seo.description')}
                ogImage={heroSlides[0]?.img}
                jsonLd={[organizationJsonLd(t('home_seo.description')), websiteJsonLd(lang)]}
            />
            <div className="bg-white">
                <Hero slides={heroSlides} />
                <About />
                <StatsSection />
                <ProcessSection />
                <ClientTypeSection />
                <Partners />
                <ArticlesSection />

                <ContactSection compact />
            </div>
        </>
    );
};

export default Home;

