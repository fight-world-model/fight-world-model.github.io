const padDirections = ['idle', 'up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
const arrowDirections = {'←':'left','↑':'up','→':'right','↓':'down','↖':'up-left','↗':'up-right','↘':'down-right','↙':'down-left'};
const observedMotion = ['', 'up', 'down', 'left', 'right'];
const motionLabels = ['—', 'Rising', 'Descending', 'Moving left', 'Moving right'];
const layouts = {
  sf2: ['X','Y','Z','A','B','C','SKILL'],
  tekken: ['LP','RP','LK','RK','HEAT','RAGE'],
  doa: ['H','P','K','S']
};

const sf2Buttons = {
  X: 'Light punch', Y: 'Medium punch', Z: 'Heavy punch',
  A: 'Light kick', B: 'Medium kick', C: 'Heavy kick', SKILL: 'Skill'
};

function controllerFrame(item, slot, frame) {
  const keys = new Set();
  let proxyKey = '', inferredKey = '';
  let direction = 'idle', label = '—', layout, health = '', hpPercent, family = '';
  const inputs = item.players?.[frame];
  if (item.players) {
    const tekken = item.game === 'Tekken 8';
    layout = tekken ? 'tekken' : 'doa';
    label = inputs?.[slot] || '—';
    if (tekken) {
      for (const token of label.toUpperCase().split(' + ')) {
        const mapped = {'B1':'LP','B2':'RP','B3':'LK','B4':'RK'}[token];
        keys.add(mapped || token);
      }
      direction = [keys.has('UP') ? 'up' : keys.has('DOWN') ? 'down' : '',
        keys.has('LEFT') ? 'left' : keys.has('RIGHT') ? 'right' : ''].filter(Boolean).join('-') || 'idle';
    } else {
      // Each request lights its last directional stroke. Keep the complete command in the readout.
      for (const request of label.split(' + ')) {
        for (const token of request) {
          if (arrowDirections[token]) direction = arrowDirections[token];
          if ('HPKS'.includes(token)) keys.add(token);
        }
      }
    }
    if (inputs?.[slot+2] != null) health = 'HP ' + inputs[slot+2];
  } else {
    layout = 'sf2';
    const state = item.proxyState?.[frame];
    const motion = state?.[4 + slot] || 0;
    const poses = slot === 0 ? (item.observedP1 || characterP1Poses[item.slug]) : npcPoses[item.slug];
    const interval = poses?.find(([first,last]) => frame >= first && frame <= last);
    const hit = Boolean(state?.[2 * slot + 1]);
    hpPercent = state?.[2 * slot];
    if (hpPercent != null) health = 'HP bar ' + hpPercent + '%';
    if (item.inputSlot === 'P' + (slot+1)) {
      const recorded = item.readouts[frame];
      label = recorded === '—' ? 'No input' : recorded || 'Unrecorded';
      for (const token of label.split(' + ')) keys.add(token);
      direction = label.toLowerCase().split(' + ').filter(token => ['up','down','left','right'].includes(token)).join('-') || 'idle';
    } else if (interval || (poses && slot === 1)) {
      const pose = interval?.[2];
      label = pose || (hit ? 'Hit reaction' : 'Unresolved');
      if (pose?.startsWith('Crouch')) direction = 'down';
      if (pose === 'Double sweep' || pose === 'Sweep recovery') direction = 'down';
      if (pose === 'Takeoff' || pose === 'Flash Kick') direction = 'up';
      if (pose === 'Sonic Boom') direction = 'left';
      if (interval?.[3]) {
        inferredKey = interval[3];
      }
      if (pose === 'Walk' && motion >= 3) direction = observedMotion[motion];
      if (slot === 1 && pose === 'Sonic Boom') keys.add('SKILL');
      if (/punch/i.test(label)) family = 'punch';
      if (/kick/i.test(label)) family = 'kick';
    } else {
      const attack = slot === 0 ? item.proxyAttack?.[frame] : '';
      if (attack === 'P') family = 'punch';
      if (attack === 'K') family = 'kick';
      label = hit ? 'Hit reaction' : family === 'punch' ? 'Punch' : family === 'kick' ? 'Kick' : motionLabels[motion];
      if (!hit && !motion && !family && item.group === 'Characters') label = 'No proxy motion';
      if (!hit) direction = observedMotion[motion] || 'idle';
      if (slot === 0 && item.castFrames?.includes(frame)) {
        family = 'skill';
        label = 'Skill cast';
      }
    }
    // The P1 proxy encodes the command separately from the visible pose.
    const proxyButton = slot === 0 && item.proxyButtons?.[frame];
    if (item.inputSlot !== 'P' + (slot + 1) && proxyButton && proxyButton !== '.') {
      proxyKey = proxyButton === 'S' ? 'SKILL' : proxyButton;
      keys.add(proxyKey);
      if ((!interval && !hit) || sf2Buttons[proxyKey].toLowerCase().endsWith(' ' + label.toLowerCase())) label = sf2Buttons[proxyKey];
      family = '';
    }
  }
  return {keys, proxyKey, inferredKey, direction, label, layout, health, hpPercent, family};
}

function makeController(rail) {
  const pad = rail.querySelector('.controller-pad');
  const caps = rail.querySelector('.controller-caps');
  const source = rail.querySelector('small'), action = rail.querySelector('strong'), hp = rail.querySelector('output');
  return (item, slot, frame) => {
    const reading = controllerFrame(item, slot, frame);
    if (caps.dataset.layout !== reading.layout) {
      caps.dataset.layout = reading.layout;
      caps.replaceChildren(...layouts[reading.layout].map(key => {
        const lamp = document.createElement('i');
        lamp.textContent = key;
        if (reading.layout === 'sf2') lamp.title = key + ' · ' + sf2Buttons[key];
        return lamp;
      }));
    }
    for (const lamp of caps.children) {
      const key = lamp.textContent;
      lamp.toggleAttribute('data-lit', reading.keys.has(key) || (key === 'SKILL' && reading.family === 'skill'));
      lamp.toggleAttribute('data-inferred', key === reading.inferredKey);
    }
    const index = Math.max(0, padDirections.indexOf(reading.direction));
    pad.style.backgroundPositionX = (index * 12.5) + '%';
    pad.setAttribute('aria-label', 'Direction: ' + padDirections[index]);
    source.title = item.inputSlot === 'P' + (slot + 1) ? (item.inputSource || '') : '';
    action.textContent = reading.label;
    if (reading.inferredKey) action.append(' · ' + (reading.direction === 'down' ? '↓ + ' : '') + reading.inferredKey);
    else if (reading.label === 'Sonic Boom') action.append(' · SKILL');
    else if (reading.label === 'Flash Kick') action.append(' · ↑ + kick');
    else if (reading.proxyKey) action.append(' · ' + reading.proxyKey);
    else if (reading.family === 'punch' || reading.family === 'kick') action.append(' · strength unknown');
    action.toggleAttribute('data-observed-attack', item.group === 'Characters' && slot === 1 &&
      Boolean(reading.inferredKey || reading.keys.has('SKILL') || reading.family === 'punch' || reading.family === 'kick'));
    hp.textContent = reading.health;
    rail.toggleAttribute('data-hp-bar', reading.hpPercent != null);
    if (reading.hpPercent != null) rail.style.setProperty('--health', reading.hpPercent + '%');
  };
}


// A paused selection opens on a representative moment in that actual clip.
const pausedCharacterFrames = {
  'marie-rose':10, robocop:16, naruto:3, 'iori-yagami':72,
  'white-fox':65, kratos:72, saitama:25, 'spider-man':64
};

function mountReplay(section, cases, isRuleExperiment = false) {
  section.querySelector('.replay-mount').append(document.querySelector('#replay-card').content.cloneNode(true));
  const find = selector => section.querySelector(selector);
  const media = find('.gallery-media');
  const image = find('.gallery-image');
  const ctx = image.getContext('2d');
  const picture = find('.gallery-picture');
  const lanes = find('.gallery-lanes');
  const fighterMark = find('.fighter-mark');
  const seek = find('.gallery-seek');
  const playButton = find('.gallery-play');
  const modes = ['RGB', 'Proxy', 'RGB | Proxy'];
  const compact = matchMedia('(max-width: 600px)');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let game = cases[0].game;
  let group = cases[0].group;
  let selected, view = 'RGB | Proxy', split = .5, visible = false;
  let wantsPlay = !reduceMotion.matches, animation = 0, lastFrame = -1, version = 0;
  let localClip, clipRequest, pendingFrame, openingFrame;

  const controllers = Array.from(section.querySelectorAll('.player-rail'), makeController);
  function showPlayers(frame) {
    const readingItem = isRuleExperiment && window.fwmRuleItem ? window.fwmRuleItem(selected) : selected;
    controllers.forEach((render, slot) => render(readingItem, slot, frame));
    const bounds = selected.fighterBounds?.[frame];
    section.dispatchEvent(new CustomEvent('fwm-replay-frame', {detail:{item:selected,frame}}));
    fighterMark.hidden = !bounds;
    if (bounds) {
      const [left, top, right, bottom] = bounds;
      fighterMark.style.inset = [top, 1000-right, 1000-bottom, left].map(n => n/10+'%').join(' ');
      fighterMark.dataset.slot = selected.role;
    }
  }

  section.addEventListener('fwm-damage-select', () => { if (selected?.slug === 'damage') showPlayers(Number(seek.value) || 0); });
  section.addEventListener('fwm-replay-refresh', () => showPlayers(Number(seek.value) || 0));
  section.addEventListener('fwm-tour-complete', () => { wantsPlay = false; media.pause(); seekFrame(Number(seek.max)); });
  function fillChoices(container, items, label, action, thumbnail) {
    container.replaceChildren();
    items.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      if (thumbnail) {
        const img = new Image();
        button.dataset.case = item.slug;
        img.alt = '';
        img.src = item.thumb;
        if (item.group === 'Characters') {
          const portrait = document.createElement('span');
          portrait.className = 'fighter-portrait';
          portrait.append(img);
          button.append(portrait);
        } else button.append(img);
      }
      const title = document.createElement('span');
      title.textContent = label(item);
      button.append(title);
      button.addEventListener('click', () => action(item));
      button.addEventListener('keydown', event => {
        const step = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-1, ArrowDown:1}[event.key];
        if (!step) return;
        event.preventDefault();
        const next = container.children[(index + step + items.length) % items.length];
        next.focus();
        next.click();
      });
      container.append(button);
    });
  }
  function mark(container, index) {
    Array.from(container.children).forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  function setSplit(value) {
    split = value / 100;
    picture.style.setProperty('--split', value + '%');
    for (const range of lanes.querySelectorAll('input')) range.value = value;
    draw();
  }
  function layout() {
    const n = selected.lanes;
    find('.gallery-stage').classList.toggle('multi-lane', n > 1);
    const stacked = n > 1 && compact.matches;
    const w = selected.width / n, h = selected.height;
    image.width = stacked ? w : selected.width;
    image.height = stacked ? h * n : h;
    picture.style.setProperty('--ratio', image.width / image.height);
    picture.classList.toggle('stacked', stacked);
    lanes.style.setProperty('--lanes', n);
    lanes.replaceChildren();
    const multipliers = ['0.5×', '1.0×', '1.5×'];
    for (let i = 0; i < n; i++) {
      const lane = document.createElement('div');
      if (n > 1) {
        const badge = document.createElement('b');
        badge.textContent = multipliers[i] + ' DAMAGE';
        lane.append(badge);
      }
      const line = document.createElement('i');
      line.className = 'gallery-divider';
      line.setAttribute('aria-hidden','true');
      const range = document.createElement('input');
      range.type = 'range';range.min = 0;range.max = 100;range.value = split * 100;
      range.setAttribute('aria-label', 'RGB reveal' + (n > 1 ? ' at ' + multipliers[i] + ' damage' : ''));
      range.oninput = () => setSplit(range.valueAsNumber);
      lane.append(line,range);
      lanes.append(lane);
    }
    draw();
  }
  function draw() {
    if (!selected || media.readyState < 2 ||
        (media.currentSrc !== localClip && !media.currentSrc.endsWith('/' + selected.slug + '.mp4'))) return;
    const width = selected.width / selected.lanes, height = selected.height;
    const stacked = picture.classList.contains('stacked');
    const portion = view === 'RGB' ? 1 : view === 'Proxy' ? 0 : split;
    const divider = Math.round(width * portion);
    for (let i = 0; i < selected.lanes; i++) {
      const sx = i * width, x = stacked ? 0 : sx, y = stacked ? i * height : 0;
      if (portion > 0) ctx.drawImage(media, sx, 0, width, height, x, y, width, height);
      if (divider < width) {
        ctx.globalAlpha = 1 - portion;
        ctx.drawImage(media, selected.width + sx + divider, 0, width-divider, height,
          x+divider, y, width-divider, height);
        ctx.globalAlpha = 1;
      }
    }
    find('.gallery-poster').hidden = true;
    const frame = Math.min(Number(seek.max), Math.floor(media.currentTime * 24 + .0001));
    seek.value = frame;
    find('.gallery-frame').value = 'F ' + String(frame).padStart(3, '0');
    if (selected.readouts && !selected.inputSlot) find('.gallery-input').textContent = 'PROXY ACTION  /  ' + (selected.readouts[frame] || '—');
    showPlayers(frame);
    lastFrame = frame;
  }
  function tick() {
    if (media.paused) return;
    if (lastFrame !== Math.floor(media.currentTime * 24 + .0001)) draw();
    animation = requestAnimationFrame(tick);
  }
  function setPlayback() {
    if (!visible || document.hidden || document.documentElement.dataset.pilotSuspended === 'true') { media.pause(); return; }
    if (!media.hasAttribute('src')) {
      media.preload = 'auto';
      media.src = 'media/gallery/' + selected.slug + '.mp4';
    }
    if (!wantsPlay) { media.pause();return; }
    const revision = version;
    media.play().catch(error => {
      if (revision === version && error.name !== 'AbortError') wantsPlay = false;
    });
  }
  function chooseView(v) {
    view = v;
    picture.classList.toggle('split', view === modes[2]);
    mark(find('.gallery-modes'), modes.indexOf(v));
    draw();
  }
  function chooseCase(item) {
    version++;
    clipRequest?.abort();
    clipRequest = null;
    pendingFrame = null;
    if (localClip) URL.revokeObjectURL(localClip);
    localClip = null;
    selected = item;
    openingFrame = !wantsPlay && item.group === 'Characters' ? pausedCharacterFrames[item.slug] : null;
    split = .5;
    picture.style.setProperty('--split', '50%');
    showPlayers(0);
    media.pause();
    media.removeAttribute('src');
    media.load();
    lastFrame = -1;
    const poster = find('.gallery-poster');
    poster.src = 'media/gallery/' + item.slug + '.webp';
    poster.hidden = false;
    find('.gallery-name').textContent = item.name;
    find('.gallery-source').textContent = section.id === 'lab' ? 'Rendered RGB' : (item.role ? item.role + '   /   ' : '') + item.label;
    image.setAttribute('aria-label', item.game + ' · ' + item.name + ' replay');
    find('.gallery-frame').value = 'F 000';
    find('.gallery-input').textContent = '';
    find('.gallery-input').hidden = !item.readouts || Boolean(item.inputSlot);
    seek.value = 0;
    if (isRuleExperiment) {
      mark(find('.rule-choices'), cases.indexOf(item));
      const notes = {
        damage: 'Compare the defender’s health at the same frame under half, default and amplified damage.',
        immunity: 'The defender reacts to a protected hit while her health stays fixed. Later hits deal damage once protection expires.',
        lifesteal: 'One hit updates both fighters. The defender loses health and the attacker recovers it.'
      };
      find('.rule-note').textContent = notes[item.slug];
    } else {
      for (const button of find('.gallery-cases').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.case === item.slug));
    }
    layout();
    setPlayback();
  }
  function currentCases() {
    return cases.filter(c => c.game === game && c.group === group);
  }
  function groups() {
    return [...new Set(cases.filter(c => c.game === game).map(c => c.group))];
  }
  function chooseGroup(g) {
    group = g;
    mark(find('.gallery-groups'), groups().indexOf(g));
    const list = currentCases();
    const picker = find('.gallery-cases');
    picker.dataset.group = group;
    picker.dataset.shape = group === 'Characters' ? 'portrait' : 'wide';
    if (group === 'Characters') {
      picker.replaceChildren();
      for (const slot of ['P1','P2']) {
        const roster = document.createElement('fieldset');
        const legend = document.createElement('legend');
        legend.textContent = slot;
        const options = document.createElement('div');
        const fighters = list.filter(c => c.role === slot);
        fillChoices(options, fighters, c => c.name, chooseCase, true);
        roster.append(legend, options);
        picker.append(roster);
      }
    } else fillChoices(picker, list, c => c.name, chooseCase, true);
    chooseCase(list[0]);
  }
  const games = [...new Set(cases.map(c => c.game))];
  function chooseGame(g) {
    game = g;
    mark(find('.gallery-games'), games.indexOf(g));
    const list = groups();
    fillChoices(find('.gallery-groups'), list, x => x, chooseGroup);
    find('.gallery-groups').hidden = list.length === 1;
    chooseGroup(list[0]);
  }
  function playState() {
    const playing = !media.paused;
    playButton.textContent = playing ? 'Ⅱ' : '▶';
    playButton.setAttribute('aria-label', playing ? 'Pause replay' : 'Play replay');
    cancelAnimationFrame(animation);
    if (playing) tick();
  }
  media.onplay = media.onpause = playState;
  media.onloadedmetadata = () => {
    seek.max = Math.max(0,Math.round(media.duration * 24) - 1);
    if (pendingFrame != null && media.currentSrc === localClip) {
      media.currentTime = (pendingFrame + .25) / 24;
      pendingFrame = null;
    } else if (openingFrame != null && !wantsPlay) {
      const frame = openingFrame;
      openingFrame = null;
      seekFrame(frame);
    }
  };
  media.onloadeddata = media.onseeked = draw;
  media.onerror = () => {
    if (!media.hasAttribute('src')) return;
    const out = find('.gallery-input');
    out.hidden = false;out.textContent = 'Replay unavailable. Select a case to retry.';
  };
  async function seekFrame(frame) {
    const time = (frame + .25) / 24;
    if (media.readyState >= 1 && (localClip || (media.seekable.length && time <= media.seekable.end(0)))) {
      media.currentTime = time;
      return;
    }
    // A plain static preview can serve MP4 without byte ranges. Buffer this selected
    // clip on the first scrub so stepping the film and the controllers stays aligned.
    pendingFrame = frame;
    if (clipRequest || localClip) return;
    const revision = version;
    clipRequest = new AbortController();
    try {
      const response = await fetch('media/gallery/' + selected.slug + '.mp4', {signal:clipRequest.signal});
      if (!response.ok) throw new Error('Replay unavailable');
      const blob = await response.blob();
      if (version !== revision) return;
      localClip = URL.createObjectURL(blob);
      media.src = localClip;
    } catch (error) {
      if (version === revision && error.name !== 'AbortError') {
        const status = find('.gallery-input');
        status.hidden = false;status.textContent = 'Could not load this frame. Drag again to retry.';
      }
    } finally {
      if (version === revision) clipRequest = null;
    }
  }
  seek.oninput = () => {
    openingFrame = null;
    wantsPlay = false;
    media.pause();
    seekFrame(seek.valueAsNumber);
  };
  playButton.onclick = () => {
    openingFrame = null;
    wantsPlay = media.paused;
    setPlayback();
  };
  if (isRuleExperiment) {
    find('.gallery-picker').hidden = true;
    fillChoices(find('.rule-choices'), cases, c => c.name, chooseCase);
    chooseCase(cases[0]);
  } else {
    fillChoices(find('.gallery-games'), games, x => x, chooseGame);
    chooseGame(game);
  }
  fillChoices(find('.gallery-modes'), modes, x => x, chooseView);
  chooseView(view);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;setPlayback();
  }, {threshold:.12}).observe(find('.gallery-stage'));
  document.addEventListener('visibilitychange', setPlayback);
  new MutationObserver(setPlayback).observe(document.documentElement, {attributes:true,attributeFilter:['data-pilot-suspended']});
  compact.addEventListener('change', layout);

}

