/* Motion over the original Figure 2: original pixels, icons and layout are unchanged. */
(() => {
  const chapter=document.querySelector('#method'),figure=chapter?.querySelector('.overview'),diagram=figure?.querySelector('.diagram');
  if(!diagram||new URLSearchParams(parent.location.search).get('method')==='classic')return;
  figure.classList.add('trace-study');
  const ns='http://www.w3.org/2000/svg',create=(name,attrs={})=>{const el=document.createElementNS(ns,name);for(const [k,v]of Object.entries(attrs))el.setAttribute(k,v);return el};
  const svg=create('svg',{viewBox:'0 0 2400 1372',class:'method-motion','aria-hidden':'true'});
  svg.innerHTML='<defs><mask id="method-light"><rect width="2400" height="1372" fill="white"/><g class="method-context"/><g class="method-focus"/></mask></defs><rect class="method-veil" width="2400" height="1372" mask="url(#method-light)"/><g class="method-paths"/><g class="method-accents"/>';
  // Compose the fixed layout from disjoint regions of the original raster.
  // Keep the native image's sampling; clip old compiler pixels out before drawing
  // the translated region. Small decorations all reuse one SVG image definition.
  const compilerShift=24,compilerLeft=526+compilerShift,compilerRight=2377;
  const original=diagram.querySelector('img'),defs=svg.querySelector('defs');
  defs.append(create('image',{id:'method-figure-source',href:original.src,width:2400,height:1372}));
  const baseClip=create('clipPath',{id:'method-base-region',clipPathUnits:'objectBoundingBox'});
  baseClip.append(create('path',{d:`M0 0H1V1H0Z M${504/2400} ${18/1372}H${2364/2400}V${556/1372}H${504/2400}Z`,'clip-rule':'evenodd'}));
  const compilerClip=create('clipPath',{id:'method-compiler-region',clipPathUnits:'userSpaceOnUse'});
  compilerClip.append(create('path',{d:'M526 18H2340V556H526Z M2260 28H2340V78H2260Z','clip-rule':'evenodd'}));
  defs.append(baseClip,compilerClip);
  const art=create('g',{class:'method-layout-art'});
  const imageSlice=(x,y,w,h,dx=x,clipId)=>{
    const slice=create('svg',{x:dx,y,width:w,height:h,viewBox:`${x} ${y} ${w} ${h}`,overflow:'hidden'});
    const image=create('use',{href:'#method-figure-source'});
    if(clipId)image.setAttribute('clip-path',`url(#${clipId})`);
    slice.append(image);return slice;
  };
  art.append(create('rect',{x:504,y:18,width:compilerLeft-504,height:538,fill:'#fff'}),
    imageSlice(526,18,2364-compilerLeft,538,compilerLeft,'method-compiler-region'),imageSlice(2284,28,80,50));
  svg.insertBefore(art,svg.querySelector('.method-veil'));
  svg.dataset.compilerShift=compilerShift;
  // Paths use the same source coordinates as the figure. Translate only compiler
  // points; a vertical exit keeps its new x until it joins the unchanged renderer.
  function layoutPath(source){
    const tokens=source.match(/[MHV]|-?\d+(?:\.\d+)?/g);let y=0,result='';
    for(let i=0;i<tokens.length;){
      const op=tokens[i++];
      if(op==='M'){const x=Number(tokens[i++]);y=Number(tokens[i++]);result+=`M${x>=526&&y<=555?x+compilerShift:x} ${y}`}
      else if(op==='H'){const x=Number(tokens[i++]);result+=`H${x>=526&&y<=555?x+compilerShift:x}`}
      else if(op==='V'){y=Number(tokens[i++]);result+=`V${y}`}
      else throw new Error('Unsupported method route command: '+op);
    }
    return result;
  }
  // Idle registration belongs only to the raised window shadows, never the artwork.
  const shadows=create('g',{class:'method-idle-shadows'});
  svg.insertBefore(shadows,svg.querySelector('.method-paths'));
  const idle=create('g',{class:'method-idle-glitch'});
  const registered=create('g');
  idle.append(registered);svg.insertBefore(idle,svg.querySelector('.method-paths'));
  const routingBase=create('g',{class:'method-routing-base'});
  svg.insertBefore(routingBase,shadows);
  diagram.append(svg);
  const controls=document.createElement('div');controls.className='trace-controls';controls.innerHTML='<div class="trace-steps" role="group" aria-label="Method animation steps"></div><div class="trace-transport"><button class="trace-play" type="button">Ⅱ PAUSE</button><button class="trace-replay" type="button">↺ REPLAY</button></div>';
  diagram.before(controls);
  const line=document.createElement('div');line.className='trace-narration';
  line.setAttribute('aria-label','Current process');
  line.innerHTML='<span class="trace-narration-label">NOW</span><span class="trace-narration-text"></span>';
  controls.insertBefore(line,controls.querySelector('.trace-transport'));
  const boxes={engine:[19,19,485,536],compiler:[526,19,1851,536],renderer:[19,577,1403,777],identity:[1443,577,934,777],rules:[60,410,403,123],state:[60,85,403,145],actions:[60,248,403,145],records:[554,399,483,115],hud:[1080,399,396,115],raster:[1579,116,223,402],proxy:[1850,116,424,420],proxyInput:[404,652,306,320],entity:[747,652,305,320],arena:[1090,652,305,320],concat:[148,1024,802,85],dit:[60,1138,766,115],text:[60,1274,440,59],decode:[856,1163,99,89],output:[999,1038,398,294],identityField:[1490,666,835,208],charBind:[1490,912,835,144],arenaBind:[1490,1062,835,116],rope:[1490,1218,835,109]};
  boxes.compiler=[compilerLeft,19,compilerRight-compilerLeft,536];
  for(const key of ['records','hud','raster','proxy'])boxes[key][0]+=compilerShift;
  const connector=create('g',{class:'method-engine-connection'});
  svg.insertBefore(connector,svg.querySelector('.method-accents'));
  const parallel=[['M1037 174H1078M1476 174H1518V314H1576','#4dabb3'],['M1037 314H1078M1476 314H1576','#ce9443'],['M1037 455H1078M1476 455H1518V314H1576','#cc6379'],['M1802 314H1848']];
  const proxyToRenderer=[['M2044 532V565H556V648'],['M556 782V801M556 869V909M556 970V982H728V1022']];
  const render=[['M564 1079V1123H442V1137'],['M418 1301H492V1255'],['M359 1208H368M618 1208H650M824 1208H860M952 1208H995']];
  const refs=[['M899 782V801M899 869V909M899 970V982H728V1022'],['M1242 782V801M1242 869V909M1242 970V982H728']];
  const modes={
    overview:{label:'COMPLETE PATH',context:['engine','compiler','renderer','identity'],steps:[
      {name:'Execute',title:'Execute the combat.',text:'State, actions and executable rules determine the next state and the events that occurred.',focus:['engine'],paths:[['M262 230V248M262 393V410']],accents:[]},
      {name:'Compile',title:'Compile state and events into a visual proxy.',text:'Spatial layout, action windows and HUD updates are rasterized onto the same canvas.',focus:['compiler'],paths:parallel,accents:[[1882,145,111,8],[2048,145,110,8]]},
      {name:'Condition',title:'Bring interaction and appearance together.',text:'The interaction proxy, entity references, arena references and text condition the same video renderer.',focus:['proxy','proxyInput','entity','arena','concat','text'],paths:[...proxyToRenderer,...refs],accents:[]},
      {name:'Render',title:'Decode the video tokens.',text:'The diffusion transformer generates the visual outcome from the compiled interaction and appearance conditions.',focus:['concat','dit','text','decode','output'],paths:render,accents:[[415,1038,29,30],[767,1038,29,30]]}
    ]},
    appearance:{label:'APPEARANCE BRANCH',context:['renderer','identity'],steps:[
      {name:'Reference',title:'Choose character and arena appearance.',text:'The references change while the combat execution and interaction proxy are held fixed.',focus:['entity','arena','charBind','arenaBind'],paths:[['M1595 1007H1648M1595 1128H1648']],accents:[]},
      {name:'Bind identity',title:'The same identity slot links reference and fighter.',text:'A shared identity embedding associates character tokens with the corresponding fighter regions across proxy frames.',focus:['identityField','charBind','rope'],paths:[['M1730 1007H1744M1794 1007H1842M1866 973V986M1890 1007H1918M2085 1007H2141'],['M1735 727H1768V773H1784M1735 822H1768V773M1814 773H1848M1995 773H2010V721H2029M2010 773V813H2029']],accents:[[1520,727,18,18],[1880,752,18,18],[1924,997,22,22],[1664,709,55,37]]},
      {name:'Condition',title:'Appearance joins the unchanged interaction.',text:'Entity and arena tokens join the video and proxy tokens. Character identity remains bound to its entity, rather than a fixed screen position.',focus:['entity','arena','proxyInput','concat'],paths:[...refs,['M556 970V982H728']],accents:[[415,1038,91,30]]},
      {name:'Render',title:'New appearance, consistent identity.',text:'The recorded Naruto frames below show the same character reference carried across different poses.',focus:['concat','dit','decode','output'],paths:render,accents:[]}
    ]},
    rule:{label:'RULE BRANCH',context:['engine','compiler','renderer'],steps:[
      {name:'Intervene',title:'Change the rule before rendering.',text:'Edit the damage rule while keeping the initial state, actions and appearance references fixed.',focus:['rules'],paths:[['M262 393V410']],accents:[]},
      {name:'Update state',title:'A hit changes the event and the HUD.',text:'The engine applies the rule. Event records carry the resulting health into HUD updates and the compiled interaction proxy.',focus:['rules','records','hud','raster','proxy'],paths:[['M1037 455H1078M1476 455H1518V314H1576'],['M1802 314H1848']],accents:[[1120,473,43,9],[1705,240,64,6],[2048,145,110,8]]},
      {name:'Compile',title:'Pass the changed proxy to the renderer.',text:'The updated interaction proxy is encoded into proxy tokens; the appearance references remain unchanged.',focus:['proxy','proxyInput','concat'],paths:proxyToRenderer,accents:[[767,1038,125,30]]},
      {name:'Render',title:'Read the consequence in RGB.',text:'Compare the recorded proxy HUD and rendered health at frame 66 below. The rule takes effect through state, not an added visual effect.',focus:['concat','dit','decode','output'],paths:render,accents:[]}
    ]}
  };
  const editButtons=[...figure.querySelectorAll('[data-edit]')],steps=controls.querySelector('.trace-steps'),play=controls.querySelector('.trace-play'),replay=controls.querySelector('.trace-replay'),note=figure.querySelector('#figure-note');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),root=document.documentElement;
  let mode='overview',step=0,elapsed=0,playing=!reduced.matches,visible=false,raf=0,last=0;
  const duration=2800;
  const idleEnabled=queryIdle();
  function queryIdle(){return new URLSearchParams(parent.location.search).get('methodIdle')!=='off'}
  let idleTimer=0,clearTimer=0,idleKey='',burstSerial=0;
  const isActive=()=>visible&&!document.hidden&&root.dataset.pilotSuspended!=='true'&&root.dataset.pilotChapter==='method';
  const unit=()=>2400/Math.max(1,diagram.getBoundingClientRect().width);
  // Focus can describe a token or operation; depth is reserved for its actual window.
  const windowSteps={
    overview:[['engine'],['compiler'],['renderer'],['renderer']],
    appearance:[['renderer','identity'],['identity'],['renderer'],['renderer']],
    rule:[['engine'],['engine','compiler'],['compiler','renderer'],['renderer']]
  };
  // Secondary depth follows existing framed cards only, never a loose token/text region.
  const cardSteps={
    overview:[[],[],['proxyInput','entity','arena'],[]],
    appearance:[['entity','arena'],[],['proxyInput','entity','arena'],[]],
    rule:[['rules'],['records','hud'],['proxyInput'],[]]
  };
  const currentSurfaces=()=>[
    ...windowSteps[mode][step].map(key=>({key,depth:'window'})),
    ...cardSteps[mode][step].map(key=>({key,depth:'card'}))
  ];
  const shadowPath=(key,offset)=>{
    const [x,y,w,h]=boxes[key];
    if(key==='records'||key==='hud'){
      const r=9;
      // Follow both rounded lower corners of the publication card, not its bounding box.
      return `M${x+w} ${y+r+offset}h${offset}V${y+h-r+offset}q0 ${r} ${-r} ${r}H${x+r+offset}v${-offset}H${x+w-r}q${r} 0 ${r} ${-r}Z`;
    }
    return `M${x+w} ${y+offset}h${offset}v${h}H${x+offset}v-${offset}H${x+w}Z`;
  };
  function shadowMetrics(key,depth,u){
    let offset=depth==='card'?Math.min(5,2*u):Math.min(9,3.8*u);
    let shift=depth==='card'?Math.min(1.8,.85*u):Math.min(2.7,1.3*u);
    const travel=Math.min(2.5,u);
    // Reserve room for the connector lane even at the farthest RGB displacement.
    const budget=key==='compiler'?12:['proxyInput','entity','arena'].includes(key)?8:Infinity;
    const scale=Math.min(1,(budget-travel)/(offset+2*shift));
    offset*=scale;shift*=scale;
    return {offset,shift,extent:offset+2*shift+travel};
  }
  // Leave the original arrowhead unobstructed. Trim each disconnected route at
  // its destination, including short final legs, so packets never overshoot a tip.
  function arrowStem(source){
    const stems=[];
    for(const segment of source.match(/M[^M]+/g)||[]){
      const tokens=segment.match(/[MHV]|-?\d+(?:\.\d+)?/g),points=[];
      let x=0,y=0;
      for(let i=0;i<tokens.length;){
        const op=tokens[i++];
        if(op==='M'){x=Number(tokens[i++]);y=Number(tokens[i++])}
        else if(op==='H')x=Number(tokens[i++]);
        else if(op==='V')y=Number(tokens[i++]);
        points.push([x,y]);
      }
      let remaining=14;
      while(points.length>1&&remaining>0){
        const end=points.at(-1),start=points.at(-2),length=Math.hypot(end[0]-start[0],end[1]-start[1]);
        if(length<=remaining){points.pop();remaining-=length}
        else{const fraction=(length-remaining)/length;points[points.length-1]=[start[0]+(end[0]-start[0])*fraction,start[1]+(end[1]-start[1])*fraction];remaining=0}
      }
      if(points.length>1)stems.push(points.map(([px,py],i)=>`${i?'L':'M'}${px} ${py}`).join(''));
    }
    return stems.join('');
  }
  function drawRoutes(){
    const data=modes[mode].steps[step],u=unit(),surfaces=currentSurfaces();
    const extent=key=>{
      const surface=idleEnabled&&surfaces.find(s=>s.key===key);
      return surface?shadowMetrics(key,surface.depth,u).extent:0;
    };
    const transferY=(555+extent('compiler')+577)/2;
    const tokensY=(972+Math.max(...['proxyInput','entity','arena'].map(extent))+990)/2;
    const hasTokens=data.paths.some(([d])=>d.includes('V982'));
    // Move the existing thin gray join along with the active overlay; no doubled bus.
    routingBase.replaceChildren(...(hasTokens?[
      create('path',{d:'M212 982H1243',stroke:'#fff','stroke-width':3,fill:'none'}),
      create('path',{d:`M213 970V${tokensY}H1242V970M556 970V${tokensY}M899 970V${tokensY}M728 ${tokensY}V1022`,stroke:'#8c919a','stroke-width':1,fill:'none'})
    ]:[]));
    // Match the original card arrows: edge-to-edge, 1.5-unit shaft, 14-by-14 tip.
    const connectionStart=504;
    const connectionEnd=compilerLeft;
    const connectionPath=`M${connectionStart} 294H${connectionEnd-14}`;
    connector.replaceChildren(
      create('path',{d:connectionPath,class:'trace-engine-line'}),
      create('path',{d:`M${connectionEnd-14} 287L${connectionEnd} 294L${connectionEnd-14} 301Z`,class:'trace-engine-head'})
    );
    svg.dataset.engineConnectionStart=connectionStart;svg.dataset.engineConnectionEnd=connectionEnd;
    const paths=[];
    const addRoute=(source,color)=>{
      const d=arrowStem(source);if(!d)return;
      const ink=color?`--route-ink:${color}`:'';
      // Travel beneath a continuous fine shaft, with a square stop before each tip.
      paths.push(create('path',{d,class:'trace-route-halo'}),
        create('path',{d,pathLength:1000,class:'trace-packet',style:ink}),
        create('path',{d,pathLength:1000,class:'trace-route',style:ink}));
    };
    for(const [source,color] of data.paths){
      const d=layoutPath(source).replaceAll('V565',`V${transferY}`).replaceAll('V982',`V${tokensY}`);
      addRoute(d,color);
    }
    const transferring=mode==='overview'&&step===0||mode==='rule'&&step===1;
    connector.classList.toggle('is-active',transferring);
    if(transferring)addRoute(`M${connectionStart} 294H${connectionEnd}`);
    svg.querySelector('.method-paths').replaceChildren(...paths);
    svg.dataset.transferLane=transferY;svg.dataset.tokenLane=tokensY;
  }
  function idleGeometry(){
    const u=unit();
    svg.style.setProperty('--shadow-travel',`${Math.min(2.5,u)}px`);
    const surfaces=currentSurfaces().map(({key,depth})=>{
      const {offset,shift}=shadowMetrics(key,depth,u);
      return {key,depth,d:shadowPath(key,offset),shift};
    });
    shadows.replaceChildren(...surfaces.map(({key,depth,d})=>create('path',{d,'data-window':key,'data-depth':depth})));
    // Parent and child surfaces live in the same animated group: one clock, one direction.
    // Positive diagonal translations keep all colored paths outside the artwork.
    registered.replaceChildren(...surfaces.flatMap(({key,depth,d,shift})=>[
      create('path',{d,'data-surface':key,'data-depth':depth,fill:'#ff315e',transform:`translate(${shift} ${shift})`}),
      create('path',{d,'data-surface':key,'data-depth':depth,fill:'#29e8ed',transform:`translate(${2*shift} ${2*shift})`})
    ]));
  }
  function clearIdle(){clearTimeout(idleTimer);clearTimeout(clearTimer);idleTimer=0;clearTimer=0;idle.classList.remove('is-bursting');shadows.classList.remove('is-bursting')}
  function burstIdle(){
    idleTimer=0;if(!idleEnabled||!isActive()||reduced.matches)return;
    idleGeometry();burstSerial++;
    idle.classList.remove('is-bursting');shadows.classList.remove('is-bursting');
    void diagram.offsetWidth;
    idle.classList.add('is-bursting');shadows.classList.add('is-bursting');
    clearTimer=setTimeout(()=>{idle.classList.remove('is-bursting');shadows.classList.remove('is-bursting');clearTimer=0},340);
    idleTimer=setTimeout(burstIdle,2700+(burstSerial%3)*330);
  }
  function syncIdle(changed=false){
    if(!idleEnabled){shadows.replaceChildren();return}
    if(!isActive()||reduced.matches){clearIdle();return}
    if(changed)clearIdle();
    if(!idleTimer&&!clearTimer)idleTimer=setTimeout(burstIdle,changed?260:1100);
  }
  new ResizeObserver(()=>{if(idleEnabled)idleGeometry();drawRoutes()}).observe(diagram);

  const rect=(key,opacity)=>create('rect',{x:boxes[key][0],y:boxes[key][1],width:boxes[key][2],height:boxes[key][3],fill:'black',opacity});
  // A recorded HUD sequence illustrates the intervention, using the same samples
  // as Rules. Percentages are rounded proxy coverage, not raw engine damage units.
  const ruleSamples=window.FWMDamageVariants?.['1.5']?.proxyState;
  const baselineSamples=window.FWMDamageVariants?.['1.0']?.proxyState;
  const ruleHit=ruleSamples?.findIndex((state,i)=>i>0&&state[3]&&!ruleSamples[i-1][3])??-1;
  let ruleEnd=ruleHit;
  if(ruleHit>=0){
    const stable=ruleSamples.findIndex((state,i)=>i>ruleHit&&i+4<ruleSamples.length&&ruleSamples.slice(i,i+5).every(row=>row[2]===state[2]));
    ruleEnd=stable>=0?stable:Math.min(ruleHit+15,ruleSamples.length-1);
  }
  const ruleDemo=create('g',{class:'method-rule-demo',display:'none'});
  const ruleTrack=create('rect',{x:222,y:464,width:172,height:26,rx:2,fill:'#ead1cc'});
  const ruleLoss=create('rect',{x:222,y:464,width:0,height:26,fill:'#d67485'});
  const ruleFill=create('rect',{x:222,y:464,width:172,height:26,rx:2,fill:'#c88d7e'});
  const ruleExtra=create('rect',{y:464,height:26,width:0,fill:'var(--pilot-accent)',opacity:.55});
  const ruleReference=create('path',{stroke:'#626f78','stroke-width':1.5,'stroke-dasharray':'3 2'});
  const ruleReferenceLabel=create('text',{'text-anchor':'middle',y:458,class:'trace-rule-reference'});
  const ruleStartLabel=create('text',{x:222,y:458,class:'trace-rule-reference'});
  const ruleEdge=create('path',{stroke:'#fff8eb','stroke-width':2});
  const ruleTag=create('text',{x:440,y:439,'text-anchor':'end',class:'trace-rule-tag'});
  const ruleCode=create('text',{x:79,y:523,class:'trace-rule-code'});
  const ruleInfo=create('title');ruleInfo.textContent='Amplified damage example: recorded proxy HUD coverage, rounded percentages of maximum HP. The dashed 1× marker is the same attack with normal damage; blue indicates the extra loss under 1.5×. Replay timing is condensed for this walkthrough.';
  ruleDemo.append(ruleInfo,ruleTrack,ruleLoss,ruleFill,ruleExtra,ruleReference,ruleReferenceLabel,ruleStartLabel,ruleEdge,ruleTag,
    create('rect',{x:76,y:502,width:374,height:27,fill:'#f5e7ea'}),ruleCode);
  svg.insertBefore(ruleDemo,svg.querySelector('.method-veil'));
  let ruleLogKey='';
  function updateRuleDemo(){
    const enabled=mode==='rule'&&ruleHit>=0&&baselineSamples?.[ruleEnd]?.[2]!=null&&baselineSamples[ruleHit-1][2]===ruleSamples[ruleHit-1][2];
    ruleDemo.setAttribute('display',enabled?'inline':'none');
    if(!enabled){ruleLogKey='';return}
    const time=step===0&&!reduced.matches?elapsed:duration;
    const applied=time>=380,hit=time>=960;
    const progress=Math.max(0,Math.min(1,(time-960)/1050));
    const frame=hit?Math.min(ruleEnd,ruleHit+Math.floor(progress*(ruleEnd-ruleHit))):ruleHit-1;
    const before=ruleSamples[ruleHit-1][2],health=ruleSamples[frame][2];
    const baselineHP=baselineSamples[ruleEnd][2];
    const baselineLoss=before-baselineHP,amplifiedLoss=before-ruleSamples[ruleEnd][2];
    const currentWidth=172*health/100,initialWidth=172*before/100;
    const referenceX=222+172*baselineHP/100;
    ruleReference.setAttribute('d',`M${referenceX} 462V493`);
    ruleReference.setAttribute('opacity',applied?1:0);
    ruleReferenceLabel.setAttribute('x',referenceX);ruleReferenceLabel.textContent=applied?'1×':'';
    ruleStartLabel.textContent=`START ${before}%`;
    ruleExtra.setAttribute('x',222+currentWidth);ruleExtra.setAttribute('width',172*Math.max(0,baselineHP-health)/100);
    ruleDemo.dataset.baselineHp=baselineHP;ruleDemo.dataset.baselineLoss=baselineLoss;ruleDemo.dataset.amplifiedLoss=amplifiedLoss;
    ruleFill.setAttribute('width',currentWidth);
    ruleLoss.setAttribute('x',222+currentWidth);ruleLoss.setAttribute('width',initialWidth-currentWidth);
    // Keep the normal loss and the extra amplified loss visible for comparison.
    ruleLoss.setAttribute('opacity',.35);
    ruleEdge.setAttribute('d',`M${222+currentWidth} 464V490`);
    ruleTag.textContent=applied?'×1.5':'×1.0';
    ruleCode.textContent=applied?'victim.health -= damage ×1.5':'victim.health -= damage';
    ruleDemo.dataset.frame=frame;ruleDemo.dataset.hp=health;ruleDemo.dataset.phase=hit?'hit':applied?'armed':'rule';
    if(step!==0){ruleLogKey='';return}
    let label='RULE',message=`Same starting HP: ${before}%. Compare 1× and 1.5× damage.`;
    if(applied&&!hit){label='READY';message=`1× reference: HP ${before}% → ${baselineHP}%. Apply 1.5× to the same hit.`}
    if(hit){label=progress<.18?'HIT':'STATE';message=progress<.18?'Same attack, same starting HP · only damage changes.':progress<1?`HP ${before}% → ${baselineHP}% (1×) / ${health}% (1.5×).`:`Loss of max HP: ${baselineLoss}% (1×) / ${amplifiedLoss}% (1.5×) · ≈1.5× damage.`}
    const key=label+message;
    if(key!==ruleLogKey){
      ruleLogKey=key;line.querySelector('.trace-narration-label').textContent=label;
      line.querySelector('.trace-narration-text').textContent=message;
    }
  }
  function update(){
    const data=modes[mode].steps[step];figure.dataset.traceMode=mode;figure.dataset.traceStep=step;
    const nextIdleKey=mode+':'+step,changed=nextIdleKey!==idleKey;idleKey=nextIdleKey;
    if(idleEnabled)idleGeometry();syncIdle(changed);
    svg.querySelector('.method-context').replaceChildren(...modes[mode].context.map(k=>rect(k,.35)));
    svg.querySelector('.method-focus').replaceChildren(...data.focus.map(k=>rect(k,1)));
    drawRoutes();
    svg.querySelector('.method-accents').replaceChildren(...data.accents.map(([x,y,w,h])=>create('rect',{x:x>=526&&y<=555?x+compilerShift:x,y,width:w,height:h,class:'trace-accent'})));
    line.querySelector('.trace-narration-label').textContent='NOW';
    line.querySelector('.trace-narration-text').textContent=data.title;
    ruleLogKey='';updateRuleDemo();
    [...steps.children].forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===step));b.classList.toggle('complete',i<step)});
    play.textContent=playing?'Ⅱ PAUSE':'▷ PLAY';play.setAttribute('aria-label',playing?'Pause method walkthrough':'Play method walkthrough');
    figure.classList.toggle('trace-complete',step===3&&!playing&&elapsed===duration);
    figure.classList.toggle('trace-running',isActive()&&playing&&!reduced.matches);
  }
  function select(modeName){
    mode=modeName;step=0;elapsed=0;playing=!reduced.matches;
    editButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.edit===mode)));
    figure.querySelector('#rule-evidence').hidden=mode!=='rule';figure.querySelector('#appearance-evidence').hidden=mode!=='appearance';
    steps.innerHTML=modes[mode].steps.map((s,i)=>`<button type="button" data-trace-step="${i}" aria-pressed="${i===0}"><span>0${i+1}</span>${s.name}</button>`).join('');
    note.textContent=mode==='overview'?'Combat execution determines the interaction proxy. Appearance references condition the same renderer.':mode==='appearance'?'The appearance branch changes identity and arena references while preserving the interaction.':'The rule branch changes state and events before the interaction proxy is rendered.';
    update();wake();
  }
  function tick(now){
    const dt=last?Math.min(now-last,80):0;last=now;
    const active=visible&&!document.hidden&&root.dataset.pilotSuspended!=='true'&&root.dataset.pilotChapter==='method';
    figure.classList.toggle('trace-running',active&&playing&&!reduced.matches);
    syncIdle();
    if(active&&playing&&!reduced.matches){elapsed+=dt;updateRuleDemo();if(elapsed>=duration){elapsed=0;if(step<3)step++;else{playing=false;elapsed=duration}update()}}
    if(active&&playing&&!reduced.matches)raf=requestAnimationFrame(tick);else{raf=0;last=0}
  }
  function wake(){if(!raf){last=0;raf=requestAnimationFrame(tick)}}
  editButtons.forEach(b=>b.onclick=()=>select(b.dataset.edit));
  // Selecting a step seeks the walkthrough and continues from there, just like Replay.
  steps.onclick=e=>{const b=e.target.closest('[data-trace-step]');if(!b)return;step=Number(b.dataset.traceStep);elapsed=0;last=0;playing=!reduced.matches;update();wake()};
  play.onclick=()=>{if(step===3&&elapsed===duration){step=0;elapsed=0}if(reduced.matches){step=(step+1)%4;playing=false}else playing=!playing;update();wake()};
  replay.onclick=()=>{step=0;elapsed=0;playing=!reduced.matches;update();wake()};
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()},{threshold:.1}).observe(diagram);
  new MutationObserver(wake).observe(root,{attributes:true,attributeFilter:['data-pilot-chapter','data-pilot-suspended']});document.addEventListener('visibilitychange',wake);
  reduced.addEventListener('change',()=>{if(reduced.matches)playing=false;update();wake()});
  select('overview');
})();
