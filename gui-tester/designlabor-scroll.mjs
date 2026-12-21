// Regression #250. Die Bühne darf nie über den Beginn des Portfolios hinausragen.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = new URL('../designlabor/chatgpt/prototypes/eduksx/index.html', import.meta.url);
const browser = await chromium.launch();
try {
    for (const [width, height] of [[390, 680], [768, 1024], [1366, 768], [1638, 1266]]) {
        const page = await browser.newPage({ viewport: { width, height }, colorScheme: width > 1000 ? 'dark' : 'light' });
        await page.goto(url.href);
        await page.waitForSelector('#connect');
        const samples = await page.evaluate(async () => {
            await document.fonts.ready;
            document.documentElement.style.scrollBehavior = 'auto';
            const rect = selector => document.querySelector(selector).getBoundingClientRect();
            const top = rect('#module').top + scrollY;
            const results = [];
            for (const offset of [1.5, 1, 0.75, 0.25, 0, -0.25, 0.25, 1]) {
                scrollTo(0, top - offset * innerHeight);
                await new Promise(resolve => requestAnimationFrame(resolve));
                results.push(rect('.stage').bottom - rect('#module').top);
            }
            return results;
        });
        assert.ok(samples.every(delta => delta <= 1), width + 'px: Überstand ' + samples.join(', '));
        await page.locator('#catalog button').first().click({ timeout: 5000 });
        assert.ok(await page.locator('dialog[open]').isVisible());
        await page.close();
    }
} finally {
    await browser.close();
}
