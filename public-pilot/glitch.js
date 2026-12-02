/* Original main 8cb60bb idle glitch. Only scene bindings and lifecycle adapted. */
(() => {
const $ = s => document.querySelector(s);
const black = $('.cover-plane');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const idleGlitch = $('.idle-glitch');
const idleScene = $('.idle-scene');
const apertures = $('#idle-apertures');
const titleImage = black.querySelector('h1 img');
// A registered copy lets each aperture displace the pixels beneath it.
for (const element of [$('.duo'), $('.cover-shade'), $('.titlebox'), $('#advance')]) {
  const copy = element.cloneNode(true);
  copy.removeAttribute('id');
  idleScene.append(copy);
}
// Bend a few scanlines of the real wordmark into points in each direction.
const needles = [1, -1].map(() => {
  const canvas = document.createElement('canvas');
  idleScene.querySelector('h1').append(canvas);
  return canvas;
});
function drawNeedles(title, band, direction) {
  if (!titleImage.naturalWidth) return;
  const pixelRatio = Math.min(devicePixelRatio, 2);
  const reach = randomBetween(12, 22);
  needles.forEach((canvas, index) => {
    canvas.width = Math.round(title.width * pixelRatio);
    canvas.height = Math.round(title.height * pixelRatio);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(titleImage, 0, 0, canvas.width, canvas.height);
    const center = Math.round(canvas.height * band);
    const radius = Math.max(2, Math.round(2.6 * pixelRatio));
    for (let row = -radius; row <= radius; row++) {
      const y = center + row;
      const shift = reach * (1 - Math.abs(row) / radius) ** 2;
      const dx = shift * direction * (index ? -1 : 1) * pixelRatio;
      ctx.clearRect(0, y, canvas.width, 1);
      const scaleY = titleImage.naturalHeight / canvas.height;
      ctx.drawImage(titleImage, 0, y * scaleY, titleImage.naturalWidth, scaleY,
        dx, y, canvas.width, 1);
    }
  });
}
let glitchTimer = 0;
const randomBetween = (min, max) => min + Math.random() * (max - min);

function stopIdleGlitch() {
  clearTimeout(glitchTimer);
  idleGlitch.hidden = true;
}

function addAperture(x, y, width, height) {
  const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  rect.setAttribute('x', x);
  rect.setAttribute('y', y);
  rect.setAttribute('width', width);
  rect.setAttribute('height', height);
  apertures.append(rect);
}

function scheduleIdleGlitch() {
  stopIdleGlitch();
  if (document.body.dataset.state !== 'idle' || document.hidden || motion.matches) return;
  glitchTimer = setTimeout(() => {
    burst();
    glitchTimer = setTimeout(scheduleIdleGlitch, 330);
  }, randomBetween(1250, 2900));
}

function burst() {
  if (motion.matches) return;
  idleGlitch.hidden = true;
  void idleGlitch.offsetHeight;
    apertures.replaceChildren();
    const screen = black.getBoundingClientRect();
    const title = titleImage.getBoundingClientRect();
    const band = randomBetween(.28, .64);
    const direction = Math.random() < .5 ? -1 : 1;
    drawNeedles(title, band, direction);
    // One strip always intersects actual lettering so the channel split reads clearly.
    addAperture((title.left - screen.left + title.width * randomBetween(.02, .34)) / screen.width,
      (title.top - screen.top + title.height * band - 4) / screen.height,
      title.width * randomBetween(.32, .50) / screen.width, 9 / screen.height);
    const count = Math.floor(randomBetween(3, 7));
    for (let i = 0; i < count; i++) {
      const width = Math.min(randomBetween(.065, .22), 228 / screen.width);
      const height = (i === 0 ? randomBetween(5, 10) : randomBetween(1.5, 4.5)) / screen.height;
      const y = .07 + (i + randomBetween(.04, .76)) * .80 / count;
      addAperture(randomBetween(.01, .99 - width), y, width, height);
    }
    const offset = randomBetween(5, 9) * direction;
    idleScene.style.setProperty('--slip', offset + 'px');
    idleGlitch.hidden = false;

}

// Action beats reuse the original RGB filter, aperture sizes, 330ms slip and
// 5–9px offsets on a registered copy of the visible character scene.
const impactLayer = $('.impact-glitch');
const impactScene = $('.impact-scene');
const impactApertures = $('#impact-apertures');
let impactTimer = 0;
function stopImpact() {
  clearTimeout(impactTimer);
  impactLayer.hidden = true;
  impactScene.replaceChildren();
}
function impact(anchor) {
  stopImpact();
  if (motion.matches || document.hidden) return;
  const source = $('.world-stage');
  const copy = source.cloneNode(true);
  copy.querySelector('.turn-pose').remove();
  // DOM cloning leaves canvas pixels blank. Preserve whichever pose is visible,
  // including the half-lift/composited endpoint, instead of exposing the full sprite.
  for(const selector of ['.pose-motion','.pose-sequence']){
    const original=source.querySelector(selector),cloned=copy.querySelector(selector);
    if(original&&cloned&&original.width){cloned.width=original.width;cloned.height=original.height;cloned.getContext('2d').drawImage(original,0,0);}
  }
  const pose = copy.querySelector('.pose-frame');
  pose.style.transform = getComputedStyle(source.querySelector('.pose-frame')).transform;
  impactScene.append(copy);
  impactApertures.replaceChildren();
  const screen = source.getBoundingClientRect();
  function strip(x,y,w,h) {
    const rect = document.createElementNS('http://www.w3.org/2000/svg','rect');
    for (const [key,value] of Object.entries({x,y,width:w,height:h})) rect.setAttribute(key,value);
    impactApertures.append(rect);
  }
  // The decisive strip crosses the actual contact point, like the original
  // title strip always crossed the lettering.
  strip(Math.max(0,anchor.x/screen.width-.16),anchor.y/screen.height-5/screen.height,.34,10/screen.height);
  const count = Math.floor(randomBetween(3,7));
  for(let i=0;i<count;i++) {
    const width = Math.min(randomBetween(.065,.22),228/screen.width);
    const height = (i===0?randomBetween(5,10):randomBetween(1.5,4.5))/screen.height;
    strip(randomBetween(.01,.99-width),.07+(i+randomBetween(.04,.76))*.8/count,width,height);
  }
  impactScene.style.setProperty('--slip',(randomBetween(5,9)*(Math.random()<.5?-1:1))+'px');
  void impactLayer.offsetHeight;
  impactLayer.hidden = false;
  impactTimer = setTimeout(stopImpact,330);
}
window.fwmGlitch={start:scheduleIdleGlitch,stop:stopIdleGlitch,burst,impact,stopImpact};
document.addEventListener('visibilitychange',scheduleIdleGlitch);
motion.addEventListener('change',scheduleIdleGlitch);
scheduleIdleGlitch();
})();
