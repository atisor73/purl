/* Folder library UI plus synchronous browser recovery copies. */
const PurlStorage = (() => {
  'use strict';
  const STORE = 'purl.chart.', INDEX = 'purl.library.v1', CURRENT = 'purl.current.v1', PENDING = 'purl.folder.pending.v1';
  const clone = value => JSON.parse(JSON.stringify(value));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const $ = id => document.getElementById(id);
  function readJSON(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
  class Storage {
    constructor(ui) {
      this.ui = ui; this.record = null; this.library = null; this.restoring = true;
      this.cacheOK = true; this.changed = false; this.errors = new Map(); this.queued = new Map();
      this.pending = readJSON(PENDING, {}); this.connecting = false;
      this.libraryView = readJSON('purl.library.view.v1', 'list') === 'previews' ? 'previews' : 'list'; this.previewObserver = null;
      document.addEventListener('pointerdown', e => { if (!e.target.closest('.library-menu-anchor')) this.closeChartMenus(); });
    }
    index() { const list = readJSON(INDEX, []); return Array.isArray(list) ? list : []; }
    cached(id) { const raw = readJSON(STORE + id, null); return raw ? this.ui.C.validate(raw) : null; }
    cache(data, current = true) {
      try {
        localStorage.setItem(STORE + data.id, JSON.stringify(data));
        const list = this.index().filter(p => p.id !== data.id);
        list.unshift({ id:data.id, name:data.name, w:data.w, h:data.h, updated:data.updated });
        localStorage.setItem(INDEX, JSON.stringify(list));
        if (current) localStorage.setItem(CURRENT, data.id);
        this.cacheOK = true;
      } catch { this.cacheOK = false; }
    }
    storePending() { try { localStorage.setItem(PENDING, JSON.stringify(this.pending)); } catch { this.cacheOK = false; } }
    noteChange() { this.changed = true; this.ui.getDoc().updated = new Date().toISOString(); this.status('Saving…'); }
    status(message = '') {
      const d = this.ui.getDoc(); if (!d) return;
      const error = this.errors.get(d.id);
      let warning = false;
      if (!message) {
        if (this.restoring) message = 'Checking local library…';
        else if (error) { message = 'Folder not saved — click Save file'; warning = true; }
        else if (this.queued.size) message = 'Saving to folder…';
        else if (this.record && !this.library) { message = this.cacheOK ? 'Folder needs access · browser backup' : 'Folder needs access — download backup'; warning = !this.cacheOK; }
        else if (this.library?.isSaved(d)) message = `● Saved to ${this.record.handle.name}`;
        else if (this.cacheOK) message = '● Saved in browser';
        else { message = 'Not autosaved — use Save file'; warning = true; }
      }
      this.ui.onStatus(message, warning);
      $('saveBtn').title = this.record ? 'Save changes to your chosen chart folder' : 'Download an editable chart backup';
      const entry=this.library?.entries.get(d.id);
      $('saveState').title=entry ? `Folder file: ${this.record.handle.name}/${entry.name}. A browser recovery copy is also kept.` : this.record ? 'Using the browser recovery copy until the chart folder is available.' : 'Stored in this browser. Save file downloads a separate editable .purl backup.';
    }
    save(data = this.ui.getDoc(), retry = false) {
      if (!data) return Promise.resolve(true);
      this.cache(data); const changed = this.changed; this.changed = false;
      if (!this.record) { this.status(); return Promise.resolve(this.cacheOK); }
      if (!this.library) {
        if (changed) { this.pending[data.id] = this.record.key; this.storePending(); }
        this.status(); return Promise.resolve(false);
      }
      if (this.library.isSaved(data) && !this.library.needsRename(data)) { this.status(); return Promise.resolve(true); }
      const text = JSON.stringify(data, null, 2), current = this.queued.get(data.id);
      if (current?.text === text) return current.task;
      this.pending[data.id] = this.record.key; this.storePending();
      if (this.errors.has(data.id) && !retry) { this.status(); return Promise.resolve(false); }
      const library = this.library;
      const task = library.save(data).then(() => {
        if (this.queued.get(data.id)?.text === text) {
          delete this.pending[data.id]; this.storePending(); this.errors.delete(data.id);
        }
        return true;
      }).catch(error => {
        this.errors.set(data.id, error);
        if (this.library === library && ['NotAllowedError','SecurityError'].includes(error.name)) this.library = null;
        return false;
      }).finally(() => {
        if (this.queued.get(data.id)?.text === text) this.queued.delete(data.id);
        this.status();
      });
      this.queued.set(data.id, { text, task }); this.status(); return task;
    }
    hasPending() { return this.changed || this.queued.size > 0 || Boolean(this.record && Object.values(this.pending).includes(this.record.key)); }
    async connectRecord(record, migrate) {
      this.connecting = true;
      await Promise.all([...this.queued.values()].map(q => q.task));
      this.record = record; this.library = null;
      const library = new PurlFolder.Library(record.handle, this.ui.C.validate);
      try {
        await library.scan();
        const currentId = this.ui.getDoc().id;
        const recovered = new Map(); let count = 0;
        // Pending browser edits are never allowed to silently overwrite a disk version on reconnect.
        for (const [id, key] of Object.entries(this.pending)) {
          if (key !== record.key) continue;
          const data = this.cached(id); if (!data) continue;
          if (library.entries.has(id)) { data.id = this.ui.C.uid(); data.name += ' (recovered)'; recovered.set(id, data.id); }
          await library.save(data); this.cache(data, false);
          delete this.pending[id]; this.storePending(); count++;
        }
        if (migrate) {
          for (const item of this.index()) {
            if (library.entries.has(item.id) || recovered.has(item.id)) continue;
            try {
              const data = this.cached(item.id); if (!data) continue;
              await library.save(data);
              delete this.pending[item.id]; this.storePending();
            } catch (error) { library.issues.push({ name:item.name, message:error.message }); }
          }
        }
        this.library = library; this.errors.clear();
        for (const entry of library.entries.values()) this.cache(entry.data, false);
        const chosen = library.entries.get(recovered.get(currentId) || currentId) || library.entries.values().next().value;
        if (chosen) { this.ui.loadDoc(clone(chosen.data)); this.cache(chosen.data); }
        this.restoring = false; this.status();
        if (count) this.ui.toast(`Recovered ${count} unsaved chart${count === 1 ? '' : 's'} from this browser. Existing folder files were kept.`);
      } finally { this.connecting = false; }
    }
    async init() {
      try {
        const record = await PurlFolder.restore();
        if (record?.handle) {
          this.record = record;
          if (await record.handle.queryPermission({mode:'readwrite'}) === 'granted') await this.connectRecord(record, false);
        }
      } catch (error) { if (this.record) this.ui.toast('Your folder is unavailable. Browser recovery copies are ready; reconnect through My charts.', true); }
      this.restoring = false; this.status();
    }
    async choose() {
      if (!window.showDirectoryPicker) { this.ui.toast('Folder saving needs Chrome or Edge. Save file still downloads a portable backup.', true); return; }
      if (this.hasPending() && this.record) { await this.save(); if (this.hasPending()) { this.ui.toast('Save or recover pending folder changes before switching folders.', true); return; } }
      try {
        // The picker is user initiated. No absolute path, machine name, or default user directory is embedded.
        const handle = await window.showDirectoryPicker({ id:'purl-library', mode:'readwrite' });
        this.cache(this.ui.getDoc());
        const same = this.record && await handle.isSameEntry(this.record.handle);
        const record = same ? this.record : { handle, key:this.ui.C.uid() };
        try { await PurlFolder.remember(record); } catch { this.ui.toast('Folder connected for this session. Choose it again next time; this browser cannot remember access.', true); }
        this.loading('Opening your chart folder…');
        await this.connectRecord(record, true); await this.show();
      } catch (error) { if (error.name !== 'AbortError') { this.restoring = false; this.status(); this.ui.toast(error.message, true); await this.show(); } }
    }
    async reconnect() {
      try {
        if (await this.record.handle.requestPermission({mode:'readwrite'}) !== 'granted') { this.ui.toast('Folder access was not granted. Your browser copy is still available.', true); return; }
        this.loading('Reconnecting your chart folder…');
        await this.connectRecord(this.record, false); await this.show();
      } catch (error) { this.ui.toast(error.message, true); await this.show(); }
    }
    loading(message) { this.ui.openDialog('My charts', `<p class="muted">${esc(message)}</p>`, []); }
    async saveNow() {
      if (!this.record) { this.save(); this.ui.download(this.ui.getDoc()); return; }
      if (!this.library) { await this.reconnect(); return; }
      if (await this.save(this.ui.getDoc(), true)) this.ui.toast('Saved to your chart folder.');
      else this.resolveError();
    }
    resolveError() {
      const d = this.ui.getDoc(), error = this.errors.get(d.id);
      this.ui.openDialog('Keep your changes', `<p class="form-description">${esc(error?.message || 'The folder could not be updated. Your browser recovery copy has been kept.')}</p>`, [
        { label:'Download backup', action:() => this.ui.download(this.ui.getDoc()) },
        { label:'Reload folder version', action:async () => {
          try { const data = await this.library.read(d.id); delete this.pending[d.id]; this.storePending(); this.errors.delete(d.id); this.ui.loadDoc(data); this.cache(data); this.ui.closeDialog(); this.status(); }
          catch (e) { this.ui.toast(e.message, true); }
        } },
        { label:'Save as new chart', className:'primary', action:async () => {
          const data = clone(this.ui.getDoc()); data.id = this.ui.C.uid(); data.name += ' (copy)';
          try {
            await this.library.save(data); delete this.pending[d.id]; this.storePending(); this.errors.delete(d.id);
            this.ui.loadDoc(data); this.cache(data); this.ui.closeDialog(); this.status(); this.ui.toast('Saved a separate chart; the original file was kept.');
          } catch (e) { this.ui.toast(e.message, true); }
        } }
      ]);
    }
    async refresh() {
      await this.save();
      if (this.hasPending()) { this.ui.toast('Save or recover pending changes before refreshing. Click Save file for options.', true); return; }
      await this.connectRecord(this.record, false); await this.show();
    }
    async readChart(item) {
      if (item.id === this.ui.getDoc().id) return clone(this.ui.getDoc());
      const pending = this.record && this.pending[item.id] === this.record.key;
      const data = this.library && !pending ? await this.library.read(item.id) : this.cached(item.id);
      if (!data) throw new Error('Chart missing. Open a saved backup.');
      return data;
    }
    async persistLibraryChart(data) {
      // Saving a closed chart must not change which chart restores on the next launch.
      this.cache(data, false);
      if (!this.record) {
        if (!this.cacheOK) throw new Error('Browser storage is full. This chart could not be saved.');
        return true;
      }
      this.pending[data.id] = this.record.key; this.storePending();
      if (!this.library) return false;
      const library = this.library;
      try {
        await library.save(data); delete this.pending[data.id]; this.storePending(); this.errors.delete(data.id); return true;
      } catch (error) {
        this.errors.set(data.id, error);
        if (this.library === library && ['NotAllowedError','SecurityError'].includes(error.name)) this.library = null;
        return false;
      } finally { this.status(); }
    }
    async copyChart(item) {
      const data = await this.readChart(item), names = new Set([...this.index(), ...(this.library?.list() || [])].map(p => p.name));
      const base = data.name.slice(0, 103); let n = 1;
      do { data.name = base + (n === 1 ? ' (copy)' : ` (copy ${n})`); n++; } while (names.has(data.name));
      data.id = this.ui.C.uid(); data.updated = new Date().toISOString();
      const saved = await this.persistLibraryChart(data); await this.show();
      this.ui.toast(saved ? `Created “${data.name}”.` : 'Copy kept in browser recovery. Reconnect or open it to finish saving to the folder.', !saved);
    }
    async renameChart(item) {
      const data = await this.readChart(item);
      this.ui.openDialog('Rename chart', `<label class="form-field">Chart name<input id="libraryRenameName" maxlength="120" value="${esc(data.name)}" required></label>`, [
        {label:'Cancel', action:() => this.show().catch(e => this.ui.toast(e.message, true))},
        {label:'Save name', className:'primary', action:async () => {
          const input = $('libraryRenameName'), name = input.value.trim();
          if (!name) { input.setCustomValidity('Enter a chart name.'); input.reportValidity(); input.oninput = () => input.setCustomValidity(''); return; }
          const button = $('dialogFooter').querySelector('.primary'); button.disabled = true;
          try {
            let saved;
            if (data.id === this.ui.getDoc().id) { this.ui.renameDoc(name); saved = await this.save(); }
            else { data.name = name; data.updated = new Date().toISOString(); saved = await this.persistLibraryChart(data); }
            await this.show();
            this.ui.toast(saved ? 'Chart renamed.' : 'Name kept in browser recovery. Open the chart to finish saving to the folder.', !saved);
          } catch (error) { this.ui.toast(error.message, true); } finally { button.disabled = false; }
        }}
      ]);
      $('libraryRenameName').focus(); $('libraryRenameName').select();
    }
    renderPreviews(list) {
      const render = canvas => {
        if (!canvas.isConnected) return;
        try {
          const item = list[Number(canvas.dataset.chartPreview)], pending = this.record && this.pending[item.id] === this.record.key;
          const data = item.id === this.ui.getDoc().id ? this.ui.getDoc() : this.library && !pending ? this.library.entries.get(item.id)?.data : this.cached(item.id);
          if (data) { this.ui.preview(canvas, data); canvas.dataset.rendered = 'true'; }
        } catch { canvas.setAttribute('aria-label', 'Preview unavailable'); }
      };
      this.previewObserver?.disconnect();
      if (!window.IntersectionObserver) { document.querySelectorAll('[data-chart-preview]').forEach(render); return; }
      this.previewObserver = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) { render(entry.target); this.previewObserver.unobserve(entry.target); }
      }, {root:$('dialogBody'), rootMargin:'120px'});
      document.querySelectorAll('[data-chart-preview]').forEach(canvas => this.previewObserver.observe(canvas));
    }
    closeChartMenus(restoreFocus = false) {
      const trigger = document.querySelector('[data-chart-menu][aria-expanded="true"]');
      document.querySelectorAll('.library-card-menu').forEach(menu => menu.hidden = true);
      document.querySelectorAll('[data-chart-menu]').forEach(button => button.setAttribute('aria-expanded', 'false'));
      if (restoreFocus) trigger?.focus({preventScroll:true});
    }
    bindChartMenus() {
      document.querySelectorAll('[data-chart-menu]').forEach(button => {
        button.onclick = () => {
          const wasOpen = button.getAttribute('aria-expanded') === 'true'; this.closeChartMenus();
          if (wasOpen) return;
          button.setAttribute('aria-expanded', 'true');
          const menu = $(button.getAttribute('aria-controls')); menu.hidden = false;
          menu.querySelector('button')?.focus({preventScroll:true});
        };
        button.onkeydown = e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); button.click(); }
        };
      });
      document.querySelectorAll('.library-menu-anchor').forEach(anchor => anchor.onkeydown = e => {
        const menu = anchor.querySelector('.library-card-menu'); if (menu.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.closeChartMenus(true); return; }
        if (e.key === 'Tab') { this.closeChartMenus(true); return; }
        if (e.target.matches('[data-chart-menu]')) return;
        if (['ArrowDown','ArrowUp','Home','End'].includes(e.key)) {
          e.preventDefault(); const buttons = [...menu.querySelectorAll('button:not(:disabled)')], i = buttons.indexOf(document.activeElement);
          const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length-1 : e.key === 'ArrowDown' ? (i+1)%buttons.length : (i-1+buttons.length)%buttons.length;
          buttons[next]?.focus({preventScroll:true});
        }
      });
      document.querySelectorAll('.library-card-menu button').forEach(button => button.addEventListener('click', () => this.closeChartMenus()));
    }
    async show() {
      if (this.connecting) return;
      await this.save(); this.previewObserver?.disconnect();
      const disk = Boolean(this.library), list = disk ? this.library.list() : this.index();
      if (disk) for (const item of this.index()) {
        if (this.pending[item.id] === this.record.key) {
          const index = list.findIndex(p => p.id === item.id);
          if (index < 0) list.unshift({...item, filename:'Browser edits waiting to be saved'});
          else list[index] = {...item, filename:list[index].filename};
        }
      }
      const storageUI = this.record
        ? `<div class="folder-heading"><div><strong>${esc(this.record.handle.name)}</strong><p class="muted">${disk ? 'Charts autosave to this folder.' : 'Reconnect to resume folder autosave. Browser recovery copies are shown below.'}</p></div><div class="folder-buttons">${!disk ? '<button id="folderReconnect" class="primary">Reconnect folder</button>' : '<button id="folderRefresh">Refresh</button>'}<button id="folderChoose">Change folder</button></div></div>`
        : `<div class="folder-heading"><div><strong>Keep your charts in a folder</strong><p class="muted">Choose a dedicated folder. Existing browser charts will be copied into it; matching files are kept.</p></div><button id="folderChoose" class="primary" ${window.showDirectoryPicker ? '' : 'disabled'}>Choose folder</button></div>${window.showDirectoryPicker ? '' : '<p class="muted">Open Purl in Chrome or Edge for folder saving. This browser supports downloaded backups.</p>'}`;
      const issues = this.library?.issues || [];
      const preview = this.libraryView === 'previews';
      const items = list.map((p, i) => {
        const current = p.id === this.ui.getDoc().id, filename = p.filename || 'Browser copy · ' + PurlFolder.stableName(p.name) + '.purl';
        const actions = `<button data-open-chart="${i}" ${preview ? 'role="menuitem"' : ''}>Open</button><button data-copy-chart="${i}" ${preview ? 'role="menuitem"' : ''}>Make copy</button><button data-rename-chart="${i}" ${preview ? 'role="menuitem"' : ''}>Rename</button><button class="library-delete" data-remove-chart="${i}" aria-label="Delete ${esc(p.name)}" ${preview ? 'role="menuitem"' : ''}>${preview ? 'Delete' : '×'}</button>`;
        const info = `<div class="library-info"><div class="library-title-row"><h3 data-chart-name="${i}" title="${esc(p.name)}${current ? ' (open)' : ''} — double-click to rename">${esc(p.name)}</h3><span class="library-size">${p.w} × ${p.h}</span></div><span class="library-file" title="${esc(filename)}">${esc(filename)}</span></div>`;
        return `<div class="library-item ${current ? 'is-current' : ''}" data-chart-id="${esc(p.id)}">${preview ? `<button class="library-preview" data-open-chart="${i}" aria-label="Open ${esc(p.name)}"><canvas data-chart-preview="${i}" width="384" height="216" aria-label="Preview of ${esc(p.name)}"></canvas></button><div class="library-card-caption">${info}<div class="library-menu-anchor"><button class="library-more" data-chart-menu="${i}" aria-label="Actions for ${esc(p.name)}" aria-haspopup="menu" aria-expanded="false" aria-controls="libraryMenu${i}">⋯</button><div class="library-card-menu" id="libraryMenu${i}" role="menu" aria-label="Actions for ${esc(p.name)}" hidden>${actions}</div></div></div>` : `${info}<div class="library-actions">${actions}</div>`}</div>`;
      }).join('');
      this.ui.openDialog('My charts', `${storageUI}<div class="library-toolbar"><p class="muted">${disk ? 'Folder library' : 'Browser recovery library'} · ${list.length} chart${list.length === 1 ? '' : 's'}</p><div class="library-view-toggle" role="group" aria-label="Chart library view"><button data-library-view="list" aria-pressed="${!preview}">List</button><button data-library-view="previews" aria-pressed="${preview}">Previews</button></div><button id="libraryNew" class="primary">＋ New chart</button></div><div class="library-items ${this.libraryView}">${items || '<p class="empty-note">No charts here yet.</p>'}</div>${issues.length ? `<details class="folder-issues"><summary>${issues.length} file${issues.length === 1 ? '' : 's'} could not be read</summary>${issues.map(i => `<p>${esc(i.name)}: ${esc(i.message)}</p>`).join('')}</details>` : ''}<div class="dialog-section"><button id="libraryBackup">Export entire collection</button>${disk ? ' <button id="folderMigrate">Copy browser charts to folder</button>' : ''}</div>`, [{label:'Done',className:'primary',action:this.ui.closeDialog}], true);
      document.querySelectorAll('[data-library-view]').forEach(b => b.onclick = () => {
        this.libraryView = b.dataset.libraryView;
        try { localStorage.setItem('purl.library.view.v1', JSON.stringify(this.libraryView)); } catch {}
        this.show().catch(e => this.ui.toast(e.message, true));
      });
      if (preview) this.renderPreviews(list);
      document.querySelectorAll('[data-chart-name]').forEach(name => name.ondblclick = e => {
        e.preventDefault(); this.closeChartMenus();
        this.renameChart(list[Number(name.dataset.chartName)]).catch(error => this.ui.toast(error.message, true));
      });
      for (const [attr, action] of [['copyChart', item => this.copyChart(item)], ['renameChart', item => this.renameChart(item)]]) {
        const selector = attr === 'copyChart' ? '[data-copy-chart]' : '[data-rename-chart]';
        document.querySelectorAll(selector).forEach(b => b.onclick = async () => {
          b.disabled = true;
          try { await action(list[Number(b.dataset[attr])]); } catch (error) { this.ui.toast(error.message, true); } finally { b.disabled = false; }
        });
      }

      $('folderChoose').onclick = () => this.choose();
      if ($('folderReconnect')) $('folderReconnect').onclick = () => this.reconnect();
      if ($('folderRefresh')) $('folderRefresh').onclick = () => this.refresh().catch(e => this.ui.toast(e.message, true));
      if ($('folderMigrate')) $('folderMigrate').onclick = async () => {
        if (this.hasPending()) { this.ui.toast('Finish saving pending changes first.', true); return; }
        try { this.loading('Copying browser charts…'); await this.connectRecord(this.record, true); await this.show(); } catch(e) { this.ui.toast(e.message, true); }
      };
      $('libraryNew').onclick = this.ui.newDialog;
      document.querySelectorAll('[data-open-chart]').forEach(b => b.onclick = async () => {
        try {
          const item = list[Number(b.dataset.openChart)];
          if (disk) await this.library.tail;
          const pending = this.record && this.pending[item.id] === this.record.key;
          const data = disk && !pending ? await this.library.read(item.id) : this.cached(item.id);
          if (!data) throw new Error('Chart missing. Open a saved backup.');
          this.ui.closeDialog(); this.ui.loadDoc(data); this.cache(data); this.status();
          if (pending && this.errors.has(item.id)) this.resolveError();
        } catch (error) { this.ui.toast(error.message, true); }
      });
      document.querySelectorAll('[data-remove-chart]').forEach(b => b.onclick = () => {
        const item = list[Number(b.dataset.removeChart)];
        if (item.id === this.ui.getDoc().id) { this.ui.toast('Open another chart before deleting this one.', true); return; }
        if (this.pending[item.id]) { this.ui.toast('Open this chart and recover its pending edits before deleting it.', true); return; }
        this.ui.confirm('Delete chart?', disk ? `Delete “${item.name}” and its .purl file from this folder?` : `Delete “${item.name}” from this browser? Downloaded files are kept.`, async () => {
          try {
            if (disk) await this.library.remove(item.id);
            localStorage.removeItem(STORE + item.id); localStorage.setItem(INDEX, JSON.stringify(this.index().filter(p => p.id !== item.id)));
            delete this.pending[item.id]; this.storePending(); await this.show();
          } catch (error) { this.ui.toast(error.message, true); }
        });
      });
      this.bindChartMenus();
      $('libraryBackup').onclick = async () => {
        try {
          const charts = disk ? await Promise.all(list.map(p => this.pending[p.id] ? this.cached(p.id) : this.library.read(p.id, {adopt:false}))) : list.map(p => this.cached(p.id)).filter(Boolean);
          this.ui.downloadCollection(charts);
        } catch (error) { this.ui.toast(error.message, true); }
      };
    }
    async importCollection(charts) {
      let pendingCount = 0;
      for (const data of charts) {
        data.id = this.ui.C.uid(); this.cache(data, false);
        if (this.record) {
          this.pending[data.id] = this.record.key; this.storePending();
          if (this.library) {
            try { await this.library.save(data); delete this.pending[data.id]; this.storePending(); }
            catch (error) { this.errors.set(data.id, error); pendingCount++; if (['NotAllowedError','SecurityError'].includes(error.name)) this.library = null; }
          } else pendingCount++;
        }
      }
      await this.show(); this.ui.toast(`Imported ${charts.length} charts.${pendingCount ? ` ${pendingCount} folder saves are pending; browser recovery copies were kept.` : ''}`, pendingCount > 0);
    }
  }
  return { Storage };
})();
