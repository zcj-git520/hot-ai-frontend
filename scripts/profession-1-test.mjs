// Test profession 1 (which was locked before the LockNotice fix) to confirm the fix
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

await page.goto('http://127.0.0.1:3010/professions/1', { waitUntil: 'networkidle', timeout: 15000 });
await page.waitForTimeout(2000);

const tabBar = await page.locator('[role="tablist"]').count();
const lockNotice = await page.locator('text=此职业为').isVisible().catch(() => false);
const activeTab = await page.locator('[role="tab"][aria-selected="true"]').textContent().catch(() => 'none');

console.log('Profession 1 (was locked before fix):');
console.log(`  Tab bar count: ${tabBar}`);
console.log(`  LockNotice visible: ${lockNotice}`);
console.log(`  Active tab: "${activeTab?.trim()}"`);

await page.screenshot({ path: 'D:/hot-ai/hot-ai-frontend/.test-screenshots/profession-1-after-fix.png', fullPage: true });
await browser.close();