const pilotGameOrder = ['Dead or Alive 6', 'Tekken 8', 'Street Fighter II'];
mountReplay(document.querySelector('#lab'), galleryCases.filter(c => c.group !== 'Rules').sort((a,b) => pilotGameOrder.indexOf(a.game)-pilotGameOrder.indexOf(b.game)));
mountReplay(document.querySelector('#rules'), galleryCases.filter(c => c.group === 'Rules'), true);

  const tables = document.querySelectorAll('.eval-tabs button');
  for (const button of tables) button.onclick = () => {
    for (const b of tables) {
      document.getElementById('eval-' + b.dataset.table).hidden = b !== button;
      b.setAttribute('aria-pressed', String(b === button));
    }
  };
const chapters = Array.from(document.querySelectorAll('.chapterbar div a'), link => ({
  link, section: document.querySelector(link.hash)
}));
function highlightChapter() {
  const line = document.querySelector('.chapterbar').getBoundingClientRect().bottom + 80;
  const current = chapters.filter(({section}) => section.getBoundingClientRect().top <= line).at(-1);
  for (const chapter of chapters) {
    if (chapter === current) chapter.link.setAttribute('aria-current', 'location');
    else chapter.link.removeAttribute('aria-current');
  }
}
addEventListener('scroll', highlightChapter, {passive: true});
addEventListener('resize', highlightChapter);
highlightChapter();
