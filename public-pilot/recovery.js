/* One recovery language for the cold open and menu → teaser.
 * Restore the actual responsive DOM through broken signal apertures; never fade
 * a screenshot in. Original registration glitches remain aligned to the artwork. */
(() => {
  const root=document.documentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // The same 12-frame film-grain source used by the resting teaser, unpacked
  // so canvas can advance its animation rather than freeze a WebP's first frame.
  const grain=new Image();grain.src='assets/recovery-grain-v38.jpg';
  const titleSignal=new Image();titleSignal.src='assets/demo-title-signal-v39.webp';
  let active=null;
  function cancel(){active?.stop(false);}
  function play({host=null,blackHold=120,loadingCue=false,playbackRate=1,onDone=()=>{}}={}){
    cancel();
    const ownHost=!host;
    if(ownHost){host=document.createElement('div');host.className='teaser-recovery';host.setAttribute('aria-hidden','true');host.inert=true;document.body.append(host);}
    const canvas=document.createElement('canvas');canvas.className='intro-title-signal';canvas.setAttribute('aria-hidden','true');host.append(canvas);
    const cue=loadingCue?document.createElement('span'):null;
    const segments=[];
    if(cue){
      cue.className='intro-loading';cue.setAttribute('aria-hidden','true');
      const label=document.createElement('span');label.textContent='fwm> LOADING...';cue.append(label);
      const track=document.createElement('span');track.className='intro-loading-track';
      for(let i=0;i<20;i++){const segment=document.createElement('i');segments.push(segment);track.append(segment);}
      cue.append(track);host.append(cue);
    }
    const ctx=canvas.getContext('2d'),mark=document.querySelector('.cover-plane > .titlebox h1 img');
    const buffers=['#e8e8e8','#e80000','#00e8e8'].map(color=>({color,node:document.createElement('canvas')}));
    let raf=0,stopped=false,size='',box,portrait,lastBurst=-1;
    const start=performance.now(),duration=1460,lead=Math.max(0,blackHold-120);
    const noise=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s);};
    function stop(complete){
      if(stopped)return;stopped=true;cancelAnimationFrame(raf);
      canvas.remove();cue?.remove();if(ownHost)host.remove();
      delete root.dataset.recovery;root.style.removeProperty('--recovery-slip');window.fwmGlitch.stop();
      document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',motion);
      if(active?.stop===stop)active=null;
      if(complete)onDone();
    }
    function visibility(){if(document.hidden)stop(true);}
    function motion(){if(reduced.matches)stop(true);}
    function paint(now){
      if(stopped)return;
      const elapsed=(now-start)*playbackRate-lead,ratio=Math.min(devicePixelRatio,1.5);
      if(cue){
        const wall=now-start;cue.style.visibility=wall>=60&&wall<blackHold?'visible':'hidden';
        // A short cinematic cue, synchronized to the handoff rather than network work.
        const progress=Math.max(0,Math.min(1,(wall-60)/(blackHold-200)));
        const filled=Math.floor((1-(1-progress)**1.35)*segments.length);
        if(cue.dataset.filled!==String(filled)){
          cue.dataset.filled=String(filled);segments.forEach((segment,i)=>segment.classList.toggle('filled',i<filled));
        }
      }
      if(elapsed>=duration){stop(true);return;}
      // Set before measurement: the returning cover is otherwise hidden.
      root.dataset.recovery='active';
      const next=`${innerWidth}:${innerHeight}:${mark.naturalWidth}`;
      if(size!==next){
        size=next;canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio);
        ctx.setTransform(ratio,0,0,ratio,0,0);box=mark.getBoundingClientRect();
        portrait=document.querySelector('.cover-plane > .duo').getBoundingClientRect();
        for(const {node,color} of buffers){
          node.width=Math.max(1,Math.round(box.width*ratio));node.height=Math.max(1,Math.round(box.height*ratio));
          const ink=node.getContext('2d');
          if(mark.naturalWidth){ink.drawImage(mark,0,0,node.width,node.height);ink.globalCompositeOperation='source-in';ink.fillStyle=color;ink.fillRect(0,0,node.width,node.height);}
        }
      }
      ctx.globalCompositeOperation='source-over';ctx.fillStyle='#080b0d';ctx.fillRect(0,0,innerWidth,innerHeight);
      const wall=now-start;
      if(grain.complete&&grain.naturalWidth){
        const width=Math.min(innerWidth,1200),height=220*width/1200,frame=Math.floor(wall/33.333)%12;
        for(let y=((innerHeight-height)/2)%height-height;y<innerHeight;y+=height)for(let x=(innerWidth-width)/2-width;x<innerWidth;x+=width){
          ctx.drawImage(grain,0,frame*220,1200,220,x,y,width,height);
        }
      }
      ctx.fillStyle='#080b0d';
      // Staggered packets of the actual cover return at full ink density. Different
      // rows register independently; no screen-wide wipe or opacity crossfade.
      if(elapsed>=1080){
        const tick=Math.floor(elapsed/33.333),phase=(elapsed-1080)/280;
        ctx.save();ctx.globalCompositeOperation='destination-out';
        const rows=Math.max(20,Math.round(innerHeight/24)),rh=innerHeight/rows;
        for(let i=0;i<rows;i++){
          const seed=noise(i+1),delay=seed*.32;
          const progress=Math.max(0,Math.min(1,(phase-delay)/.68));
          if(!progress)continue;
          const center=Math.max(0,Math.min(innerWidth,portrait.x+portrait.width*(.18+noise(i+57)*.65)));
          const reach=innerWidth*progress*1.35;
          const left=Math.max(0,center-reach*(.8+seed*.5)),right=Math.min(innerWidth,center+reach*(.55+seed*.4));
          const height=rh*Math.min(1.05,.10+progress*1.6);
          const y=i*rh+(rh-height)*noise(i+93);
          const shear=progress<.9?(noise(i+tick)*2-1)*8:0;
          ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y+shear*.2);ctx.lineTo(right-shear,y+height);ctx.lineTo(left+shear,y+height);ctx.closePath();ctx.fill();
        }
        // Clear all residual seams before the overlay is removed, with a final
        // short registration beat instead of a visible last-frame pop.
        if(elapsed>=1400)ctx.clearRect(0,0,innerWidth,innerHeight);
        ctx.restore();
        const beat=Math.floor((elapsed-1080)/100);
        if(elapsed<1360&&beat!==lastBurst){lastBurst=beat;window.fwmGlitch.burst();}
        if(elapsed>=1360)window.fwmGlitch.stop();
        const slip=elapsed<1320?[5,-4,2,-2,0][tick%5]:0;
        root.style.setProperty('--recovery-slip',`${slip}px`);
      }
      // Actual 30 fps demo title signal, keyed over the original teaser grain.
      // Its glyph dropouts, full RGB misregistration and lock-in cadence are retained.
      if(elapsed>=120 && elapsed<1020 && titleSignal.complete && titleSignal.naturalWidth){
        const frame=Math.min(26,Math.floor((elapsed-120)/1000*30));
        const sx=box.width/831,sy=(box.height*77/101)/134;
        ctx.drawImage(titleSignal,(frame%9)*1000,Math.floor(frame/9)*240,1000,240,
          box.x-85*sx,box.y+box.height*17/101-61*sy,1000*sx,240*sy);
      }else if(elapsed>=120 && elapsed<1400 && mark.naturalWidth){
        ctx.drawImage(buffers[0].node,box.x,box.y,box.width,box.height);
      }
      raf=requestAnimationFrame(paint);
    }
    active={stop};window.fwmGlitch.stop();
    document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',motion);
    if(reduced.matches)stop(true);else paint(start);
  }
  window.fwmRecovery={play,cancel,ready:Promise.all([grain.decode(),titleSignal.decode()]).catch(()=>{})};
})();
