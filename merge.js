(function(root){
"use strict";
const isObj=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const canon=v=>v===undefined?"undefined":JSON.stringify(v,(k,x)=>isObj(x)?Object.keys(x).sort().reduce((o,key)=>(o[key]=x[key],o),{}):x);
const same=(a,b)=>canon(a)===canon(b);
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const hasIds=a=>Array.isArray(a)&&a.length>0&&a.every(x=>isObj(x)&&typeof x.id==="string");
const rand=()=>"n"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);

// Gives every object inside an array a stable id. Legacy data gets deterministic ids so that two
// devices migrating the same old trip end up with identical ids; later additions get random ids.
function ensureIds(trip){
 if(!isObj(trip))return false;
 const legacy=trip.ids!==1;let changed=false;
 function walk(node,path){
  if(Array.isArray(node)){
   const objects=node.length>0&&node.every(isObj),seen=new Set();
   node.forEach((x,i)=>{
    if(objects){
     if(typeof x.id!=="string"||x.id===""||seen.has(x.id)){x.id=legacy?path+"/"+i:rand();changed=true}
     seen.add(x.id);
    }
    if(x&&typeof x==="object")walk(x,path+"/"+i);
   });
  }else if(isObj(node)){
   for(const [k,v] of Object.entries(node))if(v&&typeof v==="object")walk(v,path+"/"+k);
  }
 }
 walk(trip,"");
 if(legacy){trip.ids=1;changed=true}
 return changed;
}

function orderOf(list){return list.map(x=>x.id)}
function mergeValue(b,l,r,path,conflicts){
 if(same(l,r))return l;
 if(same(l,b))return r;
 if(same(r,b))return l;
 if(isObj(l)&&isObj(r)){
  const out={},bb=isObj(b)?b:{};
  for(const k of new Set([...Object.keys(l),...Object.keys(r)])){
   const v=mergeValue(bb[k],l[k],r[k],path+"/"+k,conflicts);
   if(v!==undefined)out[k]=v;
  }
  return out;
 }
 if(hasIds(l)&&hasIds(r)&&(b===undefined||hasIds(b)||(Array.isArray(b)&&b.length===0))){
  const base=new Map((b||[]).map(x=>[x.id,x])),lm=new Map(l.map(x=>[x.id,x])),rm=new Map(r.map(x=>[x.id,x])),merged=new Map();
  for(const id of new Set([...lm.keys(),...rm.keys()])){
   const bi=base.get(id),li=lm.get(id),ri=rm.get(id),p=path+"["+id+"]";
   if(li&&ri)merged.set(id,mergeValue(bi,li,ri,p,conflicts));
   else if(li){
    if(!bi||!same(li,bi)){merged.set(id,li);if(bi)conflicts.push(p+" (eliminato altrove)")}
   }else if(ri){
    if(!bi||!same(ri,bi)){merged.set(id,ri);if(bi)conflicts.push(p+" (eliminato qui)")}
   }
  }
  const bo=orderOf(b||[]),lo=orderOf(l),ro=orderOf(r);
  const primary=same(lo,bo)?ro:lo,secondary=primary===ro?lo:ro;
  const ids=[...primary,...secondary.filter(id=>!primary.includes(id))].filter(id=>merged.has(id));
  return ids.map(id=>merged.get(id));
 }
 conflicts.push(path||"/");
 return l;
}

// base: last synced version, local: this device, remote: cloud. Conflicts are fields changed on both sides.
function mergeTrips(base,local,remote){
 const b=clone(base),l=clone(local),r=clone(remote);
 for(const t of [b,l,r])if(isObj(t)&&t.ids!==1)ensureIds(t);
 const conflicts=[];
 const value=mergeValue(b,l,r,"",conflicts);
 return {value,conflicts};
}

const api={ensureIds,mergeTrips,same};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else root.TabiMerge=api;
})(typeof window!=="undefined"?window:globalThis);
