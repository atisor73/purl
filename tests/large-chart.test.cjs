const assert=require('node:assert/strict');
const C=require('../src/core.js'),{Library}=require('../src/folder.js');
(async()=>{
  const doc=C.createDoc(1000,1000,'Full-size colorwork');
  for(let y=0;y<1000;y++)for(let x=0;x<1000;x++)doc.layers[0].cells[`${x},${y}`]={c:(x+y)%6,s:'k'};
  const library=new Library(null,C.validate),text=library.serialize(doc),bytes=Buffer.byteLength(text);
  assert.ok(bytes<60000000,'A filled 1,000 × 1,000 chart must fit the file reader limit');
  const file={getFile:async()=>({size:bytes,text:async()=>text})},reopened=await library.parse(file);
  assert.equal(reopened.data.w,1000);assert.equal(reopened.data.h,1000);assert.equal(Object.keys(reopened.data.layers[0].cells).length,1000000);
  for(const [x,y] of [[0,0],[999,0],[0,999],[999,999],[437,682]])assert.equal(C.cell(reopened.data,x,y).c,(x+y)%6);
  console.log(`PASS a fully filled 1,000 × 1,000 chart saves and reopens (${Math.round(bytes/1000000)} MB)`);
})().catch(error=>{console.error(error);process.exit(1);});
