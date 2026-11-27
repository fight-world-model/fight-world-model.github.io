(() => {
  const session = document.querySelector('#start-session');
  const cover = session.closest('.white');
  const start = document.querySelector('#start');
  const slider = document.querySelector('#session-wipe');
  const scrub = document.querySelector('#session-scrub');
  const output = document.querySelector('#session-progress');
  const operation = document.querySelector('#session-operation');
  const command = document.querySelector('#session-command');
  const status = document.querySelector('#session-status');
  const base = document.querySelector('#session-base');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const text = 'fwm run --interactive';
  const layers = ['grid','state','action','proxy'];
  const path = name => 'media/start-session/'+name+'.webp';
  const stages = [
    [0,'grid','Opening render session',0],
    [510,'grid','Compiling interaction proxy',12],
    [800,'state','Placing fighter states',42],
    [1080,'action','Encoding the action window',72],
    [1390,'proxy','Encoding health',94]
  ];
  let generation=0, timer=0;
  function showProgress(value) {
    session.style.setProperty('--progress', value + '%');
    output.value = String(value).padStart(3, '0') + '%';
  }
  function wipe(value) {
    showProgress(value);
    session.classList.toggle('frame-ready', value === 100);
    session.style.setProperty('--wipe',value+'%');
    session.style.setProperty('--grip',value<5?'-5%':value>95?'-95%':'-50%');
    for (const control of [scrub, slider]) {
      control.value = value;
      control.setAttribute('aria-valuetext', value + '% fighter illustration revealed');
    }
    const label = value === 100 ? 'frame ready' : 'proxy → frame';
    if (status.textContent !== label) status.textContent = label;
  }
  function ready() {
    base.src=path('proxy');command.textContent=text;
    operation.textContent='rendering combat';
    wipe(0);
    session.classList.add('ready');
    slider.disabled=scrub.disabled=false;
    if (reduce.matches) {
      wipe(100);
      return;
    }
    const begin = performance.now() + 320;
    function render(now) {
      const t = reduce.matches ? 1 : Math.min(1, Math.max(0, (now - begin) / 1500));
      const value = Math.round(100 * t * t * (3 - 2 * t));
      if (slider.valueAsNumber !== value) wipe(value);
      if (t < 1) timer = requestAnimationFrame(render);
    }
    timer = requestAnimationFrame(render);
  }
  async function openSession() {
    const version=++generation;
    start.hidden=true;session.hidden=false;cover.classList.add('session-open');
    session.classList.remove('ready', 'handled');
    slider.disabled=scrub.disabled=true;wipe(0);
    base.src=path('grid');command.textContent='';status.textContent='initializing';
    operation.textContent='compiling interaction proxy';
    document.querySelector('#session-heading').focus({preventScroll:true});
    if (cover.getBoundingClientRect().bottom > innerHeight - 12) {
      cover.scrollIntoView({ block: 'nearest' });
    }
    try {
      await Promise.all([document.querySelector('.session-fighters').decode(), ...layers.map(name=>{
        const image=new Image();image.src=path(name);return image.decode();
      })]);
    } catch {
      if(version===generation)status.textContent='Preview unavailable. Close the session and try again.';
      return;
    }
    if(version!==generation)return;
    if(reduce.matches){ready();return;}
    const begin=performance.now();
    let previous=-1;
    function compile(now) {
      if(version!==generation)return;
      const elapsed=now-begin;
      if(elapsed>=1680||reduce.matches){ready();return;}
      command.textContent=text.slice(0,Math.min(text.length,Math.floor(elapsed/20)));
      const current=stages.findLastIndex(([at])=>elapsed>=at);
      if(current!==previous && current>=0){
        const [,layer,label,percent]=stages[current];
        base.src=path(layer);status.textContent=label;
        showProgress(percent);previous=current;
      }
      timer=requestAnimationFrame(compile);
    }
    timer=requestAnimationFrame(compile);
  }
  function closeSession() {
    generation++;cancelAnimationFrame(timer);
    session.hidden=true;cover.classList.remove('session-open');start.hidden=false;
    start.focus({preventScroll:true});
  }
  start.setAttribute('aria-controls',session.id);
  start.addEventListener('click',openSession);
  for (const control of [scrub, slider]) {
    control.addEventListener('pointerdown', () => cancelAnimationFrame(timer));
    control.addEventListener('input', () => {
      cancelAnimationFrame(timer);
      session.classList.add('handled');
      wipe(control.valueAsNumber);
    });
  }
  document.querySelector('#session-close').addEventListener('click',closeSession);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!session.hidden&&session.contains(document.activeElement))closeSession();
  });
})();

