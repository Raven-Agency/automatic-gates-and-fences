// A separately rendered neutral sectional opening, explicitly selected by the
// sectional-drive demonstration. Fixed facade and moving door use the same camera.
export function attachSectional(image,gsap){
 const art=image.closest('.hero-art'), control=art.closest('.hero').querySelector('.motion-switch');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const shell='/assets/sectional-hero-shell.webp', leafSrc='/assets/sectional-hero-leaf.webp';
 const opening='polygon(17.1629% 22.2389%,79.7208% 28.5491%,79.7208% 92.5625%,17.1629% 86.2523%)';
 let stopped=false,layer=null,timeline=null,visible=false,held=false,scrolling=false,job=0,timer=0;
 function visibility(){if(!timeline)return;const paused=!visible||held||scrolling||document.hidden||reduce.matches||!!document.querySelector('dialog[open]');timeline.paused(paused);art.toggleAttribute('data-motor-running',!paused);}
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility();});observer.observe(art);
 const dialog=document.querySelector('dialog');const dialogObserver=new MutationObserver(visibility);if(dialog)dialogObserver.observe(dialog,{attributes:true,attributeFilter:['open']});
 const toggle=()=>{held=!held;control.setAttribute('aria-pressed',String(held));control.title=held?'Возобновить движение ворот':'Приостановить движение ворот';visibility();};
 const onScroll=()=>{scrolling=true;clearTimeout(timer);visibility();timer=setTimeout(()=>{scrolling=false;visibility();},200);};
 function cleanup(){timeline?.kill();timeline=null;layer?.remove();layer=null;delete art.dataset.sectionalReady;delete art.dataset.mechanism;delete art.dataset.motorRunning;control.hidden=true;}
 const decode=src=>{const i=new Image();i.src=src;return i.decode();};
 const span=className=>{const s=document.createElement('span');s.className=className;return s;};
 async function mount(){const current=++job;cleanup();if(reduce.matches)return;
  try{await Promise.all([image.decode(),decode(shell),decode(leafSrc)]);}catch{return;}
  if(stopped||current!==job||reduce.matches)return;
  layer=span('sectional-planes');layer.setAttribute('aria-hidden','true');const film=span('sectional-film'),fixed=span('sectional-shell'),aperture=span('sectional-aperture'),leaf=span('sectional-leaf');aperture.style.clipPath=opening;aperture.append(leaf);film.append(fixed,aperture);layer.append(film);art.append(layer);
  art.dataset.sectionalReady='';art.dataset.mechanism='sectional';control.hidden=false;
  timeline=gsap.timeline({paused:true,repeat:-1,repeatDelay:1.65}).addLabel('engage',.20).to(leaf,{yPercent:-9.6503,duration:1.3,ease:'power2.inOut'},'engage').addLabel('open',1.50).to(leaf,{yPercent:0,duration:1.45,ease:'power2.inOut'},2.45).addLabel('seated');visibility();
 }
 document.addEventListener('visibilitychange',visibility);window.addEventListener('scroll',onScroll,{passive:true});reduce.addEventListener('change',mount);control.addEventListener('click',toggle);mount();
 return()=>{stopped=true;job++;clearTimeout(timer);cleanup();observer.disconnect();dialogObserver.disconnect();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('scroll',onScroll);reduce.removeEventListener('change',mount);control.removeEventListener('click',toggle);};
}
