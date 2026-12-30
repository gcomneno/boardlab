/* Real rendered web qualification. Run against unpacked, exact package
 * and pinned Playwright 1.61.1. No test hooks alter game state. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createServer} from 'node:http';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const require=createRequire(import.meta.url);
const pwRoot=process.env.PLAYWRIGHT_MODULE || 'playwright';
const {chromium,firefox,devices}=await import(pwRoot.startsWith('/')?pathToFileURL(path.join(pwRoot,'index.mjs')).href:'playwright');
const pwPackage=require(pwRoot.startsWith('/')?path.join(pwRoot,'package.json'):'playwright/package.json');
assert.equal(pwPackage.version,'1.61.1');
const [packageDir,oracle,out,browserName='chromium']=process.argv.slice(2).map((v,i)=>i<3?path.resolve(v):v);
assert.ok(packageDir&&oracle&&out);
fs.mkdirSync(out,{recursive:true});
const routes={
 1:[3,1,2,-1,3,4,-1,6,7,-1,10,11,-1,12,-1,20,21,-1],
 2:[4,-2,1,2,-1,3,4,-1,7,5,6,-1,8,9,-1,10,0,-1,11,12,-1],
 3:[3,-2,1,2,-1,3,4,-1,5,6,7,-1,8,9,-1,10,11,-1,12,13,-1],
 4:[3,-2,1,2,-1,3,4,-1,7,8,-1,9,10,-1,11,12,-1,13,14,-1],
 5:[3,-2,1,2,-1,3,4,-1,7,8,-1,9,10,-1,11,12,-1,13,14,-1]
};
// 26-entry shuffled catalog. UI selects by actual menu row.
const menu1=[23,3,8,11,2,24,12,14,7,5,20,15,10,22,1,16,6,13,19,25,9,17,4,18,0,21];
// Fixed presentation order, independent of the action enum / native route.
const menus={
 2:[7,1,11,4,0,9,5,12,3,8,2,10,6],
 3:[6,10,2,13,5,0,8,4,11,1,7,12,3,9],
 4:[10,5,14,2,8,0,12,4,7,13,1,9,6,11,3],
 5:[6,12,3,0,10,5,14,8,1,11,4,13,7,2,9],
};
const mime={'.html':'text/html','.js':'application/javascript','.wasm':'application/wasm','.data':'application/octet-stream'};
const server=createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 const f=path.resolve(packageDir,'.'+(u.pathname==='/'?'/index.html':u.pathname));
 if(f.startsWith(packageDir+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile()){
  res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
 }else{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(Number(process.env.PORT||0),'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const touch=browserName==='chromium-touch';
const kind=browserName==='firefox'?firefox:chromium;
const options=browserName==='firefox'?{
 executablePath:process.env.FIREFOX_PATH||undefined, headless:process.env.FIREFOX_HEADED!=="1",
 firefoxUserPrefs:{'webgl.force-enabled':true,'webgl.disabled':false,'gfx.webrender.software':true}
}:{executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']};
let browser;
const nativeDir=fs.mkdtempSync(path.join(os.tmpdir(),'chrono-web-oracle-'));
try{
 browser=await kind.launch(options);console.log('BROWSER',browserName,browser.version());
 const ctx=await browser.newContext(touch?{...devices['Pixel 7'],viewport:{width:844,height:390},screen:{width:844,height:390},
   isMobile:true,hasTouch:true,deviceScaleFactor:3}:{viewport:{width:1280,height:840}});
 await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
 const p=await ctx.newPage();const logs=[],errors=[],failures=[];
 p.on('console',m=>{logs.push(m.text()); if(m.text().includes('P2_')||m.text().includes('WEB_TRACE')||m.type()==='error')console.log(m.text());});
 p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR',e.message)});
 p.on('requestfailed',r=>failures.push(r.url()+' '+r.failure()?.errorText));
 const canvas=p.locator('#canvas'),status=p.locator('#storage');
 function trace(m){ return logs.filter(l=>m===1?/P2_ACTION_SELECT |P2_ACTION_APPLY |P2_CAUSAL /.test(l):l.includes('WEB_TRACE m='+m+' ')).map(l=>l.slice(l.indexOf(m===1?'P2_':'WEB_TRACE'))); }
 async function wait(fn,what,ms=20000){const t=Date.now();while(!fn()){if(Date.now()-t>ms)throw Error('Timeout '+what);await p.waitForTimeout(100)}}
 async function key(k){
   if(!touch){await p.keyboard.down(k);await p.waitForTimeout(120);await p.keyboard.up(k);await p.waitForTimeout(180);return;}
   const setup=/^[ie1-5]$/i.test(k), panel=setup?'setup':'play';
   if(await p.locator('#touch-letters').isVisible() && (k==='Enter'||k==='Backspace')){await p.locator('#touch-letters [data-key='+k+']').tap();await p.waitForTimeout(300);return;}
   if(/^[a-z]$/i.test(k)&&!/[ierh]/i.test(k)){
     if(!await p.locator('#touch-letters').isVisible()){await p.locator('[data-panel=play]').tap();await p.locator('#touch-abc').tap();}
     await p.locator('[data-letter='+k.toUpperCase()+']').tap();await p.waitForTimeout(250);return;
   }
   if(!await p.locator('#touch-'+panel).isVisible())await p.locator('[data-panel='+panel+']').tap();
   await p.locator('[data-key='+JSON.stringify(k.length===1&&k!==' '?k.toUpperCase():k)+']:visible').tap();
   await p.waitForTimeout(300);
  }
 async function hit(x,y){const box=await canvas.boundingBox(),s=Math.min(box.width/1280,box.height/720);const px=box.x+(box.width-1280*s)/2+x*s,py=box.y+(box.height-720*s)/2+y*s;if(touch){await p.touchscreen.tap(px,py);await p.waitForTimeout(180);return;}await p.mouse.move(px,py);await p.mouse.down();await p.waitForTimeout(140);await p.mouse.up();}
 async function hitMission(m,id){
  const menu=menus[m], slot=menu.indexOf(id),rows=Math.ceil(menu.length/2);
  assert.notEqual(slot,-1);
  await hit(167+Math.floor(slot/rows)*485+100,180+slot%rows*29+12);
 }
 async function start(page=p){await page.goto(url);await page.locator('#storage[data-state="ready"]').waitFor({timeout:30000});await wait(()=>logs.some(l=>l.includes('Framebuffer object created successfully')),'WebGL startup');await page.waitForTimeout(700);assert.equal(await page.locator('#error').isVisible(),false);if(!touch)await page.locator('#canvas').click({position:{x:12,y:12}});}
 function native(m,route){const r=spawnSync(oracle,[String(m),...route.map(String)],{env:{PATH:process.env.PATH,XDG_DATA_HOME:nativeDir,HOME:nativeDir},encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim().split('\n').filter(l=>m===1?l.startsWith('P2_'):l.startsWith('WEB_TRACE'));}
 async function expectedAt(m,expected,i){await wait(()=>trace(m).length>i,'trace '+expected[i]);assert.equal(trace(m)[i],expected[i]);}
 async function playMission001(){
  const ref=native(1,routes[1]),offset=trace(1).length;
  let menuOpen=false,i=0;
  for(const id of routes[1]){
   const expect=async()=>{await wait(()=>trace(1).length>offset+i,'Mission 001 '+ref[i]);assert.equal(trace(1)[offset+i],ref[i]);i++;};
   if(id===-1){
    if(ref[i].includes('turn=5 '))await hit(310,678);
    await expect();await p.waitForTimeout(1200);continue;
   }
   if(!menuOpen){await key('Tab');menuOpen=true;}
   const idx=menu1.indexOf(id);assert.notEqual(idx,-1);
   if(touch&&i===0){
    // First action via the large arrow/OK buttons, not a tiny hit target.
    assert.equal(idx,1);
    const box=await canvas.boundingBox(),x=box.x+box.width*.3,y=box.y+box.height*.3;
    const cdp=await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+40,y:y+30}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await p.waitForTimeout(300);assert.equal(trace(1).length,offset);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0},{x:x+40,y:y+30,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await p.waitForTimeout(300);assert.equal(trace(1).length,offset);
    await cdp.detach();
    await key('ArrowRight');await key('ArrowLeft');await key('ArrowDown');await key('ArrowUp');await key('ArrowDown');await key('Enter');
   }else await hit(167+Math.floor(idx/13)*485+100,180+idx%13*29+12);
   await expect();
   if(ref[i]?.startsWith('P2_ACTION_APPLY')){
    await expect();menuOpen=false;await p.waitForTimeout(3250);
   }
  }
  assert.deepEqual(trace(1).slice(offset),ref);return ref;
 }
 await start();
 if(touch){
  assert.equal(await p.evaluate(()=>matchMedia('(pointer:coarse)').matches),true);
  assert.equal(await p.locator('#touch-panel').isVisible(),true);
  assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[1280,720]);
  for(const button of await p.locator('#touch-panel button:visible').all()){const r=await button.boundingBox();assert.ok(r.width>=44&&r.height>=44);}
 }else assert.equal(await p.locator('#touch-panel').isVisible(),false);
 // ESC closes the language dialog, M001 opens difficulty, clickable Back
 // closes difficulty, ESC from the selector opens language again.
 await key('Escape');
 await wait(()=>logs.some(l=>l.includes('P2_SETUP dialog=mission from=language input=escape')),'language Escape');
 await key('1');
 await wait(()=>logs.some(l=>l.includes('P2_SETUP dialog=difficulty from=mission input=select')),'difficulty opened');
 await hit(900,485);
 await wait(()=>logs.some(l=>l.includes('P2_SETUP dialog=mission from=difficulty input=pointer')),'difficulty Back');
 await key('Escape');
 await wait(()=>logs.some(l=>l.includes('P2_SETUP dialog=language from=mission input=escape')),'selector Escape');
 await hit(400,410); // English card
 await wait(()=>logs.some(l=>l.includes('P2_SELECTOR language=en')),'language pointer');
 await (touch?p:canvas).screenshot({path:path.join(out,'mission-selector.png')});
 await hit(400,195); // M001 card
 await wait(()=>logs.some(l=>l.includes('P2_SELECTOR mission=1 input=pointer')),'mission pointer');
 await hit(400,350); // Easy difficulty card
 await wait(()=>logs.some(l=>l.includes('P2_SELECTOR mission=1 difficulty=easy')),'difficulty pointer');
 await p.waitForTimeout(500);
 console.log('SETUP_BACK_ESCAPE_AND_POINTER=PASS');
 await (touch?p:canvas).screenshot({path:path.join(out,'mission001-start.png')});
 // Default scene has no permanent object labels. Hover/tap the town hall
 // within its projected top/base area, then clear by moving/tapping away.
 if(touch) await hit(380,210);
 else {
  const box=await canvas.boundingBox(),s=Math.min(box.width/1280,box.height/720);
  await p.mouse.move(box.x+(box.width-1280*s)/2+380*s,box.y+(box.height-720*s)/2+210*s);
 }
 await wait(()=>logs.some(l=>l.includes('P2_HOVER label=TOWN HALL')),'town hall hover/tap');
 if(touch) await hit(40,110);
 else {
  const box=await canvas.boundingBox(),s=Math.min(box.width/1280,box.height/720);
  await p.mouse.move(box.x+(box.width-1280*s)/2+40*s,box.y+(box.height-720*s)/2+110*s);
 }
 await wait(()=>logs.findLast(l=>l.includes('P2_HOVER'))?.includes('label=none'),'label cleared');
 console.log('DIORAMA_LABEL_HOVER_TAP=PASS');
 // Hover/tap both rendered character positions (known orthographic
 // starting coordinates). These are separate from the building labels.
 async function pointAt(x,y){
  if(touch) await hit(x,y);
  else {
   const box=await canvas.boundingBox(),s=Math.min(box.width/1280,box.height/720);
   await p.mouse.move(box.x+(box.width-1280*s)/2+x*s,box.y+(box.height-720*s)/2+y*s);
  }
 }
 for(const [x,y,who] of [[362,270,'1985'],[716,412,'2025']]){
  await pointAt(x,y);
  await wait(()=>logs.findLast(l=>l.includes('P2_HOVER'))?.includes('label=Marty '+who),'character '+who);
 }
 await pointAt(40,110);
 await wait(()=>logs.findLast(l=>l.includes('P2_HOVER'))?.includes('label=none'),'character label cleared');
 const beforeMenu=trace(1).length;
 await hit(100,678);
 await wait(()=>logs.some(l=>l.includes('P2_MENU open=1 input=pointer')),'open menu by footer button');
 await hit(100,678);
 await wait(()=>logs.some(l=>l.includes('P2_MENU open=0 input=pointer')),'close menu by footer button');
 assert.equal(trace(1).length,beforeMenu);
 console.log('CHARACTER_HOVER_AND_ACTION_BUTTON=PASS');
 // Actual Easy-mode UI: an executed WAIT is a decoy and charges one AP.
 // Using both AP also triggers the existing automatic turn-end path.
 const beforeDecoys=trace(1).length;
 const waitIndex=menu1.indexOf(0);
 assert.notEqual(waitIndex,-1);
 for(let n=0;n<2;n++){
  await key('Tab');
  await hit(167+Math.floor(waitIndex/13)*485+100,180+waitIndex%13*29+12);
  await wait(()=>trace(1).length>=beforeDecoys+2*(n+1),'easy decoy charged');
  assert.match(trace(1)[beforeDecoys+2*n],new RegExp('ap='+String(2-n)+' action=0 status='));
  assert.match(trace(1)[beforeDecoys+2*n+1],new RegExp('action=0 result=0 ap_after='+String(1-n)+' '));
  await p.waitForTimeout(3250);
 }
 await wait(()=>trace(1).length>=beforeDecoys+5,'automatic turn after easy decoys');
 assert.match(trace(1)[beforeDecoys+4],/^P2_CAUSAL /);
 await hit(510,678);await key('1');await key('1');
 console.log('EASY_DECOY_AP_AND_TURN_AND_EXIT_BUTTON=PASS');
 // Start with a rejected other-character action; it must not consume AP.
 let ref=await playMission001(),i=0;
 // Actual Hall of Fame entry through three initials + Enter.
 await p.waitForTimeout(1500);
 if(touch){for(const char of 'abd')await key(char);await key('Backspace');await key('c');}else for(const char of 'abc')await key(char);
 await key('Enter');
 await status.and(p.locator('[data-state="saved"]')).waitFor({timeout:20000});
 await key('h');await (touch?p:canvas).screenshot({path:path.join(out,'mission001-hall.png')});await key('h');
 await key('Escape');
 console.log('MISSION_001_COMPLETE_PARITY',ref.length);
 for(let m=2;m<=5;m++){
  const route=routes[m];ref=native(m,route);i=0;
  await hit(400,165+(m-1)*78+30);
  await wait(()=>logs.some(l=>l.includes('P2_SELECTOR mission='+m+' input=pointer')),'mission card '+m);
  const hard=m%2===1;
  await hit(400,hard?410:350);
  await wait(()=>logs.some(l=>l.includes('P2_SELECTOR mission='+m+' difficulty='+(hard?'hard':'easy'))),'mission difficulty '+m);
  await expectedAt(m,ref,i++);
  if(touch&&m===2){
   await p.setViewportSize({width:390,height:844});await p.waitForTimeout(900);
   assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[1280,720]);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await p.screenshot({path:path.join(out,'portrait.png')});
  }
  if(touch&&m===3){
   await p.setViewportSize({width:667,height:375});await p.waitForTimeout(900);
   assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[1280,720]);
   await p.screenshot({path:path.join(out,'small-landscape.png')});
  }
  if(touch&&m===4){await p.setViewportSize({width:844,height:390});await p.waitForTimeout(900);}
  await (touch?p:canvas).screenshot({path:path.join(out,'mission00'+m+'-objective.png')});
  await hit(100,678);
  await (touch?p:canvas).screenshot({path:path.join(out,'mission00'+m+'-menu.png')});
  let menuOpen=true;
  for(const id of route){
   if(id===-2){await key('r');await key('Tab');menuOpen=true;}
   else if(id===-1){await key(' ');}
   else {
    if(!menuOpen) { await key('Tab'); menuOpen=true; }
    await hitMission(m,id);
   }
   await expectedAt(m,ref,i++);
   // A rejected action leaves Actions open; only success closes it.
   if(id>=0) menuOpen=!/\bresult=0\b/.test(ref[i-1]);
   if(id===-1 && m>=4 && ref[i-1].endsWith('changed=1')) menuOpen=false;
   if(id>=0 || ref[i-1].endsWith('changed=1')){await p.waitForTimeout(3400);}
  }
  assert.deepEqual(trace(m),ref);
  assert.match(ref.at(-1),/finished=1 victory=1/);
  await status.and(p.locator('[data-state="saved"]')).waitFor({timeout:20000});
  await (touch?p:canvas).screenshot({path:path.join(out,'mission00'+m+'-victory.png')});
  await key('Escape');
  console.log('MISSION_00'+m+'_COMPLETE_PARITY',ref.length);
 }
 // Browser-owned IDBFS record contents, read-only after committed writes.
 async function durable(page=p){
  return page.evaluate(async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('/chrono-web-saves-v1');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});try{
   const rows=await new Promise((ok,no)=>{const tx=db.transaction('FILE_DATA','readonly'),store=tx.objectStore('FILE_DATA'),req=store.openCursor(),result={};req.onsuccess=()=>{const c=req.result;if(!c)return ok(result);if(c.value.contents)result[c.key]=new TextDecoder().decode(c.value.contents);c.continue();};req.onerror=()=>no(req.error);});return rows;
  }finally{db.close();}});
 }
 const saved=await durable();
 assert.equal(Object.keys(saved).length,2);
 assert.ok(Object.keys(saved).every(k=>!k.includes('.tmp.')));
 const hall=Object.entries(saved).find(([k])=>k.endsWith('/hall-v1.dat'))?.[1];const replay=Object.entries(saved).find(([k])=>k.endsWith('/progress.v1'))?.[1];
 assert.match(hall,/CHRONO_HALL_V1\n/);assert.match(hall,/ABC /);assert.match(replay,/CHRONO_REPLAY_V1\n/);
 for(let m=2;m<=5;m++)assert.match(replay,new RegExp('^'+m+' 1 6 ', 'm'));
 // Concurrent tab cannot own or overwrite the save.
 const other=await ctx.newPage();await other.goto(url);await other.locator('#storage[data-state="other-tab"]').waitFor({timeout:30000});await other.close();
 await p.reload();await status.and(p.locator('[data-state="ready"]')).waitFor({timeout:30000});
 assert.deepEqual(await durable(),saved);await p.waitForTimeout(1000);
 if(touch){
  await key('i');await key('4');await key('1');
  assert.equal(await p.locator('#error').isVisible(),false);
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  fs.writeFileSync(path.join(out,'durable.json'),JSON.stringify(saved,null,2));
  fs.writeFileSync(path.join(out,'browser.log'),logs.join('\n')+'\n');
  console.log('TOUCH_ALL_MISSIONS_PARITY=PASS TOUCH_HALL_REPLAY_RELOAD=PASS TOUCH_PORTRAIT_LANDSCAPE=PASS TOUCH_SECOND_TAB=PASS');
 }else{
 await canvas.click({position:{x:12,y:12}});await key('i');await key('4');await key('1');
 await p.waitForTimeout(400);await (touch?p:canvas).screenshot({path:path.join(out,'reopened-replay.png')});
 // Verify responsive pointer projection and re-opened run starts at turn 1.
 await p.setViewportSize({width:980,height:680});await p.waitForTimeout(700);
 assert.deepEqual(await canvas.evaluate(c=>[c.width,c.height]),[980,680]);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await (touch?p:canvas).screenshot({path:path.join(out,'resized.png')});
 // Exercise an actual second completion after reload, but force the
 // IndexedDB write transaction to abort. The durable old scores must
 // survive and the status must not falsely show "saved".
 async function injectAbort(){
  await p.evaluate(()=>{
   const put=IDBObjectStore.prototype.put;window.__chronoWritePaths=[];
   IDBObjectStore.prototype.put=function(...args){
    if(this.transaction.db.name==='/chrono-web-saves-v1'){
     window.__chronoWritePaths.push(String(args[1]));
     if(window.__chronoWritePaths.length===1)this.transaction.abort();
     throw new DOMException('Synthetic quota failure','QuotaExceededError');
    }
    return put.apply(this,args);
   };
  });
 }
 async function verifyAbort(expectedFile){
  await status.and(p.locator('[data-state="failed"]')).waitFor({timeout:20000});
  const paths=await p.evaluate(()=>window.__chronoWritePaths);
  assert.ok(paths.some(k=>k.endsWith(expectedFile)),JSON.stringify(paths));
  assert.ok(paths.every(k=>!k.includes('.tmp.')),JSON.stringify(paths));
  assert.deepEqual(await durable(),saved);
 }
 await injectAbort();
 const failRoute=routes[4].slice(2);
 const failRef=native(4,failRoute);
 await key('Tab');
 const prior=trace(4).length-1; // already opened from selector after reload
 assert.equal(trace(4)[prior],failRef[0]);
 let failMenuOpen=true; // The initial Tab above opened the menu.
 for(let j=0;j<failRoute.length;j++){
  const id=failRoute[j];
  if(id===-1)await key(' ');
  else {
   if(!failMenuOpen) { await key('Tab'); failMenuOpen=true; }
   await hitMission(4,id);
  }
  await wait(()=>trace(4).length>prior+j+1,'failure route '+j);
  assert.equal(trace(4)[prior+j+1],failRef[j+1]);
  if(id>=0) failMenuOpen=!/\bresult=0\b/.test(failRef[j+1]);
  if(id===-1 && failRef[j+1].endsWith('changed=1')) failMenuOpen=false;
  if(id>=0 || failRef[j+1].endsWith('changed=1'))await p.waitForTimeout(3400);
 }
 await verifyAbort('/progress.v1');
 await (touch?p:canvas).screenshot({path:path.join(out,'save-failure.png')});
 // Reacquire the lock on reload, preserve prior committed data, and
 // exercise the Hall path separately. Both stores must avoid persisting
 // any temporary filename before their atomic virtual rename.
 await p.reload();await status.and(p.locator('[data-state="ready"]')).waitFor({timeout:30000});
 assert.deepEqual(await durable(),saved);await p.waitForTimeout(1000);
 await canvas.click({position:{x:12,y:12}});await key('e');await key('1');await key('1');
 await p.waitForTimeout(400);await injectAbort();
 await playMission001();await p.waitForTimeout(1500);
 for(const char of 'xyz')await key(char);await key('Enter');
 await verifyAbort('/hall-v1.dat');await (touch?p:canvas).screenshot({path:path.join(out,'hall-failure.png')});
 await p.reload();await status.and(p.locator('[data-state="ready"]')).waitFor({timeout:30000});
 assert.deepEqual(await durable(),saved);
 await ctx.close();
 // Restricted browser: play UI still initializes, status says not saved.
 const blocked=await browser.newContext();await blocked.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{value:undefined});});
 const b=await blocked.newPage();await b.goto(url);await b.locator('#storage[data-state="unavailable"]').waitFor({timeout:30000});await b.waitForTimeout(1500);assert.equal(await b.locator('#error').isVisible(),false);
 await blocked.close();
 assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
 fs.writeFileSync(path.join(out,'durable.json'),JSON.stringify(saved,null,2));
 fs.writeFileSync(path.join(out,'browser.log'),logs.join('\n')+'\n');
 console.log('ALL_MISSIONS_PARITY=PASS DURABLE_RELOAD=PASS SECOND_TAB=PASS STORAGE_UNAVAILABLE=PASS REPLAY_AND_HALL_ABORT_PRESERVE_OLD=PASS RELOAD_AFTER_FAILURE=PASS RESIZE=PASS');
 }
}finally{await browser?.close();server.close();}
