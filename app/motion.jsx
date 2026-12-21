'use client';

import { useEffect } from 'react';

const clamp = (n) => Math.min(1, Math.max(0, n));
const range = (n, from, to) => clamp((n - from) / (to - from));
const ease = (n) => n * n * (3 - 2 * n);
const cssImage = (node) => getComputedStyle(node).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];

const catalogTimings = [
  [-.074, -.010, .225, .295],
  [-.055, .004, .238, .314],
  [-.033, .018, .254, .328],
  [-.018, .036, .273, .350],
];
const fenceTimings = [
  [.332, .405, .563, .633],
  [.354, .425, .586, .658],
  [.373, .445, .608, .683],
];

function objectProgress(node, value, [inStart, inEnd, outStart, outEnd]) {
  const entry = ease(range(value, inStart, inEnd));
  const exit = ease(range(value, outStart, outEnd));
  node.style.setProperty('--object-in', (1 - entry).toFixed(3));
  node.style.setProperty('--object-out', exit.toFixed(3));
  node.style.setProperty('--object-alpha', (entry * (1 - exit)).toFixed(3));
}

async function decode(image) {
  await image.decode();
  if (!image.naturalWidth) throw new Error('Empty image');
}

function decodeUrl(src) {
  if (!src) return Promise.reject(new Error('Missing motion resource'));
  const image = new Image();
  image.src = src;
  return decode(image);
}

function timeLimit(task, duration) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Resource timeout')), duration);
    task.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

