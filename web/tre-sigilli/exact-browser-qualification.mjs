import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { makeExactClassic } from "./exact-classic.mjs";
import { applyMove, player } from "./engine.mjs";

const require = createRequire(new URL("../../tests/dado-goal-browser/package.json",import.meta.url));
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "@playwright/test");
const bytes = await readFile(new URL("./classic-values.bin",import.meta.url));
const exact = makeExactClassic(bytes);
const MIME = { html:"text/html",css:"text/css",mjs:"text/javascript",svg:"image/svg+xml",bin:"application/octet-stream" };
let tableRequests=0, policy="normal", release;
const server=createServer(async(req,res)=>{
  const name=new URL(req.url,"http://localhost").pathname.slice(1)||"index.html";
  const type=MIME[name.split(".").at(-1)];
  if(!type||!/^(?:assets\/visual-edition\/)?[a-zA-Z0-9._-]+$/.test(name)){
    res.writeHead(404).end();return;
  }
  try{
    let content=await readFile(new URL(name,import.meta.url));
    if(name==="classic-values.bin"){
      tableRequests++;
      if(policy==="hold") await new Promise(resolve=>{release=resolve;});
      else if(policy==="corrupt"){content=Buffer.from(content);content[0]^=1;}
    }
    res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store","Content-Length":content.length});
    res.end(content);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined});
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const pageErrors=[];
  page.on("pageerror",e=>pageErrors.push(e.message));
  await page.addInitScript(()=>{
    window.__trace=[];
    const Native=window.Worker;
    window.Worker=class extends Native{
      postMessage(data){
        window.__trace.push({direction:"sent",data,t:performance.now()});
        return super.postMessage(data);
      }
      set onmessage(handler){
        super.onmessage=event=>{
          window.__trace.push({direction:"received",data:event.data,t:performance.now()});
          handler(event);
        };
      }
    };
  });
  const el=q=>page.locator(q);
  const cell=i=>el("#board .cell").nth(i);
  const board=()=>el("#board .cell").evaluateAll(cells=>cells.map(c=>c.querySelector(".seal.north")?"north":c.querySelector(".seal.south")?"south":null));
  const trace=()=>page.evaluate(()=>window.__trace);
  const clear=()=>page.evaluate(()=>{window.__trace=[];});
  const waitMessage=async(type)=>{
    await page.waitForFunction(t=>window.__trace.some(x=>x.direction==="received"&&x.data.type===t),type);
  };
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await waitMessage("configured");
  assert.equal(tableRequests,0);
  await el("#language").selectOption("en");
  await el("#strategy-panel > summary").click();
  await el("#difficulty-profile").selectOption("casual");
  assert.equal(await el("#algorithm").inputValue(),"random");
  assert.equal(await el("#seed").inputValue(),"42");
  await el("#difficulty-profile").selectOption("tactical");
  assert.equal(await el("#depth").inputValue(),"1");
  await el("#difficulty-profile").selectOption("strategic");
  assert.equal(await el("#depth").inputValue(),"4");
  await el("#depth").fill("3");
  assert.equal(await el("#difficulty-profile").inputValue(),"custom");
  await el("#difficulty-profile").selectOption("perfect");
  await clear();
  await el("#new").click();
  await waitMessage("configured");
  assert.equal(tableRequests,1);
  let entries=await trace();
  const startup=entries.find(x=>x.direction==="received"&&x.data.type==="configured").t-
    entries.find(x=>x.direction==="sent"&&x.data.type==="configure").t;
  assert.equal(entries.find(x=>x.direction==="received"&&x.data.type==="configured").data.config.algorithm,"exact_classic");
  await cell(0).click();
  await waitMessage("move");
  entries=await trace();
  let req=entries.find(x=>x.direction==="sent"&&x.data.type==="choose");
  let reply=entries.find(x=>x.direction==="received"&&x.data.type==="move");
  assert.deepEqual(reply.data.move,exact.choose(req.data.state));
  assert.equal(player(req.data.state),"south");
  // Experimental board cannot silently activate exact.
  const snapshot=await board();
  await el("#board-size").selectOption("5");
  await el("#new").click();
  assert.match(await el("#strategy-error").textContent(),/only on Classic/);
  assert.deepEqual(await board(),snapshot);
  await el("#board-size").selectOption("4");

  // A real full match with both sides exact, preserving minimax at each move.
  await el("#mode").selectOption("ai_vs_ai");
  await el("#north-algorithm").selectOption("exact_classic");
  await clear();
  await el("#new").click();
  await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("Game over"),{},{timeout:30000});
  entries=await trace();
  const requests=entries.filter(x=>x.direction==="sent"&&x.data.type==="choose");
  const responses=entries.filter(x=>x.direction==="received"&&x.data.type==="move");
  assert.equal(requests.length,18);
  assert.equal(responses.length,18);
  const roles=new Set(), latencies=[];
  for(const request of requests){
    const response=responses.find(r=>r.data.id===request.data.id);
    assert(response);
    const s=request.data.state;
    const move=response.data.move;
    assert.deepEqual(move,exact.choose(s));
    assert.equal(exact.value(applyMove(s,move)),exact.value(s));
    roles.add(player(s));
    latencies.push(response.t-request.t);
  }
  assert.equal(roles.size,2);
  assert.match(await el("#status").textContent(),/Draw/);
  latencies.sort((a,b)=>a-b);

  // Interrupted actual fetch and worker reset must not mutate the replacement board.
  policy="hold";
  release=undefined;
  await el("#mode").selectOption("ai");
  for(let i=0;!release&&i<100;i++) await new Promise(r=>setTimeout(r,20));
  assert(release,"exact worker fetch did not reach test server");
  await el("#mode").selectOption("local");
  const clean=await board();
  release();policy="normal";
  await page.waitForTimeout(200);
  assert.deepEqual(await board(),clean);
  assert(clean.every(x=>x===null));

  // Malformed same-length data must fail digest, not downgrade.
  policy="corrupt";
  await clear();
  await el("#mode").selectOption("ai");
  await waitMessage("error");
  assert.match(await el("#strategy-error").textContent(),/No substitute strategy/);
  entries=await trace();
  assert(!entries.some(x=>x.direction==="received"&&["configured","move"].includes(x.data.type)));
  await el("#language").selectOption("it");
  await clear();
  await el("#new").click();
  await waitMessage("error");
  assert.match(await el("#strategy-error").textContent(),/Non è stata usata una strategia sostitutiva/);
  policy="normal";

  // Existing modes still function and ordinary requests do not load exact.
  const before=tableRequests;
  await el("#difficulty-profile").selectOption("tactical");
  await clear();
  await el("#new").click();
  await waitMessage("configured");
  assert.equal(tableRequests,before);
  await el("#guided-toggle").click();
  await el("#guided-suggest").click();
  await page.waitForFunction(()=>document.querySelector("#guided-explanation").textContent.length>0&&
    !document.querySelector("#guided-accept").disabled);
  await el("#mode").selectOption("challenge");
  assert(await el("#challenge-panel").isVisible());
  assert.equal(tableRequests,before);
  await el("#mode").selectOption("local");
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  assert.deepEqual(pageErrors,[]);
  console.log(JSON.stringify({browser:"Chromium",tableBytes:bytes.length,coldWorkerConfigurationMs:startup,
    moves:responses.length,warmWorkerMedianMs:latencies[Math.floor(latencies.length/2)],
    warmWorkerP95Ms:latencies[Math.floor((latencies.length-1)*0.95)],warmWorkerMaxMs:latencies.at(-1),
    perfectVsPerfect:"draw",bothRoles:true,interruptedFetch:"PASS",digestFailure:"PASS",experimentalGuard:"PASS",
    inactiveTableTransfer:"PASS",existingModes:"PASS",pageErrors:pageErrors.length},null,2));
  console.log("EXACT_CLASSIC_BROWSER_QUALIFICATION=PASS");
}finally{
  if(release) release();
  if(browser) await browser.close();
  await new Promise(r=>server.close(r));
}
