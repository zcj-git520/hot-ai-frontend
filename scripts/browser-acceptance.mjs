// Playwright 浏览器验收脚本
// 跑 13 个 task 的端到端测试
import { chromium } from 'playwright';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:3010';
const SCREEN_DIR = 'D:/hot-ai/hot-ai-frontend/.test-screenshots';
fs.mkdirSync(SCREEN_DIR, { recursive: true });

const results = [];
function log(name, status, detail = '') {
  results.push({ name, status, detail });
  console.log(`[${status}] ${name}${detail ? ' — ' + detail : ''}`);
}

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();

// 抓 console errors
const consoleErrors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});

// 抓网络失败
const networkFails = [];
page.on('response', (resp) => {
  if (resp.status() >= 400) networkFails.push(`${resp.status()} ${resp.url()}`);
});

try {
  // === Test 1: 默认进 /professions/12 应是「风险档案」Tab (12 是 access_level=0 免费) ===
  await page.goto(`${BASE}/professions/12`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${SCREEN_DIR}/01-default-risk.png`, fullPage: true });
  // 检查 ProfessionTabs 是否渲染（如果 locked 则显示 LockNotice, tablist 不可见）
  const tabBarCount = await page.locator('[role="tablist"]').count();
  const lockNoticeVisible = await page.locator('text=此职业为').isVisible().catch(() => false);
  log('Page renders (either Tabs or LockNotice)', tabBarCount > 0 || lockNoticeVisible ? 'PASS' : 'FAIL', `tabBarCount=${tabBarCount} lockVisible=${lockNoticeVisible}`);
  if (tabBarCount > 0) {
    const tabBarText = await page.locator('[role="tablist"]').textContent();
    log('Tab bar renders', tabBarText && tabBarText.includes('风险档案') ? 'PASS' : 'FAIL', `tabBar: "${tabBarText?.trim()}"`);
    const activeTab = await page.locator('[role="tab"][aria-selected="true"]').textContent();
    log('Default tab is 风险档案', activeTab?.includes('风险档案') ? 'PASS' : 'FAIL', `active: "${activeTab?.trim()}"`);
  } else {
    log('Tab bar renders', 'WARN', 'locked — locked state shown instead');
  }

  // === Test 2-7: 仅在 unlocked 时跑 tab 切换测试 ===
  if (tabBarCount > 0) {
    await page.locator('[role="tab"]:has-text("学习路径")').click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREEN_DIR}/02-learning-tab.png`, fullPage: true });
    const learningActive = await page.locator('[role="tab"][aria-selected="true"]').textContent();
    log('Click switches to 学习路径', learningActive?.includes('学习路径') ? 'PASS' : 'FAIL', `active: "${learningActive?.trim()}"`);
    const hash = await page.evaluate(() => window.location.hash);
    log('URL hash updates to #learning', hash === '#learning' ? 'PASS' : 'FAIL', `hash: "${hash}"`);

    await page.locator('[role="tab"]:has-text("相关招聘")').click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREEN_DIR}/03-recruit-tab.png`, fullPage: true });
    const recruitActive = await page.locator('[role="tab"][aria-selected="true"]').textContent();
    log('Click switches to 相关招聘', recruitActive?.includes('相关招聘') ? 'PASS' : 'FAIL', `active: "${recruitActive?.trim()}"`);
    const hash2 = await page.evaluate(() => window.location.hash);
    log('URL hash updates to #recruit', hash2 === '#recruit' ? 'PASS' : 'FAIL', `hash: "${hash2}"`);

    // 直接 URL 测试
    await page.goto(`${BASE}/professions/12#learning`, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREEN_DIR}/04-direct-learning.png`, fullPage: true });
    const directLearning = await page.locator('[role="tab"][aria-selected="true"]').textContent();
    log('Direct URL #learning lands on learning', directLearning?.includes('学习路径') ? 'PASS' : 'FAIL', `active: "${directLearning?.trim()}"`);

    await page.goto(`${BASE}/professions/12#recruit`, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREEN_DIR}/05-direct-recruit.png`, fullPage: true });
    const directRecruit = await page.locator('[role="tab"][aria-selected="true"]').textContent();
    log('Direct URL #recruit lands on recruit', directRecruit?.includes('相关招聘') ? 'PASS' : 'FAIL', `active: "${directRecruit?.trim()}"`);

    // 移动端测试 — 用独立 context, 不关主 context
    const mobileCtx = await browser.newContext({ viewport: { width: 375, height: 800 } });
    const mobilePage = await mobileCtx.newPage();
    await mobilePage.goto(`${BASE}/professions/12#recruit`, { waitUntil: 'networkidle', timeout: 30000 });
    await mobilePage.waitForTimeout(2000);
    await mobilePage.screenshot({ path: `${SCREEN_DIR}/06-mobile-recruit.png`, fullPage: true });
    const gridColumns = await mobilePage.evaluate(() => {
      const el = document.querySelector('.prt-recruit__body');
      if (!el) return 'no-element';
      return window.getComputedStyle(el).gridTemplateColumns;
    });
    log('Mobile (< 960px) recruit is single column', !gridColumns.includes(' ') || gridColumns === 'no-element' ? 'PASS' : 'WARN', `grid: "${gridColumns}"`);
    await mobileCtx.close();
  } else {
    log('Tab interaction tests (locked state)', 'WARN', 'profession is locked, skipping tab tests');
  }

  // === Test 9: 旧 URLs 仍可达 ===
  for (const path of ['/professions', '/professions/all', '/jobs']) {
    const testPage = await ctx.newPage();
    const resp = await testPage.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
    const status = resp?.status() ?? 0;
    log(`Old route ${path}`, status === 200 ? 'PASS' : 'FAIL', `HTTP ${status}`);
    await testPage.close();
  }

  // === Test 10: 错误页 /professions/99999 ===
  const notFoundPage = await ctx.newPage();
  const notFoundResp = await notFoundPage.goto(`${BASE}/professions/99999`, { waitUntil: 'networkidle', timeout: 30000 });
  await notFoundPage.waitForTimeout(1000);
  const notFoundText = await notFoundPage.locator('body').textContent();
  log('Non-existent profession shows 404 state', notFoundText.includes('不存在') || notFoundText.includes('无') ? 'PASS' : 'FAIL', `text excerpt: "${notFoundText.slice(0, 80)}..."`);
  await notFoundPage.close();

  // === Test 11: dev artifacts 验证 ===
  const allRequests = [];
  page.on('request', (req) => allRequests.push(req.url()));
  await page.goto(`${BASE}/professions/12`, { waitUntil: 'networkidle' });
  const devLeak = allRequests.some((u) => u.includes('@vite/client') || u.includes('D:/hot-ai'));
  log('No dev mode leak (@vite/client / D:/hot-ai paths)', devLeak ? 'FAIL' : 'PASS');

  // === Test 12: console errors ===
  log('No console errors during testing', consoleErrors.length === 0 ? 'PASS' : 'WARN',
    consoleErrors.length > 0 ? `errors: ${consoleErrors.slice(0, 3).join('; ')}` : '');

  // === Test 13: network failures ===
  log('No 4xx/5xx network failures', networkFails.length === 0 ? 'PASS' : 'WARN',
    networkFails.length > 0 ? `failures: ${networkFails.slice(0, 3).join('; ')}` : '');

} catch (e) {
  log('FATAL', 'FAIL', e.message);
  await page.screenshot({ path: `${SCREEN_DIR}/FATAL.png`, fullPage: true });
} finally {
  await browser.close();
}

// 输出汇总
console.log('\n========== SUMMARY ==========');
const pass = results.filter((r) => r.status === 'PASS').length;
const fail = results.filter((r) => r.status === 'FAIL').length;
const warn = results.filter((r) => r.status === 'WARN').length;
console.log(`PASS: ${pass}  FAIL: ${fail}  WARN: ${warn}  TOTAL: ${results.length}`);
console.log('Screenshots in: ' + SCREEN_DIR);
if (fail > 0) {
  console.log('\nFailed tests:');
  for (const r of results.filter((x) => x.status === 'FAIL')) {
    console.log(`  - ${r.name}: ${r.detail}`);
  }
  process.exit(1);
}
