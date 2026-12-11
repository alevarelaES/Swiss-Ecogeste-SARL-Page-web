/**
 * Contrôle SEO du site pré-rendu, à lancer après `npm run build` :
 *
 *   npx tsx scripts/check-seo.ts [dossier]      (par défaut : dist)
 *
 * Lit uniquement les fichiers du dossier (aucun accès réseau). Les erreurs font échouer
 * le script (code 1) ; les avertissements (longueurs, doublons) sont seulement affichés.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NOINDEX_PAGES } from '../src/app/seo/site';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.resolve(root, process.argv[2] ?? 'dist');

const TITLE_RANGE = [50, 60] as const;
const DESCRIPTION_RANGE = [120, 160] as const;
const LANGUAGES = ['fr', 'en', 'de'] as const;

const errors: string[] = [];
const warnings: string[] = [];

type Alternate = { hreflang: string; href: string };
type Page = {
    file: string;
    title: string;
    description: string;
    canonical: string;
    lang: string;
    alternates: Alternate[];
    noindex: boolean;
};

const decode = (text: string) =>
    text
        .replace(/&quot;/g, '"')
        .replace(/&#x27;|&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&');

/** Attributs d'une balise, ex. `<link rel="canonical" href="…">` → { rel, href }. */
function attributes(tag: string): Record<string, string> {
    const attrs: Record<string, string> = {};
    for (const match of tag.matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)) {
        attrs[match[1].toLowerCase()] = decode(match[2]);
    }
    return attrs;
}

const tags = (html: string, name: string) =>
    [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map((m) => attributes(m[0]));

function htmlFiles(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return htmlFiles(full);
        return entry.name.endsWith('.html') ? [full] : [];
    });
}

/** Chemin d'URL servi par Vercel (cleanUrls) : dist/fr/contact.html → /fr/contact. */
const urlPathOf = (file: string) => `/${path.relative(dist, file).replace(/\\/g, '/').replace(/\.html$/, '')}`;

function checkPage(file: string): Page {
    const where = path.relative(dist, file);
    const html = fs.readFileSync(file, 'utf8');
    const head = html.slice(0, html.indexOf('</head>'));
    const body = html.slice(html.indexOf('</head>'));

    const title = decode(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? '');
    const metas = tags(head, 'meta');
    const links = tags(head, 'link');
    const meta = (key: string) => metas.find((m) => m.name === key || m.property === key)?.content ?? '';

    const description = meta('description');
    const canonical = links.find((l) => l.rel === 'canonical')?.href ?? '';
    const lang = html.match(/<html[^>]*\blang="([^"]*)"/i)?.[1] ?? '';
    const noindex = /noindex/i.test(meta('robots'));
    const alternates = links
        .filter((l) => l.rel === 'alternate' && l.hreflang)
        .map((l) => ({ hreflang: l.hreflang, href: l.href }));

    if (!title) errors.push(`${where} : <title> manquant`);
    if (!description) errors.push(`${where} : meta description manquante`);
    if (!lang) errors.push(`${where} : attribut <html lang> manquant`);

    const h1Count = (body.match(/<h1\b/gi) ?? []).length;
    if (h1Count !== 1) errors.push(`${where} : ${h1Count} balise(s) <h1> (une seule attendue)`);

    const levels = [...body.matchAll(/<h([1-6])\b/gi)].map((m) => Number(m[1]));
    const skip = levels.findIndex((level, i) => i > 0 && level > levels[i - 1] + 1);
    if (skip > 0) warnings.push(`${where} : saut de niveau de titre (h${levels[skip - 1]} → h${levels[skip]})`);

    for (const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
        try {
            JSON.parse(match[1]);
        } catch (error) {
            errors.push(`${where} : JSON-LD illisible (${(error as Error).message})`);
        }
    }

    if (noindex) return { file, title, description, canonical, lang, alternates, noindex };

    if (!canonical) errors.push(`${where} : lien canonique manquant`);
    else if (!/^https:\/\//.test(canonical)) errors.push(`${where} : canonique non absolue (${canonical})`);
    else if (new URL(canonical).pathname !== urlPathOf(file)) {
        errors.push(`${where} : la canonique ${canonical} ne pointe pas sur cette page`);
    }

    for (const l of LANGUAGES) {
        if (!alternates.some((a) => a.hreflang === l)) errors.push(`${where} : hreflang "${l}" manquant`);
    }
    if (!alternates.some((a) => a.hreflang === 'x-default')) errors.push(`${where} : hreflang "x-default" manquant`);
    if (alternates.find((a) => a.hreflang === lang)?.href !== canonical) {
        errors.push(`${where} : le hreflang "${lang}" doit être la canonique de la page`);
    }

    if (title && (title.length < TITLE_RANGE[0] || title.length > TITLE_RANGE[1])) {
        warnings.push(`${where} : titre de ${title.length} caractères « ${title} »`);
    }
    if (description && (description.length < DESCRIPTION_RANGE[0] || description.length > DESCRIPTION_RANGE[1])) {
        warnings.push(`${where} : description de ${description.length} caractères`);
    }
    for (const key of ['og:title', 'og:description', 'og:image', 'og:locale', 'twitter:card']) {
        if (!meta(key)) errors.push(`${where} : balise ${key} manquante`);
    }
    for (const img of tags(body, 'img')) {
        if (img.alt === undefined) errors.push(`${where} : image sans attribut alt (${img.src ?? '?'})`);
    }

    return { file, title, description, canonical, lang, alternates, noindex };
}

