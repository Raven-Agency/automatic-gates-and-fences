const q=(root,sel)=>[...root.querySelectorAll(sel)];
export const reading={catalog:.12,fences:.53,automation:.95};
// The gate catalogue, screening samples and powered rack share a single mechanical workbench.
// All changeovers use one reversible clock; heading baselines and CTA hit areas do not drift.
export function setupStage(gsap,ST,track,safeTop,eligible) {
 const stage=track.querySelector('.motion-stage'), panels=q(stage,':scope > section');
 const [catalog,fence,drive]=panels, edge=document.querySelector('.workshop-edge'),work=edge.firstElementChild;
 let scope=null, driver=null, raf=0,disposed=false,cached='';
 function panel(id){if(stage.dataset.panel===id)return;const next=panels.find(el=>el.id===id);
   if(next&&panels.some(el=>el!==next&&el.contains(document.activeElement))) {next.inert=false;next.focus({preventScroll:true});}
   panels.forEach(el=>{el.inert=!!next&&el!==next;});stage.dataset.panel=next?.id||'';}
 function reset(){scope?.revert();scope=null;driver=null;delete track.dataset.pinned;delete edge.dataset.cascade;panel('');}
 function install(){
   if(disposed)return;const top=safeTop(),height=Math.max(1,innerHeight-top);
   track.toggleAttribute('data-pin-compact',eligible() && (innerWidth <=1060||height<(innerWidth>1550?990:875)));
   track.style.setProperty('--pin-height',height+'px');track.style.setProperty('--stage-top',top+'px');
   const lengths=panels.map(el=>el.offsetHeight), ok=eligible()&&height>565&&!!catalog.querySelector('.product')&&!!fence.querySelector('.material-image')&&lengths.every(v=>v>0&&v<=height-1);
   const fingerprint=[innerWidth,innerHeight,top,work.offsetHeight,...lengths,ok].join(':');if(cached===fingerprint){if(!ok)delete track.dataset.pinCompact;return;}cached=fingerprint;
   const old=driver, midway=old&&old.progress>.001&&old.progress<.999?stage.dataset.panel:null;
   reset();
   if(!ok)delete track.dataset.pinCompact;
   scope=gsap.context(()=>{
    const auto=drive.querySelector('.automation-figure');
    const flow=(img)=>{
      const box=img.parentElement, key=img.dataset.objectId;
      const shape=key==='sliding'?'inset(0 26% 0 0)':key==='swing'?'inset(0 14% 0 14%)':key==='wicket'?'inset(0 17% 0 0)':key==='drive'?'inset(0 0 20% 0)':key==='sectional'?'inset(20% 0 0 0)':'inset(0 0 0 23%)';
      gsap.fromTo(img,{clipPath:shape},{clipPath:'inset(0% 0% 0% 0%)',ease:'none',scrollTrigger:{trigger:box,start:'top 89%',end:'center 56%',scrub:true}});
    };
    q(document,'.rail-item img').forEach(flow);
    if(!ok){
      q(track,'.product-image img,.material-image img').forEach(flow);
      const motor=gsap.timeline({scrollTrigger:{trigger:auto,start:'top 79%',end:'bottom 29%',scrub:true}});
      motor.to(auto,{'--pinion-angle':'23deg','--rack-travel':'2.1%','--rack-rise':'-.59%',ease:'sine.inOut',duration:.52})
       .to(auto,{'--pinion-angle':'0deg','--rack-travel':'0%','--rack-rise':'0%',ease:'sine.inOut',duration:.48});
      return;
    }
    // Native sticky keeps layout allocated continuously. ScrollTrigger owns the entire score
    // without reparenting a viewport-sized frame at the two pin boundaries.
    const readDepth=lengths.reduce((sum,h)=>sum+h,0)/lengths.length;
    const itemCount=catalog.querySelectorAll('.product').length+fence.querySelectorAll('.material-image').length;
    const distance=Math.round(height*1.46+readDepth*.76+Math.min(itemCount,12)*15);track.style.setProperty('--pin-distance',distance+'px');track.dataset.pinned='';
    edge.dataset.cascade='';edge.style.setProperty('--bench-height',work.offsetHeight+'px');edge.style.setProperty('--overlap',Math.min(work.offsetHeight*.47,height*.29)+'px');edge.style.setProperty('--edge-top',Math.round(top+Math.max(0,(height-work.offsetHeight)*.46))+'px');
    // Never animate the element being pinned.
    const tl=gsap.timeline({defaults:{ease:'sine.inOut'}});tl.addLabel('catalog-read',0);
    const products=q(catalog,'.product'),samples=q(fence,'.material-grid article');
    const scheduled=(arr,fn)=>arr.forEach((v,i)=>fn(v,arr.length>1?i/(arr.length-1):0,i===arr.length-1));
    const catCopy=q(catalog,'.section-head,.price-line,.client-disclosure'),fenceCopy=q(fence,'.section-head,.fence-prices,.client-disclosure'),motor=drive.querySelector('.automation-copy');
    gsap.set([...fenceCopy,...samples,auto,motor],{opacity:0});
    tl.to(catCopy,{opacity:0,duration:.10},.252)
      .to(stage.querySelector('.bench-stone'),{opacity:1,duration:.16},.275)
      .addLabel('screen-collection',.335);
    scheduled(products,(card,phase,last)=>{
      tl.to(card.querySelector('img'),{xPercent:card.querySelector('[data-object-id="sliding"]')?13:0,yPercent:card.querySelector('[data-object-id="sectional"]')?-13:-3,duration:.085},.248+.038*phase)
        .to(card,{opacity:0,duration:last ? .066 : .082},last ? .405 : .264+.040*phase);
      if(last)tl.to(q(card,'.product-copy,.product-price'),{opacity:0,duration:.070},.283)
        .to(card,{borderColor:'transparent',duration:.070},.283);
    });
    scheduled(samples,(card,phase,last)=>{
      const im=card.querySelector('img');tl.fromTo(im,{xPercent:(phase-.5)*16,yPercent:7},{xPercent:0,yPercent:0,duration:.104,immediateRender:true},.338+.044*phase)
       .to(card,{opacity:1,duration:.085},.341+.045*phase)
       .to(im,{xPercent:(phase-.5)*11,yPercent:-4,duration:.080},.635+.032*phase)
       .to(card,{opacity:0,duration:last ? .072 : .083},last ? .795 : .645+.036*phase);
      if(last)tl.to(q(card,':scope>h3,:scope>p,:scope>a'),{opacity:0,duration:.071},.646);
    });
    tl.to(fenceCopy,{opacity:1,duration:.09},.366).addLabel('materials-read',.48)
      .to(fenceCopy,{opacity:0,duration:.078},.651)
      .to(stage.querySelector('.bench-charcoal'),{opacity:1,duration:.106},.753)
      .addLabel('mesh-to-rack',.715)
      .fromTo(auto,{xPercent:-9},{xPercent:0,opacity:1,duration:.112},.715)
      .to(motor,{opacity:1,duration:.07},.818)
      .to(auto,{'--rack-travel':'2.3%','--rack-rise':'-.65%','--pinion-angle':'25deg',duration:.06},.844)
      .to(auto,{'--rack-travel':'0%','--rack-rise':'0%','--pinion-angle':'0deg',duration:.065},.910)
      .addLabel('automation-read',.975).to({},{duration:.025},.975);
    const update=(st)=>panel(st.progress<.393?'catalog':st.progress<.782?'fences':'automation');
    driver=ST.create({id:'kontur-workbench',trigger:track,start:()=>`top ${safeTop()}px`,end:()=>'+='+distance,scrub:true,animation:tl,onUpdate:update,invalidateOnRefresh:true,anticipatePin:0});update(driver);
   });
   ST.refresh();if(midway&&!ok){document.getElementById(midway)?.scrollIntoView({block:'start',behavior:'instant'});}
 }
 function navigate(el){if(!el||!driver||!(el.id in reading))return null;const y=driver.start+(driver.end-driver.start)*reading[el.id];return y;}
 function resize(){cancelAnimationFrame(raf);raf=requestAnimationFrame(install);}
 const observer=new ResizeObserver(resize);panels.forEach(el=>observer.observe(el));observer.observe(work);window.addEventListener('resize',resize);
 install();document.fonts?.ready.then(()=>{if(!disposed)resize();});
 return {navigate,refresh:resize,get pin(){return driver;},destroy(){disposed=true;cancelAnimationFrame(raf);observer.disconnect();window.removeEventListener('resize',resize);reset();delete track.dataset.pinCompact;track.style.removeProperty('--pin-height');track.style.removeProperty('--pin-distance');}};
}
