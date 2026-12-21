'use client';
import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { attachGate } from './gate-art';
import { setupStage } from './gate-stage';

const limit=(promise,ms)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Decode deadline')),ms);promise.then(resolve,reject).finally(()=>clearTimeout(timer));});
const imageAt=(src)=>{const i=new Image();i.src=src;return i.decode();};
export function Motion(){
 useEffect(()=>{
  gsap.registerPlugin(ScrollTrigger);
  const root=document.documentElement,hero=document.querySelector('.hero'),header=document.querySelector('.header'),trace=hero.querySelector('.hero-art'),word=hero.querySelector('h1'),im=trace.querySelector('img'),work=document.querySelector('.workshop'),track=document.querySelector('.motion-track'),drive=document.querySelector('.automation-figure'),menu=document.querySelector('.mobile-menu');
  const media=gsap.matchMedia(),abort=new AbortController(),on=(n,e,f,o={})=>n.addEventListener(e,f,{...o,signal:abort.signal});
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)');
  const safeTop=()=>Math.round(header.offsetHeight-(innerWidth<=700?5:12));
  let stage=null,alive=true,io=null,focusJob=null,initial=0,layoutFrame=0;
  const syncHeader=()=>root.style.setProperty('--reading-top',(safeTop()+6)+'px');syncHeader();
  const headerState=ScrollTrigger.create({trigger:'.utility',start:'bottom top',end:'max',onToggle:st=>header.toggleAttribute('data-compact',st.isActive||scrollY>45),onRefresh:()=>header.toggleAttribute('data-compact',scrollY>42)});
  function destination(el){const pinned=stage?.navigate(el);return Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,el.id==='top'?0:pinned??(el.getBoundingClientRect().top+scrollY-safeTop()-6)));}
  function go(el,smooth=true,focus=false){
   if(!el)return;focusJob=null;const y=destination(el);if(focus){if(!el.hasAttribute('tabindex'))el.tabIndex=-1;focusJob={el,y};}
   scrollTo({top:y,behavior:smooth&&!reduce.matches?'smooth':'instant'});finishFocus();
  }
  function finishFocus(){if(focusJob&&Math.abs(scrollY-focusJob.y)<3){const el=focusJob.el;focusJob=null;if(!el.inert)el.focus({preventScroll:true});}}
  function restore(){const el=document.getElementById(location.hash.slice(1));if(el)go(el,false);}
  function refresh(){if(!alive)return;cancelAnimationFrame(layoutFrame);layoutFrame=requestAnimationFrame(()=>{syncHeader();stage?.refresh();ScrollTrigger.refresh();});}
  on(window,'scrollend',finishFocus);on(window,'scroll',()=>{if(focusJob)finishFocus();},{passive:true});
  for(const name of ['wheel','touchstart','pointerdown'])on(window,name,()=>{focusJob=null;},{passive:true});
  on(document,'keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();}if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))focusJob=null;});
  on(document,'click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false;
   const a=e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey||a.hash.startsWith('#estimate?'))return;
   const el=document.getElementById(a.hash.slice(1));if(!el)return;e.preventDefault();menu.open=false;if(location.hash!==a.hash)history.pushState(null,'',a.hash);go(el,true,true);
  });
  on(document,'kontur:estimate',e=>{e.preventDefault();go(document.getElementById('estimate'));});
  on(window,'hashchange',restore);on(window,'pageshow',e=>{if(e.persisted){refresh();restore();}});on(window,'resize',syncHeader,{passive:true});
  const releaseGate=attachGate(im,gsap);
  // Load near-field optics, not the whole catalogue. A failed layer keeps the real still.
  io=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting||reduce.matches||drive.dataset.loading)return;
   drive.dataset.loading='true';const urls=[...drive.querySelectorAll('.drive-part')].map(e=>getComputedStyle(e).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1]).filter(Boolean);
   limit(urls.length===3?Promise.all(urls.map(imageAt)):Promise.reject(),4500).then(()=>{if(alive)drive.dataset.ready='true';},()=>{if(alive)drive.dataset.fallback='true';});
  },{rootMargin:'620px 0px'});io.observe(drive);
  media.add({motion:'(prefers-reduced-motion: no-preference)',desktop:'(min-width: 960px) and (hover: hover) and (pointer: fine)',all:'all'},ctx=>{
   const {motion,desktop}=ctx.conditions;root.classList.toggle('kontur-motion',motion);if(!motion)return;
   const sig=new AbortController(),bind=(n,e,f)=>n.addEventListener(e,f,{signal:sig.signal,passive:true});
   const rig=setupStage(gsap,ScrollTrigger,track,safeTop,()=>desktop);stage=rig;io.unobserve(drive);io.observe(drive);
   const img=work.querySelector('img');gsap.fromTo(img,{scale:desktop?1.09:1.04,xPercent:desktop?2.8:0,transformOrigin:'62% 56%'},{scale:1,xPercent:0,ease:'none',scrollTrigger:{trigger:work,start:'top 89%',end:'center 39%',scrub:true}});
   if(desktop){
    const shiftX=gsap.quickTo(trace,'x',{duration:.32,ease:'power2.out'}),shiftY=gsap.quickTo(trace,'y',{duration:.32,ease:'power2.out'}),depth=gsap.quickTo(word,'x',{duration:.40,ease:'power2.out'}),inspection=gsap.quickTo(trace,'--inspection',{duration:.35,ease:'power2.out'});
    let bounds=hero.getBoundingClientRect(),clearInspect=0;const reset=()=>{shiftX(0);shiftY(0);depth(0);inspection(0);clearTimeout(clearInspect);clearInspect=setTimeout(()=>delete trace.dataset.inspecting,400);};
    sig.signal.addEventListener('abort',()=>{clearTimeout(clearInspect);delete trace.dataset.inspecting;},{once:true});
    bind(hero,'pointerenter',()=>{bounds=hero.getBoundingClientRect();});
    bind(hero,'pointermove',e=>{if(e.pointerType!=='mouse'||!fine.matches)return reset();if(trace.hasAttribute('data-scroll-still'))return;clearTimeout(clearInspect);trace.dataset.inspecting='';
      const x=Math.max(-1,Math.min(1,(e.clientX/bounds.width-.5)*2)),y=Math.max(-1,Math.min(1,((e.clientY-bounds.top)/bounds.height-.5)*2));shiftX(-x*16);shiftY(-y*5);depth(x*6);inspection(x*.014);
    });bind(hero,'pointerleave',reset);bind(window,'blur',reset);
    document.querySelectorAll('.rail-item,.product,.material-grid article,.action,.text-link,.header-estimate,.channels a').forEach(el=>{
     const image=el.querySelector('img'),arrow=el.matches('.product')?el.querySelector('.product-price svg'):el.querySelector('svg,:scope>span:last-child');
     if(!image&&!arrow)return;const t=gsap.timeline({paused:true,defaults:{duration:.22,ease:'power2.out'}});
     if(image){
      const kind=image.dataset.objectId, moves={sliding:{xPercent:5},swing:{rotationY:-6,transformPerspective:650,scale:1.032},sectional:{yPercent:-5},wicket:{rotationY:5,transformPerspective:650},drive:{xPercent:2,scale:1.045},profile:{scale:1.045,xPercent:-1},picket:{scale:1.055},welded:{scale:1.04,xPercent:1.5}};
      t.to(image,{...(moves[kind]||{scale:1.035}),transformOrigin:kind==='swing'?'15% 50%':'50% 68%'},0);
     }if(arrow)t.to(arrow,{x:el.classList.contains('rail-item')?8:3,y:el.classList.contains('rail-item')?0:-2},0);
     const state=()=>el.matches(':hover,:focus-within')?t.play():t.reverse();
     bind(el,'pointerenter',e=>{if(e.pointerType==='mouse')t.play();});bind(el,'pointerleave',()=>{if(!el.matches(':focus-within'))t.reverse();});bind(el,'focusin',()=>t.play());bind(el,'focusout',()=>queueMicrotask(state));
    });
   }
   return()=>{sig.abort();const active=rig.pin,read=active&&active.progress>.001&&active.progress<.999?track.querySelector('.motion-stage').dataset.panel:null;
    rig.destroy();if(stage===rig)stage=null;root.classList.remove('kontur-motion');if(read&&reduce.matches)document.getElementById(read)?.scrollIntoView({behavior:'instant'});};
  });
  // Only actual startup requirements hold the branded cover. A late/broken image never blocks use.
  async function ready(){
    const profile=im.currentSrc.includes('mobile')||innerWidth<=700?'mobile':'desktop';
    const imageReady=im.decode().catch(async err=>{try{await limit(imageAt('/assets/motion/hero-'+profile+'-backup.webp'),850);if(alive)hero.dataset.gateFallback=profile;}catch{}throw err;});
    const required=[imageReady,word.querySelector('img').decode().catch(err=>{if(alive)hero.dataset.titleFallback='true';throw err;}),header.querySelector('.wordmark img').decode(),document.fonts.load('650 14px "Onest Variable"','Изготовление и монтаж').then(f=>{if(!f.length)throw Error('Missing local typeface');})];
    const ok=await limit(Promise.all(required),4100).then(()=>true,()=>false);if(!alive)return;
    clearTimeout(window.konturBootTimeout);if(root.dataset.motionBoot==='preparing')root.dataset.motionBoot=ok?'ready':'fallback';
    if(ok&&!reduce.matches&&!location.hash&&scrollY<40)gsap.fromTo(word.querySelector('img'),{clipPath:'inset(0 39% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.40,ease:'power2.out',clearProps:'clipPath'});
    refresh();if(location.hash.startsWith('#estimate?'))go(document.getElementById('estimate'),false);else if(location.hash)restore();
  }
  ready();initial=requestAnimationFrame(restore);
  return()=>{alive=false;cancelAnimationFrame(initial);cancelAnimationFrame(layoutFrame);abort.abort();io.disconnect();releaseGate();media.revert();headerState.kill();delete header.dataset.compact;root.classList.remove('kontur-motion');root.style.removeProperty('--reading-top');};
 },[]);return null;
}
