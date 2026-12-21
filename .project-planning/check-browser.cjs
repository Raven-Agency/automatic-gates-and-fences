const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright-core');

const out = (process.env.KONTUR_QA_OUT || '.project-planning/evidence') + '/';
let origin;
const sizes = [[1920,1080],[1440,900],[1024,768],[768,1024],[430,932],[390,844],[360,740],[1366,768],[1280,720]];

async function checkForm(page, mobile) {
  if (mobile) {
    await page.getByText('Меню', { exact: true }).click();
    await page.getByRole('navigation', { name: 'Мобильное меню' }).getByRole('link', { name: 'Каталог' }).click();
    assert.equal(await page.locator('.mobile-menu').getAttribute('open'), null);
  }
  const form = page.locator('.estimate-form');
  const submit = form.getByRole('button');
  const chooser = form.getByLabel('Вид работ');
  const task = form.getByLabel('Задача');
  await submit.click();
  assert.equal(await chooser.evaluate(field => field.validity.valueMissing), true);
  await page.getByRole('navigation', { name: 'Направления' }).getByRole('link', { name: 'Ворота', exact: true }).click();
  await page.waitForFunction(() => document.activeElement.id === 'catalog');
  await page.getByRole('link', { name: 'Рассчитать стоимость — Откатные ворота', exact: true }).click();
  assert.equal(await chooser.inputValue(), 'sliding');

  const width = form.getByLabel('Ширина проёма');
  await width.fill('-2');
  await submit.click();
  assert.equal(await width.evaluate(field => field.validity.rangeUnderflow), true);
  await width.fill('4.25');
  await form.getByLabel('Высота').fill('2');
  await form.getByLabel('Комментарий').fill('Уточнить автоматику');
  await submit.click();
  const dialog = page.getByRole('dialog');
  const summary = await dialog.getByRole('textbox').inputValue();
  assert.ok(summary.includes('4,25') && summary.includes('Откатные ворота'));
  assert.ok(decodeURIComponent(await dialog.getByRole('link', { name: /WhatsApp/ }).getAttribute('href')).includes('Уточнить автоматику'));
  assert.ok((await dialog.getByRole('link', { name: /Telegram/ }).getAttribute('href')).includes('79999999999'));
  assert.equal(await dialog.getByRole('link', { name: /MAX/ }).getAttribute('href'), 'https://max.ru/');
  if(!process.env.QA_LIGHT) await page.screenshot({ path: out + (mobile ? 'dialog-mobile.png' : 'dialog-desktop.png') });
  await dialog.getByRole('button', { name: 'Скопировать заявку' }).click();
  await page.getByText('Заявка скопирована.', { exact: true }).waitFor();
  assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n'), summary);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await submit.evaluate(button => document.activeElement === button), true);
  assert.equal(await width.inputValue(), '4.25');
  await page.getByRole('navigation', { name: 'Направления' }).getByRole('link', { name: 'Ограждения' }).click();
  await page.waitForFunction(() => document.activeElement.id === 'fences');
  await page.getByRole('article').filter({ hasText: 'Металлический штакетник' }).getByRole('link').click();
  assert.equal(await chooser.inputValue(), 'fence');
  assert.equal(await form.getByLabel('Материал').inputValue(), 'picket');
  await page.getByRole('link', { name: 'Вызвать замерщика' }).click();
  assert.equal(await task.inputValue(), 'measure');
  await page.getByRole('navigation', { name: 'Направления' }).getByRole('link', { name: 'Автоматика' }).click();
  await page.waitForFunction(() => document.activeElement.id === 'automation');
  await page.getByRole('link', { name: 'Подобрать автоматику', exact: true }).click();
  assert.equal(await task.inputValue(), 'automation');
  await page.getByRole('link', { name: 'Получить консультацию' }).click();
  assert.equal(await task.inputValue(), 'consultation');
}

