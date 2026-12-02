/* Keep the existing replay/controller geometry and derive logs from the same frame. */
(() => {
  const section=document.querySelector('#lab'),cache=new WeakMap(),enriched=new WeakMap();
  // Approved Results layout; narrow screens keep the established responsive arrangement.
  section.dataset.combatLayout='horizontal';
  const panels=[...section.querySelectorAll('.player-rail')].map(rail=>{
    const health=document.createElement('section');health.className='combat-health';
    health.innerHTML='<h4>HEALTH</h4><b></b><svg viewBox="0 0 120 22" role="img"><path/></svg><small></small><div class="estimated-hp" role="img" aria-label="Approximate remaining health from proxy HUD"><i></i></div>';
    const history=document.createElement('section');history.className='state-history combat-history';
    history.setAttribute('aria-label',`State history for P${rail.dataset.player}`);
    history.innerHTML='<header><h4>STATE HISTORY</h4><small></small></header><div class="combat-recent"></div><details class="history-archive"><summary>Earlier events</summary><div class="history-records"></div></details>';
    rail.append(health,history);
    return {health,history,};
  });
  function groupNode(group){
    const list=document.createElement('ol');
    for(const [i,event] of group.rows.entries()){
      const li=document.createElement('li');li.dataset.frame=group.frame;li.dataset.tone=event.tone;
      const time=document.createElement('time');time.textContent=i?'':'F'+String(group.frame).padStart(3,'0');
      const text=document.createElement('span');text.className='history-message';
      const tag=document.createElement('em');tag.className='history-kind';tag.textContent=event.kind;
      if(event.detail)li.title=event.detail;
      text.append(tag,document.createTextNode(event.text));li.append(time,text);list.append(li);
    }
    return list;
  }
  section.addEventListener('fwm-replay-frame',({detail:{item,frame}})=>{
    if(!enriched.has(item))enriched.set(item,{...item,telemetry:window.FWMCombatTelemetry?.[item.slug],hud:window.FWMTekkenHUD?.[item.slug],engineEvents:window.FWMTekkenEvents?.[item.slug]});
    item=enriched.get(item);
    if(!cache.has(item))cache.set(item,[0,1].map(slot=>FWMCombatHistory.build(item,slot,(item,slot,f)=>controllerFrame(item,slot,f).label)));
    section.dataset.replayFrame=frame;section.dataset.replayCase=item.slug;
    panels.forEach(({health,history},slot)=>{
      const model=cache.get(item)[slot],groups=FWMCombatHistory.at(model,frame),hp=FWMCombatHistory.health(item,frame,slot);
      const estimate=item.hud?.frames[frame]?.[slot];
      health.dataset.estimated=String(estimate!=null&&hp==null);
      if(estimate!=null)health.style.setProperty('--estimated-hp',(estimate*100)+'%');
      health.querySelector('b').textContent=hp==null?'—':hp+model.unit;
      health.querySelector('small').textContent=estimate!=null&&hp==null?'Proxy estimate':hp==null?'Not in this export':model.unit?'Recorded HP · %':'Recorded HP · points';
      health.title=estimate!=null?'Approximate visible health-bar fill sampled from the proxy video, not engine HP.':'';
      const svg=health.querySelector('svg'),samples=Array.from({length:frame+1},(_,f)=>FWMCombatHistory.health(item,f,slot));
      // A trace of the observed range, not a guessed percentage/max-health bar.
      const values=samples.filter(Number.isFinite),max=Math.max(...values,1),min=Math.min(...values,0);
      svg.hidden=hp==null;svg.style.visibility=hp==null?'hidden':'visible';
      svg.setAttribute('aria-label',`Recorded HP through frame ${frame}`);
      svg.querySelector('path').setAttribute('d',samples.map((v,i)=>v==null?'':`${i&&samples[i-1]!=null?'L':'M'}${(i/Math.max(frame,1)*120).toFixed(2)},${(20-18*(v-min)/(max-min||1)).toFixed(2)}`).join(' '));
      const count=section.dataset.combatLayout==='horizontal'&&matchMedia('(min-width:1101px)').matches?5:3;
      const key=item.slug+':'+count+':'+JSON.stringify(groups);
      history.querySelector('header small').textContent='F'+String(frame).padStart(3,'0');
      if(history.dataset.key===key)return;
      const archive=history.querySelector('details');
      if(history.dataset.case!==item.slug){archive.open=false;history.dataset.case=item.slug;}
      history.dataset.key=key;
      const recent=groups.slice(-count),earlier=groups.slice(0,-count);
      const current=history.querySelector('.combat-recent');
      current.replaceChildren(...recent.map(groupNode));current.scrollTop=current.scrollHeight;
      archive.hidden=!earlier.length;
      archive.querySelector('summary').textContent='Earlier events · '+earlier.length;
      const records=archive.querySelector('.history-records'),scroll=records.scrollTop;
      records.replaceChildren(...earlier.map(groupNode));records.scrollTop=scroll;
    });
  });
  // Handles paused/reduced-motion entry as well as an already playing reader.
  section.dispatchEvent(new Event('fwm-replay-refresh'));
})();
