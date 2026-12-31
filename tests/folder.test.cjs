const assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), os = require('node:os');
const C = require('../src/core.js'), {Library, ConflictError} = require('../src/folder.js');
const missing = () => Object.assign(new Error('Missing file'), {name:'NotFoundError'});
// A real temporary filesystem behind the browser handle interface, with atomic close.
function directory(root, faults = {}) {
  const file = name => ({kind:'file', name,
    async getFile() { const text = await fs.readFile(path.join(root,name),'utf8'); return {size:Buffer.byteLength(text), text:async()=>text}; },
    async createWritable() { let text; return {
      async write(value) { if(faults.fail) throw new Error('Disk full'); text=value; },
      async close() { await fs.writeFile(path.join(root,name+'.tmp'),text); await fs.rename(path.join(root,name+'.tmp'),path.join(root,name)); if(faults.onClose)await faults.onClose(name); },
      async abort() { faults.aborted=true; }
    }; }
  });
  return {kind:'directory',name:path.basename(root),
    async *entries() { for(const name of await fs.readdir(root)) yield [name,file(name)]; },
    async getFileHandle(name, options={}) { assert.equal(path.basename(name),name); try { await fs.access(path.join(root,name)); } catch { if(!options.create)throw missing(); await fs.writeFile(path.join(root,name),''); } return file(name); },
    async removeEntry(name) { if(faults.failRemove===name)throw new Error('Cannot remove original'); await fs.unlink(path.join(root,name)); }
  };
}
(async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'purl-folder-test-')), faults={};
  try {
    const lib=new Library(directory(root,faults),C.validate); await lib.scan();
    const d=C.createDoc(8,8,'A chart / on any computer');
    const original=await lib.save(d); d.name='Renamed chart'; C.paint(d,1,1,2,'k'); const first=await lib.save(d);assert.equal(first,'Renamed chart.purl');assert.notEqual(first,original);await lib.save(d);
    assert.deepEqual(await fs.readdir(root),[first]); assert.equal(JSON.parse(await fs.readFile(path.join(root,first),'utf8')).name,d.name);
    console.log('PASS renaming updates the filename; repeated saves keep exactly one file');
    const next=C.clone(d);next.id=C.uid();await lib.save(next);assert.equal((await fs.readdir(root)).length,2);
    console.log('PASS identical chart titles never overwrite another chart');
    const a=C.clone(d),b=C.clone(d);C.paint(a,2,2,3,'k');C.paint(b,2,2,4,'k');await Promise.all([lib.save(a),lib.save(b)]);assert.equal(JSON.parse(await fs.readFile(path.join(root,first),'utf8')).layers[0].cells['2,2'].c,4);
    console.log('PASS queued autosaves preserve the latest edit');
    const previous=await fs.readFile(path.join(root,first),'utf8');faults.fail=true;C.paint(b,3,3,2,'k');await assert.rejects(lib.save(b),/Disk full/);assert.equal(await fs.readFile(path.join(root,first),'utf8'),previous);assert.ok(faults.aborted);faults.fail=false;
    console.log('PASS failed writes keep the previous file intact');
    await fs.writeFile(path.join(root,first),previous+'\n');await assert.rejects(lib.save(b),ConflictError);await lib.read(d.id,{adopt:false});await assert.rejects(lib.save(b),ConflictError);await assert.rejects(lib.remove(d.id),ConflictError);assert.equal(await fs.readFile(path.join(root,first),'utf8'),previous+'\n');
    console.log('PASS external changes block stale writes and deletion');
    await fs.writeFile(path.join(root,'broken.purl'),'not json');await fs.writeFile(path.join(root,'notes.txt'),'keep me');await lib.scan();assert.equal(lib.list().length,2);assert.equal(lib.issues.length,1);await lib.remove(next.id);assert.equal(await fs.readFile(path.join(root,'notes.txt'),'utf8'),'keep me');assert.equal(await fs.readFile(path.join(root,'broken.purl'),'utf8'),'not json');
    console.log('PASS scanning and removal preserve unrelated or invalid files');
    const reopened=new Library(directory(root),C.validate);await reopened.scan();const fromDisk=await reopened.read(d.id);assert.equal(fromDisk.name,'Renamed chart');assert.equal(C.cell(fromDisk,2,2).c,4);
    console.log('PASS a fresh library reconstructs charts from files alone');
    const safe=C.createDoc(4,4,'Rename safely');let safeName=await lib.save(safe);await fs.writeFile(path.join(root,'Taken.purl'),'unrelated file');safe.name='Taken';const renamed=await lib.save(safe);assert.equal(renamed,'Taken (2).purl');assert.equal(await fs.readFile(path.join(root,'Taken.purl'),'utf8'),'unrelated file');assert.ok(!(await fs.readdir(root)).includes(safeName));safeName=renamed;
    console.log('PASS renaming avoids existing filenames without overwriting unrelated files');
    const intact=await fs.readFile(path.join(root,safeName),'utf8');safe.name='Failure rename';faults.fail=true;await assert.rejects(lib.save(safe),/Disk full/);faults.fail=false;assert.equal(await fs.readFile(path.join(root,safeName),'utf8'),intact);assert.ok(!(await fs.readdir(root)).includes('Failure rename.purl'));
    faults.failRemove=safeName;await assert.rejects(lib.save(safe),/Cannot remove original/);delete faults.failRemove;assert.equal(await fs.readFile(path.join(root,safeName),'utf8'),intact);assert.ok(!(await fs.readdir(root)).includes('Failure rename.purl'));assert.equal(lib.entries.get(safe.id).name,safeName);
    console.log('PASS failed rename writes or removals keep the original file and remove the incomplete replacement');
    faults.onClose=async name=>{if(name==='Failure rename.purl')await fs.writeFile(path.join(root,safeName),intact+'\n');};await assert.rejects(lib.save(safe),ConflictError);delete faults.onClose;assert.equal(await fs.readFile(path.join(root,safeName),'utf8'),intact+'\n');assert.ok(!(await fs.readdir(root)).includes('Failure rename.purl'));await lib.read(safe.id);
    console.log('PASS external edits during renaming keep the original and stop the rename');
    const r1={...safe,name:'First queued rename'},r2={...safe,name:'Final queued rename'};await Promise.all([lib.save(r1),lib.save(r2)]);assert.equal(lib.entries.get(safe.id).name,'Final queued rename.purl');assert.ok(!(await fs.readdir(root)).includes('First queued rename.purl'));assert.ok(!(await fs.readdir(root)).includes(safeName));
    console.log('PASS queued renames leave only the final filename');
  } finally { await fs.rm(root,{recursive:true,force:true}); }
})().catch(e=>{console.error(e);process.exit(1);});
