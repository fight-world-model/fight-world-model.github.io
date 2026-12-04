/* Reuse the recorded evidence and its controls inside the figure's window language. */
(() => {
  const figure=document.querySelector('#method .trace-study');
  if(!figure)return;
  const ns='http://www.w3.org/2000/svg';
  function crop(x,y,width,height,className){
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);svg.setAttribute('class',className);
    svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
    const image=document.createElementNS(ns,'image');
    for(const [key,value]of Object.entries({href:'media/method/figure2.webp',x:-x,y:-y,width:2400,height:1372}))image.setAttribute(key,value);
    svg.append(image);return svg;
  }
  function windowPanel(title,items,kind){
    const panel=document.createElement('section');panel.className=`evidence-window evidence-window-${kind}`;
    panel.setAttribute('aria-label',title);
    const header=document.createElement('header');header.className='evidence-window-title';
    const heading=document.createElement('h4');heading.textContent=title;
    // These are decorations copied from the original figure, not inert UI buttons.
    header.append(crop(kind==='reference'?1456:34,kind==='reference'?594:37,32,32,'evidence-window-icon'),heading,crop(2294,36,68,28,'evidence-window-chrome'));
    const body=document.createElement('div');body.className='evidence-window-body';
    for(const item of items){
      const image=item.querySelector('img');
      const media=document.createElement('div');media.className='evidence-media';
      image.before(media);media.append(image);body.append(item);
    }
    panel.append(header,body);return panel;
  }
  const appearance=figure.querySelector('#appearance-evidence');
  const rule=figure.querySelector('#rule-evidence');
  for(const block of [appearance,rule]){
    block.classList.add('evidence-workspace');
    for(const paragraph of block.querySelectorAll(':scope > p'))paragraph.remove();
  }
  appearance.querySelector('h3').textContent='Same identity across poses';
  const originalTriple=appearance.querySelector('.evidence-triple');
  const [reference,...rendered]=[...originalTriple.querySelectorAll(':scope > figure')];
  reference.querySelector('figcaption').textContent='Character reference';
  rendered[0].querySelector('figcaption').textContent='FRAME 008';
  rendered[1].querySelector('figcaption').textContent='FRAME 052';
  const appearanceWindows=document.createElement('div');appearanceWindows.className='evidence-windows evidence-appearance';
  appearanceWindows.append(windowPanel('Reference',[reference],'reference'),windowPanel('Rendered RGB',rendered,'frames'));
  originalTriple.replaceWith(appearanceWindows);
  rule.querySelector('h3').textContent='Same inputs · damage at F066';
  const originalPair=rule.querySelector('.evidence-pair');
  const [proxy,rgb]=[...originalPair.querySelectorAll(':scope > figure')];
  proxy.querySelector('figcaption').textContent='COMPILED STATE · F066';
  rgb.querySelector('figcaption').textContent='RENDERED FRAME · F066';
  const ruleWindows=document.createElement('div');ruleWindows.className='evidence-windows evidence-mechanism';
  ruleWindows.append(windowPanel('Compiled Proxy',[proxy],'proxy'),windowPanel('Rendered RGB',[rgb],'rgb'));
  originalPair.replaceWith(ruleWindows);
})();
