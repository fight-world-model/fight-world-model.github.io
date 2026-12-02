/* Static half-lift replacement; the V38 entry owns all transition timing.
   Keep the original 1122 x 1402 frame so the existing fracture stays registered. */
(() => {
  const frame=document.querySelector('.pose-frame');
  const image=new Image();image.src='assets/fist-inbetween-v40.png';
  const canvas=document.createElement('canvas');canvas.className='pose-sequence';
  canvas.width=1122;canvas.height=1402;canvas.setAttribute('aria-hidden','true');frame.append(canvas);
  const art={canvas,loaded:false,ready:null};
  art.ready=image.decode().then(() => {
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    art.loaded=true;frame.classList.add('menu-art-ready');
  });
  window.fwmMenuArt=art;
})();
