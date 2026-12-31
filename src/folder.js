/* User-chosen folder storage. No machine-specific paths or network calls. */
const PurlFolder = (() => {
  'use strict';
  const MAX_BYTES = 60_000_000;
  const copy = value => JSON.parse(JSON.stringify(value));
  const stableName = value => String(value).replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').replace(/[. ]+$/g, '').slice(0, 72) || 'Untitled chart';
  class ConflictError extends Error {
    constructor(message) { super(message); this.name = 'ConflictError'; }
  }
  class Library {
    constructor(handle, validate) {
      this.handle = handle;
      this.validate = validate;
      this.entries = new Map();
      this.issues = [];
      this.tail = Promise.resolve();
    }
    serialize(value) { return JSON.stringify(value, null, 2); }
    isSaved(value) { return this.entries.get(value.id)?.snapshot === this.serialize(value); }
    needsRename(value) {
      const name=this.entries.get(value.id)?.name,base=stableName(value.name);
      return Boolean(name && name!==base+'.purl' && !(name.startsWith(base+' (') && /^\d+\)\.purl$/.test(name.slice(base.length+2))));
    }
    async parse(handle) {
      const file = await handle.getFile();
      if (file.size > MAX_BYTES) throw new Error('File exceeds 60 MB.');
      const text = await file.text();
      return { data: this.validate(JSON.parse(text)), text };
    }
    async scan() {
      await this.tail;
      const entries = new Map(), issues = [];
      for await (const [name, handle] of this.handle.entries()) {
        if (handle.kind !== 'file' || !/\.purl$/i.test(name)) continue;
        try {
          const { data, text } = await this.parse(handle);
          if (entries.has(data.id)) throw new Error('Another file has the same chart ID. Open this file through Insert to import a separate copy.');
          entries.set(data.id, { name, handle, data, text, snapshot: this.serialize(data) });
        } catch (error) { issues.push({ name, message: error.message }); }
      }
      this.entries = entries;
      this.issues = issues;
      return this.list();
    }
    list() {
      return [...this.entries.values()].map(e => ({ id: e.data.id, name: e.data.name, w: e.data.w, h: e.data.h, updated: e.data.updated, filename: e.name }))
        .sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
    }
    async read(id, { adopt = true } = {}) {
      await this.tail;
      const entry = this.entries.get(id);
      if (!entry) throw new Error('This chart is no longer in the folder. Refresh My charts.');
      const handle = await this.handle.getFileHandle(entry.name);
      const { data, text } = await this.parse(handle);
      if (data.id !== id) throw new ConflictError('This file was replaced outside Purl. Refresh My charts.');
      if (adopt) Object.assign(entry, { handle, data, text, snapshot: this.serialize(data) });
      return copy(data);
    }
    enqueue(action) {
      // Serialize all writes, including writes queued while an earlier write is pending.
      const run = () => typeof navigator !== 'undefined' && navigator.locks
        ? navigator.locks.request('purl-library-write', action) : action();
      const task = this.tail.then(run);
      this.tail = task.catch(() => {});
      return task;
    }
    save(value) {
      const data = copy(value);
      return this.enqueue(async () => {
        if (this.isSaved(data) && !this.needsRename(data)) return this.entries.get(data.id).name;
        const entry = this.entries.get(data.id);
        let handle, name;
        if (entry) {
          name = entry.name;
          try { handle = await this.handle.getFileHandle(name); }
          catch (error) { if (error.name === 'NotFoundError') throw new ConflictError('This chart was moved or deleted outside Purl. Save your changes as a new chart.'); throw error; }
          const current = await handle.getFile();
          if (await current.text() !== entry.text) throw new ConflictError('This chart changed outside Purl. Save your changes as a new chart or reload the folder version.');
        }
        const renamed=entry && this.needsRename(data),fresh=!entry || renamed;
        if (fresh) {
          const base = stableName(data.name);
          for (let i = 0; ; i++) {
            name = `${base}${i ? ' (' + (i+1) + ')' : ''}.purl`;
            try { await this.handle.getFileHandle(name); }
            catch (error) { if (error.name === 'NotFoundError') break; throw error; }
          }
          handle = await this.handle.getFileHandle(name, { create: true });
        }
        const text = this.serialize(data);
        let stream;
        const cleanup=async()=>{
          if(!fresh)return;
          try{const file=await this.handle.getFileHandle(name),contents=await (await file.getFile()).text();if(contents===''||contents===text)await this.handle.removeEntry(name);}catch{}
        };
        try {
          stream = await handle.createWritable({ mode: 'exclusive' });
          await stream.write(text);
          await stream.close();
          if(renamed){
            // Commit the new name first; protect edits made outside Purl during the write.
            const original=await this.handle.getFileHandle(entry.name);
            if(await (await original.getFile()).text()!==entry.text)throw new ConflictError('This chart changed outside Purl during renaming. The original file was kept.');
            await this.handle.removeEntry(entry.name);
          }
        } catch (error) {
          if (stream) await stream.abort().catch(() => {});
          await cleanup();
          throw error;
        }
        this.entries.set(data.id, { name, handle, data, text, snapshot: text });
        return name;
      });
    }
    remove(id) {
      return this.enqueue(async () => {
        const entry = this.entries.get(id);
        if (!entry) return;
        const handle = await this.handle.getFileHandle(entry.name);
        if (await (await handle.getFile()).text() !== entry.text) throw new ConflictError('This chart changed outside Purl. Refresh the library before deleting it.');
        await this.handle.removeEntry(entry.name);
        this.entries.delete(id);
      });
    }
  }
  async function withStore(action, mode = 'readonly') {
    if (typeof indexedDB === 'undefined') throw new Error('Browser storage is unavailable. Choose your folder again next time.');
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('purl-folders', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('settings');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction('settings', mode);
        const request = action(tx.objectStore('settings'));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = tx.onerror = () => reject(tx.error || request.error);
      });
    } finally { db.close(); }
  }
  const remember = record => withStore(store => store.put(record, 'library'), 'readwrite');
  const restore = () => withStore(store => store.get('library'));
  const forget = () => withStore(store => store.delete('library'), 'readwrite');
  return { Library, ConflictError, remember, restore, forget, stableName };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PurlFolder;
