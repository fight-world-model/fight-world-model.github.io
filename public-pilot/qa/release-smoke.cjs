const {chromium}=require(process.env.FWM_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.FWM_CHROME_PATH||undefined,headless:true});
const p=await b.newPage({viewport:{width:1512,height:860}}),errors=[],bad=[];
p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)bad.push([r.status(),r.url()])});
await p.goto(process.env.FWM_BASE_URL||'http://127.0.0.1:8140/');
await p.waitForFunction(()=>!document.documentElement.dataset.intro,{timeout:20000});
console.log('First visit intro finished');
await p.locator('#advance').click();await p.waitForFunction(()=>document.body.dataset.state==='menu');
const go=async id=>{await p.evaluate(id=>window.fwmPilot.open(id),id);await p.waitForFunction(id=>window.fwmPilot.state().current===id&&!window.fwmPilot.state().navigating,id)};
await go('lab');const f=p.frames().find(f=>f.url().includes('reader.html'));
assert.equal(await f.locator('#lab .gallery-games [aria-pressed=true]').textContent(),'Dead or Alive 6');
for(const game of ['Dead or Alive 6','Tekken 8','Street Fighter II']){
 await f.locator('#lab .gallery-games button').filter({hasText:game}).click();
 await f.waitForFunction(()=>document.querySelector('#lab .gallery-media').readyState>=2);
 const count=await f.locator('#lab .gallery-cases button').count();
 for(let i=0;i<count;i++){
  await f.locator('#lab .gallery-cases button').nth(i).click();await f.waitForFunction(()=>document.querySelector('#lab .gallery-media').readyState>=2);
  await f.locator('#lab .gallery-seek').evaluate(e=>{e.value=Math.min(60,+e.max);e.dispatchEvent(new Event('input',{bubbles:true}))});
  const t=await f.locator('#lab .player-rail').allTextContents();assert.equal(t.length,2);assert(t.every(x=>x.includes('STATE HISTORY')));assert(!t.some(x=>x.includes('STATE UNAVAILABLE')));
 }
 console.log(game,count,'cases decoded; two action/history panels present');
}
await go('results');await f.locator('[data-table=control]').click();
const row=await f.locator('#eval-control tr').filter({hasText:'Spatial Proxy + Text'}).locator('td').allTextContents();assert.deepEqual(row,['96.72','93.63','92.43','92.24','2.78','76.35']);
await go('method');assert.equal(await f.locator('#method h2').textContent(),'Method');
await p.screenshot({path:require('node:path').join(__dirname,'../preview/release-method.png')});
assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);console.log('Evaluation, method, no JS errors or HTTP failures passed');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
