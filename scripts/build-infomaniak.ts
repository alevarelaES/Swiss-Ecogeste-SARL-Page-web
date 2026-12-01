/**
 * Prépare dist/ pour l'Hébergement Web Infomaniak (Apache + PHP), lancé à la fin de `npm run build`.
 *
 *   - écrit dist/.htaccess à partir de vercel.json (redirections, en-têtes) : vercel.json reste
 *     l'unique source, Vercel et Apache servent donc le site de la même façon ;
 *   - copie infomaniak/contact.php dans dist/api/, servi à l'adresse /api/contact
 *     (source hors de api/ : Vercel y prend chaque fichier pour une fonction et refuse le PHP).
 *
 * Seules les formes de chemins utilisées dans vercel.json sont prises en charge ; toute autre
 * forme fait échouer le build plutôt que de produire une règle fausse.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL } from '../src/app/seo/site';

type Redirect = { source: string; destination: string; permanent?: boolean; statusCode?: number };
type Header = { key: string; value: string };
type HeaderRule = { source: string; has?: { type: string; value: string }[]; headers: Header[] };
type VercelConfig = { cleanUrls?: boolean; trailingSlash?: boolean; redirects?: Redirect[]; headers?: HeaderRule[] };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')) as VercelConfig;
const productionHost = new URL(SITE_URL).host;

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Traduit un chemin Vercel (syntaxe path-to-regexp) en expression régulière, sans la barre initiale.
 * Renvoie aussi les noms des groupes capturés, dans l'ordre, pour réécrire la destination.
 */
