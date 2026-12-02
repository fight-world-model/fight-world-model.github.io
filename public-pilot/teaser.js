(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const body = document.body;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const commands = [...document.querySelectorAll('[data-chapter]')];
  const descriptions = {
    'interactive-preview': ['INTERACTIVE PREVIEW', 'Change the fighter. Change the arena.\nKeep the interaction.'],
    lab: ['RESULTS GALLERY', 'New identities. New environments.\nExplore customizable combat.'],
    rules: ['RULE CUSTOMIZATION', 'Rewrite the rules of the fight.\nSee the consequences play out.'],
    method: ['BEHIND THE WORLD', 'From structured interaction\nto a rendered world.'],
    results: ['EVALUATION', 'Look beyond the spectacle.\nExamine the evidence.']
  };
  let generation = 0;
  let selected = 0;
  let transitionLock = false;
  let queuedCut = null;
  let glassRaf = 0;
  let resumeGlass = null;
  let researchPalette = "duel";
  let stateSince=performance.now(),gestureUntil=0;
  const timers = new Set();
  function later(fn, ms) {
    const token = generation;
    const id = setTimeout(() => { timers.delete(id); if (token === generation) fn(); }, ms);
    timers.add(id);
  }
  function cancelPending({preserveScene=false}={}) {
    window.fwmRecovery.cancel();
    generation++;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    cancelAnimationFrame(glassRaf);
    resumeGlass=null;
    if(!preserveScene)clearGlass();
    window.fwmGlitch.stopImpact();
    window.fwmMotion.stop();
    delete body.dataset.beat;
    delete body.dataset.hitstop;
    delete body.dataset.glassPhase;
    $('.cut-wipe').classList.remove('active');
    transitionLock = false;
    queuedCut = null;
  }
  function setState(state) {
    stateSince=performance.now();
    body.dataset.state = state;
    if(state==='chapter')cancelAnimationFrame(glassRaf);
    if(state==='menu' && resumeGlass)resumeGlass();
    if(state==='menu')window.fwmPilot?.onMenu();
    $('.command').inert = state !== 'menu';
    $('.cover-plane').inert = state !== 'idle';
    $('#menu-toggle').textContent = state === 'idle' ? 'Open menu' : 'Back to title';
    if (state !== 'idle') window.fwmGlitch.stop();
  }
  function select(index, focus = false) {
    selected = (index + commands.length) % commands.length;
    commands.forEach((link, i) => link.classList.toggle('selected', i === selected));
    const [title, description] = descriptions[commands[selected].dataset.chapter];
    $('#chapter-label').textContent = title;
    $('#chapter-description').innerText = description;
    if (focus) commands[selected].focus({ preventScroll: true });
  }
  function enter(focus = false) {
    if(document.documentElement.dataset.intro||document.documentElement.dataset.recovery)return;
    if (body.dataset.state !== 'idle') return;
    const artwork=$('.pose.'+body.dataset.variant);
    if(!artwork.complete || !artwork.naturalWidth || !window.fwmMenuArt.loaded){
      const token=generation;
      Promise.all([artwork.decode(),window.fwmMenuArt.ready]).then(()=>{if(token===generation)enter(focus);}).catch(()=>{$('#announcement').textContent='Character artwork could not load. Please refresh.';});
      return;
    }
    cancelPending();
    window.fwmGlitch.stop();
    window.fwmGlitch.burst();
    // Entering preserves the original cover-cut/title registration animations.
    body.dataset.state = 'entering';
    window.fwmMotion.start();
    $('.cover-plane').inert = true;
    $('#menu-toggle').textContent = 'Back to title';
    later(() => {
      if (motion.matches) return;
      beat('contact');
      if (body.dataset.variant === 'fist') {body.dataset.hitstop='true';window.fwmMotion.hold(85);later(()=>delete body.dataset.hitstop,85);shatter();}
    }, motion.matches ? 0 : 650);
    later(() => {
      if (!motion.matches) beat(body.dataset.variant === 'fist' ? 'break' : 'reveal');
    }, motion.matches ? 0 : 880);
    later(() => {
      setState('menu');
      select(selected, focus);
      $('#announcement').textContent = 'Chapter menu open. Choose Preview, Results, Rules, Method or Evaluation.';
    }, motion.matches ? 0 : 1510);
  }
  function reset(focus = false) {
    cancelPending();
    $('#chapter-view').hidden = true;
    $('#experience').inert = false;
    window.fwmPilot?.onTitle();
    setState('idle');
    window.fwmGlitch.start();
    if (focus) $('#advance').focus({ preventScroll: true });
  }
  function returnTitle(focus=false){
    if(body.dataset.state==='returning')return;
    if(body.dataset.state!=='menu'||motion.matches){reset(focus);return;}
    // Hold the exact final pose and glass until the signal-black recovery covers them.
    cancelPending({preserveScene:true});window.fwmGlitch.stop();
    setState('returning');$('#experience').inert=true;
    // Tear the outgoing scene first; assemble the title only after the glitch.
    window.fwmGlitch.impact({x:innerWidth*.5,y:innerHeight*.45});
    later(()=>window.fwmGlitch.impact({x:innerWidth*.6,y:innerHeight*.62}),85);
    later(()=>{
      window.fwmGlitch.stopImpact();
      $('#menu-toggle').textContent='Open menu';
      window.fwmRecovery.play({onDone:()=>{reset(focus);gestureUntil=performance.now()+400;}});
    },170);
  }
  function cut(fn) {
    if (transitionLock) { queuedCut = fn; return; }
    transitionLock = true;
    $('.cut-wipe').classList.remove('active');
    void $('.cut-wipe').offsetHeight;
    $('.cut-wipe').classList.add('active');
    later(fn, motion.matches ? 0 : 235);
    later(() => {
      $('.cut-wipe').classList.remove('active');
      transitionLock = false;
      const next = queuedCut;
      queuedCut = null;
      if (next) cut(next);
    }, motion.matches ? 1 : 540);
  }
  function openChapter(link) { window.fwmPilot?.open(link.dataset.chapter); }
  function backToMenu() { window.fwmPilot?.menu(); }
  commands.forEach((link, index) => {
    link.addEventListener('pointerenter', () => select(index));
    link.addEventListener('focus', () => select(index));
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openChapter(link);
    });
  });
  const palettes = [...document.querySelectorAll('[data-palette-choice]')];
  function rememberOptions(){
    const url=new URL(location.href);
    url.searchParams.set('palette',body.dataset.palette);
    url.searchParams.set('cover',body.dataset.cover);
    ['take','art','glass','composition','look'].forEach(key=>url.searchParams.delete(key));
    if(body.dataset.motion==='flow')url.searchParams.set('motion','flow');else url.searchParams.delete('motion');
    history.replaceState(null,'',url);
  }
  function palette(name){
    body.dataset.palette=name;
    palettes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.paletteChoice===name)));
    syncResearchTheme();
    if(resumeGlass && body.dataset.state==='menu')shatter(true);
    rememberOptions();
  }
  palettes.forEach(b=>b.addEventListener('click',()=>palette(b.dataset.paletteChoice)));
  function syncResearchTheme(){
    const doc=$('#chapter-frame').contentDocument;
    if(!doc)return;
    doc.documentElement.dataset.publicPalette=researchPalette;
    document.querySelectorAll('[data-reader-palette]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.readerPalette===researchPalette)));
    if(!doc.getElementById('public-theme')){
      const css=doc.createElement('link');css.id='public-theme';css.rel='stylesheet';css.href=new URL('research-theme.css?v=6',document.baseURI).href;doc.head.append(css);
      const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.position='absolute';svg.setAttribute('aria-hidden','true');
      // Linear ink separation: map blue to red while preserving neutral grays.
      svg.innerHTML='<defs><filter id="public-red-ink" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 1 0 0  .15 1 -.15 0 0  .95 0 .05 0 0  0 0 0 1 0"/></filter></defs>';
      doc.body.append(svg);
      const original=doc.querySelector('.white .panorama>img');
      if(original){
        const overlay=doc.createElement('div');overlay.className='public-arena-ink';overlay.setAttribute('aria-hidden','true');
        const image=doc.createElement('img');image.alt='';image.src=original.src;overlay.append(image);original.parentElement.append(overlay);
        new MutationObserver(()=>{image.src=original.src;}).observe(original,{attributes:true,attributeFilter:['src']});
      }
    }
  }
  document.querySelectorAll('[data-reader-palette]').forEach(b=>b.addEventListener('click',()=>{researchPalette=b.dataset.readerPalette;syncResearchTheme();}));
  $('#chapter-frame').addEventListener('load',syncResearchTheme);
  // Selected public direction. Legacy experiment URLs cannot override this baseline.
  const options=new URLSearchParams(location.search);
  body.dataset.cover='subdued-deep';
  Object.assign(body.dataset,{variant:'fist',motion:'cut',art:'print',glass:'portrait',composition:'left'});

  if(['red','klein'].includes(options.get('palette')))body.dataset.palette=options.get('palette');
  palettes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.paletteChoice===body.dataset.palette)));
  rememberOptions();
  $('#advance').addEventListener('click', () => enter(true));
  $('.brand').addEventListener('click', e => { e.preventDefault(); returnTitle(true); });
  $('#menu-toggle').addEventListener('click', () => body.dataset.state === 'idle' ? enter(true) : returnTitle(true));
  $('#back-menu').addEventListener('click', backToMenu);
  let wheelTotal = 0;
  let wheelTime = 0;
  window.addEventListener('wheel', event => {
    const state=body.dataset.state;
    if (!['idle','menu','returning'].includes(state)||event.ctrlKey||!event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY)||body.dataset.navigating)return;
    event.preventDefault();
    const now=performance.now(),gap=now-wheelTime;wheelTime=now;
    if(state==='returning'||now<gestureUntil||now-stateSince<350){wheelTotal=0;return;}
    // Ignore momentum until the gesture settles after a reverse transition.
    if(gestureUntil&&gap<180){wheelTotal=0;return;}gestureUntil=0;
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
    if(gap>200||Math.sign(delta)!==Math.sign(wheelTotal))wheelTotal=0;
    wheelTotal+=delta;
    if(state==='idle'&&wheelTotal>24){wheelTotal=0;enter();}
    else if(state==='menu'&&wheelTotal < -72){wheelTotal=0;returnTitle();}
  }, { passive: false });
  let touchY = 0;
  $('.cover-plane').addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
  $('.cover-plane').addEventListener('touchmove', e => { if (touchY - e.touches[0].clientY > 28) { e.preventDefault(); enter(); } }, { passive: false });
  let returnTouch=null;
  $('#experience').addEventListener('touchstart',e=>{
    returnTouch=body.dataset.state==='menu'&&e.touches.length===1&&!body.dataset.navigating?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;
  },{passive:true});
  $('#experience').addEventListener('touchend',e=>{
    if(returnTouch&&e.changedTouches.length&&body.dataset.state==='menu'){
      const t=e.changedTouches[0],dy=t.clientY-returnTouch.y;
      if(dy>64&&dy>Math.abs(t.clientX-returnTouch.x)&&performance.now()-stateSince>350)returnTitle();
    }returnTouch=null;
  },{passive:true});
  $('#experience').addEventListener('touchcancel',()=>returnTouch=null,{passive:true});
  function keyboard(event) {
    if (event.key === 'Escape') {
      if(document.fullscreenElement)return;
      if (body.dataset.state === 'chapter') backToMenu();
      else if (body.dataset.state==='menu' && window.fwmPilot?.resumeAvailable())window.fwmPilot.resume();
      else if (body.dataset.state !== 'idle') returnTitle(true);
      return;
    }
    if (body.dataset.state === 'idle' && ['ArrowDown','PageDown'].includes(event.key)) { event.preventDefault(); enter(true); }
    else if (body.dataset.state === 'idle' && event.code === 'Space' && !event.target.closest('button,a')) { event.preventDefault(); enter(true); }
    else if (body.dataset.state === 'menu' && ['ArrowDown','ArrowUp'].includes(event.key)) { event.preventDefault(); select(selected + (event.key === 'ArrowDown' ? 1 : -1), true); }
  }
  window.addEventListener('keydown', keyboard);
  const canvas = $('#glass');
  const ctx = canvas.getContext('2d');
  function clearGlass() { ctx.clearRect(0,0,canvas.width,canvas.height); }
  function contactPoint() {
    const image = $('.pose.'+body.dataset.variant);
    const rect = image.getBoundingClientRect();
    const ratio = image.naturalWidth / image.naturalHeight;
    const h = Math.min(rect.height,rect.width/ratio), w = h*ratio;
    // Coordinates inside the object-fit image: palm/fist raised beside the face.
    return {x:rect.right-w+w*.31,y:rect.bottom-h+h*(body.dataset.variant==='fist'?.47:.36)};
  }
  function beat(name) {
    if (motion.matches || body.dataset.state==='idle') return;
    body.dataset.beat = name;
    if(body.dataset.variant!=="fist")window.fwmGlitch.impact(contactPoint());
    later(() => { if(body.dataset.beat===name)delete body.dataset.beat; },330);
  }
  function shatter(settled=false) {
    cancelAnimationFrame(glassRaf);
    if (motion.matches) return;
    if (!window.fwmMenuArt.loaded) {
      window.fwmMenuArt.ready.then(() => {
        if (['menu','entering'].includes(body.dataset.state)) shatter(settled);
      }).catch(() => {});
      return;
    }
    const width = innerWidth, height = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const {x:cx,y:cy} = contactPoint();
    const artwork=$('.pose.'+body.dataset.variant),box=artwork.getBoundingClientRect();
    const aspect=artwork.naturalWidth/artwork.naturalHeight,ph=Math.min(box.height,box.width/aspect),pw=ph*aspect;
    const portrait={left:box.right-pw,top:box.bottom-ph,width:pw,height:ph};
    const {cracks,dust,shards,extent}=window.makeFracture(width,height,{x:cx,y:cy},portrait);
    // Reflection contains the visible portrait, so fragments have mass and edges.
    const reflection=document.createElement('canvas');reflection.width=width;reflection.height=height;
    const rc=reflection.getContext('2d');rc.fillStyle='#0d1113';rc.fillRect(0,0,width,height);
    const stripe=$('.stage-stripe'), matrix=new DOMMatrix(getComputedStyle(stripe).transform);
    rc.save();rc.translate(stripe.offsetLeft+stripe.offsetWidth/2,stripe.offsetTop+stripe.offsetHeight/2);
    rc.transform(matrix.a,matrix.b,matrix.c,matrix.d,0,0);rc.fillStyle=getComputedStyle(stripe).backgroundColor;
    rc.fillRect(-stripe.offsetWidth/2,-stripe.offsetHeight/2,stripe.offsetWidth,stripe.offsetHeight);rc.restore();
    const currentImage=$('.pose.'+body.dataset.variant), bounds=currentImage.getBoundingClientRect();
    const ratio=currentImage.naturalWidth/currentImage.naturalHeight;
    const ih=Math.min(bounds.height,bounds.width/ratio),iw=ih*ratio;
    const source=$('.pose-frame').classList.contains('motion-active')?$('.pose-motion'):window.fwmMenuArt.canvas;
    rc.drawImage(source,bounds.right-iw,bounds.bottom-ih,iw,ih);
    const shade=rc.createLinearGradient(0,height*.7,0,height);shade.addColorStop(0,'#0b0e1000');shade.addColorStop(1,'#0b0e10');rc.fillStyle=shade;rc.fillRect(0,0,width,height);
    function trace(points) {
      ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
    }
    function drawCracks(alpha) {
      ctx.lineJoin='miter';ctx.lineCap='butt';
      // A dark edge under the silver hairline gives the fracture material depth.
      for(const crack of cracks) {
        trace(crack.points);ctx.strokeStyle=`rgba(3,9,14,${alpha*.42})`;ctx.lineWidth=crack.weight+1.8;ctx.stroke();
        trace(crack.points);ctx.strokeStyle=`rgba(216,228,232,${alpha*Math.min(.85,crack.brightness+.15)})`;ctx.lineWidth=crack.weight*1.25;ctx.stroke();
        ctx.lineWidth=crack.weight*.75;ctx.strokeStyle=`rgba(247,249,241,${alpha*.8})`;
        for(const glint of crack.glints){trace(glint);ctx.stroke();}
      }
      for(const grain of dust){ctx.fillStyle=`rgba(233,241,236,${alpha*grain.alpha})`;ctx.fillRect(grain.x,grain.y,grain.size,grain.size);}
    }
    // Facets stay fixed in screen space. Only the image behind each pane refracts.
    const release=.23;
    const start=performance.now()-(settled?1200:0);
    const channels=['#ff2947','#17e9ee'].map(color=>{
      const c=document.createElement('canvas');c.width=width;c.height=height;
      const x=c.getContext('2d');x.drawImage(reflection,0,0);x.globalCompositeOperation='multiply';x.fillStyle=color;x.fillRect(0,0,width,height);
      return c;
    });
    const panes=shards.filter(s=>s.points.some(p=>p.x>-width*.1&&p.x<width*1.1&&p.y>-height*.1&&p.y<height*1.1));
    function panePath(pane){trace(pane.points);ctx.closePath();}
    const prismatic=body.dataset.glass==='prism';
    let previousFrame=0, refreshed=body.dataset.motion==='cut';
    function refreshReflection(){
      // Once the portrait settles, use its final registered pixels for the held mirror.
      rc.fillStyle='#0d1113';rc.fillRect(0,0,width,height);
      rc.save();rc.translate(stripe.offsetLeft+stripe.offsetWidth/2,stripe.offsetTop+stripe.offsetHeight/2);rc.transform(matrix.a,matrix.b,matrix.c,matrix.d,0,0);
      rc.fillStyle=getComputedStyle(stripe).backgroundColor;rc.fillRect(-stripe.offsetWidth/2,-stripe.offsetHeight/2,stripe.offsetWidth,stripe.offsetHeight);rc.restore();
      const b=currentImage.getBoundingClientRect(),h=Math.min(b.height,b.width/ratio),w=h*ratio;
      rc.drawImage(window.fwmMenuArt.canvas,b.right-w,b.bottom-h,w,h);rc.fillStyle=shade;rc.fillRect(0,0,width,height);
      channels.forEach((c,i)=>{const x=c.getContext('2d');x.globalCompositeOperation='source-over';x.drawImage(reflection,0,0);x.globalCompositeOperation='multiply';x.fillStyle=i?'#17e9ee':'#ff2947';x.fillRect(0,0,width,height);});
    }
    // Short packets follow actual jagged crack paths outward from the punch.
    const radialPaths=cracks.filter(c=>Math.hypot(c.points[0].x-cx,c.points[0].y-cy)<2)
      .filter((c,i)=>i%2===0).map(c=>{
        let distance=0;
        const segments=c.points.slice(1).map((b,i)=>{const a=c.points[i],length=Math.hypot(b.x-a.x,b.y-a.y),start=distance;distance+=length;return {a,b,length,start};});
        return {segments,length:distance};
      }).filter(p=>p.length>height*.25);
    function radialGlitch(t){
      const beats=t<1.3?[t,t-.23]:[(t-1.3)%7.8-4.6];
      for(let k=0;k<radialPaths.length;k++)for(const beat of beats){
        if(t>=1.3&&k%4!==Math.floor((t-1.3)/7.8)%4)continue;
        const age=beat-k*.018;
        if(age<0||age>.72)continue;
        const path=radialPaths[k],travel=Math.min(path.length,Math.hypot(width,height)*.8);
        const head=age/.72*travel,tail=head-(55+k*7),alpha=Math.sin(Math.PI*age/.72)*.72;
        for(const segment of path.segments){
          const from=Math.max(0,tail-segment.start),to=Math.min(segment.length,head-segment.start);
          if(to<=from)continue;
          const ux=(segment.b.x-segment.a.x)/segment.length,uy=(segment.b.y-segment.a.y)/segment.length;
          const nx=-uy,ny=ux,half=2+(k%3),split=2.5+(k%3);
          const a={x:segment.a.x+ux*from,y:segment.a.y+uy*from},b={x:segment.a.x+ux*to,y:segment.a.y+uy*to};
          ctx.save();trace([{x:a.x+nx*half,y:a.y+ny*half},{x:b.x+nx*half,y:b.y+ny*half},{x:b.x-nx*half,y:b.y-ny*half},{x:a.x-nx*half,y:a.y-ny*half}]);ctx.closePath();ctx.clip();
          ctx.globalCompositeOperation='screen';ctx.globalAlpha=alpha;
          ctx.drawImage(channels[0],nx*split+ux*2,ny*split+uy*2);
          ctx.drawImage(channels[1],-nx*split-ux*2,-ny*split-uy*2);
          ctx.restore();
          ctx.save();ctx.globalAlpha=alpha;ctx.lineWidth=1;
          trace([a,b]);ctx.translate(nx*1.4,ny*1.4);trace([a,b]);ctx.strokeStyle='#17e9ee';ctx.stroke();
          ctx.translate(-nx*2.8,-ny*2.8);trace([a,b]);ctx.strokeStyle='#ff2947';ctx.stroke();ctx.restore();
        }
      }
    }
    // A few stable glass regions act as apertures for horizontal signal tears.
    // No radial wobble, drifting pane, easing or elastic return.
    const candidates=panes.filter(p=>{
      const x=(p.x-portrait.left)/pw,y=(p.y-portrait.top)/ph;
      const area=Math.abs(p.points.reduce((sum,a,i)=>{const b=p.points[(i+1)%p.points.length];return sum+a.x*b.y-b.x*a.y;},0))/2;
      return x>0&&x<1.05&&y>.08&&y<.9&&area>pw*ph*.002&&area<pw*ph*.18&&(((x-.53)/.17)**2+((y-.29)/.13)**2)>1;
    });
    const glitchRegions=[];
    for(const [x,y] of [[.20,.25],[.86,.31],[.22,.49],[.82,.64],[.45,.72]]){
      const pane=candidates.filter(p=>!glitchRegions.includes(p)).sort((a,b)=>
        Math.hypot((a.x-portrait.left)/pw-x,(a.y-portrait.top)/ph-y)-Math.hypot((b.x-portrait.left)/pw-x,(b.y-portrait.top)/ph-y))[0];
      if(pane)glitchRegions.push(pane);
    }
    function fragmentGlitch(t){
      if(t<.45||!glitchRegions.length)return;
      const clock=t-.45,cycle=Math.floor(clock/2.65),phase=clock%2.65;
      for(let region=0;region<3;region++){
        const age=phase-region*.025;
        if(age<0||age>.29)continue;
        const frame=Math.floor(age/.045);
        if(frame===2||frame===5)continue; // dropped frames, not a decaying oscillation
        const pane=glitchRegions[(cycle*2+region)%glitchRegions.length];
        const top=Math.max(portrait.top,Math.min(...pane.points.map(p=>p.y)));
        const bottom=Math.min(portrait.top+ph,Math.max(...pane.points.map(p=>p.y)));
        const span=bottom-top;
        if(span<8)continue;
        ctx.save();panePath(pane);ctx.clip();
        const direction=(cycle+region)%2?-1:1;
        for(let band=0;band<4;band++){
          const line=(.16+band*.21+((frame*3+band)%4)*.035)% .92;
          const y=top+span*line;
          const thickness=band===1?Math.min(27,span*.16):3+(band+frame)%4*2;
          const dx=direction*[17,-25,11,32][(band+frame)%4]*Math.max(.65,Math.min(1,pw/650));
          ctx.save();ctx.beginPath();ctx.rect(0,y,width,thickness);ctx.clip();
          ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
          ctx.drawImage(reflection,dx,0);
          // Horizontal +/- RGB registration echoes the original title glitch.
          ctx.globalCompositeOperation='screen';ctx.globalAlpha=.85;
          ctx.drawImage(channels[0],dx-5,0);ctx.drawImage(channels[1],dx+5,0);
          ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.22;
          ctx.fillStyle=band%2?'#eef0e5':'#070b10';ctx.fillRect(0,y,width,1);
          ctx.restore();
        }
        ctx.restore();
      }
    }
    function draw(now) {
      if(body.dataset.state==='idle'||body.dataset.state==='chapter'||motion.matches)return;
      if(document.hidden){glassRaf=requestAnimationFrame(draw);return;}
      const t=Math.max(0,(now-start)/1000);
      if(t>1 && now-previousFrame<40){glassRaf=requestAnimationFrame(draw);return;}
      previousFrame=now;
      if(!refreshed && body.dataset.state==='menu'){refreshReflection();refreshed=true;}
      ctx.clearRect(0,0,width,height);
      const bend=Math.min(1,Math.max(0,(t-release)/.12));
      body.dataset.glassPhase=t<release?'cracked':'refracted';
      // Protect the menu with a soft spatial mask, not a full-screen noise overlay.
      const field=ctx.createLinearGradient(width*.32,0,width*.61,0);
      field.addColorStop(0,'#ffffff00');field.addColorStop(1,'#ffffffff');
      if(bend>0)for(let i=0;i<panes.length;i++){
        const pane=panes[i], depth=pane.tone;
        // A: restrained radial refraction. B: organized diagonal steps with
        // stronger displacement on hair/shoulder. Facial displacement reduces smoothly.
        const band=Math.floor((pane.y/height)*7);
        const faceDistance=((pane.x-(portrait.left+pw*.57))/(pw*.24))**2+((pane.y-(portrait.top+ph*.32))/(ph*.20))**2;
        const opticalStrength=1-.72*Math.exp(-faceDistance);
        const dx=(prismatic?(band%2?1:-1)*(8+depth*15):Math.cos(pane.angle)*(3+depth*8))*bend*opticalStrength;
        const dy=(prismatic?(Math.floor(pane.x/width*6)%3-1)*(4+depth*5):Math.sin(pane.angle)*(2+depth*5))*bend*opticalStrength;
        const zoom=1+bend*(depth-.5)*(prismatic?.035:.015)*opticalStrength;
        ctx.save();panePath(pane);ctx.clip();
        // Different optical offsets, fixed pane boundaries. No falling or flight.
        ctx.translate(pane.x,pane.y);ctx.rotate((depth-.5)*(prismatic?.009:.004)*bend*opticalStrength);ctx.scale(zoom,zoom);ctx.translate(-pane.x,-pane.y);
        ctx.globalAlpha=1;ctx.drawImage(reflection,dx,dy);
        ctx.globalAlpha=1;
        const wash=ctx.createLinearGradient(pane.x-100,pane.y-160,pane.x+100,pane.y+160);
        wash.addColorStop(0,`rgba(120,188,255,${.018+depth*.045})`);wash.addColorStop(.48,'#ffffff00');wash.addColorStop(1,`rgba(243,187,222,${depth*.025})`);
        ctx.fillStyle=wash;ctx.fillRect(0,0,width,height);
        ctx.restore();
        // Only one long edge catches colored light; keep most glass colorless.
        if(depth>.64){
          const a=pane.points[0],b=pane.points[1];
          ctx.save();trace([a,b]);ctx.strokeStyle=`rgba(20,228,241,${.10+depth*.17})`;ctx.lineWidth=1.5;ctx.stroke();ctx.translate(-1.4,.6);ctx.strokeStyle='rgba(247,41,78,.19)';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
        }
      }
      fragmentGlitch(t);
      ctx.save();ctx.beginPath();ctx.arc(cx,cy,extent*Math.min(1,t/.045),0,Math.PI*2);ctx.clip();drawCracks(t<release?1:.62);ctx.restore();
      radialGlitch(t);
      // Fade only the overlay toward the navigation; the fracture remains on the portrait.
      ctx.globalCompositeOperation='destination-in';ctx.fillStyle=field;ctx.fillRect(0,0,width,height);ctx.globalCompositeOperation='source-over';
      if(t<.03){ctx.fillStyle=`rgba(234,232,223,${.32*(1-t/.03)})`;ctx.fillRect(0,0,width,height);}
      glassRaf=requestAnimationFrame(draw);
    }
    resumeGlass=()=>{cancelAnimationFrame(glassRaf);glassRaf=requestAnimationFrame(draw);};
    resumeGlass();
  }
  window.addEventListener('resize',()=>{
    if(resumeGlass && ['menu','entering'].includes(body.dataset.state))shatter(true);else clearGlass();
  });
  motion.addEventListener('change', () => { if (body.dataset.state === 'entering') {cancelPending();setState('menu');} else if(body.dataset.state==='returning'&&motion.matches)reset(true); });
  select(0);
  window.fwmShell={
    finishIntro(){gestureUntil=performance.now()+400;stateSince=performance.now();window.fwmGlitch.start();},
    showReader(){if(body.dataset.state==='entering')cancelPending();setState('chapter');$('#experience').inert=true;$('#chapter-view').hidden=false;},
    showMenu(){ $('#chapter-view').hidden=true;$('#experience').inert=false;setState('menu');if(!resumeGlass)shatter(true);select(selected,true); },
    showTitle(){ reset(true); },
    selectChapter(id){ const i=commands.findIndex(a=>a.dataset.chapter===id);if(i>=0)select(i); }
  };
  // Inspection hooks report state only; all controls use the same public handlers.
  window.teaserState = () => ({state:body.dataset.state,variant:body.dataset.variant,palette:body.dataset.palette,motion:body.dataset.motion,art:body.dataset.art,glass:body.dataset.glass,selected:commands[selected].dataset.chapter});
})();
