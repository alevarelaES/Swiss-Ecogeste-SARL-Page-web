/**
 * Variantes de largeur pour les images des CDN qui redimensionnent à la volée
 * (Sanity et Unsplash, paramètre `w`). Les autres adresses sont laissées telles quelles.
 */
const RESIZING_HOSTS = ['cdn.sanity.io', 'images.unsplash.com'];

function parseResizable(src: string): URL | null {
    try {
        const url = new URL(src);
        return RESIZING_HOSTS.includes(url.hostname) ? url : null;
    } catch {
        return null;
    }
}

export function withWidth(src: string, width: number): string {
    const url = parseResizable(src);
    if (!url) return src;
    url.searchParams.set('w', String(width));
    if (!url.searchParams.has('auto')) url.searchParams.set('auto', 'format');
    return url.toString();
}

/** `srcset` prêt à l'emploi, ou `undefined` si l'image ne peut pas être redimensionnée. */
export function srcSetFor(src: string, widths: readonly number[]): string | undefined {
    if (!src || !parseResizable(src)) return undefined;
    return widths.map((w) => `${withWidth(src, w)} ${w}w`).join(', ');
}

/** Largeurs usuelles : photo pleine largeur et vignette de carte. */
export const FULL_WIDTHS = [640, 960, 1280, 1920] as const;
export const CARD_WIDTHS = [400, 600, 800] as const;
