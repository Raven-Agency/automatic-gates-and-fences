const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright-core');

let origin;
const out = (process.env.KONTUR_QA_OUT || '.project-planning/evidence/motion') + '/';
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
  if(!process.env.QA_LIGHT) await page.screenshot({path:out+'boot-waiting.png'});
  release();
  await page.waitForFunction(() => document.documentElement.dataset.motionBoot === 'ready');
  await page.locator('.gate-leaf').waitFor();
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.gate-leaf')).transform!=='matrix(1, 0, 0, 1, 0, 0)');
  const pause=page.getByRole('button',{name:'Пауза движения ворот'});await pause.click();
  const leaf=page.locator('.gate-leaf'), rest=await leaf.evaluate(e=>getComputedStyle(e).transform);
  await page.waitForTimeout(330);assert.equal(await leaf.evaluate(e=>getComputedStyle(e).transform),rest);
  assert.equal(await pause.getAttribute('aria-pressed'),'true');await pause.press('Enter');assert.equal(await pause.getAttribute('aria-pressed'),'false');
  const chassis=await page.locator('.gate-fixed').evaluate(el=>getComputedStyle(el).transform);
  assert.equal(chassis,'none');
  await page.locator('.motion-loader').waitFor({state:'hidden'});
  const art=page.locator('.hero-art'), b=await art.boundingBox();
  await page.mouse.move(b.x+b.width*.80,b.y+b.height*.48);
  await page.waitForFunction(()=>Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.hero-art')).transform).m41)>3);
  assert.ok(await page.locator('.hero-title').evaluate(el=>Math.sign(new DOMMatrix(getComputedStyle(el).transform).m41)!==Math.sign(new DOMMatrix(getComputedStyle(document.querySelector('.hero-art')).transform).m41)));
  await page.mouse.move(1,1);
  await page.waitForFunction(()=>Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.hero-art')).transform).m41)<.1);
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
  if(!process.env.QA_LIGHT) await page.screenshot({path:out+'settled-'+key+'.png'});
  const heroArt = page.locator('.hero-art');
  assert.equal(await heroArt.locator('img').count(),1);
  assert.equal(await heroArt.locator('.hero-layer').count(),0);
  const track = await page.locator('.motion-track').evaluate(el => ({
    top: el.getBoundingClientRect().top + scrollY - (document.querySelector('.header').offsetHeight - (innerWidth<=700?5:12)),
    isPinned: el.hasAttribute('data-pinned'),
    distance: parseFloat(el.style.getPropertyValue('--pin-distance')),
  }));
  const available=await page.evaluate(()=>innerHeight-document.querySelector('.header').offsetHeight+(innerWidth<=700?5:12));
  assert.equal(track.isPinned,width>=960 && available>565 && await page.locator('.motion-stage > section').evaluateAll(nodes=>nodes.every(el=>el.offsetHeight<=innerHeight-document.querySelector('.header').offsetHeight+11)),key+' fit');
  const samples=[];
  for(const image of await page.locator(track.isPinned?'.rail-item img':'.rail-item img,.product-image img,.material-image img').all()){
    const geometry=await image.evaluate(el=>{const b=el.parentElement.getBoundingClientRect();return [scrollY+b.top,b.height]});
    const from=Math.max(0,geometry[0]-height*.9),to=Math.max(0,geometry[0]+geometry[1]*.5-height*.55),mid=(from+to)/2;
    const values=[];for(const y of [from,mid,to,mid]){await scroll(page,y);values.push(await image.evaluate(el=>getComputedStyle(el).clipPath));}
    assert.notEqual(values[0],values[2],key+' optical opening');assert.equal(values[1],values[3],key+' reversible optical opening');samples.push(values);
  }
  const workshop=[];const work=await page.locator('.workshop').evaluate(el=>({top:el.getBoundingClientRect().top+scrollY,height:el.offsetHeight}));
  for(const offset of [.72,.45,.20,.45]){await scroll(page,work.top+work.height*.52-height*offset);workshop.push(await page.locator('.workshop > img').evaluate(el=>getComputedStyle(el).transform));}
  assert.deepEqual(workshop[1],workshop[3]);
  const phases = [];
  if (track.isPinned) {
    for (const progress of [.10,.28,.355,.51,.625,.71,.86,.95,.86,.51,1.08]) {
      await scroll(page,track.top+track.distance*progress);
      const state = await page.locator('.motion-stage').evaluate(el => ({
        panel: el.dataset.panel, top: Math.round(el.getBoundingClientRect().top),
        background: [...el.querySelectorAll('.bench-ground')].map(bg=>getComputedStyle(bg).opacity).join('/'), drive: parseFloat(getComputedStyle(document.querySelector('.automation-figure')).getPropertyValue('--pinion-angle'))||0,
        catalogUnits: [...el.querySelectorAll('.product')].map(unit=>[getComputedStyle(unit).opacity,getComputedStyle(unit.querySelector('img')).transform]),
        fenceUnits: [...el.querySelectorAll('.material-grid article')].map(unit=>[getComputedStyle(unit).opacity,getComputedStyle(unit.querySelector('img')).transform]),
        panelClips: [...el.querySelectorAll(':scope > section')].map(panel=>getComputedStyle(panel).clipPath),
      }));
      if (progress < 1) assert.ok(Math.abs(state.top - (height-available)) <= 2, key+' expected stable stage');
      else assert.ok(state.top < height-available-5, key+' expected pin release');
      phases.push({progress,...state});
      if ([.10,.28,.355,.51,.625,.71,.86,.95].includes(progress)) if(!process.env.QA_LIGHT) await page.screenshot({path:out+'stage-'+key+'-'+progress+'.png'});
    }
    // During both switches a recognizable object must bridge the gap.
    for(const fraction of [.29,.32,.35,.37,.39,.42,.45,.67,.70,.73,.75,.77,.79,.81,.84]){
      await scroll(page,track.top+track.distance*fraction);
      const strongest=await page.locator('.product,.material-grid article,.automation-figure').evaluateAll(nodes=>Math.max(...nodes.map(n=>Number(getComputedStyle(n).opacity))));
      assert.ok(strongest>.50,key+' empty central reveal at '+fraction+' ('+strongest+')');
    }
    assert.equal(phases[0].panel,'catalog');
    assert.equal(phases[3].panel,'fences');
    assert.equal(phases[7].panel,'automation');
    assert.equal(new Set([phases[0].background,phases[3].background,phases[7].background]).size,3);
    assert.ok(new Set(phases[1].catalogUnits.map(unit=>unit[0])).size >= 3);
    assert.ok(new Set(phases[5].fenceUnits.map(unit=>unit[0])).size >= 2);
    assert.ok(phases.every(phase=>phase.panelClips.every(clip=>clip==='none')));
    assert.deepEqual(phases[6].fenceUnits,phases[8].fenceUnits);
    assert.ok(phases[6].drive>0);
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
    assert.ok(Math.abs((await page.locator('.motion-stage').evaluate(el=>el.getBoundingClientRect().top))-(height-available)) <= 2);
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
      phases.push(await page.locator('.automation-figure').evaluate(el=>({offset:el.style.getPropertyValue('--rack-travel'), angle:getComputedStyle(el).getPropertyValue('--pinion-angle')})));
      if (offset === .59) if(!process.env.QA_LIGHT) await page.screenshot({path:out+'drive-'+key+'.png'});
    }
    assert.equal(phases[1].angle,phases[3].angle);
    assert.notEqual(phases[0].angle,phases[1].angle);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(() => !document.querySelector('[data-pinned]') && !document.documentElement.classList.contains('kontur-motion'));
  assert.equal(await page.locator('[inert], [data-pin-compact]').count(),0);
  assert.equal(await page.locator('.motion-switch').isVisible(),false);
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
