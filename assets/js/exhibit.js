// A cover reference is a still image. The replay atlas below holds paired clips.
const catalogue = document.createElement('aside');
catalogue.className = 'archive';
catalogue.hidden = true;
catalogue.id = 'reference-archive';
catalogue.setAttribute('aria-label','Reference selector');
catalogue.innerHTML = `<header><b></b><button type="button" aria-label="Close references">×</button></header>
<div class="archive-tools"><div class="ref-modes" role="group" aria-label="Input format"><button type="button" data-format="Text">Text</button><button type="button" data-format="Image">Image</button></div><small class="ref-heading"></small></div>
<div class="archive-body"><figure class="reference-view"><img alt=""><figcaption></figcaption></figure>
<div class="ref-library"><div class="reference-grid"></div></div></div>
<footer><output></output><button class="ref-apply" type="button">Play example ▸</button></footer>`;
document.body.append(catalogue);
const referenceGrid = catalogue.querySelector('.reference-grid');
let applyingReference = false;
const formats = {Fighter:'Image', Arena:'Image'};
const examplePrompts = {
  'Regional Airport':'A regional airfield at sunset, with a silver propeller plane.',
  'Inkwash Mountains':'A mountain valley painted in pale ink washes.',
  'Neon City Night':'A city street at night, lit by neon signs.',
  'Marie Rose':'A blonde fighter with twin tails and a black dress.',
  'Cloud':'A blond swordsman in a black uniform with a single metal pauldron.',
  'Kratos':'A bearded warrior with a red facial marking and a leather pauldron.'
};
const previewMotion = matchMedia('(prefers-reduced-motion: reduce)');
let enterAnimation;
let anchor, closeTimer, returningFocus = false;
let selectionCues = [];
function closeReferences(restore = false) {
  enterAnimation?.cancel();
  coverArtwork.cancel(); applyingReference = false;
  selectionCues.forEach(cue => cue.cancel());
  selectionCues = [];
  catalogue.classList.remove('playing-example');
  clearTimeout(closeTimer);
  catalogue.hidden = true;
  anchor?.setAttribute('aria-expanded','false');
  if (restore && anchor) {
    returningFocus = true;anchor.focus({preventScroll:true});returningFocus = false;
  }
}
function positionReferences() {
  if (catalogue.hidden) return;
  const a = anchor.getBoundingClientRect(), p = catalogue.getBoundingClientRect();
  const left = anchor.dataset.group === 'Arena' ? a.left : a.right-p.width;
  const above = a.top-p.height+4, below = a.bottom-4;
  const top = anchor.dataset.group === 'Arena' && above>8 ? above :
    below+p.height<innerHeight-8 ? below : Math.max(8,above);
  catalogue.style.top = Math.min(top,innerHeight-p.height-8)+'px';
  catalogue.style.left = Math.max(8,Math.min(left,innerWidth-p.width-8))+'px';
}
function delayedClose() {
  clearTimeout(closeTimer);
  closeTimer=setTimeout(()=>{
    if (!applyingReference && !catalogue.matches(':hover') && !anchor?.matches(':hover') && !catalogue.contains(document.activeElement)) closeReferences();
  },220);
}
function openReferences(button,focusTile=false) {
  clearTimeout(closeTimer);
  const kind = button.dataset.group;
  const list = coverArtwork.names[kind].map(name => references.find(item => item.kind === kind && item.name === name));
  if (!catalogue.hidden && button===anchor) {
    if(focusTile) referenceGrid.querySelector('[aria-pressed=true]').focus();
    return;
  }
  closeReferences();anchor=button;button.setAttribute('aria-expanded','true');
  const title = kind==='Arena' ? 'Scene' : 'Character';
  catalogue.querySelector('header b').textContent='Customize '+title.toLowerCase();
  catalogue.dataset.kind=kind;
  let active = list.find(item=>item.name===coverArtwork.selection[kind]);
  function preview(item) {
    if(applyingReference) return;
    active=item;
    catalogue.querySelector('.reference-view img').src=coverArtwork.portrait(item);
    catalogue.querySelector('figcaption').textContent=item.name;
    for(const tile of referenceGrid.children) {
      const current=tile.dataset.name===item.name;
      tile.setAttribute('aria-pressed',String(current));tile.tabIndex=current?0:-1;
    }
    catalogue.querySelector('output').textContent=title+' / '+item.name;
  }
  async function apply() {
    if(applyingReference) return;
    applyingReference=true;
    const tile=referenceGrid.querySelector('[aria-pressed=true]');
    const previewImage=catalogue.querySelector('.reference-view img');
    const changed = active.name !== coverArtwork.selection[kind];
    catalogue.classList.add('playing-example');
    try {
      if (!previewMotion.matches) {
        selectionCues = [tile.animate([
          {outlineColor:'#2d4886', outlineWidth:'2px', outlineOffset:'-2px', outlineStyle:'solid'},
          {outlineColor:'#709bff', outlineWidth:'3px', outlineOffset:'-3px', outlineStyle:'solid', offset:.35},
          {outlineColor:'#2d4886', outlineWidth:'2px', outlineOffset:'-2px', outlineStyle:'solid'}
        ], {duration:220})];
        if (changed) {
          selectionCues.push(previewImage.animate([{opacity:.58}, {opacity:1}], {duration:180}));
        }
        await Promise.all(selectionCues.map(cue => cue.finished));
      }
      if (changed && !await coverArtwork.select(active)) return;
    } catch (error) {
      if (error.name === 'AbortError') return;
      applyingReference=false;
      catalogue.classList.remove('playing-example');
      catalogue.querySelector('output').textContent='Artwork unavailable. Try this example again.';
      return;
    }
    button.setAttribute('aria-label','Customize '+title.toLowerCase()+', selected '+active.name);
    closeReferences(true);
  }
  function render(format) {
    if(applyingReference) return;
    formats[kind]=format;catalogue.dataset.format=format;
    for(const toggle of catalogue.querySelectorAll('[data-format]')) toggle.setAttribute('aria-pressed',String(toggle.dataset.format===format));
    const isText=format==='Text';
    const items=isText ? Object.keys(examplePrompts).map(name=>list.find(item=>item.name===name)).filter(Boolean) : list;
    catalogue.querySelector('.ref-heading').textContent=isText?'Example prompts':'Reference images';
    referenceGrid.replaceChildren();
    for(const [i,item] of items.entries()) {
      const tile=document.createElement('button');tile.type='button';tile.dataset.name=item.name;tile.title=item.name;
      if(isText) tile.textContent=examplePrompts[item.name];
      else {const img=new Image();img.alt=item.name;img.src=coverArtwork.portrait(item);tile.append(img);
        if(kind==='Arena') {const label=document.createElement('span');label.textContent=item.name;tile.append(label);}}
      tile.onfocus=()=>preview(item);
      tile.onpointerenter=e=>{if(e.pointerType==='mouse') preview(item);};
      tile.onclick=()=>{preview(item);apply();};
      tile.onkeydown=e=>{
        const stride=isText||kind==='Arena'?1:4;
        const delta={ArrowRight:1,ArrowLeft:-1,ArrowUp:-stride,ArrowDown:stride}[e.key];
        if(delta){e.preventDefault();referenceGrid.children[(i+delta+items.length)%items.length].focus();}
      };
      referenceGrid.append(tile);
    }
    if(!items.includes(active)) active=items[0];
    preview(active);
    const selectedTile=referenceGrid.querySelector('[aria-pressed=true]');
    if(selectedTile) referenceGrid.scrollTop=Math.max(0,selectedTile.offsetTop-referenceGrid.clientHeight/2+selectedTile.offsetHeight/2);
    positionReferences();
  }
  catalogue.hidden=false;
  for(const toggle of catalogue.querySelectorAll('[data-format]')) toggle.onclick=()=>render(toggle.dataset.format);
  catalogue.querySelector('.ref-apply').onclick=apply;
  render(formats[kind]);
  if (!previewMotion.matches) {
    enterAnimation=catalogue.animate([
      {clipPath:'inset(0 88% 96% 0)',opacity:.4},
      {clipPath:'inset(0 0 96% 0)',opacity:1,offset:.32},
      {clipPath:'inset(0 0 0 0)',opacity:1}
    ], {duration:240,easing:'cubic-bezier(.23,.7,.25,1)'});
  }
  if(focusTile) referenceGrid.querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
for(const kind of ['Fighter','Arena']) {
  const button=document.createElement('button');
  const title=kind==='Arena'?'Scene':'Character';
  button.className='spot '+kind.toLowerCase();button.dataset.group=kind;
  button.setAttribute('aria-label','Customize '+title.toLowerCase());
  button.setAttribute('aria-controls',catalogue.id);button.setAttribute('aria-expanded','false');
  button.innerHTML='<span class="pickTag">'+(kind==='Fighter'?'Edit player':'Edit scene')+' <i aria-hidden="true">›</i></span>';
  // Closing the panel can uncover a hotspot beneath a stationary cursor.
  button.onpointermove=e=>{
    if(e.pointerType==='mouse' && (e.movementX || e.movementY)) openReferences(button);
  };
  button.onfocus=()=>{if(!returningFocus)openReferences(button);};
  button.onpointerleave=delayedClose;
  button.onclick=()=>openReferences(button,true);
  button.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();openReferences(button,true);}};
  $('.panorama').append(button);
}
catalogue.querySelector('header button').onclick=()=>closeReferences(true);
catalogue.onpointerenter=()=>clearTimeout(closeTimer);
catalogue.onpointerleave=delayedClose;
document.addEventListener('keydown',e=>{if(!catalogue.hidden && e.key==='Escape'){e.preventDefault();closeReferences(true);}});
for(const type of ['pointerdown','focusin'])document.addEventListener(type,e=>{
  if(!catalogue.hidden&&!catalogue.contains(e.target)&&!anchor.contains(e.target))closeReferences();
});
addEventListener('resize',positionReferences);
addEventListener('scroll', () => {
  if (catalogue.hidden) return;
  const rect = anchor.getBoundingClientRect();
  if (rect.bottom <= 0 || rect.top >= innerHeight) closeReferences();
  else positionReferences();
}, {passive:true});

