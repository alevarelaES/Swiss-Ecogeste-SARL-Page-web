import { getPartners } from '../../sanity/client';
import { useSanityContent } from '../../sanity/useSanityContent';

export interface Partner {
    name: string;
    logoUrl: string;
    url?: string;
    /** Info-bulle du lien dans le pied de page. */
    title?: string;
}

/**
 * Partenaires affichés quand Sanity est injoignable (même ordre que dans le Studio).
 * Logos en WebP ; les PNG d'origine restent dans public/partners pour les scripts d'import vers Sanity.
 */
const DEFAULT_PARTNERS: Partner[] = [
    { name: 'Suisse Énergie', logoUrl: '/partners/Suisse_Energie.webp', url: 'https://www.suisseenergie.ch', title: 'Programme SuisseEnergie de la Confédération' },
    { name: 'SIG Éco21', logoUrl: '/partners/ECO21_SIG.webp', url: 'https://eco21.ch', title: 'Programme éco21 des Services Industriels de Genève' },
    { name: 'PEIK', logoUrl: '/partners/PEIK.webp', url: 'https://peik.ch/fr/page-daccueil/', title: 'Programme de conseil énergétique pour les PME' },
    { name: 'DIREN', logoUrl: '/partners/Logo_canton_de_Vaud.webp', url: 'https://www.vd.ch/djes/dge/dge-diren', title: "Direction de l'énergie du canton de Vaud" },
    { name: 'Chauffez Renouvelable', logoUrl: '/partners/Chauffez_RENOUVELABLE.webp', url: 'https://www.suisseenergie.ch/renover/conseil-incitatif-chauffezrenouvelable/', title: 'Programme Chauffez renouvelable de SuisseEnergie' },
    { name: 'OCEN', logoUrl: '/partners/Canton_Geneve_Logo.webp', url: 'https://www.ge.ch/organisation/office-cantonal-energie-ocen', title: "Office cantonal de l'énergie, Genève" },
    { name: 'SIL', logoUrl: '/partners/SIL.webp', url: 'https://www.lausanne.ch/vie-pratique/energies-et-eau/services-industriels', title: 'Services industriels de Lausanne' },
    { name: 'Equiwatt', logoUrl: '/partners/Equiwatt.webp', url: 'https://www.equiwatt-lausanne.ch', title: 'Programme Equiwatt de la Ville de Lausanne' },
];

/**
 * Partenaires ajoutés à la demande du client et pas encore créés dans Sanity :
 * affichés à la suite de ceux du Studio tant qu'aucun partenaire du même nom n'y existe.
 */
const ALWAYS_SHOWN = ['SIL', 'Equiwatt'];

const normalize = (name: string) =>
    name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const DEFAULTS_BY_NAME = new Map(DEFAULT_PARTNERS.map((p) => [normalize(p.name), p]));

type SanityPartner = { name: string; logo?: { asset?: { url: string } }; url?: string };

/** Liste unique des partenaires, partagée par le carrousel et le pied de page. */
export function usePartners(): Partner[] {
    return useSanityContent<Partner[], SanityPartner[]>(
        'partners',
        () => getPartners(),
        DEFAULT_PARTNERS,
        (data) => {
            if (!data?.length) return null;
            const partners: Partner[] = data.map((p) => {
                const local = DEFAULTS_BY_NAME.get(normalize(p.name));
                return {
                    name: p.name,
                    // Logos Sanity demandés à la taille affichée (64 px, double densité) et au format moderne
                    logoUrl: p.logo?.asset?.url ? `${p.logo.asset.url}?h=128&auto=format` : (local?.logoUrl ?? ''),
                    url: p.url || local?.url,
                    title: local?.title,
                };
            });
            const names = new Set(partners.map((p) => normalize(p.name)));
            for (const name of ALWAYS_SHOWN) {
                const local = DEFAULTS_BY_NAME.get(normalize(name));
                if (local && !names.has(normalize(name))) partners.push(local);
            }
            return partners;
        }
    );
}
