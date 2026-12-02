/* Once-per-tab entry: short title signal by default; montage retained for comparison. */
(() => {
  const root=document.documentElement,layer=document.querySelector('.intro-film');
  if(!root.dataset.intro)return;
  const impactVariant=root.dataset.introVariant==='impact';
  const directVariant=root.dataset.introVariant==='direct';
  const seenKey=directVariant?'fwm-intro-seen-direct-v1':impactVariant?'fwm-intro-seen-impact-v30':'fwm-intro-seen';
  const video=layer.querySelector('video'),experience=document.querySelector('#experience');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let done=false,finished=false,started=false,deadline,watchdog;
  layer.inert=false;experience.inert=true;window.fwmGlitch.stop();
  function remember(){try{sessionStorage.setItem(seenKey,'1');}catch{}}
  function finish(){
    if(finished)return;finished=true;
    window.fwmRecovery.cancel();delete root.dataset.intro;
    layer.querySelector('.intro-title-signal')?.remove();
    layer.inert=true;experience.inert=false;
    video.pause();video.removeAttribute('src');video.load();
    window.fwmShell.finishIntro();
    document.querySelector('#advance').focus({preventScroll:true});
    window.removeEventListener('keydown',key,true);
    window.removeEventListener('wheel',wheel,true);
    document.removeEventListener('visibilitychange',visibility);
    reduced.removeEventListener('change',reduce);
  }
  function end(animate=true){
    if(done){if(!animate)finish();return;}done=true;remember();clearTimeout(deadline);clearTimeout(watchdog);video.pause();
    if(animate&&started&&!reduced.matches){root.dataset.intro='leaving';window.fwmRecovery.play({host:layer,blackHold:120,loadingCue:false,onDone:finish});}
    else finish();
  }
  function key(e){if(['Escape','Enter',' ','ArrowDown','PageDown'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();end(false);}}
  function wheel(e){e.preventDefault();e.stopImmediatePropagation();if(Math.abs(e.deltaY)>24)end(false);}
  function visibility(){if(document.hidden)end(false);}
  function reduce(){if(reduced.matches)end(false);}
  window.addEventListener('keydown',key,true);
  window.addEventListener('wheel',wheel,{capture:true,passive:false});
  document.addEventListener('visibilitychange',visibility);
  reduced.addEventListener('change',reduce);
  layer.querySelector('button').addEventListener('click',()=>end(false));
  if(directVariant){
    layer.setAttribute('aria-label','Title signal');
    // Decode the actual title and portrait before the short reveal. A bounded
    // wait keeps a failed asset from holding navigation behind the overlay.
    const artwork=[...document.querySelectorAll('.cover-plane > .duo,.cover-plane > .titlebox h1 img')];
    Promise.race([
      Promise.all([window.fwmRecovery.ready,...artwork.map(img=>img.decode().catch(()=>{}))]),
      new Promise(resolve=>setTimeout(resolve,600))
    ]).then(()=>{
      if(done||finished)return;
      started=true;remember();root.dataset.intro='leaving';
      window.fwmRecovery.play({host:layer,blackHold:120,loadingCue:false,playbackRate:1460/920,onDone:()=>{done=true;finish();}});
    });
    return;
  }
  video.addEventListener('playing',()=>{
    if(done){video.pause();return;}started=true;remember();root.dataset.intro='playing';clearTimeout(deadline);
    clearTimeout(watchdog);watchdog=setTimeout(()=>end(false),4200);
  });
  video.addEventListener('ended',()=>end());
  video.addEventListener('error',()=>end(false));
  // Never hold the page behind a failed/slow video or autoplay policy.
  deadline=setTimeout(()=>end(false),1000);
  video.muted=true;video.src=impactVariant?'assets/intro-impact-v30.mp4':'assets/intro-letterbox-v31.mp4';
  video.play().catch(()=>end(false));
})();
