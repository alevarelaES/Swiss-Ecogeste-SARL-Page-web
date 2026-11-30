import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { SITE_URL } from './site';
import { serviceJsonLd } from './structuredData';

interface ServiceJsonLdProps {
    content: {
        sectionLabel: string;
        title: string;
        description: string;
        services: { title: string }[];
    };
}

/** Balisage `Service` d'une page « Nos solutions », tiré du contenu affiché par la page. */
const ServiceJsonLd = ({ content }: ServiceJsonLdProps) => {
    const { pathname } = useLocation();
    const data = serviceJsonLd({
        name: content.title,
        description: content.description,
        url: `${SITE_URL}${pathname}`,
        audience: content.sectionLabel,
        offers: content.services.map((service) => service.title).filter(Boolean),
    });
    return (
        <Helmet>
            <script type="application/ld+json">{JSON.stringify(data)}</script>
        </Helmet>
    );
};

export default ServiceJsonLd;
