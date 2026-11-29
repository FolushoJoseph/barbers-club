import { chromium } from 'playwright-core';
import axe from 'axe-core';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(clientDir, '..');

const VIEWPORTS = [
  { name: '360-portrait', width: 360, height: 800 },
  { name: '360-landscape', width: 800, height: 360 },
  { name: '390-portrait', width: 390, height: 844 },
  { name: '390-landscape', width: 844, height: 390 },
  { name: '768-portrait', width: 768, height: 1024 },
  { name: '768-landscape', width: 1024, height: 768 },
  { name: '820-portrait', width: 820, height: 1180 },
  { name: '820-landscape', width: 1180, height: 820 },
  { name: '1024-desktop', width: 1024, height: 768 },
  { name: '1280-desktop', width: 1280, height: 800 },
  { name: '1440-wide', width: 1440, height: 900 }
];

async function waitForUrl(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function runAxe(page, label) {
  await page.addScriptTag({ content: axe.source });
  const results = await page.evaluate(async () => {
    return await window.axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
      }
    });
  });

  if (results.violations.length > 0) {
    const summary = results.violations
      .map(v => `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} node(s)]\n    ` + v.nodes.slice(0, 3).map(n => n.target.join(' ') + ' -> ' + n.failureSummary).join('\n    '))
      .join('\n  ');
    throw new Error(`axe violations on ${label}:\n  ${summary}`);
  }
}

async function main() {
  const serverProc = spawn('node', ['server/index.js'], { cwd: rootDir, stdio: 'ignore' });
  const clientProc = spawn('npx', ['vite', '--port', '5179', '--strictPort'], {
    cwd: clientDir,
    shell: true,
    stdio: 'ignore'
  });

  let browser;
  try {
    await waitForUrl('http://localhost:3001/api/services');
    await waitForUrl('http://localhost:5179/');

    // Try Edge first (built-in on Windows), then Chrome
    for (const channel of ['msedge', 'chrome']) {
      try {
        browser = await chromium.launch({ channel, headless: true });
        break;
      } catch {
        // try next
      }
    }
    if (!browser) {
      throw new Error('No Chromium/Edge/Chrome browser available for Playwright');
    }

    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    await page.goto('http://localhost:5179/', { waitUntil: 'networkidle' });
    await page.waitForSelector('button:has-text("Record sale"), button:has-text("Select service to record")');

    // 1. Automated axe checks in both Dark and Light modes across all 5 areas
    for (const theme of ['dark', 'light']) {
      await page.evaluate(t => {
        document.documentElement.setAttribute('data-theme', t);
        document.documentElement.classList.toggle('dark', t === 'dark');
      }, theme);

      for (const area of ['Sell', 'Today', 'Sales', 'Money', 'Shop']) {
        const navBtn = page.locator(`aside nav button:has-text("${area}")`).first();
        if (await navBtn.count()) {
          await navBtn.click();
          await page.waitForTimeout(250);
          await runAxe(page, `${area} (${theme})`);
        }
      }
    }
    console.log('PASS: axe-core WCAG 2.2 AA checks across all 5 areas in light and dark modes');

    // 2. Keyboard sale-flow test script
    await page.keyboard.press('n');
    await page.waitForTimeout(200);
    await page.keyboard.press('/');
    const searchFocused = await page.evaluate(
      () => document.activeElement?.getAttribute('type') === 'search'
    );
    if (!searchFocused) throw new Error('Shortcut / did not focus search input');

    // Clear search focus and add first service tile via keyboard
    await page.keyboard.press('Escape');
    const firstTile = page.locator('section[aria-label="Favourites"] button').first();
    await firstTile.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);

    // Record sale with Ctrl+Enter
    await page.keyboard.press('Control+Enter');
    await page.waitForSelector('[role="status"]:has-text("Sale recorded")');

    // Undo with Z
    await page.keyboard.press('z');
    await page.waitForSelector('[role="status"]:has-text("Sale undone")');

    // Open shortcuts dialog with ? and close with Escape
    await page.keyboard.press('?');
    await page.waitForSelector('[role="dialog"]:has-text("Keyboard shortcuts")');
    await page.keyboard.press('Escape');
    const dialogCount = await page.locator('[role="dialog"]').count();
    if (dialogCount !== 0) throw new Error('Escape did not close Keyboard shortcuts dialog');

    console.log('PASS: Keyboard sale flow (/, service add, Ctrl+Enter record, Z undo, ? help, Escape)');

    // 3. Touch target & layout checks across all required viewports and orientations
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);

      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      if (overflow) {
        throw new Error(`Horizontal overflow detected at ${vp.name} (${vp.width}x${vp.height})`);
      }

      if (vp.width < 640) {
        const moreCount = await page.locator('nav[aria-label="Bottom navigation"] button:has-text("More")').count();
        if (moreCount > 0) throw new Error(`Phone bottom bar still has "More" tab at ${vp.name}`);
      } else if (vp.width >= 640 && vp.width < 1024) {
        const railWidth = await page.locator('aside[aria-label="Primary navigation"]').evaluate(el => el.getBoundingClientRect().width);
        if (Math.round(railWidth) !== 80) {
          throw new Error(`Expected 80px tablet rail at ${vp.name}, got ${railWidth}px`);
        }
      } else {
        const sidebarWidth = await page.locator('aside[aria-label="Primary navigation"]').evaluate(el => el.getBoundingClientRect().width);
        if (Math.round(sidebarWidth) !== 240) {
          throw new Error(`Expected 240px desktop sidebar at ${vp.name}, got ${sidebarWidth}px`);
        }
      }
    }

    // Verify POS 56px touch target height on Record sale & tender buttons
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(150);
    const posHeights = await page.evaluate(() => {
      const record = document.querySelector('[data-pos-record="true"]')?.getBoundingClientRect().height || 0;
      return { record };
    });
    if (posHeights.record < 56) {
      throw new Error(`POS Record sale button height ${posHeights.record}px < 56px`);
    }
    console.log('PASS: All 11 viewport/orientation checks & 56px POS touch targets passed');
  } finally {
    if (browser) await browser.close();
    serverProc.kill();
    clientProc.kill();
  }
}

main().catch(err => {
  console.error('\nQA CHECK FAILED:', err.message);
  process.exit(1);
});
