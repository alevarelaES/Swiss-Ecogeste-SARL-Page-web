import i18n, { type BackendModule, type ResourceKey } from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Une traduction par fichier JS séparé, chargé à la demande pour la seule langue affichée.
// Les mêmes fichiers servent au pré-rendu (scripts/prerender.ts).
const translations = import.meta.glob<ResourceKey>('../public/locales/*/common.json', { import: 'default' });

const localesBackend: BackendModule = {
    type: 'backend',
    init() {},
    read(language, namespace, callback) {
        const load = translations[`../public/locales/${language}/${namespace}.json`];
        if (!load) return callback(new Error(`Traduction absente : ${language}/${namespace}`), false);
        load().then((data) => callback(null, data), (error: Error) => callback(error, false));
    },
};

i18n
    .use(localesBackend)
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        supportedLngs: ['fr', 'en', 'de'],
        fallbackLng: 'fr',
        load: 'languageOnly', // Transform fr-FR to fr
        debug: import.meta.env.DEV,
        // Un seul fichier de traductions (common.json) : sans `ns`, i18next demande aussi translation.json
        ns: ['common'],
        defaultNS: 'common', // Default namespace to use

        interpolation: {
            escapeValue: false, // not needed for react as it escapes by default
        },

        detection: {
            // La langue de l'URL d'abord : seule sa traduction est chargée avant l'hydratation
            order: ['path', 'querystring', 'localStorage', 'navigator'],
            caches: ['localStorage'],
            lookupQuerystring: 'lng', // Explicitly define the query param
        }
    });

export default i18n;
