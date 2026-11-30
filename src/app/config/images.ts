/**
 * ========================================
 * FICHIER DE CONFIGURATION DES IMAGES
 * ========================================
 * 
 * Ce fichier centralise toutes les URLs d'images utilisées dans le site.
 * Pour changer une image, modifiez simplement l'URL correspondante ici.
 * 
 * IMPORTANT: 
 * - Pour les images locales, placez-les dans le dossier `public/images/`
 *   et utilisez le chemin `/images/nom_fichier.webp`
 * - Les photos sont dans `public/images/photos/`, en WebP déclinées par largeur
 *   (`<nom>-480.webp`, `-800`, `-1280`, `-1920`) : référencez la plus grande, les
 *   variantes sont choisies automatiquement (voir ui/responsiveImage.ts).
 * - Aucune image externe hors Sanity : la CSP (vercel.json) les bloquerait.
 */

// ========================================
// IMAGES DES CARTES SERVICES
// ========================================
export const SERVICE_IMAGES = {
    // Visite Conseil - Image de villa moderne
    visiteConseil: "/images/photos/photo-1560518883-ce09059eeffa-1280.webp",

    // Calcul IDC - Image de calculatrice/audit
    calculIdc: "/images/photos/photo-1554224155-8d04cb21cd6c-1280.webp",

    // Chauffage Renouvelable - Image d'intérieur avec radiateur (fichier local)
    chauffage: "/images/chauffage_card.webp",

    // Eco-Logement - Image d'immeuble moderne
    ecoLogement: "/images/photos/photo-1486406146926-c627a92ad1ab-1920.webp",
};

// ========================================
// IMAGES POUR LA PAGE "NOS SERVICES" (détaillée)
// ========================================
export const SERVICES_PAGE_IMAGES = {
    // Particuliers / Villas - Belle villa résidentielle
    villa: "/images/photos/photo-1600585154340-be6161a56a0c-1920.webp",
    
    // Régies & Immeubles - Immeubles résidentiels
    gerance: "/images/photos/photo-1486406146926-c627a92ad1ab-1920.webp",
    
    // Entreprises - Bureaux modernes / environnement professionnel
    entreprise: "/images/photos/photo-1497366216548-37526070297c-1920.webp",
    
    // Communes - Vue aérienne de ville / urbanisme
    communes: "/images/photos/photo-1480714378408-67cf0d13bc1b-1280.webp",
};

// ========================================
// IMAGES DE FOND DES SECTIONS
// ========================================
export const BACKGROUND_IMAGES = {
    // Section "À Propos" : l'image de fond est dans About.tsx (classes CSS par largeur)

    // Image principale de la section À Propos (bureau/équipe)
    aboutMain: "/images/photos/photo-1497366811353-6870744d04b2-1280.webp",

    // Section Services - Image de bureau/architecture
    services: "/images/photos/photo-1497366216548-37526070297c-1920.webp",
};

// ========================================
// IMAGES D'ÉQUIPE
// ========================================
export const TEAM_IMAGES = {
    // Les images de l'équipe peuvent être ajoutées ici
    // membre1: "/images/team/membre1.jpg",
};

// ========================================
// LOGOS ET ASSETS DE MARQUE
// ========================================
export const BRAND_IMAGES = {
    // WebP pour l'affichage ; le PNG sert d'icône d'onglet (index.html)
    logo: "/Logo/Logo_EcoGeste_Sans_Fond.webp",
    // Variantes du logo pour srcset : 112 px suffit jusqu'à 56 px affichés en double densité
    logoSrcSet: "/Logo/Logo_EcoGeste_Sans_Fond-112.webp 112w, /Logo/Logo_EcoGeste_Sans_Fond.webp 240w",
    // Ajouter d'autres logos partenaires ici
};

// ========================================
// IMAGES GÉNÉRIQUES / PLACEHOLDERS
// ========================================
export const PLACEHOLDER_IMAGES = {
    office: "/images/photos/photo-1497366216548-37526070297c-1920.webp",
};

