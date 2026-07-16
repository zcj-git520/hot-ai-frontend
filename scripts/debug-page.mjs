// Debug script — capture all console + network + DOM state
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

const consoleLogs = [];
page.on('console', (msg) => consoleLogs.push(`[${msg.type()}] ${msg.text()}`));
page.on('pageerror', (err) => consoleLogs.push(`[PAGEERROR] ${err.message}`));
page.on('requestfailed', (req) => consoleLogs.push(`[REQFAIL] ${req.url()} - ${req.failure()?.errorText}`));

const responses = [];
page.on('response', (resp) => {
  if (resp.status() >= 400) responses.push(`${resp.status()} ${resp.url()}`);
});

await page.goto('http://127.0.0.1:3005/professions/1', { waitUntil: 'networkidle', timeout: 15000 }).catch((e) => consoleLogs.push(`[GOTO FAIL] ${e.message}`));
await page.waitForTimeout(2000);

console.log('=== CONSOLE / ERRORS ===');
for (const l of consoleLogs) console.log(l);
console.log('=== 4xx/5xx RESPONSES ===');
for (const r of responses) console.log(r);
console.log('=== DOM ===');
const html = await page.content();
console.log('page length:', html.length);
console.log('body innerHTML (first 500):', (await page.locator('body').innerHTML().catch(() => 'NO BODY')).slice(0, 500));
console.log('=== ROUTE ===');
console.log('window.location.href:', await page.evaluate(() => window.location.href));
console.log('window.location.hash:', await page.evaluate(() => window.location.hash));
console.log('__NUXT__:', await page.evaluate(() => JSON.stringify(Object.keys(window.__NUXT__ || {}))));

await page.screenshot({ path: 'D:/hot-ai/hot-ai-frontend/.test-screenshots/debug.png', fullPage: true });
await browser.close();
