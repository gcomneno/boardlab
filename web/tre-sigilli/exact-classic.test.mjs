import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { initial, legalMoves, applyMove, player, outcome } from "./engine.mjs";
import { createStrategy, validateStrategy, difficultyConfiguration } from "./strategies.mjs";
import { ENTRY_COUNT, BYTE_COUNT, makeExactClassic, classicIndex } from "./exact-classic.mjs";
import { CLASSIC_SHA256 } from "./classic-values-meta.mjs";

const data = await readFile(new URL("./classic-values.bin",import.meta.url));
assert.equal(ENTRY_COUNT,2138617);
assert.equal(data.length,BYTE_COUNT);
assert.equal(createHash("sha256").update(data).digest("hex"),CLASSIC_SHA256);
assert.equal(classicIndex(0,0,0),0);
assert.throws(()=>classicIndex(1,1,2));
assert.throws(()=>makeExactClassic(new Uint8Array(0)));
const exact = makeExactClassic(data);
assert.equal(exact.value(initial()),0);
assert.throws(()=>exact.choose(initial(5)));
assert.throws(()=>createStrategy({algorithm:"exact_classic"}));
assert.throws(()=>validateStrategy({algorithm:"exact_classic",parameters:{depth:4}}));
assert.deepEqual(difficultyConfiguration("casual"),{algorithm:"random",parameters:{seed:42}});
assert.deepEqual(difficultyConfiguration("tactical"),{algorithm:"alpha_beta",parameters:{depth:1}});
assert.deepEqual(difficultyConfiguration("strategic"),{algorithm:"alpha_beta",parameters:{depth:4}});
assert.deepEqual(difficultyConfiguration("perfect"),{algorithm:"exact_classic",parameters:{}});

for (const role of ["north","south"]) {
  const perfect=createStrategy(difficultyConfiguration("perfect"),exact);
  for (const profile of ["casual","tactical","strategic","perfect"]) {
    const opponent=createStrategy(difficultyConfiguration(profile),exact);
    let s=initial();
    const prev={north:null,south:null};
    while(legalMoves(s).length) {
      const current=player(s);
      const strategy=current===role?perfect:opponent;
      const before=exact.value(s);
      const m=strategy.choose(s,prev[current]);
      assert(legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(m)));
      s=applyMove(s,m);
      if(current===role) assert.equal(exact.value(s),before);
      prev[current]=m;
    }
    assert.notEqual(outcome(s),role==="north"?"south":"north");
    if(profile==="perfect") assert.equal(outcome(s),"draw");
  }
}

// Real asynchronous worker command implementation; only transport is mocked.
const replies=[];
let waiters=[];
globalThis.self={postMessage(reply){replies.push(reply); for(const f of waiters) f(); waiters=[];}};
let transport="bad";
let release;
let started=false;
let fetchCount=0;
globalThis.fetch=async()=>{
  fetchCount++;
  if(transport==="bad") return new Response(new Uint8Array(BYTE_COUNT),{status:200});
  if(transport==="hold"){
    started=true;
    await new Promise(resolve=>{release=resolve;});
  }
  return new Response(data,{status:200});
};
await import("./strategy-worker.mjs");
const send = d=>self.onmessage({data:d});
async function waitReply(id) {
  while (!replies.some(r=>r.id===id)) {
    await new Promise(resolve => {
      const timer=setTimeout(()=>{throw new Error("Missing worker reply");},5000);
      waiters.push(()=>{clearTimeout(timer);resolve();});
    });
  }
  return replies.find(r=>r.id===id);
}
send({id:1,type:"configure",config:{algorithm:"exact_classic"}});
const bad=await waitReply(1);
assert.equal(bad.type,"error");
assert.equal(bad.code,"EXACT_UNAVAILABLE");
send({id:2,type:"choose",state:initial()});
assert.equal((await waitReply(2)).type,"error");
transport="hold";
send({id:3,type:"configure",config:{algorithm:"exact_classic"}});
while(!started) await new Promise(r=>setTimeout(r,5));
send({id:4,type:"configure",config:{algorithm:"random",parameters:{seed:9}}});
assert.equal((await waitReply(4)).type,"configured");
release();
transport="good";
send({id:5,type:"configure",config:{algorithm:"exact_classic"},northConfig:{algorithm:"exact_classic"}});
assert.equal((await waitReply(5)).type,"configured");
assert(!replies.some(x=>x.id===3));
assert.equal(fetchCount,2);
send({id:6,type:"choose",state:initial()});
assert.deepEqual((await waitReply(6)).move,exact.choose(initial()));
send({id:7,type:"choose",state:initial(6)});
assert.equal((await waitReply(7)).type,"error");
send({id:8,type:"configure",config:{algorithm:"random",parameters:{seed:9}}});
assert.equal((await waitReply(8)).type,"configured");
send({id:9,type:"choose",state:initial()});
assert.deepEqual((await waitReply(9)).move,createStrategy({algorithm:"random",parameters:{seed:9}}).choose(initial()));
const generator=fileURLToPath(new URL("../../scripts/generate-tre-sigilli-exact.mjs",import.meta.url));
assert.match(execFileSync(process.execPath,[generator,"--check"],{encoding:"utf8",timeout:60000}),/CLASSIC_RANK_AND_VALUE_GATE=PASS/);
console.log("EXACT_CLASSIC_PROFILES_WORKER_FAILURE_STALE_BOTH_ROLES=PASS");
