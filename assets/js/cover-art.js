/* All positions use the original 1920 × 595 cover and 584 × 254 proxy coordinates. */
const coverArtwork = (() => {
  const names = {
    Fighter: ['Marie Rose', 'Cloud', 'Kratos', 'Naruto', 'Saitama', 'Iron Man', 'Jin Kazama', 'Pharaoh'],
    Arena: ['Regional Airport', 'Autumn Shrine', 'Brass Clockworks', 'Gothic Cathedral', 'Inkwash Mountains', 'Neon City Night', 'Space Station', 'Turquoise Lagoon']
  };
  const selection = {Fighter: names.Fighter[0], Arena: names.Arena[0]};
  const slug = name => name.toLowerCase().replaceAll(' ', '-');
  const art = name => 'media/cover-art/' + name + '.webp';
  const original = 'media/stage.webp';
  const originalFrame = 'media/start-session/fighters.webp?v=sf2-backdrops';
  const cache = new Map();
  let revision = 0;
  function load(src) {
    if (!cache.has(src)) {
      const img = new Image();
      img.src = src;
      cache.set(src, img.decode().then(() => img).catch(error => {cache.delete(src); throw error;}));
    }
    return cache.get(src);
  }
  function canvas(width, height) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c.getContext('2d');
  }
  function portrait(item) {
    if (item.kind === 'Arena') return item.file;
    if (item.name === 'Marie Rose') return 'media/gallery/marie-rose-portrait.webp';
    return art('portrait-' + slug(item.name));
  }
  const coverHeight = {'Naruto':173, 'Kratos':188};
  // Keep the Cloud pair as the exposure reference in both illustrations. The
  // other source drawings already have a pale wash baked into their pixels.
  const ryuInk = 'saturate(.60) contrast(.92)';
  const panoramaInk = 'saturate(.49) contrast(.86) brightness(1.07)';
  const combatInk = 'saturate(1.12) brightness(.89) contrast(1.29)';
  const combatFilters = {
    Cloud: ryuInk, 'Marie Rose': ryuInk, 'Iron Man': 'saturate(.88) contrast(.98)'
  };
  const guardHeight = {'Cloud':159, 'Naruto':151, 'Kratos':168, 'Iron Man':162};
  function figure(ctx, image, cx, floor, width, height, filter, opacity = 1) {
    const scale = Math.min(width / image.width, height / image.height);
    const w = image.width * scale, h = image.height * scale;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.filter = filter;
    ctx.drawImage(image, cx - w / 2, floor - h, w, h);
    ctx.restore();
  }
  // Discard overflow at the edges of a viewport, using a uniform scale on both axes.
  function fillViewport(ctx, img, x, y, width, height, verticalAnchor = .6) {
    const scale = Math.max(width / img.width, height / img.height);
    const sw = width / scale, sh = height / scale;
    ctx.drawImage(img, (img.width-sw)/2, (img.height-sh)*verticalAnchor, sw, sh, x, y, width, height);
  }
  // Grade opaque stage pixels into the illustrated frame's cool ink and warm paper.
  function drawBackdrop(ctx, image, arena) {
    const width = 584, height = 192;
    const layer = canvas(width, height);
    fillViewport(layer, image, 0, 0, width, height, arena === 'Turquoise Lagoon' ? .8 : .6);
    const pixels = layer.getImageData(0, 0, width, height);
    const data = pixels.data;
    const chroma = arena === 'Neon City Night' || arena === 'Turquoise Lagoon' ? .33 : .53;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const luminance = .2126 * r + .7152 * g + .0722 * b;
      const tone = Math.pow(luminance / 255, .75);
      data[i] = 96 + 149 * tone + chroma * (r - luminance);
      data[i + 1] = 107 + 134 * tone + chroma * (g - luminance);
      data[i + 2] = 122 + 110 * tone + chroma * (b - luminance);
    }
    ctx.putImageData(pixels, 0, 20);
  }
  function ticket(ctx, img, name) {
    const ink = canvas(112, 45);
    fillViewport(ink, img, 0, 0, 112, 45);
    const pixels = ink.getImageData(0, 0, 112, 45);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const dark = Math.min(1, (255 - pixels.data[i + 1]) / 115);
      pixels.data[i] = 32 + 201 * dark;
      pixels.data[i + 1] = 57 + 180 * dark;
      pixels.data[i + 2] = 147 + 91 * dark;
    }
    ink.putImageData(pixels, 0, 0);
    ctx.drawImage(ink.canvas, 510, 448);
    ctx.strokeStyle = '#324f94';
    ctx.strokeRect(509.5, 447.5, 113, 46);
    ctx.fillStyle = '#354761';
    ctx.font = '10px monospace';
    ctx.fillText('ARENA / ' + name.toUpperCase(), 509, 507, 186);
  }
  function eye(ctx, img, name) {
    ctx.fillStyle = '#e8e6d9';
    ctx.fillRect(1250, 123, 118, 67);
    ctx.save();
    ctx.filter = 'saturate(.4) contrast(.94)';
    ctx.drawImage(img, 1251, 136, 116, 53);
    ctx.restore();
    ctx.fillStyle = '#294487';
    ctx.fillRect(1250, 123, 118, 15);
    ctx.strokeStyle = '#355393';
    ctx.strokeRect(1250.5, 123.5, 117, 66);
    ctx.fillStyle = '#fff';
    ctx.font = '11px monospace';
    ctx.fillText('P2/' + name.toUpperCase(), 1254, 134, 110);
  }
  async function compose(fighter, arena) {
    const customFighter = fighter !== names.Fighter[0], customArena = arena !== names.Arena[0];

    // The first paint is a lossless export of this same default composition.
    if (!customFighter && !customArena) return {stage: original, frame: originalFrame};
    const arenaReference = references.find(item => item.kind === 'Arena' && item.name === arena);
    const [background, scene, backdrop, body, guard, eyeDetail, behindBody, behindEye, valley, behindTicket, ryu, grid, plate] =
      await Promise.all([original, customArena && art('scene-' + slug(arena)), arenaReference.file, art(customFighter ? 'body-' + slug(fighter) : 'marie-guard'),
        art(customFighter ? 'guard-' + slug(fighter) : 'marie-guard'), customFighter && art('eye-' + slug(fighter)), customFighter && art('behind-fighter'), customFighter && art('behind-eye'),
        customArena && art('valley-' + slug(arena)), customArena && art('behind-ticket'), art('ryu-cast'),
        'media/start-session/grid.webp', originalFrame].map(src => src ? load(src) : null));
    const stage = canvas(1920, 595);
    stage.drawImage(background, 0, 0);
    if (customArena) {
      // Each inpaint uses this same panorama crop. Its alpha follows the bridge and foreground ridge.
      stage.drawImage(valley, 88, 178, 440, 220);
      stage.drawImage(behindTicket, 505, 442);
      ticket(stage, scene, arena);
    }
    if (customFighter) {
      stage.drawImage(behindBody, 1193, 211);
      stage.drawImage(behindEye, 1247, 120);
      const coverFilter = fighter === 'Cloud' ? 'saturate(.45) contrast(.62) brightness(1.34)' : panoramaInk;
      figure(stage, body, 1248, 387, 179, coverHeight[fighter] || 184, coverFilter, .98);
      eye(stage, eyeDetail, fighter);
    }
    const frame = canvas(584, 254);
    frame.drawImage(grid, 0, 0);
    drawBackdrop(frame, backdrop, arena);
    frame.save();
    frame.strokeStyle = 'rgba(78,103,128,.52)';
    frame.lineWidth = 1;
    frame.setLineDash([3, 4]);
    frame.beginPath();
    frame.moveTo(244, 78);
    frame.lineTo(429, 86);
    frame.stroke();
    frame.restore();
    figure(frame, ryu, 169, 212, 214, 170, ryuInk);
    figure(frame, guard, 430, 212, 181, guardHeight[fighter] || 160, combatFilters[fighter] || combatInk);
    // Preserve the reference HP, axis, player indices and their exact proxy alignment.
    frame.drawImage(plate, 41, 11, 225, 9, 41, 11, 225, 9);
    frame.drawImage(plate, 317, 11, 226, 9, 317, 11, 226, 9);
    frame.drawImage(grid, 0, 212, 584, 42, 0, 212, 584, 42);
    return {
      stage: stage.canvas.toDataURL('image/png'),
      frame: frame.canvas.toDataURL('image/png')
    };
  }
  async function select(item) {
    const version = ++revision;
    const next = {...selection, [item.kind]:item.name};
    const result = await compose(next.Fighter, next.Arena);
    if (version !== revision) return false;
    Object.assign(selection, next);
    const stage = document.querySelector('.panorama > img');
    stage.src = result.stage;
    stage.alt = 'Ryu facing ' + next.Fighter + ' at ' + next.Arena + ', illustrated on the cover axis.';
    const plate = document.querySelector('.session-fighters');
    plate.src = result.frame;
    plate.alt = 'Illustrated preview of Ryu and ' + next.Fighter + ' at ' + next.Arena;
    document.querySelector('#session-base').alt = 'Interaction proxy for Ryu and ' + next.Fighter;
    document.querySelector('#session-cast').textContent = 'Illustration · Ryu × ' + next.Fighter + ' · ' + next.Arena;
    return true;
  }
  return {names, selection, portrait, select, cancel:() => ++revision};
})();
