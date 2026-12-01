const assert=require('node:assert/strict');
const {ensureIds,mergeTrips}=require('../merge.js');
let n=0;const t=(name,fn)=>{fn();n++};
const base=()=>({schema:1,title:'T',days:[{id:'d1',date:'2027-05-01',title:'A',activities:[{text:'x'},{text:'y'}]},{id:'d2',date:'2027-05-02',title:'B',activities:[]}],checklist:[{text:'passport',done:false},{text:'sim',done:false}],transports:[{id:'T1',route:'r',reference:''}]});

t('ensureIds is deterministic for legacy data and idempotent',()=>{
 const a=base(),b=base();ensureIds(a);ensureIds(b);
 assert.deepEqual(a,b);assert.equal(a.ids,1);
 const snap=JSON.stringify(a);assert.equal(ensureIds(a),false);assert.equal(JSON.stringify(a),snap);
});
t('ensureIds reassigns duplicate ids and adds random ids after migration',()=>{
 const a=base();ensureIds(a);a.checklist.push({text:'new'});a.days[0].activities.push({...a.days[0].activities[0]});
 ensureIds(a);
 assert.match(a.checklist[2].id,/^n/);
 assert.equal(new Set(a.days[0].activities.map(x=>x.id)).size,3);
});
t('non-overlapping edits merge cleanly',()=>{
 const b=base(),l=base(),r=base();
 l.checklist[0].done=true;r.title='Remote';r.days[0].activities[1].text='y2';
 const m=mergeTrips(b,l,r);
 assert.deepEqual(m.conflicts,[]);
 assert.equal(m.value.title,'Remote');assert.equal(m.value.checklist[0].done,true);assert.equal(m.value.days[0].activities[1].text,'y2');
});
t('same field changed on both sides is reported',()=>{
 const b=base(),l=base(),r=base();l.title='L';r.title='R';
 const m=mergeTrips(b,l,r);assert.deepEqual(m.conflicts,['/title']);
});
t('items added on both devices are both kept',()=>{
 const b=base();ensureIds(b);const l=JSON.parse(JSON.stringify(b)),r=JSON.parse(JSON.stringify(b));
 l.checklist.push({id:'nL',text:'L',done:false});r.checklist.push({id:'nR',text:'R',done:false});
 const m=mergeTrips(b,l,r);assert.deepEqual(m.conflicts,[]);
 assert.deepEqual(m.value.checklist.map(x=>x.text).sort(),['L','R','passport','sim']);
});
t('deletion on one side wins if the other side did not touch the item',()=>{
 const b=base();ensureIds(b);const l=JSON.parse(JSON.stringify(b)),r=JSON.parse(JSON.stringify(b));
 l.checklist.splice(0,1);r.checklist[1].done=true;
 const m=mergeTrips(b,l,r);assert.deepEqual(m.conflicts,[]);
 assert.equal(m.value.checklist.length,1);assert.equal(m.value.checklist[0].done,true);
});
t('delete vs edit is a conflict',()=>{
 const b=base();ensureIds(b);const l=JSON.parse(JSON.stringify(b)),r=JSON.parse(JSON.stringify(b));
 l.checklist.splice(0,1);r.checklist[0].done=true;
 assert.equal(mergeTrips(b,l,r).conflicts.length,1);
});
t('legacy remote and base are normalised before merging',()=>{
 const b=base(),r=base();r.title='Remote';
 const l=base();ensureIds(l);l.checklist[0].done=true;
 const m=mergeTrips(b,l,r);assert.deepEqual(m.conflicts,[]);
 assert.equal(m.value.title,'Remote');assert.equal(m.value.checklist[0].done,true);
});
console.log(n+' merge assertions passed');
