import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import { combinations, configurations, boardKey, decodeKey, popcount } from "../classic-oracle/state.mjs";
import { transitions as classicTransitions, territory as classicTerritory } from "../classic-oracle/rules.mjs";
import * as web from "../../../web/tre-sigilli/engine.mjs";
import { createStrategy } from "../../../web/tre-sigilli/strategies.mjs";

const protocolBytes=readFileSync(new URL("./PROTOCOL.json",import.meta.url));
const protocolHash=createHash("sha256").update(protocolBytes).digest("hex");
assert.equal(protocolHash,"6a405129dbba53aa57fa95650926b4b335a2eb821a088c0d6b278d0411528156");
const protocol=JSON.parse(protocolBytes);
const start=performance.now();
let peak=0;
function guard(){
  peak=Math.max(peak,process.memoryUsage().rss);
  if(performance.now()-start>=120000||peak>512*1024*1024)throw new Error("RESOURCE_LIMIT");
}
const emit=(event,data)=>{guard();console.log(JSON.stringify({event,...data}));};
const now=()=>performance.now();
const sign=(n,s)=>Math.sign(n-s);
const combination=(n,k)=>{let x=1n;for(let i=1;i<=k;i++)x=x*BigInt(n-i+1)/BigInt(i);return x;};
function counts(seals,turn){return [Math.min(Math.ceil(turn/2),seals),Math.min(Math.floor(turn/2),seals)];}
function statesFor(size,seals,turn){
  const [a,b]=counts(seals,turn), n=size*size;
  return combination(n,a)*combination(n-a,b);
}
function feasibility(spec,h){
  const total=spec.placement+h;
  let structural=0n;
  for(let turn=0;turn<=total;turn++)structural+=statesFor(spec.size,spec.seals,turn);
  return {size:spec.size,maneuver:h,postPlacement:String(statesFor(spec.size,spec.seals,spec.placement)),
    structural:String(structural),denseTwoBitBytes:String((structural+3n)/4n),exactAttempt:spec.exact};
}

const MINI_FULL=0x1ff;
const MINI_ADJ=Array.from({length:9},(_,i)=>Array.from({length:9},(_,j)=>j)
  .filter(j=>Math.abs(Math.floor(i/3)-Math.floor(j/3))+Math.abs(i%3-j%3)===1)
  .reduce((mask,j)=>mask|1<<j,0));
const miniInfluence=MINI_ADJ.map((m,i)=>m|1<<i);
function* bits(mask){while(mask){const b=mask&-mask;mask^=b;yield b;}}
const ci=b=>31-Math.clz32(b);
function* miniTransitions(n,s,t){
  const free=MINI_FULL^(n|s), north=t%2===0;
  if(t<4){
    for(const b of bits(free))yield {north:north?n|b:n,south:north?s:s|b,move:{type:"place",cell:ci(b)}};
  }else{
    for(const from of bits(north?n:s)){
      for(const to of bits(MINI_ADJ[ci(from)]&free)){
        const moved=(north?n:s)^from^to;
        yield {north:north?moved:n,south:north?s:moved,move:{type:"slide",origin:ci(from),destination:ci(to)}};
      }
    }
  }
}
function miniTerritory(n,s){
  let a=0,b=0;
  for(const mask of miniInfluence){const u=popcount(n&mask),v=popcount(s&mask);a+=Number(u>v);b+=Number(v>u);}
  return [a,b];
}
function grid(n,s,size,turn){
  return {turn,cells:Array.from({length:size*size},(_,i)=>n&(1<<i)?"north":s&(1<<i)?"south":null)};
}
function miniGridMoves(state){
  const side=state.turn%2===0?"north":"south";
  if(state.turn<4)return state.cells.flatMap((v,i)=>v===null?[{type:"place",cell:i}]:[]);
  return state.cells.flatMap((v,origin)=>v!==side?[]:state.cells.flatMap((w,destination)=>
    w===null&&Math.abs(Math.floor(origin/3)-Math.floor(destination/3))+Math.abs(origin%3-destination%3)===1
      ?[{type:"slide",origin,destination}]:[]));
}
function miniGridApply(s,m){
  const cells=[...s.cells],side=s.turn%2===0?"north":"south";
  if(m.type==="place")cells[m.cell]=side;
  else{cells[m.origin]=null;cells[m.destination]=side;}
  return {turn:s.turn+1,cells};
}
function miniGridScore(state){
  const score={north:0,south:0};
  for(let i=0;i<9;i++){
    let n=0,s=0;
    for(let j=0;j<9;j++){
      if(Math.abs(Math.floor(i/3)-Math.floor(j/3))+Math.abs(i%3-j%3)>1)continue;
      n+=Number(state.cells[j]==="north");s+=Number(state.cells[j]==="south");
    }
    if(n>s)score.north++;if(s>n)score.south++;
  }
  return score;
}

