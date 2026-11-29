// Petit serveur statique pour les tests : sert dist/ comme Vercel
// (cleanUrls, 404.html, en-têtes de vercel.json), sans dépendance.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

type HeaderRule = { source: string; headers: { key: string; value: string }[] };

const root = resolve('dist');
const port = Number(process.env.PORT || 4173);
const config = JSON.parse(await readFile('vercel.json', 'utf8')) as { headers: HeaderRule[] };

// Les sources de vercel.json utilisées ici sont de simples groupes regex, ex. /assets/(.*)
const rules = config.headers.map((rule) => ({ pattern: new RegExp(`^${rule.source}$`), headers: rule.headers }));

const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
};

async function isFile(path: string): Promise<boolean> {
    try {
        return (await stat(path)).isFile();
    } catch {
        return false;
    }
}

async function resolveFile(pathname: string): Promise<string | null> {
    const base = normalize(join(root, decodeURIComponent(pathname)));
    if (!base.startsWith(root)) return null;
    const candidates = pathname.endsWith('/')
        ? [join(base, 'index.html')]
        : [base, `${base}.html`, join(base, 'index.html')];
    for (const candidate of candidates) {
        if (await isFile(candidate)) return candidate;
    }
    return null;
}

createServer(async (req, res) => {
    const { pathname } = new URL(req.url || '/', 'http://localhost');
    for (const rule of rules) {
        if (rule.pattern.test(pathname)) for (const { key, value } of rule.headers) res.setHeader(key, value);
    }
    if (pathname === '/') {
        res.writeHead(307, { Location: '/fr' }).end();
        return;
    }
    const file = await resolveFile(pathname);
    const status = file ? 200 : 404;
    const path = file ?? join(root, '404.html');
    res.writeHead(status, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' });
    res.end(await readFile(path));
}).listen(port, () => console.log(`dist/ servi sur http://localhost:${port}`));
