import { expect, test } from '@playwright/test';

const TRACKERS = /googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net/;

test('rien de non essentiel avant le choix, refuser aussi simple qu’accepter', async ({ page, context }) => {
    const trackerRequests: string[] = [];
    page.on('request', (request) => {
        if (TRACKERS.test(request.url())) trackerRequests.push(request.url());
    });

    await page.goto('/fr', { waitUntil: 'networkidle' });
    const accept = page.getByRole('button', { name: 'Accepter' });
    const decline = page.getByRole('button', { name: 'Refuser' });
    await expect(accept).toBeVisible();
    await expect(decline).toBeVisible();

    expect(trackerRequests).toEqual([]);
    expect(await context.cookies()).toEqual([]);

    await decline.click();
    await expect(accept).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('cookie-consent'))).toBe('declined');
    await page.reload({ waitUntil: 'networkidle' });
    expect(trackerRequests).toEqual([]);
    expect(await context.cookies()).toEqual([]);
});