function checkReciprocity(pages: Page[]) {
    const byCanonical = new Map(pages.filter((p) => !p.noindex).map((p) => [p.canonical, p]));
    for (const page of byCanonical.values()) {
        const where = path.relative(dist, page.file);
        for (const alt of page.alternates) {
            const target = byCanonical.get(alt.href);
            if (!target) {
                errors.push(`${where} : hreflang "${alt.hreflang}" vers ${alt.href}, qui ne correspond à aucune page`);
            } else if (!target.alternates.some((a) => a.href === page.canonical)) {
                errors.push(`${where} : hreflang "${alt.hreflang}" non réciproque (${alt.href} ne renvoie pas ici)`);
            }
        }
    }
}

function checkDuplicates(pages: Page[]) {
    for (const key of ['title', 'description'] as const) {
        const seen = new Map<string, string>();
        for (const page of pages.filter((p) => !p.noindex && p[key])) {
            const where = path.relative(dist, page.file);
            const other = seen.get(page[key]);
            if (other) warnings.push(`${where} : même ${key === 'title' ? 'titre' : 'description'} que ${other}`);
            else seen.set(page[key], where);
        }
    }
}

function checkNotFoundPage() {
    const file = path.join(dist, '404.html');
    if (!fs.existsSync(file)) errors.push('404.html manquant');
    else if (!/<meta[^>]*name="robots"[^>]*noindex/i.test(fs.readFileSync(file, 'utf8'))) {
        errors.push('404.html : noindex manquant');
    }
}

function checkRobots() {
    const file = path.join(dist, 'robots.txt');
    if (!fs.existsSync(file)) return errors.push('robots.txt manquant');
    const robots = fs.readFileSync(file, 'utf8');
    if (/^\s*Disallow:\s*\/\s*$/im.test(robots)) errors.push('robots.txt : « Disallow: / » bloque tout le site');
    if (!/^\s*Sitemap:\s*https:\/\//im.test(robots)) errors.push('robots.txt : ligne Sitemap absente');
}

function checkSitemap(pages: Page[]) {
    const file = path.join(dist, 'sitemap.xml');
    if (!fs.existsSync(file)) return errors.push('sitemap.xml manquant');
    const xml = fs.readFileSync(file, 'utf8');
    const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
    if (entries.length === 0) errors.push('sitemap.xml : aucune URL');

    const canonicals = new Set(pages.filter((p) => !p.noindex && p.canonical).map((p) => p.canonical));
    const listed = new Set<string>();
    for (const entry of entries) {
        const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1] ?? '';
        listed.add(loc);
        const urlPath = loc ? new URL(loc).pathname : '';
        if (!loc || !fs.existsSync(path.join(dist, `${urlPath}.html`))) {
            errors.push(`sitemap.xml : ${loc || '<loc> vide'} ne correspond à aucun fichier de ${path.basename(dist)}/`);
        } else if (!canonicals.has(loc)) {
            errors.push(`sitemap.xml : ${loc} n'est pas une URL canonique`);
        }
        if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(entry)) errors.push(`sitemap.xml : lastmod manquant pour ${loc}`);
    }
    for (const canonical of canonicals) {
        if (!listed.has(canonical)) errors.push(`sitemap.xml : ${canonical} absente du sitemap`);
    }
}

function main() {
    if (!fs.existsSync(dist)) {
        console.error(`Dossier ${dist} introuvable : lancez d'abord npm run build.`);
        process.exit(1);
    }

    // index.html est le gabarit de l'application ; 404.html est contrôlée à part
    const files = htmlFiles(dist).filter((f) => !['index.html', '404.html'].includes(path.relative(dist, f)));
    const pages = files.map(checkPage);
    // Seules les pages légales sont volontairement exclues de Google ; elles doivent l'être
    const isLegal = (file: string) => NOINDEX_PAGES.some((p) => path.relative(dist, file).endsWith(`${p}.html`));
    for (const page of pages) {
        const where = path.relative(dist, page.file);
        if (page.noindex && !isLegal(page.file)) errors.push(`${where} : page en noindex`);
        if (!page.noindex && isLegal(page.file)) errors.push(`${where} : page légale sans noindex`);
    }

    checkReciprocity(pages);
    checkDuplicates(pages);
    checkNotFoundPage();
    checkRobots();
    checkSitemap(pages);

    for (const warning of warnings) console.warn(`  avertissement  ${warning}`);
    for (const error of errors) console.error(`  erreur         ${error}`);
    console.log(`\n${pages.length} pages contrôlées : ${errors.length} erreur(s), ${warnings.length} avertissement(s).`);
    if (errors.length > 0) process.exit(1);
}

main();
