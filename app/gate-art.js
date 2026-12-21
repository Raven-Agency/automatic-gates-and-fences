// Registration on the approved transparent master, in its original optical perspective.
// Fixed chassis and foreground occluders never travel with the sliding leaf.
const registration = {
  desktop: { box:[780,520], leaf:[[274,112],[319,111],[689,195],[689,345],[298,432],[295,410],[294,387],[291,372],[287,367],[280,364],[274,364]], front:[[0,0],[237,0],[232,360],[250,360],[268,360],[282,362],[289,365],[293,374],[296,411],[297,438],[237,452],[0,486]], origin:'150% 47.5%' },
  mobile: { box:[493,370], leaf:[[183,104],[408,104],[409,130],[435,199],[435,230],[407,155],[407,285],[401,286],[183,285]], front:[[0,0],[184,0],[183,295],[0,300]], origin:'50% 50%' }
};
const points=(m,vertices)=>vertices.map(([x,y])=>100*x/m.box[0]+'% '+100*y/m.box[1]+'%').join(',');
// Paint ONLY the cropped leaf once. Moving a small pre-masked texture avoids
// re-rasterizing the full image and polygon every frame on a software compositor.
function movingTexture(el,image,m,art) {
 const xs=m.leaf.map(p=>p[0]),ys=m.leaf.map(p=>p[1]),x=Math.floor(Math.min(...xs))-1,y=Math.floor(Math.min(...ys))-1;
 const w=Math.ceil(Math.max(...xs))-x+1,h=Math.ceil(Math.max(...ys))-y+1,[vw,vh]=m.box;
 const visible=Math.min(art.clientWidth,art.clientHeight*vw/vh)*1.12;
 const factor=Math.min(image.naturalWidth/vw,Math.max(1,visible/vw*Math.min(1.45,devicePixelRatio)));
 const canvas=document.createElement('canvas');canvas.width=Math.ceil(w*factor);canvas.height=Math.ceil(h*factor);
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const sx=canvas.width/w,sy=canvas.height/h;ctx.setTransform(sx,0,0,sy,-x*sx,-y*sy);
 ctx.beginPath();m.leaf.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.clip();ctx.drawImage(image,0,0,vw,vh);
 Object.assign(el.style,{left:100*x/vw+'%',top:100*y/vh+'%',right:'auto',bottom:'auto',width:100*w/vw+'%',height:100*h/vh+'%'});
 Object.assign(canvas.style,{display:'block',width:'100%',height:'100%'});
 const [ox,oy]=m.origin.split(' ').map(parseFloat);
 el.dataset.pivot=100*(vw*ox/100-x)/w+'% '+100*(vh*oy/100-y)/h+'%';el.dataset.stroke=String(vw/w);
 el.style.backgroundImage='none';el.style.clipPath='none';el.append(canvas);
}
// During a native scroll gesture the mechanism is stationary: keep that very pose as
// one small cached reading surface. The independent physical layers resume in place.
function holdDrawing(film,image,m,near,parts,carriage) {
 const [w,h]=m.box, bounds=film.getBoundingClientRect();if(!bounds.width||!bounds.height)return false;
 const fw=film.offsetWidth,fh=film.offsetHeight;
 const a=new DOMMatrix(getComputedStyle(parts[1]).transform),b=new DOMMatrix(getComputedStyle(carriage).transform);
 let snap=film.querySelector('canvas.gate-still');if(!snap){snap=document.createElement('canvas');snap.className='gate-still';film.append(snap);}
 const density=Math.min(1.35,devicePixelRatio);const sw=Math.min(image.naturalWidth,Math.ceil(bounds.width*density)),sh=Math.round(sw*h/w);
 if(snap.width!==sw||snap.height!==sh){snap.width=sw;snap.height=sh;}
 const ctx=snap.getContext('2d');if(!ctx)return false;
 const clip=(v)=>{ctx.beginPath();v.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();};
 ctx.setTransform(sw/w,0,0,sh/h,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);
 ctx.save();clip(m.leaf);ctx.clearRect(0,0,w,h);ctx.restore();
 const [ox,oy]=m.origin.split(' ').map(parseFloat),px=ox*w/100,py=oy*h/100;
 ctx.save();ctx.translate(px,py);ctx.scale(b.a,b.d);ctx.translate(-px,-py);
 ctx.translate(a.e*w/fw,a.f*h/fh);ctx.translate(px,py);ctx.scale(a.a,a.d);ctx.translate(-px,-py);
 clip(m.leaf);ctx.drawImage(image,0,0,w,h);ctx.restore();
 ctx.save();clip(near);ctx.drawImage(image,0,0,w,h);ctx.restore();return true;
}
export function attachGate(image,gsap,onRefresh) {
  const art=image.closest('.hero-art');let production=null, ended=false, visible=false, clip=null;
  const control=art.closest('.hero').querySelector('.motion-switch');let held=false,scrolling=false,restTimer=0,hold=null;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const visibility=()=>{if(!production)return;const paused=held||scrolling||!visible||document.hidden||motion.matches||!!document.querySelector('dialog[open]');production.paused(paused);art.toggleAttribute('data-motor-running',visible&&!document.hidden&&!motion.matches);};
  const toggle=()=>{held=!held;control.setAttribute('aria-pressed',String(held));control.title=held?'Возобновить движение ворот':'Приостановить движение ворот';visibility();};control.addEventListener('click',toggle);
  const onScroll=()=>{clearTimeout(restTimer);if(!scrolling){scrolling=true;visibility();if(visible&&window.innerWidth>=960&&hold?.())art.dataset.scrollStill='';}};const rest=()=>{clearTimeout(restTimer);restTimer=setTimeout(()=>{scrolling=false;delete art.dataset.scrollStill;visibility();},200);};
  if('onscrollend' in window){window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('scrollend',rest);}
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility();});io.observe(art);
  const cleanup=()=>{production?.kill();production=null;clip?.remove();clip=null;hold=null;delete art.dataset.mechanism;delete art.dataset.scrollStill;delete art.dataset.motorRunning;control.hidden=true;};
  let run=0;
  async function mount(){
    const job=++run;cleanup();if(motion.matches||!CSS.supports('container-type','size')||!CSS.supports('clip-path','polygon(evenodd,0 0,100% 0,100% 100%)'))return;
    try{await image.decode();}catch{return;}
    if(ended||run!==job||!image.naturalWidth)return;
    const small=image.currentSrc.includes('mobile');const m=registration[small?'mobile':'desktop'];
    clip=document.createElement('span');clip.className='gate-planes';clip.setAttribute('aria-hidden','true');
    // One cached raster, composited through registered vector stencils. No full-size canvas copies.
    const film=document.createElement('span');film.className='gate-film';film.style.setProperty('--gate-ratio',image.naturalWidth/image.naturalHeight);clip.append(film);
    const parts=['fixed','leaf','front'].map(name=>{const el=document.createElement('span');el.className='gate-'+name;
      el.style.backgroundImage='url("'+image.currentSrc+'")';film.append(el);return el;});
    // The outer carriage owns the viewing-angle offset; the leaf inside owns motor travel.
    const carriage=document.createElement('span');carriage.className='gate-carriage';film.insertBefore(carriage,parts[1]);carriage.append(parts[1]);carriage.style.transformOrigin=m.origin;
    const contour=points(m,m.leaf),closing=points(m,[m.leaf[0]]);
    parts[0].style.clipPath='polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,'+contour+','+closing+',0 0)';
    parts[1].style.clipPath='polygon('+contour+')';
    const near=small?[[167,106],[184,106],[183,285],[167,285]]:[[233,371],[241,362],[255,361],[273,361],[283,363],[290,368],[293,376],[297,438],[234,441]];
    parts[2].style.clipPath='polygon('+points(m,near)+')';
    movingTexture(parts[1],image,m,art);hold=()=>holdDrawing(film,image,m,near,parts,carriage);
    art.append(clip);art.dataset.mechanism=small?'front':'oblique';control.hidden=false;
    gsap.set(parts[1],{transformOrigin:parts[1].dataset.pivot||m.origin});
    const excursion=small?{xPercent:-2.1*Number(parts[1].dataset.stroke||1)}:{scale:1.027};
    production=gsap.timeline({paused:true,repeat:-1,repeatDelay:1.65})
      .addLabel('engage',.20).to(parts[1],{...excursion,duration:1.3,ease:'power2.inOut'},'engage')
      .addLabel('open',1.50).to(parts[1],{xPercent:0,scale:1,duration:1.45,ease:'power2.inOut'},2.45)
      .addLabel('seated');visibility();onRefresh?.();
  }
  image.addEventListener('load',mount);motion.addEventListener('change',mount);
  document.addEventListener('visibilitychange',visibility);const obs=new MutationObserver(visibility);const dialog=document.querySelector('dialog');if(dialog)obs.observe(dialog,{attributes:true,attributeFilter:['open']});
  mount();return()=>{ended=true;run++;clearTimeout(restTimer);window.removeEventListener('scroll',onScroll);window.removeEventListener('scrollend',rest);control.removeEventListener('click',toggle);io.disconnect();obs.disconnect();cleanup();image.removeEventListener('load',mount);motion.removeEventListener('change',mount);document.removeEventListener('visibilitychange',visibility);};
}
