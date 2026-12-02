const {chromium}=require(process.env.FWM_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.FWM_CHROME_PATH||undefined,headless:true});let checks=0;
for(const [width,height]of [[1512,820],[1280,720],[1000,800],[390,844]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto((process.env.FWM_BASE_URL||'http://127.0.0.1:8140/')+'?chapter=rules&revision=rules-mirror-20');await page.waitForFunction(()=>window.fwmPilot?.state().current==='rules'&&!window.fwmPilot.state().navigating);const f=page.frames().find(x=>x.url().includes('reader.html'));
 for(const rule of ['Damage Multiplier','Immunity','Lifesteal']){
  await f.locator('.rule-choices button').filter({hasText:rule}).click();await f.waitForFunction(()=>document.querySelector('#rules video').readyState>=2);
  const choices=rule==='Damage Multiplier'?[0,1,2]:[null];
  for(const choice of choices){if(choice!==null)await f.locator('[data-damage-choice="'+choice+'"]').click();await f.locator('#rules .gallery-seek').evaluate(e=>{e.value=51;e.dispatchEvent(new Event('input',{bubbles:true}));});await f.waitForFunction(()=>document.querySelector('#rules').dataset.replayFrame==='51');
   const info=await f.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};const rails=[...document.querySelectorAll('#rules .player-rail')];return {overflow:document.documentElement.scrollWidth>innerWidth,stage:rect(document.querySelector('#rules .gallery-stage')),toolbar:rect(document.querySelector('#rules .gallery-toolbar')),rails:rails.map(r=>({box:rect(r),history:rect(r.querySelector('.state-history')),effect:rect(r.querySelector('.rule-effect')),hp:rect(r.querySelector('.hp-trace')),action:rect(r.querySelector('.controller')),key:rect(r.querySelector('.controller-caps i'))})),keyType:rails.map(r=>{const c=getComputedStyle(r.querySelector('.controller-caps i'));return [c.fontSize,c.fontFamily]})}});
   const [a,b]=info.rails;assert(Math.abs(a.box.w-b.box.w)<.1);assert.equal(a.box.y,b.box.y);assert.equal(a.box.h,b.box.h);assert.equal(a.key.w,b.key.w);assert.deepEqual(info.keyType[0],info.keyType[1]);assert(!info.overflow);const floor=width<=600?info.stage.bottom:info.toolbar.y;assert(a.box.bottom<=floor+.1&&b.box.bottom<=floor+.1,JSON.stringify({width,rule,choice,info}));
   for(const r of info.rails)for(const k of ['history','effect','hp','action']){assert(r[k].x>=r.box.x-.1&&r[k].right<=r.box.right+.1);assert(r[k].bottom<=r.box.bottom+.1);}
   if(width>1100){assert(a.history.x<a.effect.x&&a.effect.x<a.hp.x&&a.hp.x<a.action.x);assert(b.action.x<b.hp.x&&b.hp.x<b.effect.x&&b.effect.x<b.history.x);}
   else {assert(a.effect.x<a.hp.x);assert(b.hp.x<b.effect.x);}
   if(rule==='Immunity')assert.equal(await f.locator('#rules .rule-effect b').last().textContent(),'Depleted');checks++;
  }
 }
 await page.screenshot({path:`public-pilot/preview/rules-mirror-${width}-v20.png`});
 await page.locator('[data-route=lab]').click();await page.waitForFunction(()=>window.fwmPilot.state().current==='lab'&&!window.fwmPilot.state().navigating);assert.equal(await f.locator('#lab').getAttribute('data-combat-layout'),'horizontal');assert.equal(await f.locator('.combat-layout-switch').count(),0);assert.deepEqual(errors,[]);await page.close();
}await browser.close();console.log({checks,mirrored:true,pairedGeometry:true,noOverflow:true,resultsFixedB:true});})().catch(e=>{console.error(e);process.exit(1)});
