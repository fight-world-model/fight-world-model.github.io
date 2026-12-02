(() => {
  'use strict';
  const $=s=>document.querySelector(s),body=document.body,frame=$('#chapter-frame');
  const labels={'interactive-preview':'Preview',lab:'Results',rules:'Rules',method:'Method',results:'Evaluation',demo:'Demo film',menu:'Your next move',title:'Fight World Model'};
  const chapters=['interactive-preview','lab','rules','method','results'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const curtain=$('.pilot-transition'),video=$('#demo-film');
  let current='title',lastContent='interactive-preview',resumeTo=null,pending=null,running=false,epoch=0;
  let filmOrigin='interactive-preview',filmResumeTo=null;
  let readyWait=null;
  function content(){try{return frame.contentWindow?.pilotContent;}catch{return null;}}
  function ready(){
    if(content())return Promise.resolve(content());
    if(readyWait)return readyWait;
    readyWait=new Promise((resolve,reject)=>{
      const start=performance.now();
      const poll=setInterval(()=>{if(content()){clearInterval(poll);resolve(content());}else if(performance.now()-start>12000){clearInterval(poll);readyWait=null;reject(new Error('Reader loading timed out'));}},60);
    });return readyWait;
  }
  function syncWorkspaceLook(){
    if(frame.contentDocument?.documentElement)frame.contentDocument.documentElement.dataset.workspaceLook='paper';
  }
  function syncPalette(){content()?.palette(body.dataset.palette);syncWorkspaceLook();}
  new MutationObserver(syncPalette).observe(body,{attributes:true,attributeFilter:['data-palette']});
  frame.addEventListener('load',()=>{readyWait=null;syncPalette();});
  function historyFor(id,replace=false){
    const url=new URL(location.href);if(id==='title')url.searchParams.delete('chapter');else url.searchParams.set('chapter',id);
    if(url.href!==location.href)history[replace?'replaceState':'pushState']({pilot:id},'',url);
  }
  function selected(id){
    document.querySelectorAll('[data-route]').forEach(b=>{if(b.dataset.route===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    document.querySelectorAll('.film-tab').forEach(b=>{if(id==='demo')b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    if(chapters.includes(id)){lastContent=id;window.fwmShell.selectChapter(id);}
    $('#resume-chapter').textContent='Resume '+(labels[resumeTo]||'Preview');
    $('#resume-chapter').hidden=current!=='menu'||!resumeTo;
  }
  function suspend(){video.pause();content()?.suspend();}
  function pauseFilm(){video.pause();if(video.currentTime===0)$('#film-play').hidden=false;}
  async function animate(frames,opts){if(reduced.matches)return;try{await curtain.animate(frames,{...opts,fill:'forwards'}).finished;}catch{}}
  async function transition(id,action){
    const token=epoch,film=id==='demo'||current==='demo';
    curtain.dataset.kind=film?'film':(chapters.includes(current)&&chapters.includes(id)?'chapter':'menu');
    curtain.querySelector('span').textContent=film?'FIGHT WORLD MODEL / DEMO FILM':labels[id];
    curtain.style.visibility='visible';curtain.style.pointerEvents='auto';
    if(film){await animate([{opacity:0,clipPath:'inset(0)'},{opacity:1,clipPath:'inset(0)'}],{duration:230,easing:'ease-out'});}
    else await animate([{clipPath:'polygon(0 0,0 0,0 100%,0 100%)',opacity:1},{clipPath:'polygon(0 0,67% 0,51% 100%,0 100%)',opacity:1,offset:.55},{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',opacity:1}],{duration:150,easing:'cubic-bezier(.7,0,.25,1)'});
    if(token!==epoch)return;
    await action();
    if(token!==epoch)return;
    // Keep a brief true black frame before revealing the film room.
    if(film&&!reduced.matches)await new Promise(r=>setTimeout(r,110));
    if(film)await animate([{opacity:1,clipPath:'inset(0)'},{opacity:0,clipPath:'inset(0)'}],{duration:280,easing:'ease-out'});
    else await animate([{clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',opacity:1},{clipPath:'polygon(55% 0,100% 0,100% 100%,39% 100%)',opacity:1,offset:.45},{clipPath:'polygon(100% 0,100% 0,100% 100%,100% 100%)',opacity:1}],{duration:180,easing:'cubic-bezier(.2,.75,.3,1)'});
    curtain.getAnimations().forEach(a=>a.cancel());curtain.style.visibility='hidden';curtain.style.pointerEvents='none';
  }
  async function commit(id,writeHistory){
    if(chapters.includes(id)){
      const api=await ready();syncPalette();pauseFilm();
      $('#film-view').hidden=true;frame.hidden=false;$('#reader-error').hidden=true;
      window.fwmShell.showReader();
      if((current==='menu'&&resumeTo===id)||(current==='demo'&&filmOrigin===id))api.resume();else api.setChapter(id);
      current=id;resumeTo=id;selected(id);api.focusHeading();
    }else if(id==='demo'){
      if(current!=='demo'){filmOrigin=current;filmResumeTo=resumeTo;}
      content()?.suspend();frame.hidden=true;$('#film-view').hidden=false;$('#reader-error').hidden=true;
      window.fwmShell.showReader();current='demo';resumeTo='demo';selected(id);
      $('#film-return').textContent='Return to '+(filmOrigin==='menu'?'Menu':filmOrigin==='title'?'Opening':labels[filmOrigin]);
      $('#film-title').tabIndex=-1;$('#film-title').focus({preventScroll:true});
    }else if(id==='menu'){
      if(current==='demo'&&filmOrigin==='menu')resumeTo=filmResumeTo;
      else if(chapters.includes(current)||current==='demo')resumeTo=current;
      suspend();current='menu';window.fwmShell.showMenu();selected(lastContent);
    }else{
      suspend();current='title';resumeTo=null;window.fwmShell.showTitle();selected(null);
    }
    if(writeHistory)historyFor(id);
    $('#announcement').textContent=(labels[id]||id)+' open.';
  }
  async function request(id,{history:writeHistory=true}={}){
    if(!labels[id])return;
    if(id===current&&!running){if(chapters.includes(id))content()?.focusHeading();return;}
    pending={id,writeHistory};if(running)return;
    running=true;body.dataset.navigating='true';
    while(pending){const task=pending;pending=null;
      try{await transition(task.id,()=>commit(task.id,task.writeHistory));}
      catch(error){console.error(error);curtain.getAnimations().forEach(a=>a.cancel());curtain.style.visibility='hidden';curtain.style.pointerEvents='none';window.fwmShell.showReader();frame.hidden=true;$('#film-view').hidden=true;$('#reader-error').hidden=false;$('#reader-retry').focus();}
    }
    running=false;delete body.dataset.navigating;
  }
  window.fwmPilot={
    open:id=>request(id),menu:()=>request('menu'),resume:()=>request(resumeTo||lastContent),resumeAvailable:()=>Boolean(resumeTo),
    onMenu(){if(current==='title'){current='menu';historyFor('menu');}},
    onTitle(){epoch++;pending=null;suspend();current='title';resumeTo=null;$('#film-view').hidden=true;$('#resume-chapter').hidden=true;historyFor('title');curtain.getAnimations().forEach(a=>a.cancel());curtain.style.visibility='hidden';curtain.style.pointerEvents='none';},
    state:()=>({current,lastContent,resumeTo,loading:!content(),navigating:running})
  };
  document.querySelectorAll('[data-route]').forEach(b=>b.addEventListener('click',()=>request(b.dataset.route)));
  document.querySelectorAll('[data-demo]').forEach(b=>b.addEventListener('click',()=>request('demo')));
  $('#resume-chapter').addEventListener('click',()=>request(resumeTo||lastContent));
  $('#film-return').addEventListener('click',()=>request(filmOrigin));
  $('#reader-retry').addEventListener('click',()=>{readyWait=null;frame.src='reader.html?v=chapter-headings-56';request(lastContent);});
  $('#film-play').addEventListener('click',()=>{video.play().then(()=>$('#film-play').hidden=true).catch(()=>{video.controls=true;$('#film-play').hidden=true;video.focus();});});
  video.addEventListener('play',()=>$('#film-play').hidden=true);
  video.addEventListener('ended',()=>{$('#film-play').hidden=false;});
  $('#film-fullscreen').addEventListener('click',()=>{if(video.requestFullscreen)video.requestFullscreen().catch(()=>{});else video.webkitEnterFullscreen?.();});
  addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==frame.contentWindow)return;
    if(e.data?.type==='fwm-pilot-ready'){syncPalette();if(current==='title'||current==='menu'||current==='demo')content()?.suspend();}
    if(e.data?.type==='fwm-pilot-menu')request('menu');
    if(e.data?.type==='fwm-pilot-route')request(e.data.chapter);
  });
  addEventListener('popstate',()=>{const id=new URLSearchParams(location.search).get('chapter')||'title';request(labels[id]?id:'title',{history:false});});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();});
  // A cinematic demo is opt-in; no forced autoplay or mandatory viewing.
  const initial=new URLSearchParams(location.search).get('chapter');
  if(initial&&labels[initial])request(initial,{history:false});
  else ready().then(api=>api.suspend()).catch(()=>{});
})();
