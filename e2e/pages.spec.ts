import { expect, test } from '@playwright/test';

const MAIN_PAGES = [
    '/fr',
    '/en',
    '/de',
    '/fr/services/villa',
    '/fr/services/entreprise',
    '/fr/services/gerance',
    '/fr/services/communes',
    '/fr/a-propos',
    '/fr/contact',
    '/fr/actualites',
    '/fr/actualites/reduire-facture-electricite',
    '/fr/mentions-legales',
    '/fr/confidentialite',
    '/fr/cookies',
];

for (const path of MAIN_PAGES) {
    test(`${path} répond 200 avec un seul h1`, async ({ page }) => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    });
}

test('une URL inconnue renvoie une vraie 404', async ({ page }) => {
    const response = await page.goto('/fr/page-qui-n-existe-pas');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Page introuvable' })).toBeVisible();
    await expect(page.getByRole('link', { name: /accueil/i }).first()).toBeVisible();
});

test.describe('changement de langue', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('passe de /fr à /en puis /de sur la même page', async ({ page }) => {
        await page.goto('/fr/a-propos');
        await expect(page.locator('html')).toHaveAttribute('lang', 'fr');

        await page.getByRole('button', { name: 'Choisir la langue, FR' }).click();
        await page.getByRole('button', { name: 'English' }).click();
        await expect(page).toHaveURL(/\/en\/a-propos$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
        await expect(page.getByRole('link', { name: 'Home', exact: true }).first()).toBeVisible();

        await page.getByRole('button', { name: 'Choose language, EN' }).click();
        await page.getByRole('button', { name: 'Deutsch' }).click();
        await expect(page).toHaveURL(/\/de\/a-propos$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    });
});

test.describe('menu mobile', () => {
    test.use({ viewport: { width: 375, height: 740 } });

    test("s'ouvre au clic et se ferme avec Échap", async ({ page }) => {
        await page.goto('/fr/a-propos');
        const homeLink = page.getByRole('link', { name: 'Accueil', exact: true });

        const open = page.getByRole('button', { name: 'Ouvrir le menu' });
        await expect(open).toHaveAttribute('aria-expanded', 'false');
        await open.click();

        await expect(page.getByRole('button', { name: 'Fermer le menu', expanded: true })).toBeVisible();
        await expect(homeLink).toBeVisible();

        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: 'Ouvrir le menu', expanded: false })).toBeVisible();
        await expect(homeLink).toBeHidden();
    });
});
