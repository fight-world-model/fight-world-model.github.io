/* Ordinary combat telemetry. Source HP units are preserved. Hit markers identify
   the receiving player, not an invented attacker, move, or damage formula. */
(function(root){
  const row=(kind,text,tone='neutral')=>({kind,text,tone});
  const health=(item,f,slot)=>item.telemetry?item.telemetry.frames[f]?.hp[slot]:item.players?item.players[f]?.[slot+2]:item.proxyState?.[f]?.[slot*2];
  const hit=(item,f,slot)=>item.telemetry?item.telemetry.frames[f]?.hit[slot]:Boolean(item.proxyState?.[f]?.[slot*2+1]);
  function recordedEvents(item){
    const groups=[];
    for(const [index,event] of (item.engineEvents?.events||[]).entries()){
      const actor=`P${event.actor_slot+1}`,id=`native-${index}`;
      let frame=event.frame_24,rows=[];
      if(event.type==='damage'){
        const target=`P${event.target_slot+1}`;
        rows=[row('HIT',`${actor} → ${target} · ${event.kind==='block_damage'?'Chip damage':'Hit confirmed'}`),
          row('STATE',`${target} −${event.hp_loss} HP`,'damage')];
      }else if(event.type==='block'){
        // The source actor is the defender for block transitions.
        rows=[row('BLOCK',`${actor} guarded vs P${event.opponent_slot+1}`,'guard')];
      }else if(event.type==='heat_active'){
        frame=event.start_frame_24;
        rows=[row('STATE',`${actor} · Heat ${event.started_before_clip?'already active':event.activation_observed_in_clip?'activated':'active'}`)];
        // A clipped interval is not an observed state termination.
        if(event.end_observed_in_clip&&!event.end_is_clip_boundary&&event.end_frame_24_exclusive<item.engineEvents.frameCount){
          groups.push({id:id+'-end',frame:event.end_frame_24_exclusive,rows:[row('STATE',`${actor} · Heat ended`)]});
        }
      }
      if(rows.length){
        rows.forEach(r=>r.detail=`Recorded event · ${event.evidence}`);
        groups.push({id,frame,rows});
      }
    }
    return groups;
  }
  function build(item,slot,readAction){
    const length=Math.max(item.players?.length||0,item.proxyState?.length||0,item.readouts?.length||0);
    const unit=item.players?'':'%',groups=[];
    let previousAction,interaction=null;
    for(let f=0;f<length;f++){
      const rows=[],hp=health(item,f,slot);
      if(f===0)rows.push(row('STATE',hp==null?(item.hud?'HP shown from proxy HUD':'HP not in this export'):`P${slot+1} · Initial HP ${hp}${unit}`));
      const requests=item.telemetry?.frames[f]?.requests[slot];
      if(requests){
        for(const r of requests){
          const entry=row(r.kind==='clear'?'EVENT':'INPUT',r.kind==='clear'?'Pending request cleared':r.command||r.symbol);
          entry.detail=`Native request ${r.id} · ${r.symbol}`;rows.push(entry);
        }
      }else{
        const action=readAction(item,slot,f);
        if(action!==previousAction&&action){
          const input=Boolean(item.players||item.inputSlot===`P${slot+1}`);
          if(action!=='—'||(f>0&&previousAction&&previousAction!=='—'))rows.push(row(input?'INPUT':'STATE',action==='—'?'Input released':action));
        }
        previousAction=action;
      }
      if(rows.length)groups.push({id:'state-'+f,frame:f,rows});
      // Both player histories show the shared interaction and its consequences.
      // Snapshots keep animated HP updates together while supporting exact rewind.
      const onsets=[0,1].filter(s=>hit(item,f,s)&&!hit(item,f-1,s));
      const changed=[0,1].filter(s=>f>0&&health(item,f,s)!=null&&health(item,f-1,s)!=null&&health(item,f,s)!==health(item,f-1,s));
      if(onsets.length||changed.length){
        const continuing=interaction&&!onsets.length&&(interaction.updated===f-1||interaction.victims.some(s=>hit(item,f,s)));
        if(!continuing)interaction={id:'event-'+f,frame:f,base:[0,1].map(s=>health(item,Math.max(0,f-1),s)),victims:onsets,changed:new Set(),updated:f};
        interaction.updated=f;changed.forEach(s=>interaction.changed.add(s));
        const eventRows=interaction.victims.map(s=>row('HIT',`P${s+1} · Hit reaction`));
        for(const s of interaction.changed){
          const from=interaction.base[s],to=health(item,f,s);
          eventRows.push(row('STATE',`P${s+1} HP ${from}${unit} → ${to}${unit}`,to<from?'damage':'heal'));
        }
        groups.push({id:interaction.id,frame:interaction.frame,at:f,rows:eventRows});
      }
    }
    groups.push(...recordedEvents(item));
    return {groups,unit,length};
  }
  function at(model,frame){
    const latest=new Map();
    for(const group of model.groups)if((group.at??group.frame)<=frame)latest.set(group.id,group);
    return [...latest.values()].sort((a,b)=>a.frame-b.frame);
  }
  const api={build,at,health};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FWMCombatHistory=api;
})(typeof window!=='undefined'?window:globalThis);