async function performance(browser, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
  const context = await browser.newContext({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  if (mobile) {
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await session.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: 200000, uploadThroughput: 93750 });
  }
  await page.addInitScript(() => {
    window.lab = { lcp: null, lcpElement: null, cls: 0, tbt: 0, longTasks: [], readinessMs: null, fullRevealMs: null };
    document.addEventListener('animationend', event => {
      if (event.animationName === 'kontur-uncover') window.lab.fullRevealMs = Math.round(performance.now());
    });
    new MutationObserver(() => {
      if (window.lab.readinessMs === null && ['ready','fallback'].includes(document.documentElement.dataset.motionBoot)) {
        window.lab.readinessMs = Math.round(performance.now());
      }
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-motion-boot'] });
    const watch = (type, callback) => new PerformanceObserver(list => list.getEntries().forEach(callback)).observe({ type, buffered: true });
    watch('largest-contentful-paint', entry => {
      window.lab.lcp = Math.round(entry.startTime);
      window.lab.lcpElement = entry.url ? new URL(entry.url).pathname : entry.element?.className;
    });
    watch('layout-shift', entry => { if (!entry.hadRecentInput) window.lab.cls += entry.value; });
    watch('longtask', entry => {
      window.lab.tbt += Math.round(Math.max(0, entry.duration - 50));
      window.lab.longTasks.push(Math.round(entry.duration));
    });
  });
  const measurements = [];
  for (const phase of ['cold', 'warm']) {
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.lab.lcp !== null);
    await page.waitForFunction(() => {
      const state = document.documentElement.dataset.motionBoot;
      return state === 'fallback' || (state === 'ready' && window.lab.fullRevealMs !== null);
    });
    measurements.push(await page.evaluate(phase => {
      const resources = performance.getEntriesByType('resource');
      const js = resources.filter(r => r.name.endsWith('.js'));
      return {
        phase, ...window.lab,
        jsRequests: js.length,
        jsEncodedBytes: js.reduce((n, r) => n + r.encodedBodySize, 0),
        jsTransferBytes: js.reduce((n, r) => n + r.transferSize, 0),
        totalTransferBytes: resources.reduce((n, r) => n + r.transferSize, performance.getEntriesByType('navigation')[0].transferSize),
        assets: resources.filter(r => r.name.includes('/assets/')).map(r => ({
          path: new URL(r.name).pathname, bytes: r.encodedBodySize,
          start: Math.round(r.startTime), duration: Math.round(r.duration),
        })),
      };
    }, phase));
  }
  await context.close();
  return { viewport, profile: mobile ? '4× CPU, 80 ms latency, 1.6 Mbps download' : 'Local, unthrottled', measurements };
}

async function main() {
  await fs.mkdir(out,{recursive:true});
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '0'], { stdio: ['ignore', 'pipe', 'inherit'] });
  let browser;
  try {
    await new Promise((resolve, reject) => {
      let output = '';
      server.stdout.on('data', data => {
        output += data.toString();
        const address = output.match(/Local:\s+(http:\/\/127\.0\.0\.1:\d+)/)?.[1];
        if (address && output.includes('Ready')) {
          origin = address;
          resolve();
        }
      });
      server.on('exit', code => reject(new Error('Server exited: ' + code)));
      setTimeout(() => reject(new Error('Server startup timed out: '+output)), 30000).unref();
    });
    browser = await chromium.launch({
      executablePath: process.env.QA_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      headless: true,
      args: ['--disable-gpu'],
    });
    const report = [];
    for (const [index, [width, height]] of sizes.entries()) {
      const mobile = width <= 430;
      const context = await browser.newContext({ viewport: { width, height }, permissions: ['clipboard-read', 'clipboard-write'] });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
      await page.goto(origin, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const key = width + 'x' + height;
      const geometry = await page.evaluate(() => {
        const cta = document.querySelector('.hero-actions').getBoundingClientRect();
        const hero = document.querySelector('.hero').getBoundingClientRect();
        const art = document.querySelector('.hero-art img');
        return {
          ctaBottom: Math.round(cta.bottom),
          heroBottom: Math.round(hero.bottom),
          overflow: document.documentElement.scrollWidth > innerWidth,
          heroSource: new URL(art.currentSrc).pathname,
        };
      });
      assert.ok(geometry.ctaBottom <= height && geometry.heroBottom <= height && !geometry.overflow, key + ' ' + JSON.stringify(geometry));
      assert.ok(geometry.heroSource.endsWith(mobile ? 'hero-mobile-unified.webp' : 'hero-desktop-unified.webp'));
      if(!process.env.QA_LIGHT) await page.screenshot({ path: out + 'hero-' + key + '.png' });
      if (index < 7) {
        for (const section of await page.locator('[data-section-id]:visible').all()) await section.scrollIntoViewIfNeeded();
        await page.evaluate(async () => {
          await Promise.all([...document.images].filter(img => img.getClientRects().length).map(img => img.decode()));
          scrollTo(0, 0);
        });
        if(!process.env.QA_LIGHT) await page.screenshot({ path: out + 'page-' + key + '.png', fullPage: true });
      }
      if (width === 390 || width === 1440) {
        await checkForm(page, mobile);
        // A typing/navigation event in the same live document is different
        // from a brand-new direct URL. Chromium goto can reuse the old document
        // after router history writes without delivering the expected hash event.
        await page.evaluate(() => { location.hash = 'estimate?type=swing'; });
        await page.waitForFunction(() => document.querySelectorAll('.estimate-form select')[1]?.value === 'swing');
        await page.goto('about:blank');
        await page.goto(origin + '/#estimate?type=sectional');
        await page.waitForFunction(() => document.querySelectorAll('.estimate-form select')[1]?.value === 'sectional');
        assert.equal(await page.locator('.estimate-form').getByLabel('Вид работ').inputValue(), 'sectional');
      }
      assert.deepEqual(errors, [], key);
      report.push({ key, geometry, errors, requestFlow: width === 390 || width === 1440 });
      console.log(key, geometry);
      await context.close();
    }
    const profiles = [await performance(browser, false), await performance(browser, true)];
    await fs.writeFile(out + 'browser.json', JSON.stringify({ report, profiles }, null, 2));
    console.log(JSON.stringify(profiles.map(profile => ({ profile: profile.profile, measurements: profile.measurements.map(({ assets, ...summary }) => summary) })), null, 2));
  } finally {
    await browser?.close();
    server.kill();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