function makeIndexes(spec){
  const {size,seals,placement}=spec;
  return Array.from({length:placement+1},(_,turn)=>{
    function* miniConfigurations(){
      const [a,b]=counts(seals,turn);
      for(const n of combinations(MINI_FULL,a))for(const s of combinations(MINI_FULL^n,b))yield[n,s];
    }
    const keys=Uint32Array.from(size===4?Array.from(configurations(turn),([n,s])=>boardKey(n,s))
      :Array.from(miniConfigurations(),([n,s])=>boardKey(n,s)));
    const lookup=new Map(Array.from(keys,(k,i)=>[k,i]));
    assert.equal(BigInt(keys.length),statesFor(size,seals,turn));
    return {keys,lookup};
  });
}
function solveExact(spec,h,indexes,checkMini=false){
  const t0=now(),total=spec.placement+h;
  let next=null,post=null,openings=null,visited=0,edges=0,miniChecks=0;
  for(let turn=total;turn>=0;turn--){
    guard();
    const idx=indexes[Math.min(turn,spec.placement)],nStates=idx.keys.length;
    const values=new Int8Array(nStates),prob=new Float64Array(nStates*3);
    const versusNorth=new Float64Array(nStates),versusSouth=new Float64Array(nStates);
    const north=turn%2===0;
    for(let i=0;i<nStates;i++){
      const [n,s]=decodeKey(idx.keys[i]);
      const transitions=turn===total?[]:spec.size===3?miniTransitions(n,s,turn)
        :classicTransitions(n,s,turn<6?turn:6+turn%2);
      let best=north?-2:2,chosen=-1,count=0,p0=0,p1=0,p2=0,eN=0,eS=0;
      const miniList=checkMini?[]:null;
      for(const child of transitions){
        const j=next.idx.lookup.get(boardKey(child.north,child.south));
        assert.notEqual(j,undefined);
        const value=next.values[j];
        if(north?value>best:value<best){best=value;chosen=j;}
        p0+=next.prob[3*j];p1+=next.prob[3*j+1];p2+=next.prob[3*j+2];
        eN+=next.versusNorth[j];eS+=next.versusSouth[j];
        count++;
        if(miniList)miniList.push(child);
      }
      edges+=count;
      if(!count){
        const [a,b]=spec.size===3?miniTerritory(n,s):classicTerritory(n,s);
        best=sign(a,b);prob[3*i+best+1]=1;
        versusNorth[i]=best;versusSouth[i]=best;
      }else{
        prob[3*i]=p0/count;prob[3*i+1]=p1/count;prob[3*i+2]=p2/count;
        versusNorth[i]=north?next.versusNorth[chosen]:eN/count;
        versusSouth[i]=north?eS/count:next.versusSouth[chosen];
      }
      values[i]=best;
      if(checkMini){
        const state=grid(n,s,3,turn);
        const moves=turn===total?[]:miniGridMoves(state);
        assert.deepEqual(miniList.map(c=>c.move),moves);
        for(let j=0;j<moves.length;j++)assert.deepEqual(miniGridApply(state,moves[j]),
          grid(miniList[j].north,miniList[j].south,3,turn+1));
        const score=miniGridScore(state);assert.deepEqual([score.north,score.south],miniTerritory(n,s));miniChecks++;
      }
    }
    visited+=nStates;
    if(turn===spec.placement){post={south:0,draw:0,north:0};for(const v of values)post[["south","draw","north"][v+1]]++;}
    if(turn===1)openings=Array.from(values);
    next={idx,values,prob,versusNorth,versusSouth};
  }
  const random=Array.from(next.prob);assert(Math.abs(random.reduce((a,b)=>a+b,0)-1)<1e-10);
  const postTotal=post.south+post.draw+post.north;
  const root=next.values[0],openingPreserve=openings.filter(x=>x===root).length;
  return {size:spec.size,maneuver:h,total,initial:root,openings,openingPreserve,
    postPlacement:post,postTotal,decisiveFraction:(post.south+post.north)/postTotal,
    random,randomNet:random[2]-random[0],exactVsRandomNet:{north:next.versusNorth[0],south:-next.versusSouth[0]},
    structuralStates:visited,edges,miniGridCrosscheck:miniChecks,elapsedMs:now()-t0};
}

