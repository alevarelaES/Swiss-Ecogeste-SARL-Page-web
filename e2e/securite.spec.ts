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
