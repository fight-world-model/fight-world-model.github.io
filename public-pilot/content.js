(() => {
  const ids=['interactive-preview','lab','rules','method','results'];
  const root=document.documentElement;
  const scrollPositions=new Map();
  let active='interactive-preview';
  const pauseMedia=()=>document.querySelectorAll('video').forEach(video=>video.pause());
  const setChapter=id=>{
    if(!ids.includes(id))return false;
    if(active!==id){scrollPositions.set(active,scrollY);pauseMedia();}
    // Close only transient reference popovers; selections and render state survive.
    const archive=document.querySelector('.archive');
    if(archive&&!archive.hidden)archive.querySelector('header button').click();
    root.dataset.pilotChapter=id;root.dataset.pilotSuspended='false';
    const previous=active;active=id;
    if(previous!==id)scrollTo(0,scrollPositions.get(id)||0);
    dispatchEvent(new Event('resize'));
    return true;
  };
  window.pilotContent={
    setChapter,
    suspend(){scrollPositions.set(active,scrollY);root.dataset.pilotSuspended='true';pauseMedia();},
    resume(){root.dataset.pilotSuspended='false';scrollTo(0,scrollPositions.get(active)||0);dispatchEvent(new Event('resize'));},
    palette(value){root.dataset.pilotPalette=value;},
    focusHeading(){const h=document.querySelector('#'+active+' h2');h.tabIndex=-1;h.focus({preventScroll:true});},
    state(){return {active,scroll:scrollY,positions:Object.fromEntries(scrollPositions)};}
  };
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const openHistory=document.querySelectorAll('.history-archive[open]');
    if(openHistory.length){openHistory.forEach(history=>history.open=false);event.preventDefault();return;}
    const archive=document.querySelector('.archive');
    const session=document.querySelector('#start-session');
    if((archive&&!archive.hidden)||(!session.hidden&&session.contains(document.activeElement))||document.fullscreenElement)return;
    event.preventDefault();parent.postMessage({type:'fwm-pilot-menu'},location.origin);
  },true);
  // Own same-document chapter links without navigating away from the persistent reader.
  document.addEventListener('click',event=>{
    document.querySelectorAll('.history-archive[open]').forEach(history=>{if(!history.contains(event.target))history.open=false;});
    const a=event.target.closest('a');if(!a||a.target==='_blank')return;
    const id=a.hash.slice(1);if(!ids.includes(id))return;
    event.preventDefault();parent.postMessage({type:'fwm-pilot-route',chapter:id},location.origin);
  });
  // Subtle, single confirmation slip, confined to selected controls, never the figures.
  document.addEventListener('click',event=>{
    const b=event.target.closest('.gallery-games button,.gallery-groups button,.gallery-modes button,.rule-choices button,.eval-tabs button');
    if(b&&!matchMedia('(prefers-reduced-motion: reduce)').matches)b.animate([
      {boxShadow:'3px 3px 0 var(--pilot-accent)'},{boxShadow:'6px 3px 0 var(--pilot-accent)',offset:.35},{boxShadow:'3px 3px 0 var(--pilot-accent)'}
    ],{duration:150,easing:'steps(1,end)'});
  });
  // Logs are derived only from the selected replay's recorded samples.
  const rules=document.getElementById('rules');
  const lastLogs=new Map();
  let selectedDamage=0,lastReplay=null;
  const damageOptions=[{value:'0.5',icon:'damage-down-b',name:'Damage Down',tone:'down'}, {value:'1.0',icon:'normal-damage-b',name:'Normal Damage',tone:'neutral'}, {value:'1.5',icon:'damage-up-b',name:'Damage Up',tone:'up'}];
  window.fwmRuleItem=item=>item.slug==='damage'?{...item,...window.FWMDamageVariants[damageOptions[selectedDamage].value]}:item;
  const histories=[...rules.querySelectorAll('.player-rail')].map(rail=>{
    const box=document.createElement('section');box.className='state-history';
    box.setAttribute('aria-label','Recorded state history for P'+rail.dataset.player);
    const heading=document.createElement('h4');const list=document.createElement('ol');
    const archive=document.createElement('details');archive.className='history-archive';
    const summary=document.createElement('summary');summary.textContent='Earlier events';
    const archiveList=document.createElement('div');archiveList.className='history-records';
    archive.append(summary,archiveList);
    box.append(heading,list,archive);
    const trace=document.createElement('section');trace.className='hp-trace';
    trace.innerHTML='<h4>HEALTH</h4><b></b><svg viewBox="0 0 100 30" role="img"><line x1="0" x2="100" y1="29" y2="29"/><path/></svg><small></small>';
    const effect=document.createElement('section');effect.className='rule-effect';
    effect.innerHTML='<h4>EFFECTS</h4><div class="effect-badge"><svg viewBox="0 0 64 64" aria-hidden="true"><use/></svg><i aria-hidden="true">—</i></div><b></b><p></p><small>REPLAY RULE</small>';
    effect.setAttribute('aria-label','Rule effect for P'+rail.dataset.player);
    rail.append(box,effect,trace);return {heading,list,trace,effect,archive,summary,archiveList};
  });
  function showEffect(effect,item,slot,charges){
    // Charge count follows the author-confirmed rule and recorded hit onsets.
    const key=item.slug+':'+slot,signature=key+':'+charges+':'+selectedDamage;if(effect.dataset.key===signature)return;
    effect.dataset.key=signature;
    const configurations={
      'damage:0':[damageOptions[selectedDamage].icon,damageOptions[selectedDamage].name,'Damage ×'+damageOptions[selectedDamage].value,damageOptions[selectedDamage].tone],
      'immunity:1':['protected',charges>0?'Protected':'Depleted',charges+' / 2 charges',charges>0?'guard':'neutral'],
      'lifesteal:0':['life-steal','Life Steal','On-hit recovery','heal']
    };
    const [icon,name,detail,tone]=configurations[key]||['','No modifier','Baseline','neutral'];
    effect.dataset.tone=tone;effect.dataset.empty=String(!icon);
    effect.querySelector('use').setAttribute('href','public-pilot/ui-icons/effects.svg#'+icon);
    effect.querySelector('b').textContent=name;effect.querySelector('p').textContent=detail;
    effect.querySelector('small').textContent=icon?(item.slug==='damage'?damageOptions[selectedDamage].value+'× REPLAY':'REPLAY RULE'):'—';
    effect.title=item.slug==='immunity'&&slot===1?'Two protection charges; each of the first two recorded hits consumes one charge.':'';
  }
  function selectDamage(index){
    selectedDamage=index;
    rules.querySelectorAll('[data-damage-choice]').forEach(button=>{
      const active=Number(button.dataset.damageChoice)===index;
      button.setAttribute('aria-pressed',String(active));
      button.closest('.gallery-lanes>div').classList.toggle('inspected-lane',active);
    });
    if(lastReplay?.item.slug==='damage')rules.dispatchEvent(new Event('fwm-damage-select'));
  }
  function decorateLanes(){
    const labels=rules.querySelectorAll('.gallery-lanes>div>b');
    labels.forEach((label,i)=>{
      if(label.querySelector('button'))return;
      const option=damageOptions[i];if(!option)return;
      label.dataset.effectTone=option.tone;
      const button=document.createElement('button');button.type='button';button.dataset.damageChoice=i;
      button.setAttribute('aria-label','Inspect '+option.value+'× damage: '+option.name);
      button.setAttribute('aria-pressed',String(i===selectedDamage));
      const marker=document.createElement('strong');marker.className='lane-selection-label';marker.textContent='SELECTED';
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('aria-hidden','true');
      const use=document.createElementNS('http://www.w3.org/2000/svg','use');
      use.setAttribute('href','public-pilot/ui-icons/effects.svg#'+option.icon);svg.append(use);
      const text=document.createElement('span');text.textContent=option.value+'× · '+option.name;
      button.append(svg,text,marker);label.replaceChildren(button);
      button.addEventListener('click',()=>selectDamage(i));
      button.addEventListener('keydown',event=>{
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
        event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?2:(i+(event.key==='ArrowLeft'?2:1))%3;
        rules.querySelector('[data-damage-choice="'+next+'"]').focus();selectDamage(next);
      });
      label.parentElement.classList.toggle('inspected-lane',i===selectedDamage);
      label.parentElement.dataset.effectTone=option.tone;
    });
  }
  new MutationObserver(decorateLanes).observe(rules.querySelector('.gallery-lanes'),{childList:true,subtree:true});
  decorateLanes();
  function historyRows(group){
    return group.rows.map((event,index)=>{
      const row=document.createElement('li');row.dataset.frame=group.frame;row.dataset.kind=event.kind.toLowerCase();row.dataset.tone=event.tone;
      const time=document.createElement('time');time.textContent=index===0?'F'+String(group.frame).padStart(3,'0'):'';
      const label=document.createElement('span');label.className='history-message';
      const tag=document.createElement('em');tag.className='history-kind';tag.textContent=event.kind;
      label.append(tag,document.createTextNode(event.text));row.append(time,label);return row;
    });
  }
  function updateHistory({detail:{item,frame}}){
    lastReplay={item,frame};
    item=window.fwmRuleItem(item);
    rules.dataset.damageTelemetry='recorded';
    rules.dataset.damageMultiplier=damageOptions[selectedDamage].value;
    rules.dataset.replayCase=item.slug;
    rules.dataset.replayFrame=frame;
    if(item.slug==='immunity')rules.querySelector('.rule-note').textContent='Two protection charges negate the first two hits. Each hit consumes one charge; later hits reduce health.';
    histories.forEach(({heading,list,trace,effect,archive,summary,archiveList},slot)=>{
      const view=FWMStateHistory.describe(item,frame,slot);
      showEffect(effect,item,slot,view.charges);
      const states=item.proxyState||[],end=Math.min(frame,states.length-1),start=Math.max(0,end-23);
      const hp=states[end]?.[slot*2];
      trace.querySelector('b').textContent=hp==null?'--':hp+'%';
      const samples=states.slice(start,end+1);
      trace.querySelector('path').setAttribute('d',samples.map((state,i)=>{
        const x=100*(i+23-(samples.length-1))/23,y=28-26*state[slot*2]/100;
        return (i?'L':'M')+x.toFixed(2)+','+y.toFixed(2);
      }).join(' '));
      trace.dataset.endFrame=end;
      trace.querySelector('small').textContent='F'+String(start).padStart(3,'0')+' - '+String(end).padStart(3,'0');
      trace.querySelector('svg').setAttribute('aria-label','Recorded HP, frames '+start+' to '+end+', current '+hp+' percent');
      heading.textContent=item.slug==='damage'?'STATE HISTORY · '+damageOptions[selectedDamage].value+'×':'STATE HISTORY';
      heading.title=item.slug==='damage'?'States for the selected '+damageOptions[selectedDamage].value+'× replay; HP is sampled from the proxy HUD.':'Recorded states for this replay.';
      const signature=item.slug+JSON.stringify(view.groups);if(lastLogs.get(slot)===signature)return;
      if(list.dataset.case!==item.slug){archive.open=false;archiveList.scrollTop=0;}
      const previousFrame=Number(list.dataset.frame);
      const animate=list.dataset.case===item.slug&&frame===previousFrame+1&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
      const oldGroup=list.dataset.group;
      list.dataset.frame=frame;list.dataset.case=item.slug;list.dataset.group=view.current?.id||'';
      list.replaceChildren(...(view.current?historyRows(view.current):[]));
      if(animate&&oldGroup!==view.current?.id)list.firstElementChild?.classList.add('new-event');
      const earlier=view.groups.filter(group=>group!==view.current);
      summary.textContent='Earlier events · '+earlier.length;
      archive.hidden=!earlier.length;
      const savedScroll=archiveList.scrollTop;
      archiveList.replaceChildren(...earlier.map(group=>{
        const block=document.createElement('ol');block.append(...historyRows(group));return block;
      }));
      archiveList.scrollTop=savedScroll;
      lastLogs.set(slot,signature);
    });
  }
  rules.addEventListener('fwm-replay-frame',updateHistory);
  const initialCase=galleryCases.find(item=>item.group==='Rules');
  if(initialCase)updateHistory({detail:{item:initialCase,frame:0}});
  root.dataset.pilotReady='true';
  parent.postMessage({type:'fwm-pilot-ready'},location.origin);
})();
