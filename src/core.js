/* Purl 1.0 — data model and knitting-chart operations. No dependencies. */
const PurlCore = (() => {
  'use strict';
  const VERSION = 1;
  const MAX_SIZE = 1000;
  const clone = value => JSON.parse(JSON.stringify(value));
  const key = (x,y) => `${x},${y}`;
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const uid = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `purl-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const blank = () => ({c:0,s:'k'});
  const symbol = (id,name,glyph,rs,ws,used=1,made=1,width=1,group='Basics') => ({id,name,glyph,rs,ws,used,made,width,group});
  const SYMBOLS = [
    symbol('k','Knit','','k','p'),symbol('p','Purl','•','p','k'),symbol('yo','Yarn over','○','yo','yo',0,1,1,'Lace'),
    symbol('k2tog','Knit 2 together','/','k2tog','p2tog',2,1,1,'Lace'),symbol('ssk','Slip, slip, knit','\\','ssk','ssp',2,1,1,'Lace'),
    symbol('k3tog','Knit 3 together','⫽','k3tog','p3tog',3,1,1,'Lace'),symbol('sssk','Slip, slip, slip, knit','⫻','sssk','sssp',3,1,1,'Lace'),
    symbol('cdd','Centered double decrease','⋀','cdd','centered double decrease purlwise',3,1,1,'Lace'),
    symbol('m1l','Make 1 left','↖','m1L','m1L purlwise',0,1,1,'Lace'),symbol('m1r','Make 1 right','↗','m1R','m1R purlwise',0,1,1,'Lace'),
    symbol('kfb','Knit front and back','Y','kfb','pfb',1,2,1,'Lace'),symbol('ktbl','Knit through back loop','⌁','ktbl','ptbl'),
    symbol('ptbl','Purl through back loop','⊙','ptbl','ktbl'),symbol('sl','Slip 1 purlwise, yarn in back','V','sl1 wyib','sl1 wyif'),
    symbol('slf','Slip 1 purlwise, yarn in front','▽','sl1 wyif','sl1 wyib'),symbol('ns','No stitch','×','','',0,0),
    symbol('bobble','Bobble (1 stitch in / out)','●','bobble','bobble',1,1,1,'Texture'),symbol('kb','Knit into stitch below','↓','k1 below','p1 below',1,1,1,'Texture'),
    symbol('brk','Brioche knit','⋎','brk','brp',1,1,1,'Brioche'),symbol('brp','Brioche purl','⋏','brp','brk',1,1,1,'Brioche'),
    symbol('slyo','Slip 1, yarn over','Ṽ','sl1yo','sl1yo',1,1,1,'Brioche'),
    symbol('c2f','1/1 left cable (front)','╱','C2F','C2F: work WS per pattern',2,2,2,'Cables'),symbol('c2b','1/1 right cable (back)','╲','C2B','C2B: work WS per pattern',2,2,2,'Cables'),
    symbol('c4f','2/2 left cable (front)','╱','C4F','C4F: work WS per pattern',4,4,4,'Cables'),symbol('c4b','2/2 right cable (back)','╲','C4B','C4B: work WS per pattern',4,4,4,'Cables'),
    symbol('c6f','3/3 left cable (front)','╱','C6F','C6F: work WS per pattern',6,6,6,'Cables'),symbol('c6b','3/3 right cable (back)','╲','C6B','C6B: work WS per pattern',6,6,6,'Cables'),
    symbol('tuck','Tuck stitch','∪','tuck','tuck',1,1,1,'Machine'),symbol('hold','Hold / miss stitch','—','hold','hold',1,1,1,'Machine')
  ];
  const MIRRORS = {k2tog:'ssk',ssk:'k2tog',k3tog:'sssk',sssk:'k3tog',m1l:'m1r',m1r:'m1l',c2f:'c2b',c2b:'c2f',c4f:'c4b',c4b:'c4f',c6f:'c6b',c6b:'c6f'};
  // Knit-over-purl cables: the first count is knit stitches, the second is purl stitches.
  const PURL_CABLES=[];
  for(const [knit,purl] of [[1,1],[2,1],[2,2],[3,1],[3,2],[3,3]])for(const side of ['f','b']){
    const id=`pc${knit}${purl}${side}`,left=side==='f',width=knit+purl;
    PURL_CABLES.push(symbol(id,`${knit}/${purl} ${left?'left':'right'} purl cable`,left?'╲•':'╱•',left?`Hold ${knit} front; p${purl}; k${knit} held`:`Hold ${purl} back; k${knit}; p${purl} held`,'RS symbol; work WS as your pattern specifies',width,width,width,'Purl cables'));
    MIRRORS[id]=`pc${knit}${purl}${left?'b':'f'}`;
  }
  SYMBOLS.splice(SYMBOLS.length-2,0,...PURL_CABLES);
  const renderId=s=>s.renderAs||s.id;
  const mirrorId=s=>s.mirror||MIRRORS[renderId(s)];
  function purlCable(s){const m=/^pc([1-3])([1-3])([fb])$/.exec(renderId(s));return m&&s.width===Number(m[1])+Number(m[2])?{knit:Number(m[1]),purl:Number(m[2]),left:m[3]==='f'}:null;}
  function addPurlCables(doc){
    // Add complete mirror pairs to older charts; never replace customized definitions.
    for(let i=0;i<PURL_CABLES.length;i+=2){const missing=PURL_CABLES.slice(i,i+2).filter(s=>!doc.symbols.some(v=>v.id===s.id));if(doc.symbols.length+missing.length<=200)doc.symbols.push(...clone(missing));}
    return doc;
  }
  const DEFAULT_PALETTE = [{id:0,name:'cream',code:'A',hex:'#ececeb',yarn:''},{id:1,name:'darkbrown',code:'B',hex:'#453e38',yarn:''},{id:2,name:'red',code:'C',hex:'#b03811',yarn:''},{id:3,name:'lightblue',code:'D',hex:'#cbd2dd',yarn:''},{id:4,name:'pink',code:'E',hex:'#ddc2be',yarn:''},{id:5,name:'navy',code:'F',hex:'#2a343b',yarn:''}];
  function createDoc(w=32,h=32,name='Untitled chart') {
    return {format:'purl-chart',version:VERSION,id:uid(),name,w,h,updated:new Date().toISOString(),
      palette:clone(DEFAULT_PALETTE),
      symbols:clone(SYMBOLS),layers:[{id:uid(),name:'Main chart',visible:true,locked:false,cells:{}}],activeLayer:0,repeats:[],lines:[],notes:'',
      settings:{mode:'round',firstSide:'RS',rowStart:1,colStart:1,gaugeSts:22,gaugeRows:30,gaugeView:false,boldEvery:0,gridStyle:'gutter-v1',gridColor:'#c4c4c4',gridGap:1.4,showSymbols:true,colorLabels:false,showRepeats:false},
      tracker:{enabled:false,row:0}};
  }
  const def = (doc,s) => doc.symbols.find(a=>a.id===s) || doc.symbols[0];
  const color = (doc,id) => doc.palette.find(c=>c.id===id) || doc.palette[0];
  const inside = (doc,x,y) => x>=0 && y>=0 && x<doc.w && y<doc.h;
  function colorUsage(doc,id){let stored=0;for(const layer of doc.layers)for(const v of Object.values(layer.cells))if(v.c===id)stored++;return {used:id===0||stored>0,stored,background:id===0};}
  function removeColor(doc,id,target=null){
    if(doc.palette.length<=1)throw Error('Keep at least one yarn color.');
    if(!doc.palette.some(p=>p.id===id))throw Error('This yarn is no longer in the palette.');
    const usage=colorUsage(doc,id);
    if(usage.used&&(target===id||!doc.palette.some(p=>p.id===target)))throw Error('Choose a yarn to merge these stitches into.');
    const mapping=new Map();
    if(id===0){const replacement=clone(color(doc,target));mapping.set(target,0);for(const layer of doc.layers)for(const v of Object.values(layer.cells))if(v.c===target)v.c=0;doc.palette=doc.palette.filter(p=>p.id!==target).map(p=>p.id===0?{...replacement,id:0}:p);}
    else{mapping.set(id,target??0);for(const layer of doc.layers)for(const v of Object.values(layer.cells))if(v.c===id)v.c=target??0;doc.palette=doc.palette.filter(p=>p.id!==id);}
    return mapping;
  }
  // Lines use chart coordinates at cell edges; half coordinates are cell centers.
  function clipLine(line,r){if(Math.hypot(line.x2-line.x1,line.y2-line.y1)<1e-9)return null;let t0=0,t1=1;const dx=line.x2-line.x1,dy=line.y2-line.y1,p=[-dx,dx,-dy,dy],q=[line.x1-r.x,r.x+r.w-line.x1,line.y1-r.y,r.y+r.h-line.y1];for(let i=0;i<4;i++){if(Math.abs(p[i])<1e-12){if(q[i]<0)return null;continue;}const t=q[i]/p[i];if(p[i]<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1)return null;}if(t1-t0<1e-9)return null;return {...line,x1:line.x1+dx*t0,y1:line.y1+dy*t0,x2:line.x1+dx*t1,y2:line.y1+dy*t1,t0,t1};}
  function lineOnly(l){const {t0,t1,...out}=l;return out;}
  function trimLines(doc,r){doc.lines=(doc.lines||[]).map(l=>clipLine(l,r)).filter(Boolean).map(lineOnly);}
  function clearLines(doc,r){doc.lines=(doc.lines||[]).flatMap(l=>{const c=clipLine(l,r);if(!c)return[l];const out=[];if(c.t0>1e-9)out.push({...l,x2:c.x1,y2:c.y1});if(c.t1<1-1e-9)out.push({...l,id:uid(),x1:c.x2,y1:c.y2});return out;});}
  function addLine(doc,l){if((doc.lines||[]).length>=20000)throw Error('This chart already has 20,000 lines.');const clipped=clipLine(l,whole(doc));if(!clipped)return;const n={...lineOnly(clipped),id:uid()};if(!/^#[0-9a-f]{6}$/i.test(n.color))throw Error('Choose a valid line color.');n.width=clamp(Number(n.width)||3,.5,8);if((doc.lines||[]).some(p=>p.color===n.color&&p.width===n.width&&((p.x1===n.x1&&p.y1===n.y1&&p.x2===n.x2&&p.y2===n.y2)||(p.x1===n.x2&&p.y1===n.y2&&p.x2===n.x1&&p.y2===n.y1))))return;(doc.lines||=[]).push(n);}
  function eraseLine(doc,x,y,tolerance=.18){const lines=doc.lines||[];for(let i=lines.length-1;i>=0;i--){const l=lines[i],dx=l.x2-l.x1,dy=l.y2-l.y1,t=clamp(((x-l.x1)*dx+(y-l.y1)*dy)/(dx*dx+dy*dy),0,1);if(Math.hypot(x-l.x1-t*dx,y-l.y1-t*dy)<=tolerance){lines.splice(i,1);return true;}}return false;}
  function cell(doc,x,y) {
    if(!inside(doc,x,y)) return blank();
    const k=key(x,y);
    for(let i=doc.layers.length-1;i>=0;i--) if(doc.layers[i].visible && doc.layers[i].cells[k]) return doc.layers[i].cells[k];
    return blank();
  }
  function clearGroup(doc,layer,x,y) {
    const old=layer.cells[key(x,y)];
    if(!old) return;
    const d=def(doc,old.s),anchor=x-(old.o||0);
    for(let i=0;i<d.width;i++) {
      const k=key(anchor+i,y),part=layer.cells[k];
      if(part && part.s===old.s && (part.o||0)===i) delete layer.cells[k];
    }
  }
  function paint(doc,x,y,c,s,mode='color',erase=false) {
    if(!inside(doc,x,y)) return;
    const layer=doc.layers[doc.activeLayer];
    if(layer.locked || !layer.visible) return;
    const k=key(x,y);
    if(erase) {clearGroup(doc,layer,x,y);delete layer.cells[k];return;}
    if(mode==='color') {layer.cells[k]={...cell(doc,x,y),c};return;}
    const d=def(doc,s);
    if(x+d.width>doc.w) return;
    const oldColors=Array.from({length:d.width},(_,i)=>cell(doc,x+i,y).c);
    for(let i=0;i<d.width;i++) clearGroup(doc,layer,x+i,y);
    for(let i=0;i<d.width;i++) layer.cells[key(x+i,y)]={c:mode==='both'?c:oldColors[i],s,...(d.width>1?{o:i}:{})};
  }
  function line(x0,y0,x1,y1) {
    const pts=[];let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,e=dx+dy;
    while(true){pts.push([x0,y0]);if(x0===x1&&y0===y1)break;let e2=2*e;if(e2>=dy){e+=dy;x0+=sx;}if(e2<=dx){e+=dx;y0+=sy;}}
    return pts;
  }
  const rect = (a,b) => ({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(b.x-a.x)+1,h:Math.abs(b.y-a.y)+1});
  const whole = doc => ({x:0,y:0,w:doc.w,h:doc.h});
  function flood(doc,x,y,c,s,mode,limit=null) {
    const base=cell(doc,x,y),target=mode==='color'?base.c:mode==='symbol'?base.s:`${base.c}|${base.s}`;
    const matches=(a)=> (mode==='color'?a.c:mode==='symbol'?a.s:`${a.c}|${a.s}`)===target;
    if(matches({c,s}))return;
    const seen=new Uint8Array(doc.w*doc.h),stack=[[x,y]],points=[];
    while(stack.length){const [a,b]=stack.pop();if(!inside(doc,a,b)||(limit&&(a<limit.x||b<limit.y||a>=limit.x+limit.w||b>=limit.y+limit.h)))continue;const i=b*doc.w+a;if(seen[i])continue;seen[i]=1;if(!matches(cell(doc,a,b)))continue;points.push([a,b]);stack.push([a+1,b],[a-1,b],[a,b+1],[a,b-1]);}
    for(const [a,b] of points)paint(doc,a,b,c,s,mode);
  }
  function region(doc,r,visible=true) {
    const cells={};
    for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
      const v=visible?cell(doc,r.x+x,r.y+y):doc.layers[doc.activeLayer].cells[key(r.x+x,r.y+y)];
      if(v){const n=clone(v),d=def(doc,v.s),anchor=x-(v.o||0);if(anchor<0||anchor+d.width>r.w){n.s='k';delete n.o;}cells[key(x,y)]=n;}
    }
    const lines=(doc.lines||[]).map(l=>clipLine(l,r)).filter(Boolean).map(l=>({...lineOnly(l),x1:l.x1-r.x,y1:l.y1-r.y,x2:l.x2-r.x,y2:l.y2-r.y}));
    return {w:r.w,h:r.h,cells,lines};
  }
  function stamp(doc,clip,x,y) {
    const layer=doc.layers[doc.activeLayer];
    if(layer.locked||!layer.visible)return;
    for(const k of Object.keys(clip.cells)){const [a,b]=k.split(',').map(Number),v=clip.cells[k],d=def(doc,v.s);if(!inside(doc,x+a,y+b))continue;if(d.width>1 && (x+a-(v.o||0)<0 || x+a-(v.o||0)+d.width>doc.w))continue;clearGroup(doc,layer,x+a,y+b);}
    for(const k of Object.keys(clip.cells)){const [a,b]=k.split(',').map(Number),v=clip.cells[k],d=def(doc,v.s);if(!inside(doc,x+a,y+b))continue;if(d.width>1 && (x+a-(v.o||0)<0 || x+a-(v.o||0)+d.width>doc.w))continue;layer.cells[key(x+a,y+b)]=clone(v);}
    for(const l of clip.lines||[])addLine(doc,{...l,x1:l.x1+x,y1:l.y1+y,x2:l.x2+x,y2:l.y2+y});
  }
  function copyRegion(doc,r){
    const clip=region(doc,r),colors=new Set(),symbols=new Set();
    for(const v of Object.values(clip.cells)){colors.add(v.c);symbols.add(v.s);}
    for(const id of symbols){const pair=doc.symbols.find(s=>s.id===mirrorId(def(doc,id)));if(pair&&mirrorId(pair)===id)symbols.add(pair.id);}
    return {...clip,sourceId:doc.id,palette:clone(doc.palette.filter(p=>colors.has(p.id))),symbols:clone(doc.symbols.filter(s=>symbols.has(s.id)))};
  }
  function pasteRegion(doc,clip,x,y){
    const layer=doc.layers[doc.activeLayer];if(layer.locked||!layer.visible)return;
    if(!clip.palette||!clip.symbols||clip.sourceId===doc.id){stamp(doc,clip,x,y);return;}
    const sourceSymbols=new Map(clip.symbols.map(s=>[s.id,s])),sourceColors=new Map(clip.palette.map(p=>[p.id,p]));
    const entries=Object.entries(clip.cells).filter(([k,v])=>{const [a,b]=k.split(',').map(Number),s=sourceSymbols.get(v.s);return s&&inside(doc,x+a,y+b)&&(s.width===1||(x+a-(v.o||0)>=0&&x+a-(v.o||0)+s.width<=doc.w));});
    const colors=new Set(entries.map(([,v])=>v.c)),used=new Set(entries.map(([,v])=>v.s)),palette=clone(doc.palette),symbols=clone(doc.symbols),colorMap=new Map(),symbolMap=new Map();
    for(const id of colors){
      const source=sourceColors.get(id);if(!source)throw Error('The copied yarn definition is missing. Copy the selection again.');
      let target=palette.find(p=>p.hex.toLowerCase()===source.hex.toLowerCase()&&p.name===source.name&&p.yarn===source.yarn)||palette.find(p=>p.hex.toLowerCase()===source.hex.toLowerCase());
      if(!target){let next=1;while(palette.some(p=>p.id===next))next++;let code=source.code,n=1;while(!code||palette.some(p=>p.code===code))code='Y'+n++;target={...source,id:next,code};palette.push(target);}
      colorMap.set(id,target.id);
    }
    const same=(a,b)=>renderId(a)===renderId(b)&&['name','glyph','rs','ws','used','made','width','group'].every(k=>a[k]===b[k]);
    const add=s=>{const id=symbols.some(v=>v.id===s.id)?'pasted-'+uid():s.id,next={...clone(s),id,renderAs:renderId(s)};delete next.mirror;symbols.push(next);return next;};
    for(const id of used){
      if(symbolMap.has(id))continue;
      const source=sourceSymbols.get(id);
      if(id==='k'||id==='ns'){symbolMap.set(id,id);continue;}
      const pair=sourceSymbols.get(mirrorId(source)),paired=pair&&mirrorId(pair)===id&&pair.width===source.width;
      if(paired){
        let target,other;
        for(const candidate of symbols.filter(s=>same(s,source))){const partner=symbols.find(s=>s.id===mirrorId(candidate));if(partner&&same(partner,pair)&&mirrorId(partner)===candidate.id){target=candidate;other=partner;break;}}
        if(!target){target=add(source);other=add(pair);target.mirror=other.id;other.mirror=target.id;}
        symbolMap.set(id,target.id);symbolMap.set(pair.id,other.id);
      }else{const target=symbols.find(s=>same(s,source))||add(source);symbolMap.set(id,target.id);}
    }
    if(palette.length>250)throw Error('Pasting would exceed 250 yarn colors. Merge some destination colors first.');
    if(symbols.length>200)throw Error('Pasting would exceed 200 stitch definitions. Use a chart with room for these symbols.');
    // Check all lines before committing palettes or cells, so a failed paste changes nothing.
    const lineDoc={...doc,lines:clone(doc.lines||[])};
    for(const l of clip.lines||[])addLine(lineDoc,{...l,x1:l.x1+x,y1:l.y1+y,x2:l.x2+x,y2:l.y2+y});
    const cells=Object.fromEntries(entries.map(([k,v])=>[k,{...v,c:colorMap.get(v.c),s:symbolMap.get(v.s)}]));
    doc.palette=palette;doc.symbols=symbols;stamp(doc,{...clip,cells,lines:[]},x,y);doc.lines=lineDoc.lines;
  }
  function clearRegion(doc,r) {
    const layer=doc.layers[doc.activeLayer];if(layer.locked)return;
    for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){clearGroup(doc,layer,x,y);delete layer.cells[key(x,y)];}
    clearLines(doc,r);
  }
  function flip(doc,r,axis) {
    const clip=region(doc,r,false),out={w:clip.w,h:clip.h,cells:{}};
    for(const [k,v] of Object.entries(clip.cells)){const [x,y]=k.split(',').map(Number),n=clone(v);if(axis==='x'){const mirrored=mirrorId(def(doc,n.s));if(mirrored&&doc.symbols.some(s=>s.id===mirrored&&s.width===def(doc,n.s).width))n.s=mirrored;if(def(doc,n.s).width>1)n.o=def(doc,n.s).width-1-(n.o||0);}out.cells[key(axis==='x'?clip.w-1-x:x,axis==='y'?clip.h-1-y:y)]=n;}
    out.lines=(clip.lines||[]).map(l=>({...l,x1:axis==='x'?clip.w-l.x1:l.x1,x2:axis==='x'?clip.w-l.x2:l.x2,y1:axis==='y'?clip.h-l.y1:l.y1,y2:axis==='y'?clip.h-l.y2:l.y2}));
    clearRegion(doc,r);stamp(doc,out,r.x,r.y);
  }
  function invertColors(doc,r,brushColor=1) {
    const layer=doc.layers[doc.activeLayer];if(layer.locked||!layer.visible)return;
    const used=new Set();
    for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){const v=cell(doc,x,y);if(v.s!=='ns')used.add(v.c);}
    if(!used.size)return;
    if(used.size===1){const only=[...used][0];used.add(only===0?(brushColor!==0?brushColor:doc.palette.find(p=>p.id!==0)?.id??0):0);}
    const luminance=id=>{const h=color(doc,id).hex;return parseInt(h.slice(1,3),16)*.2126+parseInt(h.slice(3,5),16)*.7152+parseInt(h.slice(5,7),16)*.0722;};
    const ids=[...used].sort((a,b)=>luminance(a)-luminance(b)||a-b),mapping=new Map(ids.map((id,i)=>[id,ids[ids.length-1-i]]));
    const changes=[];for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){const v=cell(doc,x,y);if(v.s!=='ns')changes.push([key(x,y),{...v,c:mapping.get(v.c)}]);}
    for(const [k,v] of changes)layer.cells[k]=v;
  }
  function rotate(doc,r) {
    const clip=region(doc,r,false);
    if(Object.values(clip.cells).some(v=>def(doc,v.s).width>1))throw Error('Rotating multi-stitch cables is not supported. Select a colorwork area instead.');
    const full=r.x===0&&r.y===0&&r.w===doc.w&&r.h===doc.h;
    if(full){
      for(const layer of doc.layers){const next={};for(const [k,v] of Object.entries(layer.cells)){const [x,y]=k.split(',').map(Number);if(def(doc,v.s).width>1)throw Error('Remove multi-stitch cables before rotating the chart.');next[key(y,doc.w-1-x)]=v;}layer.cells=next;}
      const oldW=doc.w;doc.w=doc.h;doc.h=oldW;doc.lines=(doc.lines||[]).map(l=>({...l,x1:l.y1,y1:oldW-l.x1,x2:l.y2,y2:oldW-l.x2}));
      doc.repeats=doc.repeats.map(q=>({...q,x:q.y,y:oldW-q.x-q.w,w:q.h,h:q.w}));doc.tracker.row=clamp(doc.tracker.row,0,doc.h-1);return;
    }
    if(r.x+clip.h>doc.w||r.y+clip.w>doc.h)throw Error('The rotated selection would fall outside the chart. Enlarge the chart first.');
    const out={w:clip.h,h:clip.w,cells:{}};for(const [k,v] of Object.entries(clip.cells)){const [x,y]=k.split(',').map(Number);out.cells[key(y,clip.w-1-x)]=v;}
    out.lines=(clip.lines||[]).map(l=>({...l,x1:l.y1,y1:clip.w-l.x1,x2:l.y2,y2:clip.w-l.x2}));
    clearRegion(doc,r);stamp(doc,out,r.x,r.y);
  }
  function resize(doc,w,h,anchor='bottom-left') {
    if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>MAX_SIZE||h>MAX_SIZE)throw Error('Use 1–1,000 stitches and rows.');
    const dx=anchor.includes('right')?w-doc.w:anchor==='center'?Math.floor((w-doc.w)/2):0;
    const dy=anchor.includes('top')?h-doc.h:anchor==='center'?Math.floor((h-doc.h)/2):0;
    for(const layer of doc.layers){const out={};for(const [k,v] of Object.entries(layer.cells)){const [x,y]=k.split(',').map(Number),a=x+dx,b=y+dy,start=a-(v.o||0),span=def(doc,v.s).width;if(a>=0&&b>=0&&a<w&&b<h&&start>=0&&start+span<=w)out[key(a,b)]=v;}layer.cells=out;}
    doc.repeats=doc.repeats.map(r=>({...r,x:r.x+dx,y:r.y+dy})).filter(r=>r.x>=0&&r.y>=0&&r.x+r.w<=w&&r.y+r.h<=h);
    doc.lines=(doc.lines||[]).map(l=>({...l,x1:l.x1+dx,x2:l.x2+dx,y1:l.y1+dy,y2:l.y2+dy}));doc.w=w;doc.h=h;trimLines(doc,whole(doc));doc.tracker.row=clamp(doc.tracker.row+dy,0,h-1);
  }
  function crop(doc,r) {
    for(const layer of doc.layers){const out={};for(const [k,v] of Object.entries(layer.cells)){const [x,y]=k.split(',').map(Number),a=x-r.x,b=y-r.y,d=def(doc,v.s);if(a>=0&&b>=0&&a<r.w&&b<r.h&&a-(v.o||0)>=0&&a-(v.o||0)+d.width<=r.w)out[key(a,b)]=v;}layer.cells=out;}
    doc.repeats=doc.repeats.map(q=>({...q,x:q.x-r.x,y:q.y-r.y})).filter(q=>q.x>=0&&q.y>=0&&q.x+q.w<=r.w&&q.y+q.h<=r.h);
    trimLines(doc,r);doc.lines=doc.lines.map(l=>({...l,x1:l.x1-r.x,x2:l.x2-r.x,y1:l.y1-r.y,y2:l.y2-r.y}));doc.w=r.w;doc.h=r.h;doc.tracker.row=clamp(doc.tracker.row-r.y,0,r.h-1);
  }
  function splice(doc,axis,index,count,remove=false) {
    const size=axis==='x'?doc.w:doc.h,newSize=size+(remove?-count:count);
    if(!Number.isInteger(index)||index<0||index>(remove?size-count:size)||newSize<1||newSize>MAX_SIZE)throw Error('The row or column range is outside the chart, or would exceed 1,000.');
    for(const layer of doc.layers){const out={};for(const [k,v] of Object.entries(layer.cells)){let [x,y]=k.split(',').map(Number);let t=axis==='x'?x:y;const d=def(doc,v.s),start=x-(v.o||0);
        if(axis==='x'&&d.width>1&&((!remove&&start<index&&start+d.width>index)||(remove&&start<index+count&&start+d.width>index)))continue;
        if(remove&&t>=index&&t<index+count)continue;if(t>=index)t+=remove?-count:count;if(axis==='x')x=t;else y=t;out[key(x,y)]=v;}layer.cells=out;}
    doc.repeats=doc.repeats.flatMap(r=>{const start=axis==='x'?r.x:r.y,len=axis==='x'?r.w:r.h;if(start<index+(remove?count:0)&&start+len>index)return [];const n={...r};if(start>=index)n[axis]+=remove?-count:count;return[n];});
    // Insertion adds new cells without stretching or moving either annotation endpoint.
    // Deletion still clips the removed strip and closes the remaining chart coordinates.
    if(remove){
      clearLines(doc,axis==='x'?{x:index,y:0,w:count,h:doc.h}:{x:0,y:index,w:doc.w,h:count});
      const shift=n=>n>=index+count?n-count:n>index?index:n;
      doc.lines=(doc.lines||[]).map(l=>({...l,...(axis==='x'?{x1:shift(l.x1),x2:shift(l.x2)}:{y1:shift(l.y1),y2:shift(l.y2)})}));
    }
    if(axis==='x')doc.w=newSize;else{doc.h=newSize;doc.tracker.row=clamp(doc.tracker.row,0,newSize-1);}trimLines(doc,whole(doc));
  }
  function rowSide(doc,y) {return doc.settings.mode==='round'?'RS':(y%2===0?doc.settings.firstSide:doc.settings.firstSide==='RS'?'WS':'RS');}
  function rowEntries(doc,y,expanded=true) {
    const out=[],side=rowSide(doc,y),reverse=side==='RS',xs=Array.from({length:doc.w},(_,i)=>reverse?doc.w-1-i:i);
    const repeats=expanded?doc.repeats.filter(r=>y>=r.y&&y<r.y+r.h).sort((a,b)=>reverse?b.x-a.x:a.x-b.x):[];
    let i=0;
    while(i<xs.length){const x=xs[i],r=repeats.find(r=>x===(reverse?r.x+r.w-1:r.x));
      if(r){const part=[];for(let j=0;j<r.w;j++){const xx=xs[i+j],v=cell(doc,xx,y);if(!(v.o>0)&&v.s!=='ns')part.push({x:xx,...v});}for(let n=0;n<r.count;n++)out.push(...part.map(v=>({...v})));i+=r.w;}
      else{const v=cell(doc,x,y);if(!(v.o>0)&&v.s!=='ns')out.push({x,...v});i++;}
    }return out;
  }
  function stats(doc,expand=true) {
    const rows=[];let previous=null;
    for(let y=0;y<doc.h;y++){
      const entries=rowEntries(doc,y,expand);let used=0,made=0;const yarns=new Set();const seq=[];
      for(const v of entries){const d=def(doc,v.s);used+=d.used;made+=d.made;yarns.add(v.c);for(let i=0;i<d.width;i++)seq.push(v.c);}
      let longest=0;
      for(const c of yarns){let run=0,max=0;for(const value of seq){if(value===c)run=0;else max=Math.max(max,++run);}if(doc.settings.mode==='round'&&seq.length){let start=0,end=0;while(start<seq.length&&seq[start]!==c)start++;while(end<seq.length&&seq[seq.length-1-end]!==c)end++;max=Math.max(max,start+end);}longest=Math.max(longest,max);}
      rows.push({y,number:y+doc.settings.rowStart,side:rowSide(doc,y),used,made,delta:previous===null?0:used-previous,colors:yarns.size,float:longest});previous=made;
    }return rows;
  }
  function instructions(doc,includeColors=true,expanded=true) {
    const lines=[doc.name,`${doc.w} chart columns × ${doc.h} rows · ${doc.settings.mode==='round'?'worked in the round':'worked flat; first row '+doc.settings.firstSide}`,expanded?'Horizontal repeat counts are expanded below.':'Each chart cell is worked once; repeat counts are not expanded.',''];
    for(let y=0;y<doc.h;y++){
      const side=rowSide(doc,y),entries=rowEntries(doc,y,expanded),runs=[];
      for(const v of entries){const d=def(doc,v.s),instruction=side==='RS'?d.rs:d.ws;if(!instruction)continue;const label=instruction+(includeColors?` [${color(doc,v.c).code}]`:'');const last=runs[runs.length-1];if(last&&last.label===label)last.n++;else runs.push({label,n:1});}
      const made=entries.reduce((n,v)=>n+def(doc,v.s).made,0);
      lines.push(`${doc.settings.mode==='round'?'Round':'Row'} ${y+doc.settings.rowStart}${doc.settings.mode==='flat'?` (${side})`:''}: ${runs.map(r=>r.n===1?r.label:`${r.label} × ${r.n}`).join(', ')||'No stitches'} (${made} sts).`);
    }
    if(includeColors){lines.push('','YARN KEY');for(const p of doc.palette)lines.push(`${p.code} — ${p.name}${p.yarn?' · '+p.yarn:''}`);}
    if(doc.repeats.length){lines.push('','REPEATS');for(const r of doc.repeats)lines.push(`${r.name}: ${r.w} columns × ${r.h} rows; work horizontally ${r.count} time(s).`);}
    lines.push('','CHART KEY — RS / WS');const used=new Set();for(let y=0;y<doc.h;y++)for(const v of rowEntries(doc,y,false))used.add(v.s);
    for(const id of used){const s=def(doc,id);lines.push(`${s.name}: ${s.rs} / ${s.ws}`);}
    lines.push('','Check abbreviations, shaping, and special-stitch definitions against your intended pattern. Cable, brioche and custom-stitch instructions may need pattern-specific detail.');
    if(doc.notes)lines.push('','NOTES',doc.notes);return lines.join('\n');
  }
  function colorCounts(doc) {const counts={};for(let y=0;y<doc.h;y++)for(let x=0;x<doc.w;x++){const v=cell(doc,x,y);if(v.s!=='ns')counts[v.c]=(counts[v.c]||0)+1;}return counts;}
  function sample(kind='nordic') {
    const d=createDoc(32,32,kind==='argyle'?'A little argyle':'Nordic afternoon');d.notes='An original sample motif. Make it yours: swap the yarn colors, draw a detail, or select a motif and repeat it.\n\nGauge: 22 stitches and 30 rows per 10 cm. Swatch with your own yarn to confirm.';
    const cells=d.layers[0].cells;
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
      let c=0;
      if(kind==='argyle'){const xx=x%16,yy=y%16,dx=Math.abs(xx-7.5),dy=Math.abs(yy-7.5);if(dx+dy<7)c=1;if(Math.abs(dx-dy)<.6)c=2;}
      else{const yy=y%16,xx=x%16,dx=Math.abs(xx-7.5),dy=Math.abs(yy-7.5);
        if(yy===0||yy===15)c=1;
        if(yy===2||yy===13)c=(x%4===1||x%4===2)?1:0;
        if(yy>=4&&yy<=11){const a=Math.abs(xx-7.5),b=Math.abs(yy-7.5);if(a+b<=4.1&&a+b>=2.9)c=1;if(a<1&&b<1)c=1;if((a<1&&b>2)||(b<1&&a>2&&a<5))c=1;if((xx===0||xx===15)&&(yy===7||yy===8))c=1;}
      }if(c)cells[key(x,y)]={c,s:'k'};
    }
    d.repeats=[{id:uid(),name:'Main motif',x:0,y:0,w:16,h:16,count:1,color:'#bb7354'}];return d;
  }
  function validate(raw) {
    const bad=msg=>{throw Error(`Cannot open chart: ${msg}`);};
    if(!raw||raw.format!=='purl-chart'||raw.version!==VERSION)bad('choose a Purl .purl or JSON file (version 1).');
    if(!Number.isInteger(raw.w)||!Number.isInteger(raw.h)||raw.w<1||raw.h<1||raw.w>MAX_SIZE||raw.h>MAX_SIZE)bad('invalid chart dimensions.');
    if(!Array.isArray(raw.palette)||!raw.palette.length||raw.palette.length>250)bad('invalid yarn palette (1–250 colors).');
    const d=createDoc(raw.w,raw.h,String(raw.name||'Untitled chart').slice(0,120));d.id=typeof raw.id==='string'?raw.id.slice(0,100):uid();
    const ids=new Set();d.palette=raw.palette.map((p,i)=>{if(!Number.isInteger(p.id)||p.id<0||ids.has(p.id)||!/^#[0-9a-f]{6}$/i.test(p.hex))bad('invalid color.');ids.add(p.id);return{id:p.id,name:String(p.name||`Yarn ${i+1}`).slice(0,100),code:String(p.code||String.fromCharCode(65+i)).slice(0,8),hex:p.hex,yarn:String(p.yarn||'').slice(0,500)};});
    if(!ids.has(0))bad('the background color is missing.');
    if(!Array.isArray(raw.symbols)||raw.symbols.length>200)bad('invalid stitch symbols.');
    const syms=new Set();d.symbols=raw.symbols.map(s=>{if(!s||typeof s.id!=='string'||s.id.length>80||syms.has(s.id)||!Number.isInteger(s.width)||s.width<1||s.width>12||![s.used,s.made].every(n=>Number.isInteger(n)&&n>=0&&n<=99))bad('invalid stitch definition.');syms.add(s.id);return{id:s.id,name:String(s.name||s.id).slice(0,100),glyph:String(s.glyph||'').slice(0,6),rs:String(s.rs||'').slice(0,120),ws:String(s.ws||'').slice(0,120),used:s.used,made:s.made,width:s.width,group:String(s.group||'Custom').slice(0,30),...(typeof s.renderAs==='string'&&s.renderAs.length<=80?{renderAs:s.renderAs}:{}),...(typeof s.mirror==='string'&&s.mirror.length<=80?{mirror:s.mirror}:{})};});
    for(const s of d.symbols)if(s.mirror){const pair=d.symbols.find(v=>v.id===s.mirror);if(!pair||pair.width!==s.width||mirrorId(pair)!==s.id)bad('invalid mirrored stitch pair.');}
    if(!syms.has('k')||!syms.has('ns')||d.symbols.find(s=>s.id==='k').width!==1||d.symbols.find(s=>s.id==='ns').width!==1)bad('basic stitch definitions are missing or invalid.');
    if(!Array.isArray(raw.layers)||!raw.layers.length||raw.layers.length>20)bad('use 1–20 layers.');
    let total=0;d.layers=raw.layers.map((l,i)=>{const out={id:uid(),name:String(l.name||`Layer ${i+1}`).slice(0,80),visible:l.visible!==false,locked:!!l.locked,cells:{}};if(!l.cells||typeof l.cells!=='object'||Array.isArray(l.cells))bad('invalid layer data.');for(const [k,v] of Object.entries(l.cells)){if(++total>2000000)bad('too many stored cells.');if(!/^\d{1,4},\d{1,4}$/.test(k))bad('invalid cell position.');const [x,y]=k.split(',').map(Number);if(!inside(d,x,y)||!v||!ids.has(v.c)||!syms.has(v.s))bad('invalid cell.');const width=def(d,v.s).width,o=v.o||0;if(!Number.isInteger(o)||o<0||o>=width||x-o<0||x-o+width>d.w)bad('invalid multi-stitch symbol.');out.cells[key(x,y)]={c:v.c,s:v.s,...(width>1?{o}:{})};}return out;});
    d.activeLayer=clamp(Number.isInteger(raw.activeLayer)?raw.activeLayer:0,0,d.layers.length-1);
    const s=raw.settings||{};d.settings={mode:s.mode==='flat'?'flat':'round',firstSide:s.firstSide==='WS'?'WS':'RS',rowStart:clamp(Math.round(Number(s.rowStart)||0),0,99999),colStart:clamp(Math.round(Number(s.colStart)||0),0,99999),gaugeSts:clamp(Number(s.gaugeSts)||22,1,200),gaugeRows:clamp(Number(s.gaugeRows)||30,1,300),gaugeView:!!s.gaugeView,boldEvery:s.gridStyle==='gutter-v1'?clamp(Math.round(Number(s.boldEvery)||0),0,100):0,gridStyle:'gutter-v1',gridColor:/^#[a-f0-9]{6}$/i.test(s.gridColor)?s.gridColor:'#c4c4c4',gridGap:clamp(Number(s.gridGap)||1.4,.5,4),showSymbols:s.showSymbols!==false,colorLabels:!!s.colorLabels,showRepeats:!!s.showRepeats};
    d.repeats=[];if(Array.isArray(raw.repeats))for(const r of raw.repeats.slice(0,100)){if(![r.x,r.y,r.w,r.h,r.count].every(Number.isInteger)||r.w<1||r.h<1||r.x<0||r.y<0||r.x+r.w>d.w||r.y+r.h>d.h||r.count<1||r.count>99)bad('invalid repeat.');if(d.repeats.some(q=>r.x<q.x+q.w&&r.x+r.w>q.x&&r.y<q.y+q.h&&r.y+r.h>q.y))bad('overlapping repeat boxes.');d.repeats.push({id:uid(),name:String(r.name||'Repeat').slice(0,80),x:r.x,y:r.y,w:r.w,h:r.h,count:r.count,color:/^#[a-f0-9]{6}$/i.test(r.color)?r.color:'#bb7354'});}
    if(raw.lines!==undefined&&(!Array.isArray(raw.lines)||raw.lines.length>20000))bad('invalid line annotations.');
    d.lines=(raw.lines||[]).map(l=>{if(!l||![l.x1,l.y1,l.x2,l.y2,l.width].every(Number.isFinite)||l.x1<0||l.x1>d.w||l.x2<0||l.x2>d.w||l.y1<0||l.y1>d.h||l.y2<0||l.y2>d.h||!/^#[a-f0-9]{6}$/i.test(l.color)||l.width<.5||l.width>8||Math.hypot(l.x2-l.x1,l.y2-l.y1)<1e-9)bad('invalid chart line.');return{id:uid(),x1:l.x1,y1:l.y1,x2:l.x2,y2:l.y2,color:l.color,width:l.width};});
    d.notes=String(raw.notes||'').slice(0,100000);d.tracker={enabled:!!raw.tracker?.enabled,row:clamp(Math.round(Number(raw.tracker?.row)||0),0,d.h-1)};
    d.updated=typeof raw.updated==='string'?raw.updated:new Date().toISOString();return addPurlCables(d);
  }
  return {VERSION,MAX_SIZE,clone,key,clamp,uid,blank,DEFAULT_PALETTE,SYMBOLS,MIRRORS,PURL_CABLES,renderId,mirrorId,purlCable,addPurlCables,createDoc,def,color,colorUsage,removeColor,clipLine,addLine,eraseLine,inside,cell,paint,line,rect,whole,flood,region,stamp,copyRegion,pasteRegion,clearRegion,flip,invertColors,rotate,resize,crop,splice,rowSide,rowEntries,stats,instructions,colorCounts,sample,validate};
})();
if(typeof module!=='undefined')module.exports=PurlCore;
