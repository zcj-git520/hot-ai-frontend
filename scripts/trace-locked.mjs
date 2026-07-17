// Trace the actual API call and profession data the page receives
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const apiCalls = [];
page.on('response', async (resp) => {
  if (resp.url().includes('/api/') && resp.url().includes('professions/')) {
    try {
      const body = await resp.text();
      apiCalls.push({ url: resp.url(), status: resp.status(), body: body.slice(0, 500) });
    } catch (e) {}
  }
});

await page.goto('http://127.0.0.1:3005/professions/1', { waitUntil: 'networkidle', timeout: 15000 });
await page.waitForTimeout(2000);

console.log('=== API CALLS ===');
for (const c of apiCalls) {
  console.log(`${c.status} ${c.url}`);
  console.log(`  body: ${c.body}`);
}

console.log('\n=== PAGE STATE ===');
const isLockedShown = await page.locator('text=此职业为').isVisible().catch(() => false);
const tablist = await page.locator('[role="tablist"]').count();
console.log(`LockNotice visible: ${isLockedShown}`);
console.log(`Tablist count: ${tablist}`);

// Try to read the profession data from window
const profData = await page.evaluate(() => {
  // Try to find Vue app state — Nuxt exposes some via __NUXT_DATA__
  return {
    nuxtData: window.__NUXT_DATA__ || 'none',
    // Also try to find the data in the rendered HTML
    bodyText: document.body.innerText.substring(0, 500),
  };
});
console.log('Page body text (first 500):', profData.bodyText);

await browser.close();
