import { expect, test } from '@playwright/test';

const PAGES = [
    '/fr',
    '/fr/services/villa',
    '/fr/a-propos',
    '/fr/contact',
    '/fr/actualites',
    '/fr/actualites/reduire-facture-electricite',
    '/de',
    '/de/services/gerance',
    '/en/services/villa',
];
const WIDTHS = [320, 360, 375, 390, 412, 430, 768, 1023, 1024, 1280, 1440];

type Overflow = { scrollWidth: number; viewport: number; offenders: string[] };

for (const path of PAGES) {
    test.describe(`débordement horizontal ${path}`, () => {
        for (const width of WIDTHS) {
            test(`${width}px`, async ({ page }) => {
                await page.setViewportSize({ width, height: 800 });
                await page.goto(path, { waitUntil: 'networkidle' });
                // Fait défiler toute la page pour déclencher les animations à l'apparition.
                await page.evaluate(async () => {
                    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
                        window.scrollTo(0, y);
                        await new Promise(requestAnimationFrame);
                    }
                    window.scrollTo(0, 0);
                });
                await page.waitForLoadState('networkidle');

                const result = await page.evaluate((): Overflow => {
                    const viewport = document.documentElement.clientWidth;
                    const describe = (el: Element) => {
                        const id = el.id ? `#${el.id}` : '';
                        const label =
                            el.getAttribute('aria-label') ||
                            el.textContent?.trim().replace(/\s+/g, ' ').slice(0, 50) ||
                            '';
                        const { left, right } = el.getBoundingClientRect();
                        return `<${el.tagName.toLowerCase()}${id}> « ${label} » (de ${Math.round(left)} à ${Math.round(right)} px)`;
                    };
                    // Un élément qui sort de l'écran n'est fautif que si aucun ancêtre ne le rogne
                    // et si son parent, lui, tient dans la largeur : on remonte ainsi à la source.
                    const clipped = (el: Element) => {
                        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
                            const { overflowX } = getComputedStyle(p);
                            if (overflowX !== 'visible') return true;
                        }
                        return false;
                    };
                    const overflows = (el: Element) => {
                        const r = el.getBoundingClientRect();
                        return r.width > 0 && (r.right > viewport + 1 || r.left < -1);
                    };
                    const offenders = [...document.body.querySelectorAll('*')]
                        .filter((el) => overflows(el) && !clipped(el))
                        .filter((el) => !el.parentElement || !overflows(el.parentElement))
                        .map(describe);
                    return { scrollWidth: document.documentElement.scrollWidth, viewport, offenders };
                });

                expect(
                    result.scrollWidth,
                    `La page fait ${result.scrollWidth} px de large pour ${result.viewport} px visibles. Éléments fautifs :\n${result.offenders.join('\n')}`,
                ).toBeLessThanOrEqual(result.viewport);
            });
        }
    });
}
