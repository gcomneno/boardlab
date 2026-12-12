/* Offline campaign ranking. No score calculation belongs here. */
(function(root){
'use strict';
const KEY='ark-hall-of-fame-v1', CAPACITY=1000;
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const compare=(a,b)=>b.score-a.score || a.registeredAt-b.registeredAt || (a.id<b.id?-1:a.id>b.id?1:0);
const validRun=r=>r && typeof r.id==='string' && /^[a-zA-Z0-9-]{1,100}$/.test(r.id) && Number.isInteger(r.score) && r.score>=0 && r.score<=1000 && /^\d{4}-\d{2}-\d{2}$/.test(r.day) && Number.isSafeInteger(r.completedAt) && r.completedAt>=0;
const validEntry=e=>validRun(e) && /^[A-Z]{3}$/.test(e.initials) && Number.isSafeInteger(e.registeredAt) && e.registeredAt>=e.completedAt;
function read(storage){
 try{
 const raw=storage.getItem(KEY); if(raw===null)return {entries:[],receipt:null};
 const data=JSON.parse(raw);
 if(data.version!==1 || !Array.isArray(data.entries) || data.entries.length>CAPACITY+10 || !data.entries.every(validEntry) || new Set(data.entries.map(e=>e.id)).size!==data.entries.length)throw Error('corrupt');
 return {entries:data.entries,receipt:typeof data.receipt==='string'?data.receipt:null};
 }catch(error){return {entries:[],receipt:null,error:true};}
}
function top(entries,day){return entries.filter(e=>!day || e.day===day).slice().sort(compare).slice(0,10);}
function qualifies(entries,run){
 if(!validRun(run))return false;
 return [undefined,run.day].some(day=>{const list=top(entries,day);return list.length<10 || compare({...run,registeredAt:Number.MAX_SAFE_INTEGER},list[9])<0;});
}
function register(storage,run,initials,now=Date.now()){
 const data=read(storage);
 if(data.error)return {ok:false,reason:'storage'};
 if(!validRun(run) || !/^[A-Z]{3}$/.test(initials))return {ok:false,reason:'invalid'};
 if(data.receipt===run.id || data.entries.some(e=>e.id===run.id))return {ok:false,reason:'duplicate'};
 if(!qualifies(data.entries,run))return {ok:false,reason:'nonqualifying'};
 const entry={...run,initials,registeredAt:Math.max(now,run.completedAt)};
 const all=[...data.entries,entry];
 const keep=new Map(all.slice().sort((a,b)=>b.registeredAt-a.registeredAt || compare(a,b)).slice(0,CAPACITY).map(e=>[e.id,e]));
 top(all).forEach(e=>keep.set(e.id,e));
 try{storage.setItem(KEY,JSON.stringify({version:1,entries:[...keep.values()],receipt:run.id}));}
 catch(error){return {ok:false,reason:'storage'};}
 return {ok:true,entry,previousBest:data.entries.length?Math.max(...data.entries.map(e=>e.score)):null};
}
const api={KEY,CAPACITY,dateKey,compare,validRun,read,top,qualifies,register};
if(typeof module!=='undefined')module.exports=api;else root.ArkHall=api;
})(globalThis);
