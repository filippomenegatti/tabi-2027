const assert=require('node:assert/strict');
const {parse,mergeInto}=require('../iccard.js');
const blk=(proc,y,m,d,bal)=>{const dt=((y-2000)<<9)|(m<<5)|d;const b=Buffer.alloc(16);b[1]=proc;b[4]=dt>>8;b[5]=dt&255;b[6]=0x01;b[7]=0x02;b[8]=0x03;b[9]=0x04;b[10]=bal&255;b[11]=bal>>8;return b.toString('hex')};
const r=parse([blk(1,2027,5,20,1200),blk(2,2027,5,19,2000),blk(1,2027,5,18,1500)]);
assert.equal(r.balance,1200);assert.equal(r.entries[0].date,'2027-05-20');assert.equal(r.entries[0].delta,-800);assert.equal(r.entries[1].delta,500);assert.equal(r.entries[2].delta,null);assert.equal(r.entries[1].label,'Ricarica');
assert.equal(parse([ '00'.repeat(16)]).entries.length,0);
const s={cards:{}};assert.equal(mergeInto(s,'AB12',r),3);assert.equal(mergeInto(s,'AB12',r),0);
console.log('iccard ok');
