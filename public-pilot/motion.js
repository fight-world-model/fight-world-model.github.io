/* A lightweight 2.5D deformation study. One pose stays registered throughout
   anticipation, thrust and recovery; this is not a generated action video. */
(() => {
  const frame = document.querySelector('.pose-frame');
  const canvas = document.createElement('canvas');
  canvas.className = 'pose-motion';
  canvas.setAttribute('aria-hidden','true');
  frame.append(canvas);
  const gl = canvas.getContext('webgl', {alpha:true, premultipliedAlpha:true, preserveDrawingBuffer:true, antialias:true});
  let raf=0, image, start=0, enabled=false, pausedUntil=0, pauseStart=0, timeShift=0, lastTime=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function stop(){cancelAnimationFrame(raf);frame.classList.remove('motion-active');enabled=false;}
  if(!gl){window.fwmMotion={start(){},stop,hold(){}};return;}
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 a_position; attribute vec2 a_uv; varying vec2 v_uv; void main(){v_uv=a_uv;gl_Position=vec4(a_position.x*2.0-1.0,1.0-a_position.y*2.0,0.0,1.0);}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float; uniform sampler2D u_image; varying vec2 v_uv; void main(){gl_FragColor=texture2D(u_image,v_uv);}'));
  gl.linkProgram(program);gl.useProgram(program);
  const cols=28, rows=34, vertices=[], uv=[], indices=[];
  for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){vertices.push(x/cols,y/rows);uv.push(x/cols,y/rows);}
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*(cols+1)+x;indices.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1);}
  const points=new Float32Array(vertices), original=new Float32Array(vertices);
  const positions=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,positions);gl.bufferData(gl.ARRAY_BUFFER,points,gl.DYNAMIC_DRAW);
  const positionLocation=gl.getAttribLocation(program,'a_position');gl.enableVertexAttribArray(positionLocation);gl.vertexAttribPointer(positionLocation,2,gl.FLOAT,false,0,0);
  const uvBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,uvBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(uv),gl.STATIC_DRAW);
  const uvLocation=gl.getAttribLocation(program,'a_uv');gl.enableVertexAttribArray(uvLocation);gl.vertexAttribPointer(uvLocation,2,gl.FLOAT,false,0,0);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  function draw(now){
    if(!enabled)return;
    let t;
    if(pausedUntil && now<pausedUntil)t=lastTime;
    else{if(pausedUntil){timeShift+=pausedUntil-pauseStart;pausedUntil=0;}t=Math.max(0,now-start-timeShift);lastTime=t;}
    // The head keeps its registration while the forearm opens around the elbow.
    const release=smooth((t-270)/380), wind=1-release;
    const follow=0; // Settle once; no elastic hand/body recoil after contact.
    const palm=document.body.dataset.variant==='palm';
    for(let i=0;i<points.length;i+=2){
      let x=original[i],y=original[i+1];
      const hand=Math.exp(-(((x-(palm?.35:.30))/.25)**2+((y-(palm?.38:.48))/.31)**2)*1.7);
      const armMask=1-smooth((x-.49)/.13);
      const arm=hand*armMask;
      const torso=smooth((y-.48)/.38);
      const hair=(Math.exp(-(((x-.88)/.18)**2))+Math.exp(-(((x-.14)/.13)**2)))*smooth((y-.23)/.35)*(1-torso*.45);
      x+=arm*(wind*.085-follow*.014)+torso*wind*.012+hair*follow*.009;
      y+=arm*(wind*(palm?.105:.065)-follow*.009)+hair*follow*.014;
      // Retreat is localized to the near hand, rather than scaling the portrait.
      x+=(original[i]-.36)*arm*wind*-.12;
      y+=(original[i+1]-.43)*arm*wind*-.12;
      points[i]=x;points[i+1]=y;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,positions);gl.bufferSubData(gl.ARRAY_BUFFER,0,points);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    if(t<1420)raf=requestAnimationFrame(draw);else stop();
  }
  function play(){
    stop();if(reduced.matches||document.body.dataset.motion==='cut')return;
    image=frame.querySelector('.pose.'+document.body.dataset.variant);
    if(!image.complete||!image.naturalWidth)return;
    canvas.width=Math.min(1120,image.naturalWidth);canvas.height=Math.round(canvas.width*image.naturalHeight/image.naturalWidth);
    gl.viewport(0,0,canvas.width,canvas.height);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    enabled=true;pausedUntil=0;timeShift=0;lastTime=0;start=performance.now();frame.classList.add('motion-active');draw(start);
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();});
  window.fwmMotion={start:play,stop,hold(ms){if(enabled){pauseStart=performance.now();pausedUntil=pauseStart+ms;}}};
})();
