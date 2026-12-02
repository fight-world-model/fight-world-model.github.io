const fs=require('node:fs'),assert=require('node:assert/strict');const{chromium}=require(process.env.FWM_PLAYWRIGHT||'playwright');
(async()=>{const out=process.env.FWM_QA_OUTPUT||require('node:path').join(__dirname,'../preview/v38-half-65');fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({executablePath:process.env.FWM_CHROME_PATH||undefined,headless:true});
for(const width of [1512,390]){
const context=await b.newContext({viewport:{width,height:860},recordVideo:width===1512?{dir:out,size:{width:1512,height:860}}:undefined});const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>sessionStorage.setItem('fwm-intro-seen','1'));await p.goto((process.env.FWM_BASE_URL||'http://127.0.0.1:8140/')+'?revision=v38-half-65');
await p.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));await window.fwmMenuArt.ready;await document.fonts.ready;});
assert.equal(await p.locator('#pose-motion-toggle').count(),0);assert.equal(await p.evaluate(()=>typeof window.fwmPoseSequence),'undefined');
await p.screenshot({path:out+'/title-'+width+'.png'});
await p.evaluate(()=>{
window.reviewStart=performance.now();window.reviewFrames=[];document.querySelector('#advance').click();
function sample(){const css=s=>getComputedStyle(document.querySelector(s)),time=performance.now()-reviewStart;
reviewFrames.push({time,state:document.body.dataset.state,coverAnimation:css('.cover-plane').animationName,cover:css('.cover-plane').filter,title:css('.cover-plane > .titlebox').animationName,red:+css('.cover-plane > .titlebox .red').opacity,slice:+css('.cover-plane > .titlebox .slice').opacity,pose:css('.pose-frame').animationName,commandDelay:css('.command').animationDelay,glass:document.body.dataset.glassPhase||null});if(time<1650)requestAnimationFrame(sample);}
requestAnimationFrame(sample);});
await p.waitForFunction(()=>document.body.dataset.state==='menu');await p.waitForTimeout(300);
const frames=await p.evaluate(()=>reviewFrames);assert(frames.some(f=>f.cover==='invert(1)'));assert(frames.some(f=>f.red>.5&&f.slice>.5));assert(frames.some(f=>f.title==='title-jump'&&f.pose==='cut-fixed'));assert(frames.some(f=>f.commandDelay==='1.1s'));assert(frames.some(f=>f.glass==='cracked'));assert(frames.some(f=>f.glass==='refracted'));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
const exact=await p.evaluate(async()=>{const im=new Image();im.src='assets/fist-inbetween-v40.png';await im.decode();const c=document.createElement('canvas');c.width=1122;c.height=1402;c.getContext('2d').drawImage(im,0,0,1122,1402);return c.toDataURL()===window.fwmMenuArt.canvas.toDataURL();});assert(exact);
await p.screenshot({path:out+'/menu-'+width+'.png'});fs.writeFileSync(out+'/frames-'+width+'.json',JSON.stringify(frames));
await p.evaluate(()=>window.dispatchEvent(new WheelEvent('wheel',{deltaY:-140,cancelable:true})));await p.waitForFunction(()=>document.body.dataset.state==='returning');await p.waitForFunction(()=>document.body.dataset.state==='idle');
await p.waitForTimeout(500);await p.locator('#advance').click();await p.waitForFunction(()=>document.body.dataset.state==='menu');
for(const id of ['interactive-preview','lab','rules','method','results']){await p.evaluate(id=>window.fwmPilot.open(id),id);await p.waitForFunction(id=>window.fwmPilot.state().current===id&&!window.fwmPilot.state().navigating,id);}
await p.evaluate(()=>window.fwmPilot.menu());await p.waitForFunction(()=>document.body.dataset.state==='menu');
await p.evaluate(()=>window.fwmShell.showTitle());await p.emulateMedia({reducedMotion:'reduce'});await p.locator('#advance').click();await p.waitForFunction(()=>document.body.dataset.state==='menu');assert.deepEqual(errors,[]);
console.log(width,'V38 title glitch, pose cut, glass, exact half-lift pixels, return/reentry, five chapters and reduced motion passed');await context.close();}
const p=await b.newPage();await p.goto((process.env.FWM_BASE_URL||'http://127.0.0.1:8140/')+'?revision=v38-half-65&chapter=menu&poseMotion=on');await p.waitForFunction(()=>document.body.dataset.state==='menu'&&window.fwmMenuArt.loaded);assert.equal(await p.locator('#pose-motion-toggle').count(),0);assert.equal(await p.evaluate(()=>typeof window.fwmPoseSequence),'undefined');console.log('Direct menu / legacy Motion URL passed');await b.close();})().catch(e=>{console.error(e);process.exit(1)});
