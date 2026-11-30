/**
 * Variantes de largeur des images :
 * - CDN Sanity : redimensionnées à la volée (paramètre `w`) ;
 * - photos locales du contenu de repli, public/images/photos/<nom>-<largeur max>.webp, déclinées
 *   en 480, 800, 1280 (et 1920 si c'est la largeur max) px ;
 * - les autres adresses sont laissées telles quelles.
 */
const RESIZING_HOSTS = ['cdn.sanity.io'];
const LOCAL_PHOTO = /^\/images\/photos\/(.+)-(\d+)\.webp$/;
const LOCAL_PHOTO_WIDTHS = [480, 800, 1280, 1920] as const;

/** Variante locale la plus petite couvrant `width` (ou la plus grande disponible). */
function localPhoto(src: string, width: number): { url: string; width: number } | null {
    const match = LOCAL_PHOTO.exec(src);
    if (!match) return null;
    const available = LOCAL_PHOTO_WIDTHS.filter((w) => w <= Number(match[2]));
    const chosen = available.find((w) => w >= width) ?? available[available.length - 1];
    return { url: `/images/photos/${match[1]}-${chosen}.webp`, width: chosen };
}

function parseResizable(src: string): URL | null {
    try {
        const url = new URL(src);
        return RESIZING_HOSTS.includes(url.hostname) ? url : null;
    } catch {
        return null;
    }
}

export function withWidth(src: string, width: number): string {
    const local = localPhoto(src, width);
    if (local) return local.url;
    const url = parseResizable(src);
    if (!url) return src;
    url.searchParams.set('w', String(width));
    if (!url.searchParams.has('auto')) url.searchParams.set('auto', 'format');
    return url.toString();
}

/** `srcset` prêt à l'emploi, ou `undefined` si l'image ne peut pas être redimensionnée. */
export function srcSetFor(src: string, widths: readonly number[]): string | undefined {
    if (src && LOCAL_PHOTO.test(src)) {
        const variants = new Map(widths.map((w) => localPhoto(src, w)!).map((v) => [v.url, v.width]));
        return [...variants].map(([url, w]) => `${url} ${w}w`).join(', ');
    }
    if (!src || !parseResizable(src)) return undefined;
    return widths.map((w) => `${withWidth(src, w)} ${w}w`).join(', ');
}

/**
 * `srcset` d'un recadrage centré au rapport largeur/hauteur `ratio` (paramètres `h` et `fit=crop`).
 * Affiché en `object-cover`, il rend la même zone que l'image entière tant que l'écran est plus étroit que `ratio`.
 */
export function croppedSrcSetFor(src: string, widths: readonly number[], ratio: number): string | undefined {
    if (!src || !parseResizable(src)) return undefined;
    return widths
        .map((w) => {
            const url = new URL(withWidth(src, w));
            url.searchParams.set('h', String(Math.round(w / ratio)));
            url.searchParams.set('fit', 'crop');
            return `${url.toString()} ${w}w`;
        })
        .join(', ');
}

/** Largeurs usuelles : photo pleine largeur et vignette de carte. */
export const FULL_WIDTHS = [640, 960, 1280, 1920] as const;
export const CARD_WIDTHS = [400, 480, 600, 800] as const;