function variant(spec,h){
  const {size,seals,placement}=spec,total=placement+h,canonical=placement+spec.referenceManeuver;
  const initial=()=>size===3?{turn:0,cells:Array(9).fill(null)}:web.initial(size);
  const proxy=s=>{
    if(s.turn<placement)return s;
    const left=total-s.turn;
    return {cells:s.cells,turn:left<=spec.referenceManeuver?canonical-left:placement+s.turn%2};
  };
  const moves=s=>s.turn===total?[]:size===3?miniGridMoves(s):web.legalMoves(proxy(s));
  const score=s=>size===3?miniGridScore(s):web.territoryScore(proxy(s));
  const apply=(s,m)=>size===3?miniGridApply(s,m):{cells:web.applyMove(proxy(s),m).cells,turn:s.turn+1};
  const outcome=s=>{if(moves(s).length)return null;const t=score(s);return sign(t.north,t.south);};
  function miniChoose(s,depth){
    const perspective=s.turn%2===0?1:-1;
    function evaluate(p,left){
      const ended=outcome(p);
      if(ended!==null)return perspective*ended*100;
      if(!left){const t=score(p);return perspective*(t.north-t.south);}
      const values=moves(p).map(m=>evaluate(apply(p,m),left-1));
      return p.turn%2===s.turn%2?Math.max(...values):Math.min(...values);
    }
    let best=null,value=-Infinity;
    for(const m of moves(s)){const v=evaluate(apply(s,m),depth-1);if(v>value){best=m;value=v;}}
    return best;
  }
  function strategy(profile,seed){
    if(size===3&&profile!=="random")return {choose:s=>miniChoose(s,Number(profile.at(-1)))};
    // For Mini random use the same local Xorshift32 sequence as Strategy Lab,
    // but operate on the Mini legal-move list rather than production validation.
    if(size===3){
      let x=(seed>>>0)||0x9e3779b9;
      return {choose:s=>{x^=x<<13;x^=x>>>17;x^=x<<5;const legal=moves(s);return legal[Math.floor((x>>>0)/4294967296*legal.length)];}};
    }
    const configured=createStrategy(profile==="random"?{algorithm:"random",parameters:{seed}}
      :{algorithm:"alpha_beta",parameters:{depth:Number(profile.at(-1))}});
    return {choose:(s,last)=>configured.choose(proxy(s),last)};
  }
  function checkReference(s){
    if(size===3||h!==spec.referenceManeuver)return;
    const expected=web.rulesFor(s);
    assert.deepEqual([expected.size,expected.seals,expected.turns],[size,seals,total]);
    assert.deepEqual(moves(s),web.legalMoves(s));
    assert.deepEqual(score(s),web.territoryScore(s));
    const o=web.outcome(s);
    assert.equal(outcome(s),o===null?null:o==="draw"?0:o==="north"?1:-1);
  }
  return {initial,moves,score,apply,outcome,strategy,checkReference,total};
}
const rngSeed=(seed,role)=>(Math.imul(seed,0x9e3779b9)^(role==="north"?0x85ebca6b:0xc2b2ae35))>>>0;
const role=s=>s.turn%2===0?"north":"south";
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function match(v,s,seed,profiles,timings=null){
  const bots=Object.fromEntries(["north","south"].map(r=>[r,v.strategy(profiles[r],rngSeed(seed,r))]));
  const last={north:null,south:null};
  v.checkReference(s);
  while(v.moves(s).length){
    guard();
    const r=role(s),legal=v.moves(s);
    const t=now(),move=bots[r].choose(s,last[r]);
    if(timings&&profiles[r]!=="random")timings.push(now()-t);
    assert(legal.some(x=>same(x,move)));
    last[r]=move;
    s=v.apply(s,move);
    v.checkReference(s);
  }
  const result=v.outcome(s);
  assert(result!==null);
  return result;
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const interval=(values,bound=1)=>{
  const m=mean(values),half=bound*Math.sqrt(2*Math.log(40)/values.length);
  return {n:values.length,net:m,ci:[Math.max(-bound,m-half),Math.min(bound,m+half)]};
};
const randomBoth={north:"random",south:"random"};
function openingScreen(spec,h){
  const v=variant(spec,h),byCell=[],samples=[];
  for(let cell=0;cell<spec.size**2;cell++){
    const s=v.apply(v.initial(),{type:"place",cell}),runs=[];
    for(let rep=0;rep<4;rep++)runs.push(match(v,s,1000+cell*4+rep,randomBoth));
    samples.push(...runs);byCell.push(interval(runs));
  }
  return {size:spec.size,maneuver:h,pooled:interval(samples),byCell,samples,
    cellMeanRange:[Math.min(...byCell.map(x=>x.net)),Math.max(...byCell.map(x=>x.net))]};
}
function placementHistories(spec){
  const v=variant(spec,spec.referenceManeuver),result=[];
  for(let i=0;i<12;i++){
    let s=v.initial();
    const bots=Object.fromEntries(["north","south"].map(r=>[r,v.strategy("random",rngSeed(2000+i,r))]));
    const history=[];
    for(let t=0;t<spec.placement;t++){
      const m=bots[role(s)].choose(s,null);assert(v.moves(s).some(x=>same(x,m)));
      history.push(m);s=v.apply(s,m);
    }
    result.push({s,history});
  }
  return result;
}
function placementScreen(spec,h,histories){
  const v=variant(spec,h),byHistory=[];
  for(let i=0;i<histories.length;i++){
    const runs=[];
    for(let j=0;j<8;j++)runs.push(match(v,histories[i].s,3000+i*8+j,randomBoth));
    byHistory.push(interval(runs));
  }
  return {size:spec.size,maneuver:h,byHistory,
    meanRange:[Math.min(...byHistory.map(x=>x.net)),Math.max(...byHistory.map(x=>x.net))]};
}
function skillScreen(spec,h){
  const v=variant(spec,h),profiles={};
  for(const p of ["alpha1","alpha2"]){
    const n=[],s=[],times=[];
    for(let i=1;i<=12;i++){
      n.push(match(v,v.initial(),4000+i,{north:p,south:"random"},times));
      s.push(-match(v,v.initial(),4000+i,{north:"random",south:p},times));
    }
    times.sort((a,b)=>a-b);
    profiles[p]={north:interval(n),south:interval(s),paired:interval(n.map((x,i)=>(x+s[i])/2)),
      samples:{north:n,south:s},movesTimed:times.length,p95Ms:times[Math.floor(0.95*(times.length-1))],maxMs:times.at(-1)};
  }
  return {size:spec.size,maneuver:h,profiles,illegalMoves:0};
}

emit("protocol",{hash:protocolHash,node:process.version,platform:process.platform,arch:process.arch});
for(const spec of protocol.budgets)for(const h of spec.maneuvers)emit("feasibility",feasibility(spec,h));
const classic=protocol.budgets.find(s=>s.size===4);
const classicIndexes=makeIndexes(classic),exactResults=[],skillResults=[],openingResults=[];
const reference=solveExact(classic,classic.referenceManeuver,classicIndexes);
const gate=protocol.referenceGate;
assert.equal(reference.initial,gate.initial);
assert.equal(reference.openingPreserve,gate.openingDraws);
assert.deepEqual(reference.postPlacement,gate.postPlacement);
for(let i=0;i<3;i++)assert(Math.abs(reference.random[i]-gate.randomProbabilities[i])<=gate.randomTolerance);
emit("referenceGate",{status:"PASS",...reference});
exactResults.push(reference);
for(const spec of protocol.budgets.filter(s=>s.exact)){
  const indexes=spec.size===4?classicIndexes:makeIndexes(spec);
  for(const h of spec.maneuvers){
    if(spec.size===4&&h===spec.referenceManeuver)continue;
    const result=solveExact(spec,h,indexes,spec.size===3);
    exactResults.push(result);emit("exact",result);
    globalThis.gc?.();
  }
}
for(const spec of protocol.budgets){
  const histories=spec.exact?null:placementHistories(spec);
  if(histories)emit("placementHistories",{size:spec.size,histories,distinctBoards:new Set(histories.map(x=>JSON.stringify(x.s.cells))).size});
  for(const h of spec.maneuvers){
    if(histories){const opening=openingScreen(spec,h);openingResults.push(opening);emit("openingScreen",opening);
      emit("placementScreen",placementScreen(spec,h,histories));}
    const skill=skillScreen(spec,h);skillResults.push(skill);emit("skillScreen",skill);
  }
}
const threshold=protocol.thresholds.introductoryKeep;
function passesIntro(result,skill){
  return result.initial===threshold.initialMinimax
    &&result.openingPreserve/result.openings.length>=threshold.minOpeningPreserveFraction
    &&result.decisiveFraction>=threshold.postPlacementDecisiveFraction[0]
    &&result.decisiveFraction<=threshold.postPlacementDecisiveFraction[1]
    &&Math.min(result.postPlacement.north,result.postPlacement.south)/result.postTotal>=threshold.minEachWinnerFraction
    &&Math.abs(result.randomNet)<=threshold.maxAbsRandomNet
    &&Math.min(result.exactVsRandomNet.north,result.exactVsRandomNet.south)>threshold.minExactVsRandomNetEachRoleExclusive
    &&skill.profiles.alpha2.p95Ms<=threshold.maxAlphaBeta2P95Ms&&skill.illegalMoves===threshold.illegalMoves;
}
for(const spec of protocol.budgets){
  if(spec.exact){
    const ref=exactResults.find(x=>x.size===spec.size&&x.maneuver===spec.referenceManeuver);
    const results=exactResults.filter(x=>x.size===spec.size).map(x=>{
      const skill=skillResults.find(s=>s.size===x.size&&s.maneuver===x.maneuver);
      return {maneuver:x.maneuver,thresholdPass:passesIntro(x,skill),
        initialChanged:x.initial!==ref.initial,
        decisiveDelta:x.decisiveFraction-ref.decisiveFraction,randomNetDelta:x.randomNet-ref.randomNet};
    });
    const passRef=results.find(x=>x.maneuver===spec.referenceManeuver).thresholdPass;
    const supported=results.some(x=>x.initialChanged||Math.abs(x.decisiveDelta)>=0.1||Math.abs(x.randomNetDelta)>=0.1);
    emit("verdict",{size:spec.size,recommendation:spec.size===4?"KEEP_CANONICAL":passRef?"KEEP":results.some(x=>x.thresholdPass)?"RECONFIGURE":"INCONCLUSIVE",
      duration:supported?"SUPPORTED_TESTED_EXACT":"NO_MATERIAL_EFFECT_IN_TESTED_RANGE",results});
  }else{
    const ref=openingResults.find(x=>x.size===spec.size&&x.maneuver===spec.referenceManeuver);
    const results=openingResults.filter(x=>x.size===spec.size&&x!==ref).map(x=>{
      const paired=interval(x.samples.map((v,i)=>v-ref.samples[i]),2);
      return {maneuver:x.maneuver,paired};
    });
    const supported=results.some(x=>Math.abs(x.paired.net)>=0.1&&(x.paired.ci[0]>0||x.paired.ci[1]<0));
    emit("verdict",{size:spec.size,recommendation:"INCONCLUSIVE",duration:supported?"SUPPORTED_SAMPLED_ONLY":"INCONCLUSIVE",results});
  }
}
emit("complete",{elapsedMs:now()-start,peakObservedRssBytes:peak});