function toRegex(source: string): { pattern: string; names: string[] } {
    const names: string[] = [];
    let pattern = '';
    const token = /\/:(\w+)\*|:(\w+)(\(([^()]*)\))?|\(([^()]*)\)|([^:(/]+|\/)/gy;
    let match: RegExpExecArray | null;
    let index = 0;
    while (index < source.length && (match = token.exec(source))) {
        index = token.lastIndex;
        const [, star, name, , group, unnamed, literal] = match;
        if (star) {
            // `/:path*` : zéro ou plusieurs segments, barre comprise.
            names.push(star);
            pattern += '(?:/(.*))?';
        } else if (name) {
            names.push(name);
            pattern += group !== undefined ? `(${group})` : '([^/]+)';
        } else if (unnamed !== undefined) {
            names.push(String(names.length));
            pattern += `(${unnamed})`;
        } else {
            pattern += escapeRegex(literal);
        }
    }
    if (index !== source.length) throw new Error(`Chemin vercel.json non pris en charge : ${source}`);
    return { pattern: `^${pattern.replace(/^\//, '')}$`, names };
}

function redirectRule({ source, destination, permanent, statusCode }: Redirect): string {
    const { pattern, names } = toRegex(source);
    const status = statusCode ?? (permanent ? 308 : 307);
    const target = destination.replace(/:(\w+)/g, (_, name: string) => {
        const position = names.indexOf(name);
        if (position < 0) throw new Error(`Paramètre :${name} inconnu dans ${source} → ${destination}`);
        return `$${position + 1}`;
    });
    return `RewriteRule ${pattern} https://%{HTTP_HOST}${target} [R=${status},L]`;
}

function quote(value: string): string {
    if (value.includes('"')) throw new Error(`Guillemet non pris en charge dans un en-tête : ${value}`);
    return `"${value}"`;
}

function headerBlock(rule: HeaderRule): string {
    const lines = rule.headers.map(({ key, value }) => `Header always set ${key} ${quote(value)}`);
    if (rule.source === '/(.*)') return lines.join('\n');
    const { pattern } = toRegex(rule.source);
    return [`<If "%{REQUEST_URI} =~ m#^/${pattern.slice(1)}#">`, ...lines.map((line) => `    ${line}`), '</If>'].join(
        '\n',
    );
}

if (config.cleanUrls !== true || config.trailingSlash !== false) {
    throw new Error('vercel.json : cleanUrls: true et trailingSlash: false sont attendus par cette traduction');
}

const headerRules = config.headers ?? [];
// Les règles liées à l'hôte (`has`) visent les adresses *.vercel.app. Ici, leurs en-têtes
// s'appliquent à tout hôte autre que la production (adresse de test Infomaniak).
const nonProductionHeaders = headerRules.filter((rule) => rule.has).flatMap((rule) => rule.headers);

const productionHostRegex = escapeRegex(productionHost);

const htaccess = `# Fichier généré par scripts/build-infomaniak.ts à partir de vercel.json : ne pas modifier à la main.

ErrorDocument 404 /404.html
# /fr doit servir fr.html alors qu'un dossier fr/ existe : pas de redirection automatique vers fr/.
DirectorySlash Off
AddDefaultCharset utf-8
AddCharset utf-8 .css .js .json .xml .txt
AddType text/javascript .js
AddType image/webp .webp
AddType image/avif .avif
AddType font/woff2 .woff2

RewriteEngine On
RewriteBase /

# www → domaine nu, en HTTPS directement
RewriteCond %{HTTP_HOST} ^www\\.${productionHostRegex}$ [NC]
RewriteRule ^(.*)$ https://${productionHost}/$1 [R=301,L]

# HTTPS obligatoire. Chez Infomaniak, TLS peut être terminé par un proxy qui transmet
# X-Forwarded-Proto : HTTPS vaut alors « off » alors que la requête est chiffrée.
RewriteCond %{HTTPS} !=on
RewriteCond %{HTTP:X-Forwarded-Proto} !=https
RewriteRule ^(.*)$ https://%{HTTP_HOST}/$1 [R=301,L]

# Fichiers cachés (manifeste Vite, .htaccess…) : introuvables, sauf .well-known
RewriteRule (^|/)\\.(?!well-known/) - [R=404,L]

# Formulaire de contact
RewriteRule ^api/contact$ api/contact.php [END]

# Redirections de vercel.json
${(config.redirects ?? []).map(redirectRule).join('\n')}

# Clean URLs, comme Vercel : barre finale retirée, extension .html retirée
RewriteRule ^(.+)/$ https://%{HTTP_HOST}/$1 [R=308,L]
RewriteCond %{THE_REQUEST} ^[A-Z]+\\s/([^?\\s]*?)(?:index)?\\.html[?\\s]
RewriteRule \\.html$ https://%{HTTP_HOST}/%1 [R=308,L]
RewriteCond %{REQUEST_FILENAME}.html -f
RewriteRule ^(.+)$ $1.html [END]
# Dossier sans page associée (ex. /assets) : 404, comme sur Vercel
RewriteCond %{REQUEST_FILENAME} -d
RewriteRule . - [R=404,L]

# En-têtes de vercel.json
${headerRules
    .filter((rule) => !rule.has)
    .map(headerBlock)
    .join('\n')}

# Pages et données non versionnées : toujours revalidées (les /assets/ ont leur propre règle)
<FilesMatch "\\.(html|xml|txt|json)$">
    Header always set Cache-Control "public, max-age=0, must-revalidate"
</FilesMatch>

# Adresse de test : pas d'indexation. La production (${productionHost}) reste indexable.
<If "%{HTTP_HOST} != '${productionHost}'">
${nonProductionHeaders.map(({ key, value }) => `    Header always set ${key} ${quote(value)}`).join('\n')}
</If>

<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript application/json application/xml text/xml text/plain image/svg+xml
</IfModule>
`;

fs.writeFileSync(path.join(dist, '.htaccess'), htaccess);
fs.mkdirSync(path.join(dist, 'api'), { recursive: true });
fs.copyFileSync(path.join(root, 'infomaniak', 'contact.php'), path.join(dist, 'api', 'contact.php'));
console.log(`✓ dist/.htaccess (${config.redirects?.length ?? 0} redirections) et dist/api/contact.php`);
