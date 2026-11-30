import { expect, test } from '@playwright/test';

const PAGES = [
    '/fr',
    '/fr/services/villa',
    '/fr/a-propos',
    '/fr/contact',
    '/fr/actualites',
    '/fr/actualites/reduire-facture-electricite',
    '/fr/page-inexistante',
];

for (const path of PAGES) {
    test(`aucune violation CSP sur ${path}`, async ({ page }) => {
        const violations: string[] = [];
        page.on('console', (msg) => {
            if (/Content Security Policy|Refused to/i.test(msg.text())) violations.push(msg.text());
        });
        await page.addInitScript(() => {
            document.addEventListener('securitypolicyviolation', (e) => {
                console.error(`Refused to load ${e.blockedURI} (${e.violatedDirective})`);
            });
        });
        const response = await page.goto(path, { waitUntil: 'networkidle' });
        expect(response?.headers()['content-security-policy']).toContain("default-src 'self'");
        await page.mouse.wheel(0, 20000);
        await page.waitForLoadState('networkidle');
        expect(violations).toEqual([]);
    });
}

test('chaque script en ligne de index.html est autorisé par son empreinte dans la CSP', async () => {
    const { readFile } = await import('node:fs/promises');
    const { createHash } = await import('node:crypto');
    const html = await readFile('dist/index.html', 'utf8');
    const config = JSON.parse(await readFile('vercel.json', 'utf8')) as {
        headers: { headers: { key: string; value: string }[] }[];
    };
    const csp = config.headers
        .flatMap((rule) => rule.headers)
        .find((header) => header.key === 'Content-Security-Policy')?.value;
    expect(csp).toBeDefined();

    // Scripts exécutables en ligne : ni `src`, ni bloc de données JSON
    const inline = [
        ...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*application\/(?:ld\+)?json)[^>]*>([\s\S]*?)<\/script>/g),
    ].map((match) => match[1]);
    expect(inline.length).toBeGreaterThan(0);
    for (const content of inline) {
        const hash = createHash('sha256').update(content, 'utf8').digest('base64');
        expect(csp, `empreinte du script en ligne manquante dans la CSP : sha256-${hash}`).toContain(
            `'sha256-${hash}'`,
        );
    }
});
