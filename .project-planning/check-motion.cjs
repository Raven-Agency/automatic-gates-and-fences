const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright-core');

let origin;
const out = '.project-planning/evidence/motion/';
const sizes = [[1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],[768,1024],[430,932],[390,844],[360,740],[1366,608],[1280,590],[1024,540],[960,480]];
const nextPaint = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
const scroll = async (page, y) => {
  await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y);
  await nextPaint(page);
};

async function observeBoot(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.route('**/assets/motion/hero-desktop-unified.webp', async route => { await held; await route.continue(); });
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.motionBoot === 'preparing');
  assert.equal(await page.locator('.motion-loader').isVisible(), true);
  await page.screenshot({path:out+'boot-waiting.png'});
  release();
  await page.waitForFunction(() => document.documentElement.dataset.motionBoot === 'ready');
  await page.locator('.hero.motion-entering').waitFor();
  await page.waitForFunction(() => {
    const gate = document.querySelector('.hero-art picture').getAnimations()[0];
    return gate && gate.currentTime >= 245;
  });
  await page.screenshot({path:out+'hero-development.png'});
  await page.locator('.hero.motion-entering').waitFor({ state: 'detached' });
  assert.equal(await page.locator('.motion-loader').isVisible(), false);
  const before = await page.locator('.hero-art').evaluate(el => getComputedStyle(el).transform);
  const b = await page.locator('.hero-art').boundingBox();
  await page.mouse.move(b.x + b.width * .61, b.y + b.height * .44);
  await page.waitForFunction(() => Math.abs(parseFloat(document.querySelector('.hero-art').style.getPropertyValue('--pointer-x'))) > 1);
  await page.screenshot({path:out+'hero-pointer.png'});
  await page.mouse.move(1,1);
  await page.waitForFunction(() => document.querySelector('.hero-art').style.getPropertyValue('--pointer-x') === '0.00px');
  assert.equal(await page.locator('.hero-art').evaluate(el => getComputedStyle(el).transform), before);
  await scroll(page, 1000);
  await scroll(page, 0);
  assert.equal(await page.locator('.motion-entering').count(), 0);
  await context.close();
}

