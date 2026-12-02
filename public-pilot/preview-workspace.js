(() => {
  const root=document.documentElement,cover=document.querySelector('#interactive-preview .white');
  const panorama=cover.querySelector('.panorama'),session=document.getElementById('start-session');
  const start=document.getElementById('start');
  const caption=document.getElementById('session-cast');
  const metadata=document.createElement('aside');
  metadata.className='render-metadata';
  metadata.setAttribute('aria-label','Illustrated cast and arena');
  const kind=document.createElement('p');kind.textContent='Illustration';metadata.append(kind);
  const list=document.createElement('dl');metadata.append(list);
  const fields=['P1','P2','Arena'].map(label=>{
    const group=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd');
    term.textContent=label;group.append(term,value);list.append(group);return value;
  });
  caption.hidden=true;caption.after(metadata);
  function syncMetadata(){
    const selected=coverArtwork.selection;
    ['Ryu',selected.Fighter,selected.Arena].forEach((value,i)=>fields[i].textContent=value);
  }
  syncMetadata();
  new MutationObserver(syncMetadata).observe(caption,{childList:true,characterData:true,subtree:true});
  let openingRect=null,savedScroll=0,open=false,frame=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function fit(){
    if(!open||root.dataset.pilotChapter!=='interactive-preview')return;
    cover.style.removeProperty('--workspace-width');
    cover.style.removeProperty('--workspace-output-width');
    if(innerWidth<=680)return;
    // Keep the panorama full width. Fit only the complete output panel, never its overlays.
    const style=getComputedStyle(cover),gap=parseFloat(style.gap)||0;
    const available=cover.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
    const output=session.querySelector('.session-output');
    for(let i=0;i<4;i++){
      const overflow=panorama.getBoundingClientRect().height+session.getBoundingClientRect().height+gap-available;
      if(overflow<=1)break;
      const width=Math.max(450,output.getBoundingClientRect().width-overflow*584/254-4);
      cover.style.setProperty('--workspace-output-width',width+'px');
    }
  }
  const scheduleFit=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(fit);};
  start.addEventListener('click',()=>{
    openingRect=cover.getBoundingClientRect();savedScroll=scrollY;
    // Apply before the existing start-session handler's scroll-into-view calculation.
    root.dataset.previewWorkspace='true';
  },true);
  new MutationObserver(()=>{
    const next=!session.hidden;
    if(next===open){if(open)scheduleFit();return;}
    open=next;root.dataset.previewWorkspace=String(open);
    if(open){
      fit();cover.scrollTop=0;
      if(openingRect&&!reduced.matches&&root.dataset.pilotChapter==='interactive-preview'){
        const final=cover.getBoundingClientRect(),r=openingRect;
        const inset=[Math.max(0,r.top-final.top),Math.max(0,final.right-r.right),Math.max(0,final.bottom-r.bottom),Math.max(0,r.left-final.left)].map(x=>x+'px').join(' ');
        cover.animate([{clipPath:'inset('+inset+' round 10px)'},{clipPath:'inset(0px round 0px)'}],{duration:300,easing:'cubic-bezier(.2,.75,.2,1)'});
      }
    }else{
      cover.style.removeProperty('--workspace-width');
      cover.style.removeProperty('--workspace-output-width');
      scrollTo({top:savedScroll,behavior:'instant'});
    }
  }).observe(session,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(scheduleFit).observe(root,{attributes:true,attributeFilter:['data-pilot-chapter','data-pilot-suspended','data-workspace-look']});
  addEventListener('resize',scheduleFit);
  cover.querySelectorAll('img').forEach(img=>img.addEventListener('load',scheduleFit));
  document.fonts?.ready.then(scheduleFit);
})();