const figurePanels = Array.from(document.querySelectorAll('.diagram [data-region]'));
// Panel boundaries in the same image coordinates as the SVG trace.
const figureRegions = {
  engine: {
    bounds: [19, 19, 485, 536],
    note: 'Proxy Engine. Fighter state, actions and editable combat rules determine the next state and the events that occurred.'
  },
  compiler: {
    bounds: [526, 19, 1851, 536],
    note: 'Interaction Proxy Compilation. A deterministic rasterizer combines spatial layout, timed action marks and HUD updates on the same canvas.'
  },
  renderer: {
    bounds: [19, 577, 1403, 777],
    note: 'Video Renderer. The diffusion transformer conditions video generation on the interaction proxy, entity and arena references, and text. Only video tokens are decoded.'
  },
  identity: {
    bounds: [1443, 577, 934, 777],
    note: 'Appearance & Identity Binding. The same identity slot links a character reference to its fighter regions across proxy frames, including when the fighters switch sides.'
  }
};
const figureNote = $('#figure-note'), figureFlow = $('#figure-flow');
const { width: figureWidth, height: figureHeight } = figureFlow.viewBox.baseVal;
const editNotes = {
  overview: figureNote.textContent,
  rule: 'Edited combat rules change the engine’s state and events. The compiler encodes those changes in the interaction proxy, including the HUD. The renderer uses the updated proxy with the same appearance references.',
  appearance: 'The character and arena references supply appearance tokens. Identity binding associates the character reference with the corresponding fighter regions. The renderer combines those references with the same interaction proxy.'
};
const editButtons = Array.from(document.querySelectorAll('[data-edit]'));
function selectEdit(edit) {
  figureFlow.dataset.editTrace = edit;
  for (const button of editButtons) button.setAttribute('aria-pressed', String(button.dataset.edit === edit));
  for (const panel of figurePanels) panel.setAttribute('aria-pressed','false');
  figureNote.textContent = editNotes[edit];
  $('#rule-evidence').hidden = edit !== 'rule';
  $('#appearance-evidence').hidden = edit !== 'appearance';
}
for (const button of editButtons) button.onclick=()=>selectEdit(button.dataset.edit);
for (const panel of figurePanels) {
  const { bounds: [left, top, width, height], note } = figureRegions[panel.dataset.region];
  Object.assign(panel.style, {
    left: `${100 * left / figureWidth}%`,
    top: `${100 * top / figureHeight}%`,
    width: `${100 * width / figureWidth}%`,
    height: `${100 * height / figureHeight}%`
  });
  panel.setAttribute('aria-pressed', 'false');
  panel.onclick = () => {
    selectEdit('overview');
    panel.setAttribute('aria-pressed', 'true');
    figureNote.textContent = note;
  };
}
for (const button of document.querySelectorAll('[data-damage]')) {
  button.onclick=()=>{
    const name=button.dataset.damage;
    $('#damage-proxy').src='media/method/'+name+'-proxy.webp';
    $('#damage-rgb').src='media/method/'+name+'.webp';
    for(const option of document.querySelectorAll('[data-damage]'))option.setAttribute('aria-pressed',String(option===button));
  };
}
