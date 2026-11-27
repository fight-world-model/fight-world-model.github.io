const $ = selector => document.querySelector(selector);

(() => {
  const hero = $('#opening');
  const clips = [...hero.querySelectorAll('.combat-hero-background video')];
  const playback = $('#combat-background-playback');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let wantsPlayback = !reducedMotion.matches;

  function updateButton() {
    playback.textContent = clips.some(clip => !clip.paused) ? 'Pause background' : 'Play background';
  }

  function syncPlayback() {
    const shouldPlay = visible && !document.hidden && wantsPlayback;
    for (const clip of clips) {
      if (shouldPlay) {
        if (!clip.hasAttribute('src')) clip.src = clip.dataset.src;
        clip.play().catch(updateButton);
      } else {
        clip.pause();
      }
    }
    updateButton();
  }

  for (const clip of clips) {
    clip.addEventListener('play', updateButton);
    clip.addEventListener('pause', updateButton);
  }
  playback.addEventListener('click', () => {
    wantsPlayback = clips.every(clip => clip.paused);
    syncPlayback();
  });
  reducedMotion.addEventListener('change', () => {
    wantsPlayback = !reducedMotion.matches;
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .15;
    syncPlayback();
  }, { threshold: .15 }).observe(hero);
  playback.hidden = false;
  updateButton();
})();

(() => {
  const section = $('#demo');
  const stage = $('.demo-scroll-stage');
  const nav = $('.chapterbar');
  const player = stage.querySelector('.demo-player');
  const video = player.querySelector('video');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  let navHeight = 0;
  let pendingFrame = 0;
  let inPlaybackZone = false;
  let hasPlayed = false;

  video.addEventListener('play', () => { hasPlayed = true; });

  function syncDemoPlayback(progress) {
    if (player.matches(':modal') || document.fullscreenElement === video ||
        document.pictureInPictureElement === video) return;

    const inZone = !reducedMotion.matches && progress >= (inPlaybackZone ? .95 : .985);
    if (inZone === inPlaybackZone) return;
    inPlaybackZone = inZone;
    if (!inZone || !video.paused || video.ended) return;
    if (!hasPlayed) video.muted = true;
    video.play().catch(() => { /* Native controls remain available. */ });
  }

  function updateExpansion() {
    pendingFrame = 0;
    const height = stage.clientHeight;
    const offset = navHeight - section.getBoundingClientRect().top;
    const travel = section.clientHeight - height;
    const ramp = height * .4;
    const progress = Math.min(clamp(1 + offset / ramp), clamp((travel - offset) / ramp));
    const expansion = reducedMotion.matches ? Number(progress >= .65) : progress;
    const dark = expansion >= .56;
    stage.style.setProperty('--demo-expansion', expansion.toFixed(3));
    stage.toggleAttribute('data-theater', dark);
    nav.style.setProperty('--chapter-darkness', (100 * expansion).toFixed(1) + '%');
    nav.toggleAttribute('data-demo-theater', dark);
    syncDemoPlayback(progress);
  }

  function scheduleExpansion() {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(updateExpansion);
  }

  function measureStage() {
    navHeight = nav.getBoundingClientRect().height;
    section.style.setProperty('--demo-nav-height', navHeight + 'px');
    scheduleExpansion();
  }

  section.toggleAttribute('data-scroll-demo', true);
  new ResizeObserver(measureStage).observe(nav);
  addEventListener('scroll', scheduleExpansion, { passive: true });
  addEventListener('resize', measureStage);
  reducedMotion.addEventListener('change', scheduleExpansion);
  measureStage();
})();

(() => {
  const player = $('.demo-player');
  const frame = $('.demo-frame');
  const picture = $('.demo-player-inner');
  const shade = $('.demo-theater-shade');
  const toggle = $('.demo-size-toggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let expanded = false;
  let transition = 0;
  let animations = [];

  function showMode(theater) {
    player.close();
    if (theater) player.showModal();
    else player.show();
    toggle.focus({ preventScroll: true });
  }

  function setExpanded(next) {
    if (expanded === next) return;

    const wasModal = player.matches(':modal');
    const from = picture.getBoundingClientRect();
    const fromOpacity = wasModal ? getComputedStyle(shade).opacity : 0;
    const revision = ++transition;
    for (const animation of animations) animation.cancel();
    animations = [];
    expanded = next;

    if (expanded && !wasModal) showMode(true);
    toggle.textContent = expanded ? 'Minimize video' : 'Expand video';
    if (reducedMotion.matches || !picture.animate) {
      if (!expanded) showMode(false);
      return;
    }

    // Keep the same video element and animate from its current on-screen box.
    const base = picture.getBoundingClientRect();
    const to = expanded ? base : frame.getBoundingClientRect();
    const transform = box => `translate(${box.left - base.left}px, ${box.top - base.top}px) scale(${box.width / base.width}, ${box.height / base.height})`;
    const duration = expanded ? 480 : 400;
    const move = picture.animate([
      { transform: transform(from) },
      { transform: transform(to) }
    ], { duration, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'both' });
    const fade = shade.animate([
      { opacity: fromOpacity },
      { opacity: expanded ? 1 : 0 }
    ], { duration, easing: expanded ? 'ease-out' : 'ease-in', fill: 'both' });
    animations = [move, fade];

    move.finished.then(() => {
      if (revision !== transition) return;
      if (!expanded) showMode(false);
      for (const animation of animations) animation.cancel();
      animations = [];
    }, () => {});
  }

  toggle.addEventListener('click', () => setExpanded(!expanded));
  player.addEventListener('cancel', event => {
    event.preventDefault();
    setExpanded(false);
  });
  player.addEventListener('click', event => {
    if (event.target === player && player.matches(':modal')) setExpanded(false);
  });
  toggle.hidden = false;
})();
