const test=require('node:test'),assert=require('node:assert/strict'),C=require('../src/core.js');
const hex=(d,x,y)=>C.color(d,C.cell(d,x,y).c).hex;
function source(){
 const d=C.createDoc(8,8,'Source');d.palette[0].hex='#ffffff';d.palette[1].hex='#dc3355';d.palette[2].hex='#1188ee';
 C.paint(d,1,2,1,'k','both');C.paint(d,2,2,2,'p','both');
 C.addLine(d,{x1:1.5,y1:1.5,x2:2.5,y2:2.5,color:'#dc3355',width:3});return d;
}
test('cross-chart paste preserves colors, background cells and lines without changing destination yarns',()=>{
 const a=source(),original=C.clone(a),clip=C.copyRegion(a,{x:1,y:1,w:2,h:2}),b=C.createDoc(8,8,'Destination');
 b.palette[4].hex='#1188EE';const palette=C.clone(b.palette);C.pasteRegion(b,clip,4,3);
 assert.equal(hex(b,4,4),'#dc3355');assert.equal(C.cell(b,5,4).c,4);assert.equal(C.cell(b,5,4).s,'p');
 assert.equal(hex(b,4,3),'#ffffff');assert.equal(hex(b,0,0),palette[0].hex);
 assert.deepEqual(b.palette.slice(0,palette.length),palette);assert.equal(b.palette.length,palette.length+2);
 assert.equal(new Set(b.palette.map(p=>p.code)).size,b.palette.length);
 assert.deepEqual(b.lines.map(({id,...l})=>l),[{x1:4.5,y1:3.5,x2:5.5,y2:4.5,color:'#dc3355',width:3}]);
 C.pasteRegion(b,clip,0,5);assert.equal(b.palette.length,palette.length+2);assert.deepEqual(a,original);C.validate(b);
});
test('custom symbol collisions keep both definitions and reuse the imported definition on later pastes',()=>{
 const a=source(),b=C.createDoc(8,8);a.symbols.push({...C.def(a,'p'),id:'custom',name:'Star',glyph:'★'});
 b.symbols.push({...C.def(b,'p'),id:'custom',name:'Diamond',glyph:'◆'});C.paint(a,1,2,1,'custom','both');
 const clip=C.copyRegion(a,{x:1,y:2,w:1,h:1}),count=b.symbols.length;C.pasteRegion(b,clip,3,4);
 const id=C.cell(b,3,4).s;assert.notEqual(id,'custom');assert.equal(C.def(b,id).glyph,'★');assert.equal(C.def(b,'custom').glyph,'◆');
 C.pasteRegion(b,clip,4,4);assert.equal(C.cell(b,4,4).s,id);assert.equal(b.symbols.length,count+1);assert.equal(C.def(C.validate(b),id).glyph,'★');
});
test('conflicting purl cables retain their renderer and reversible mirror partner across saves',()=>{
 const a=source(),b=C.createDoc(8,8);C.def(a,'pc21f').name='My cable';C.def(a,'pc21b').name='My reverse cable';
 C.paint(a,1,2,1,'pc21f','both');const clip=C.copyRegion(a,{x:1,y:2,w:3,h:1});
 const count=b.symbols.length;C.pasteRegion(b,clip,3,4);const id=C.cell(b,3,4).s;
 assert.notEqual(id,'pc21f');assert.deepEqual(C.purlCable(C.def(b,id)),{knit:2,purl:1,left:true});
 assert.equal(C.def(b,'pc21f').name,C.def(C.createDoc(),'pc21f').name);
 C.pasteRegion(b,clip,3,5);assert.equal(b.symbols.length,count+2);
 const reopened=C.validate(b),before=C.clone(reopened.layers[0].cells);C.flip(reopened,{x:3,y:4,w:3,h:1},'x');
 assert.equal(C.purlCable(C.def(reopened,C.cell(reopened,3,4).s)).left,false);
 C.flip(reopened,{x:3,y:4,w:3,h:1},'x');assert.deepEqual(reopened.layers[0].cells,before);
 const c=C.createDoc(8,8);C.pasteRegion(c,C.copyRegion(reopened,{x:3,y:4,w:3,h:1}),0,0);C.validate(c);assert.equal(C.def(c,C.cell(c,0,0).s).name,'My cable');
});
test('clipped cable groups are skipped and locked or hidden layers import nothing',()=>{
 const a=source(),b=C.createDoc(8,8);C.paint(a,1,2,1,'pc21f','both');const clip=C.copyRegion(a,{x:1,y:2,w:3,h:1}),before=C.clone(b);
 C.pasteRegion(b,clip,7,4);assert.deepEqual(b,before);
 for(const field of ['locked','visible']){b.layers[0][field]=field==='locked';const unchanged=C.clone(b);C.pasteRegion(b,clip,1,1);assert.deepEqual(b,unchanged);b.layers[0][field]=field==='visible';}
});
test('palette and stitch limits fail atomically with a useful message',()=>{
 const a=source(),clip=C.copyRegion(a,{x:1,y:2,w:1,h:1}),b=C.createDoc(8,8);
 while(b.palette.length<250){const id=b.palette.length;b.palette.push({id,name:'Yarn '+id,code:'Y'+id,hex:'#000000',yarn:''});}
 const before=C.clone(b);assert.throws(()=>C.pasteRegion(b,clip,2,2),/250 yarn colors/);assert.deepEqual(b,before);
 const c=C.createDoc(8,8);a.symbols.push({...C.def(a,'p'),id:'extra',glyph:'★'});C.paint(a,1,2,1,'extra','both');
 while(c.symbols.length<200)c.symbols.push({...C.def(c,'p'),id:'s'+c.symbols.length});
 const old=C.clone(c);assert.throws(()=>C.pasteRegion(c,C.copyRegion(a,{x:1,y:2,w:1,h:1}),2,2),/200 stitch definitions/);assert.deepEqual(c,old);
});
test('same-chart paste preserves existing IDs and does not import yarn snapshots',()=>{
 const a=source(),clip=C.copyRegion(a,{x:1,y:2,w:2,h:1}),count=a.palette.length;a.palette[1].hex='#ff0000';
 C.pasteRegion(a,clip,4,4);assert.equal(C.cell(a,4,4).c,1);assert.equal(hex(a,4,4),'#ff0000');assert.equal(a.palette.length,count);
});