export function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    const hero = document.querySelector('.hero');
    const heroArt = hero.querySelector('.hero-art');
    const motionPicture = heroArt.querySelector('picture img');
    const heroTitle = hero.querySelector('.hero-title img');
    const stage = document.querySelector('.motion-stage');
    const track = stage.parentElement;
    const catalog = stage.querySelector('#catalog');
    const materials = stage.querySelector('#fences');
    const automation = stage.querySelector('#automation');
    const panels = [catalog, materials, automation];
    const drive = automation.querySelector('.automation-figure');
    const workshop = document.querySelector('.workshop');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const mouse = matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    const desktop = matchMedia('(min-width: 960px) and (min-height: 480px)');
    const mobile = matchMedia('(max-width: 700px)');
    const signal = new AbortController();
    const listen = { signal: signal.signal };
    const passive = { ...listen, passive: true };
    const targets = [...document.querySelectorAll('.rail-item img, .product-image img, .material-image img')];
    const catalogObjects = [...catalog.querySelectorAll('.product')];
    const fenceObjects = [...materials.querySelectorAll('.material-grid article')];
    const catalogTitle = catalog.querySelector('.section-head');
    const fenceTitle = materials.querySelector('.section-head');
    const catalogPrices = catalog.querySelector('.price-line');
    const fencePrices = materials.querySelector('.fence-prices');
    const driveCopy = automation.querySelector('.automation-copy');
    let active = true;
    let frame = 0;
    let bootFrame = 0;
    let bootRevision = 0;
    let pin = null;
    let pointerX = 0;
    let pointerY = 0;
    let desiredX = 0;
    let desiredY = 0;
    let activePanel;
    let pendingFocus;
    let needsLayout = true;
    let pointerEnabled = false;
    let playedEntrance = false;

    function schedule() {
      if (!frame && active && !document.hidden) frame = requestAnimationFrame(render);
    }

    function resetPointer() {
      desiredX = 0;
      desiredY = 0;
      schedule();
    }

    function onPointer(event) {
      if (event.pointerType !== 'mouse' || reduced.matches || root.dataset.motionBoot === 'preparing' || document.querySelector('dialog[open]')) return resetPointer();
      const bounds = heroArt.getBoundingClientRect();
      const x = event.clientX - (bounds.left + bounds.width / 2 - pointerX);
      const y = event.clientY - (bounds.top + bounds.height / 2 - pointerY);
      const radius = Math.max(75, bounds.width * .42);
      const distance = Math.hypot(x, y);
      const amount = 8 * (1 - ease(range(distance, 0, radius))) * ease(range(distance, 2, 22));
      desiredX = distance > 0 ? -x / distance * amount : 0;
      desiredY = distance > 0 ? -y / distance * amount * .45 : 0;
      schedule();
    }

    function refreshPointer() {
      const shouldEnable = mouse.matches && !reduced.matches;
      if (pointerEnabled === shouldEnable) return;
      pointerEnabled = shouldEnable;
      if (shouldEnable) {
        hero.addEventListener('pointermove', onPointer, passive);
        hero.addEventListener('pointerleave', resetPointer, passive);
      } else {
        hero.removeEventListener('pointermove', onPointer);
        hero.removeEventListener('pointerleave', resetPointer);
        resetPointer();
      }
    }

    function setPanel(panel) {
      if (panel === activePanel) return;
      if (panel && activePanel?.contains(document.activeElement)) {
        panel.inert = false;
        panel.focus({ preventScroll: true });
      }
      activePanel = panel;
      for (const section of panels) section.inert = Boolean(panel && panel !== section);
      stage.dataset.panel = panel?.id || '';
    }

    function layout() {
      needsLayout = false;
      const height = document.documentElement.clientHeight;
      const width = document.documentElement.clientWidth;
      const enabled = !reduced.matches && desktop.matches;
      const compact = enabled && (width <= 1020 || height < (width >= 1560 ? 990 : width >= 1250 ? 870 : 750));
      track.toggleAttribute('data-pin-compact', compact);
      if (Number.parseInt(track.style.getPropertyValue('--pin-height')) !== height) {
        track.style.setProperty('--pin-height', height + 'px');
      }
      const contentHeight = Math.ceil(Math.max(...panels.map(panel => panel.offsetHeight)));
      if (enabled && contentHeight <= height) {
        const distance = Math.round(height * 2.15);
        pin = { distance };
        track.style.setProperty('--pin-distance', distance + 'px');
        track.style.setProperty('--pin-height', height + 'px');
        track.dataset.pinned = '';
      } else if (pin) {
        pin = null;
        delete track.dataset.pinned;
        setPanel(null);
      }
    }

    function render() {
      frame = 0;
      if (needsLayout) layout();
      if (reduced.matches) return;
      const height = window.visualViewport?.height || window.innerHeight;
      const pinned = pin && track.getBoundingClientRect();
      const progress = pinned ? -pinned.top / pin.distance : null;
      if (pinned && pinned.bottom >= 0 && pinned.top < height + 200) {
        const gray = ease(range(progress, .30, .41));
        const tone = ease(range(progress, .65, .77));
        stage.style.setProperty('--stage-gray', (gray * 100).toFixed(2) + '%');
        stage.style.setProperty('--stage-tone', (tone * 100).toFixed(2) + '%');
        objectProgress(catalogTitle, progress, [-.095, -.026, .258, .333]);
        objectProgress(catalogPrices, progress, [-.01, .05, .23, .30]);
        objectProgress(fenceTitle, progress, [.335, .395, .582, .649]);
        objectProgress(fencePrices, progress, [.39, .454, .56, .622]);
        objectProgress(drive, progress, [.685, .791, 2, 3]);
        objectProgress(driveCopy, progress, [.728, .813, 2, 3]);
        catalogObjects.forEach((unit, index) => objectProgress(unit, progress, catalogTimings[index]));
        fenceObjects.forEach((unit, index) => objectProgress(unit, progress, fenceTimings[index]));
        const readablePanel = progress < .225 ? catalog : progress >= .45 && progress < .56 ? materials : progress >= .81 ? automation : stage;
        setPanel(readablePanel);
      } else if (pinned) {
        setPanel(progress > 0 ? automation : catalog);
      }

      const small = mobile.matches;
      if (!pinned) {
        const boundary = automation.getBoundingClientRect().top / height;
        const tone = Math.sin(Math.PI * range(boundary, .92, .42));
        automation.style.setProperty('--flow-tone', (tone * 13).toFixed(2) + '%');
      }
      for (const image of targets) {
        const holder = image.parentElement;
        const bounds = holder.getBoundingClientRect();
        if (bounds.bottom < -40 || bounds.top > height + 40) continue;
        const name = image.dataset.objectId;
        const material = holder.classList.contains('material-image');
        const catalogImage = holder.classList.contains('product-image');
        if (pinned && (material || catalogImage)) {
          if (material) holder.style.setProperty('--sample-light', Math.sin(Math.PI * range(progress, .43, .56)).toFixed(3));
          continue;
        }
        const rail = holder.classList.contains('rail-item');
        const variant = { sliding: [0.83, .51], swing: [.86, .59], sectional: [.77, .44], wicket: [.82, .54], profile: [.87, .60], picket: [.82, .49], welded: [.75, .43], drive: [.81, .53] }[name];
        const [start, end] = variant;
        const y = bounds.top + bounds.height * (rail ? .35 : .23);
        const normal = ease(range(y / height, start, small ? Math.max(end, .57) : end));
        image.style.setProperty('--reveal', normal.toFixed(3));
        if (material) holder.style.setProperty('--sample-light', Math.sin(Math.PI * normal).toFixed(3));
      }

      const work = workshop.getBoundingClientRect();
      if (work.bottom > 0 && work.top < height) {
        const reveal = ease(range((work.top + work.height * (small ? .64 : .43)) / height, .87, .27));
        workshop.style.setProperty('--work-travel', (small ? 0 : (1 - reveal) * 2.1).toFixed(3) + '%');
        workshop.style.setProperty('--work-zoom', (small ? 1 : 1 + (1 - reveal) * .055).toFixed(4));
        workshop.style.setProperty('--work-light', (Math.sin(Math.PI * reveal) * .28).toFixed(3));
      }

      if (drive.dataset.ready) {
        const bounds = drive.getBoundingClientRect();
        if (pinned || (bounds.bottom > 0 && bounds.top < height)) {
          const move = pinned ? range(progress, .79, .94) : range((bounds.top + bounds.height * .45) / height, .79, .37);
          const stroke = Math.sin(Math.PI * ease(move));
          drive.style.setProperty('--pinion-angle', (stroke * 17).toFixed(3) + 'deg');
          drive.style.setProperty('--rack-travel', (stroke * 1.45).toFixed(3) + '%');
          drive.style.setProperty('--rack-rise', (stroke * -.41).toFixed(3) + '%');
          drive.dataset.engaged = stroke > .002 ? 'moving' : 'rest';
        }
      }

      const dx = desiredX - pointerX;
      const dy = desiredY - pointerY;
      if (Math.abs(dx) + Math.abs(dy) > .04) {
        pointerX += dx * .18;
        pointerY += dy * .18;
        schedule();
      } else {
        pointerX = desiredX;
        pointerY = desiredY;
      }
      heroArt.style.setProperty('--pointer-x', pointerX.toFixed(2) + 'px');
      heroArt.style.setProperty('--pointer-y', pointerY.toFixed(2) + 'px');
      if (pendingFocus && Math.abs(scrollY - pendingFocus.y) < 3) {
        pendingFocus.target.focus({ preventScroll: true });
        pendingFocus = null;
      }
    }

    function go(target, smooth, focus = false) {
      const targetInPin = pin && panels.includes(target);
      const fraction = target === catalog ? .10 : target === materials ? .51 : .95;
      const top = target.id === 'top' ? 0 : targetInPin ? track.getBoundingClientRect().top + scrollY + pin.distance * fraction :
        target.getBoundingClientRect().top + scrollY;
      const y = Math.max(0, Math.min(top, document.documentElement.scrollHeight - innerHeight));
      if (focus && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      if (focus && !targetInPin) target.focus({ preventScroll: true });
      pendingFocus = focus && targetInPin ? { target, y } : null;
      scrollTo({ top: y, behavior: smooth && !reduced.matches ? 'smooth' : 'instant' });
      schedule();
    }

    function onAnchor(event) {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0 || link.hash.startsWith('#estimate?')) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      const menu = link.closest('details');
      if (menu) menu.open = false;
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      go(target, true, true);
    }

    function restoreAnchor() {
      const target = document.getElementById(location.hash.slice(1));
      if (panels.includes(target)) go(target, false);
    }

    function onEstimate(event) {
      event.preventDefault();
      go(document.getElementById('estimate'), true);
    }

    function stopEntrance() {
      hero.classList.remove('motion-entering');
    }

    function onScroll() {
      if (scrollY > 50 && hero.classList.contains('motion-entering')) stopEntrance();
      schedule();
    }

    function onInterrupt(event) {
      if (event.type === 'keydown' && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) return;
      if (pendingFocus) {
        pendingFocus = null;
        scrollTo({ top: scrollY, behavior: 'instant' });
      }
    }

    function reveal(usable) {
      if (root.dataset.motionBoot !== 'preparing') return;
      clearTimeout(window.konturBootTimeout);
      root.dataset.motionBoot = usable ? 'ready' : 'fallback';
      if (!usable || reduced.matches || scrollY > 48 || playedEntrance || location.hash) return;
      playedEntrance = true;
      hero.classList.add('motion-entering');
    }

    async function prepareHero() {
      if (root.dataset.motionBoot !== 'preparing') return;
      const revision = ++bootRevision;
      const responsive = mobile.matches;
      const picture = decode(motionPicture).catch(async (error) => {
        const profile = responsive ? 'mobile' : 'desktop';
        await timeLimit(decodeUrl(`/assets/motion/hero-${profile}-backup.webp`), 1000).then(() => {
          if (active && revision === bootRevision) hero.dataset.gateFallback = profile;
        }, () => {});
        throw error;
      });
      const critical = [picture, decode(heroTitle).catch((error) => {
        hero.dataset.titleFallback = 'true';
        throw error;
      }), decode(document.querySelector('.header .wordmark img'))];
      if (document.fonts?.load) {
        critical.push(document.fonts.load('650 14px "Onest Variable"', 'Изготовление и монтаж').then((fonts) => {
          if (!fonts.some((font) => font.status === 'loaded')) throw new Error('Hero font not ready');
        }));
      }
      const permitted = await timeLimit(Promise.all(critical), 4300).then(() => true, () => false);
      if (!active || revision !== bootRevision) return;
      if (responsive !== mobile.matches) return prepareHero();
      bootFrame = requestAnimationFrame(() => { if (active && revision === bootRevision) reveal(permitted); });
    }

    const driveObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || reduced.matches) return;
      driveObserver.disconnect();
      drive.dataset.loading = 'true';
      const layers = [...drive.querySelectorAll('.drive-part')].map(cssImage);
      timeLimit(Promise.all(layers.map(decodeUrl)), 6500).then(() => {
        if (!active) return;
        drive.dataset.ready = 'true';
        schedule();
      }, () => { if (active) drive.dataset.fallback = 'true'; });
    }, { rootMargin: '620px 0px' });

    function refresh() {
      needsLayout = true;
      schedule();
    }

    function onPreference() {
      root.classList.toggle('kontur-motion', !reduced.matches);
      if (reduced.matches) stopEntrance();
      else if (!drive.dataset.ready) driveObserver.observe(track);
      refreshPointer();
      refresh();
    }

    root.classList.toggle('kontur-motion', !reduced.matches);
    const layoutObserver = new ResizeObserver(refresh);
    for (const panel of panels) layoutObserver.observe(panel);
    if (!reduced.matches) driveObserver.observe(track);
    refreshPointer();
    layout();
    if (location.hash) requestAnimationFrame(restoreAnchor);
    prepareHero();
    schedule();
    hero.addEventListener('animationend', (event) => {
      if (event.animationName === 'kontur-gate-start') stopEntrance();
    }, listen);
    window.addEventListener('scroll', onScroll, passive);
    window.addEventListener('resize', refresh, passive);
    window.visualViewport?.addEventListener('resize', refresh, passive);
    window.addEventListener('blur', resetPointer, listen);
    window.addEventListener('hashchange', restoreAnchor, listen);
    window.addEventListener('pageshow', (event) => { if (event.persisted) { stopEntrance(); refresh(); } }, listen);
    window.addEventListener('wheel', onInterrupt, passive);
    window.addEventListener('touchstart', onInterrupt, passive);
    document.addEventListener('keydown', onInterrupt, listen);
    document.addEventListener('click', onAnchor, listen);
    document.addEventListener('kontur:estimate', onEstimate, listen);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) resetPointer();
      else refresh();
    }, listen);
    reduced.addEventListener('change', onPreference, listen);
    desktop.addEventListener('change', refresh, listen);
    mouse.addEventListener('change', refreshPointer, listen);
    mobile.addEventListener('change', prepareHero, listen);

    return () => {
      active = false;
      signal.abort();
      layoutObserver.disconnect();
      driveObserver.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(bootFrame);
      stopEntrance();
      setPanel(null);
      delete track.dataset.pinned;
      delete track.dataset.pinCompact;
      root.classList.remove('kontur-motion');
    };
  }, []);
  return null;
}
