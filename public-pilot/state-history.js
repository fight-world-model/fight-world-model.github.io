/* Replay presentation model. HP values are recorded percentages, not engine damage.
 * Immunity's two charges are author-confirmed; consumption is mapped to the first
 * two recorded hit onsets. No unrecorded damage amounts, ratios or timestamps. */
(function(root){
  const line=(kind,text,tone='neutral')=>({kind,text,tone});
  const hpLine=(slot,from,to,protectedHit=false)=>line('STATE',
    `P${slot+1} HP ${from}% → ${to}%${from===to?' · unchanged':''}`,
    to<from?'damage':to>from?'heal':protectedHit?'guard':'neutral');
  function describe(item,requestedFrame,slot){
    const states=item.proxyState||[];
    const frame=Math.max(0,Math.min(requestedFrame,states.length-1));
    if(!states.length)return {groups:[],current:null,charges:null};
    const multiplier=item.damageMultiplier||'1.0';
    const damageRule=(multiplier==='0.5'?'Damage Down':multiplier==='1.5'?'Damage Up':'Normal Damage')+' · ×'+multiplier;
    const groups=[],initial=[line('STATE',`P${slot+1} HP ${states[0][slot*2]}%`)];
    let charges=item.slug==='immunity'?2:null,interaction=null;
    if(item.slug==='immunity'&&slot===1)initial.push(line('EFFECT','Protected · 2 charges','guard'));
    if(item.slug==='lifesteal'&&slot===0)initial.push(line('EFFECT','Life Steal · On-hit recovery','heal'));
    if(item.slug==='damage'&&slot===0)initial.push(line('RULE',damageRule));
    groups.push({id:'initial',frame:0,rows:initial});
    for(let f=0;f<=frame;f++){
      const state=states[f],previous=states[f-1];
      const action=item.readouts?.[f];
      if(slot===0&&item.inputSlot==='P1'&&action&&action!=='—'&&action!==item.readouts?.[f-1]){
        groups.push({id:'input-'+f,frame:f,rows:[line('INPUT',action)]});
      }
      if(!previous)continue;
      // These three rule replays document P1 attacking P2; P2's hit flag supplies timing.
      if(state[3]&&!previous[3]){
        const before=charges,blocked=item.slug==='immunity'&&charges>0;
        if(blocked)charges--;
        interaction={id:'hit-'+f,frame:f,base:[previous[0],previous[2]],blocked,before,after:charges,rows:[]};
        groups.push(interaction);
      }
      if(interaction){
        const rows=[line('HIT','P1 → P2 · Hit reaction')];
        if(item.slug==='immunity'){
          if(interaction.blocked){
            rows.push(line('EFFECT','Damage Negated','guard'));
            rows.push(line('STATE',`Charges ${interaction.before} → ${interaction.after}${interaction.after===0?' · Depleted':''}`,'guard'));
          }else rows.push(line('RULE','Protection depleted · Hit resolved'));
          rows.push(hpLine(1,interaction.base[1],state[2],interaction.blocked));
        }else if(item.slug==='lifesteal'){
          rows.push(line('EFFECT','Life Steal triggered','heal'));
          rows.push(hpLine(1,interaction.base[1],state[2]));
          rows.push(hpLine(0,interaction.base[0],state[0]));
        }else{
          rows.push(line('RULE',damageRule));
          rows.push(hpLine(1,interaction.base[1],state[2]));
        }
        interaction.rows=rows;
        interaction.endFrame=f;
      }
    }
    return {groups,current:interaction||groups[groups.length-1],charges};
  }
  const api={describe};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.FWMStateHistory=api;
})(typeof window!=='undefined'?window:globalThis);