async function failureCases(browser) {
  for (const [pattern, target] of [
    ['**/assets/motion/hero-mobile-unified.webp', 'fallback'],
    ['**/assets/motion/assembly-gear-oblique.webp', 'drive-fallback'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await page.route(pattern, route => route.abort());
    await page.goto(origin);
    if (target === 'fallback') {
      await page.waitForFunction(() => document.documentElement.dataset.motionBoot === 'fallback');
      assert.equal(await page.locator('.hero').getAttribute('data-gate-fallback'), 'mobile');
      assert.equal(await page.locator('.motion-entering').count(), 0);
      assert.equal(await page.locator('.hero-actions').isVisible(), true);
    } else {
      await page.locator('#automation').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('.automation-figure').dataset.fallback === 'true');
      assert.equal(await page.locator('.automation-figure > img').isVisible(), true);
    }
    await page.close();
  }
  const base = await browser.newPage({ javaScriptEnabled: false });
  await base.goto(origin);
  assert.equal(await base.locator('.motion-loader').isVisible(), false);
  assert.equal(await base.locator('.hero-actions').isVisible(), true);
  assert.equal(await base.locator('[data-pinned]').count(), 0);
  await base.close();
}

async function scan(page, size) {
  const [width,height] = size;
  const key = size.join('x');
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.documentElement.dataset.motionBoot === 'ready');
  await page.locator('.hero.motion-entering').waitFor({ state: 'detached' });
  const hero = await page.locator('.hero-actions').boundingBox();
  if (height >= 720) assert.ok(hero.y + hero.height <= height);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({path:out+'settled-'+key+'.png'});
  const heroArt = page.locator('.hero-art');
  assert.equal(await heroArt.locator('img').count(),1);
  assert.equal(await heroArt.locator('.hero-layer').count(),0);
  const track = await page.locator('.motion-track').evaluate(el => ({
    top: el.getBoundingClientRect().top + scrollY,
    isPinned: el.hasAttribute('data-pinned'),
    distance: parseFloat(el.style.getPropertyValue('--pin-distance')),
  }));
  assert.equal(track.isPinned, width >= 960);
  const objects = await page.locator('.rail-item img, .product-image img, .material-image img').evaluateAll(nodes => nodes.map(node => {
    const box = node.parentElement.getBoundingClientRect();
    return { top: box.top + scrollY, height: box.height, object: node.dataset.objectId, material: node.parentElement.classList.contains('material-image'), rail: node.parentElement.classList.contains('rail-item') };
  }));
  const samples = [];
  for (const [index, object] of objects.entries()) {
    if (track.isPinned && !object.rail) continue;
    const start = object.top + object.height * (object.rail ? .35 : .23) - height * .9;
    const middle = start + height * .21;
    const end = start + height * .46;
    const states = [];
    for (const y of [start,middle,end,middle]) {
      await scroll(page,y);
      states.push(await page.locator('.rail-item img, .product-image img, .material-image img').nth(index).evaluate(element => ({
        clip: getComputedStyle(element).clipPath,
        reveal: Number(element.style.getPropertyValue('--reveal')),
        top: Math.round(element.getBoundingClientRect().top),
      })));
    }
    assert.ok(states[2].reveal > states[0].reveal, key + ' ' + object.object);
    assert.equal(states[1].clip, states[3].clip, key + ' reverse ' + object.object);
    samples.push({ object: object.object, states });
  }
  const work = await page.locator('.workshop').evaluate(el => ({ top: el.getBoundingClientRect().top + scrollY, height: el.offsetHeight }));
  const workshop = [];
  for (const offset of [.72,.45,.20,.45]) {
    await scroll(page,work.top+work.height*.52-height*offset);
    workshop.push(await page.locator('.workshop').evaluate(el => ({
      travel: el.style.getPropertyValue('--work-travel'), light: el.style.getPropertyValue('--work-light'), top: el.getBoundingClientRect().top,
    })));
    if (offset === .45) await page.screenshot({ path:out+'workshop-'+key+'.png' });
  }
  assert.deepEqual(workshop[1],workshop[3]);
  const phases = [];
  if (track.isPinned) {
    for (const progress of [.10,.28,.355,.51,.625,.71,.86,.95,.86,.51,1.08]) {
      await scroll(page,track.top+track.distance*progress);
      const state = await page.locator('.motion-stage').evaluate(el => ({
        panel: el.dataset.panel, top: Math.round(el.getBoundingClientRect().top),
        background: getComputedStyle(el).backgroundColor, drive: document.querySelector('.automation-figure').dataset.engaged || null,
        catalogUnits: [...el.querySelectorAll('.product')].map(unit=>[getComputedStyle(unit).opacity,getComputedStyle(unit.querySelector('img')).translate]),
        fenceUnits: [...el.querySelectorAll('.material-grid article')].map(unit=>[getComputedStyle(unit).opacity,getComputedStyle(unit.querySelector('img')).translate]),
        panelClips: [...el.querySelectorAll(':scope > section')].map(panel=>getComputedStyle(panel).clipPath),
      }));
      if (progress < 1) assert.ok(Math.abs(state.top) <= 1, key+' expected stable stage');
      else assert.ok(state.top < -5, key+' expected pin release');
      phases.push({progress,...state});
      if ([.10,.28,.355,.51,.625,.71,.86,.95].includes(progress)) await page.screenshot({path:out+'stage-'+key+'-'+progress+'.png'});
    }
    assert.equal(phases[0].panel,'catalog');
    assert.equal(phases[3].panel,'fences');
    assert.equal(phases[7].panel,'automation');
    assert.equal(new Set([phases[0].background,phases[3].background,phases[7].background]).size,3);
    assert.ok(new Set(phases[1].catalogUnits.map(unit=>unit[0])).size >= 3);
    assert.ok(new Set(phases[4].fenceUnits.map(unit=>unit[0])).size >= 2);
    assert.ok(phases.every(phase=>phase.panelClips.every(clip=>clip==='none')));
    assert.deepEqual(phases[6].fenceUnits,phases[8].fenceUnits);
    assert.equal(phases[6].drive,'moving');
    await scroll(page, track.top+track.distance*.10);
    await page.mouse.move(width*.5, height*.5);
    await page.mouse.wheel(0, Math.round(track.distance*.41));
    await page.waitForFunction(() => document.querySelector('.motion-stage').dataset.panel === 'fences');
    await page.mouse.wheel(0, Math.round(track.distance*.41));
    await page.waitForFunction(() => document.querySelector('.motion-stage').dataset.panel === 'automation');
    await page.mouse.wheel(0, -Math.round(track.distance*.41));
    await page.waitForFunction(() => document.querySelector('.motion-stage').dataset.panel === 'fences');
    await page.mouse.wheel(0, -Math.round(track.distance*.41));
    await page.waitForFunction(() => document.querySelector('.motion-stage').dataset.panel === 'catalog');
    await page.goto(origin+'/#automation');
    await page.waitForFunction(() => !document.querySelector('#automation').inert);
    assert.ok(Math.abs(await page.locator('.motion-stage').evaluate(el=>el.getBoundingClientRect().top)) <= 1);
    await page.locator('#automation .pin-keyboard-link[href="#fences"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement.id === 'fences');
    await page.locator('#fences .pin-keyboard-link[href="#catalog"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement.id === 'catalog');
  } else {
    const box = await page.locator('.automation-figure').evaluate(el => ({top: el.getBoundingClientRect().top + scrollY, height: el.offsetHeight}));
    await scroll(page,box.top-height*.12);
    await page.waitForFunction(() => document.querySelector('.automation-figure').dataset.ready === 'true');
    for (const offset of [.8,.59,.36,.59]) {
      await scroll(page,box.top+box.height*.45-height*offset);
      phases.push(await page.locator('.automation-figure').evaluate(el=>({offset:el.style.getPropertyValue('--rack-travel'), angle:el.style.getPropertyValue('--pinion-angle')})));
      if (offset === .59) await page.screenshot({path:out+'drive-'+key+'.png'});
    }
    assert.equal(phases[1].angle,phases[3].angle);
    assert.notEqual(phases[0].angle,phases[1].angle);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(() => !document.querySelector('[data-pinned]') && !document.documentElement.classList.contains('kontur-motion'));
  assert.equal(await page.locator('[inert]').count(),0);
  assert.deepEqual(errors,[]);
  return {key,track,samples,workshop,phases};
}

async function main() {
  await fs.mkdir(out,{recursive:true});
  const server = spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','0'],{stdio:['ignore','pipe','inherit']});
  let browser;
  try {
    await new Promise((resolve,reject) => {
      let output = '';
      server.stdout.on('data',data=>{
        output += data.toString();
        const address = output.match(/Local:\s+(http:\/\/127\.0\.0\.1:\d+)/)?.[1];
        if (address && output.includes('Ready')) {
          origin = address;
          resolve();
        }
      });
      server.on('exit',code=>reject(new Error('Server exited: '+code)));
      setTimeout(()=>reject(new Error('Server startup timed out: '+output)),30000).unref();
    });
    browser = await chromium.launch({executablePath:process.env.QA_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
    await observeBoot(browser);
    await failureCases(browser);
    const report = [];
    for (const size of sizes) {
      const [width,height] = size;
      const page = await browser.newPage({viewport:{width,height}, hasTouch:width<=768,isMobile:width<=700});
      try { report.push(await scan(page,size)); console.log('Passed',size.join('x')); }
      finally { await page.close(); }
    }
    await fs.writeFile(out+'browser.json',JSON.stringify(report,null,2));
  } finally {
    await browser?.close();
    server.kill();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
