

## Share it

Share this repository, the generated HTML alone, or the offline kit. Each person chooses their own folder. No absolute paths, usernames, API keys, browser profiles, or personal chart folders are included in the app. The HTML does not contain your saved library; charts remain in your selected folder and browser recovery storage. Share `.purl` files separately when you intend to share charts.

The `work/` and `test-results/` directories contain local development artifacts and are ignored. Personal chart storage should live outside the code repository; `charts/` is also ignored. The two charts under `outputs/Example charts/` are bundled examples.

## Build

Python 3 is the only build requirement:

```sh
python3 scripts/build.py
```

The script resolves all paths relative to itself, so the repository can live anywhere. It combines the readable files in `src/` into the standalone HTML under `outputs/`. The generated app has no runtime packages or external resources.

Create the user kit and a clean source archive with:

```sh
python3 scripts/package.py
```

## Source layout

- `src/core.js`: chart model, validation, and transformations.
- `src/app.js`: drawing, palettes, menus, import/export, and keyboard controls.
- `src/folder.js`: directory/file operations, serialized writes, and external-change detection.
- `src/storage.js`: library interface, autosave, browser recovery, and reconnection.
- `src/pdf.js`: standalone PDF assembly and high-resolution page rendering; no PDF runtime dependency.
- `src/index.html`, `src/style.css`: interface structure and styling.
- `scripts/`: portable build and packaging scripts.
- `tests/`: model, filesystem, and browser checks.

## Test

The model and filesystem checks use Node.js built-ins only:

```sh
npm test
```

For browser checks:

```sh
npm install
npx playwright install chromium
python3 scripts/build.py
npm run test:browser
```

Optionally set `PURL_CHROME_PATH` to a locally installed Chrome/Chromium executable. `PLAYWRIGHT_MODULE` can point to an existing Playwright installation. Neither setting is required or shipped with a machine-specific value.

Browser tests use temporary profiles and an ephemeral loopback server. They substitute the native folder chooser with real browser filesystem handles to test writes, handle persistence, reopening, permission-loss recovery, and conflicts without touching anyone’s personal folders. A direct `file://` smoke check is included. Native picker selection itself requires a human browser interaction.

## Storage behavior

**Which copy opens?** With a connected folder, My charts reads its `.purl` files. At launch, Purl initially shows the browser recovery copy, then loads the folder version when access is available. If permission is missing, the browser copy remains available and the status asks you to reconnect. Unsaved recovery edits are kept as a separate recovered chart when necessary.

**Save file** writes to the chosen folder immediately; autosave writes to the same file. Without a folder, Save file downloads a separate editable `.purl` backup. A downloaded backup is not a live save location. **Insert → Open chart file** imports a new local copy; use My charts to reopen a chart already in your folder. Export provides PDF, image, vector and spreadsheet outputs, not a second editable-file workflow. Hover over the save status to see the folder filename or browser recovery information.

Purl uses the [File System Access API](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access/) for a folder the user chooses. The directory handle is remembered in IndexedDB; the browser controls access permission. Browser recovery copies use `localStorage`. These locations belong to the current browser profile, not to this repository.

The folder library is rebuilt from valid `.purl` files. Ordinary saves update the existing file. Renaming creates the new filename successfully before deleting the old one; a filename collision receives a numbered suffix. Saving an older chart also updates its old generated filename to match the current title. Failed renames keep the original file, and edits made outside Purl block stale writes. Writes are serialized, committed when the writable stream closes, and checked against the last-read file contents. When another version is detected, Purl stops the overwrite and offers recovery choices. Unsaved browser edits restored on reconnection become separate recovered charts if a disk version exists. Invalid or unrelated files are left untouched.

Wait for the **Saved to [folder]** indicator before closing. A sudden shutdown can interrupt an asynchronous folder write; the browser copy provides a recovery path, but keeping regular backups of the folder is still useful. This is a local editor, not a concurrent collaboration system. Browser permission and storage behavior can vary, especially for directly opened HTML files. See [MDN on localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).
