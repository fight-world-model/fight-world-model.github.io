/* A single, interruptible DOA → Tekken → SF2 introduction. No idle restart. */
(() => {
  const section=document.getElementById('lab'),root=document.documentElement;
  const tabs=section.querySelector('.gallery-games'),buttons=[...tabs.querySelectorAll('button')];
  const media=section.querySelector('.gallery-media'),card=section.querySelector('.gallery-card');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const names=['Dead or Alive 6','Tekken 8','Street Fighter II'];
  const passes=[1,1,2];
  let done=reduced.matches,index=0,loops=0,progress=0,previousTime=null;
  let visible=false,hovered=false,switching=false,autoSelecting=false,epoch=0,timer=null;
  const notice=document.createElement('span');notice.className='sr-only';notice.setAttribute('role','status');section.append(notice);
  const active=()=>root.dataset.pilotChapter==='lab'&&root.dataset.pilotSuspended!=='true'&&!document.hidden&&visible;
  const playing=()=>active()&&!hovered&&!media.paused&&!media.seeking&&media.readyState>=3;
  function update(){
    section.dataset.tourState=done?'finished':playing()?'playing':'paused';
    tabs.style.setProperty('--tour-progress',Math.min(.98,progress));
    const next=index<names.length-1?'NEXT: '+names[index+1].toUpperCase():'FINAL · 2 PLAYS';
    tabs.dataset.tourLabel=done?'':(playing()?'AUTO TOUR · '+next:'AUTO TOUR · PAUSED');
  }
  function stop(){
    if(done)return;
    done=true;clearInterval(timer);epoch++;card.getAnimations().forEach(a=>a.cancel());update();
  }
  // Captured before any gallery handler so manual intent always wins over a pending fade.
  for(const name of ['pointerdown','keydown','click','input','wheel'])section.addEventListener(name,event=>{
    if(!autoSelecting&&!(name==='keydown'&&['Shift','Control','Alt','Meta'].includes(event.key)))stop();
  },{capture:true,passive:name==='wheel'});
  section.addEventListener('focusin',event=>{if(event.target.matches('button,input,a,select,textarea'))stop();});
  tabs.addEventListener('pointerenter',()=>{hovered=true;previousTime=null;update();});
  tabs.addEventListener('pointerleave',()=>{hovered=false;previousTime=null;update();});
  reduced.addEventListener('change',()=>{if(reduced.matches)stop();});
  async function advance(){
    if(done||switching)return;
    switching=true;const token=epoch;
    try{
      await card.animate([{opacity:1},{opacity:.15}],{duration:120,fill:'forwards'}).finished;
      if(token!==epoch||!active())return;
      index++;loops=0;progress=0;previousTime=null;
      autoSelecting=true;
      try{buttons[index].click();}finally{autoSelecting=false;}
      notice.textContent=names[index]+(done?' selected. Explore the results.':' selected.');
      update();
      await card.animate([{opacity:.15},{opacity:1}],{duration:180,fill:'forwards'}).finished;
    }catch{/* A user action or chapter change cancels the reveal. */}
    finally{card.getAnimations().forEach(a=>a.cancel());switching=false;}
  }
  function sample(){
    if(!done&&!switching&&playing()){
      const time=media.currentTime;
      // Count natural clip boundaries, independent of polling delays or a wall-clock minimum.
      if(previousTime!==null&&time+.25<previousTime){
        loops++;
        if(loops>=passes[index]){
          if(index<buttons.length-1)advance();
          else{
            stop();
            section.dispatchEvent(new Event('fwm-tour-complete'));
            notice.textContent='Street Fighter II preview complete. Explore the results or replay.';
          }
        }
      }
      if(Number.isFinite(media.duration)&&media.duration>0)progress=(loops+time/media.duration)/passes[index];
      previousTime=time;
    }else previousTime=null;
    update();
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;previousTime=null;update();},{threshold:.35}).observe(section.querySelector('.gallery-stage'));
  new MutationObserver(()=>{
    if(!active()){epoch++;card.getAnimations().forEach(a=>a.cancel());}
    previousTime=null;update();
  }).observe(root,{attributes:true,attributeFilter:['data-pilot-chapter','data-pilot-suspended']});
  document.addEventListener('visibilitychange',()=>{previousTime=null;if(document.hidden){epoch++;card.getAnimations().forEach(a=>a.cancel());}update();});
  media.addEventListener('error',stop);
  if(!done)timer=setInterval(sample,100);
  update();
})();
