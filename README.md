# Purl

A self-contained, offline knitting chart editor focused on colorwork. Open the HTML file in a browser; there is no account, server, installation step, or network dependency.

## Use it

Open [Purl — Offline Knitting Studio.html](outputs/Purl%20%E2%80%94%20Offline%20Knitting%20Studio.html). For direct folder saving, use desktop Chrome or Edge.

Choose **My charts → Choose folder**, select or create a chart folder, and allow file access. Each chart autosaves to one editable `.purl` file. **Save file** updates it immediately. **My charts → Export entire collection** downloads a library backup. Reconnect access through My charts when requested. Other browsers retain the browser-autosave/download workflow.

Click the sidebar button before Edit to use the fixed 40px strip of square colors down the left edge and give the chart almost the full window width. Double-click a swatch to edit its color with a hue bar and saturation/brightness rectangle; click a color to fill an active selection; right-click a swatch to delete it and choose a yarn to merge it into. Expand the palette to restore stitch symbols, layers, and grid settings.

New charts start with **cream** `#ececeb`, **darkbrown** `#453e38`, **red** `#b03811`, **lightblue** `#cbd2dd`, **pink** `#ddc2be`, and **navy** `#2a343b`. The default grid is neutral gray `#c4c4c4` (RGB 196, 196, 196). Click its swatch under **Grid & display** to use the same HSV picker as yarn colors. Apply commits the change; Cancel discards it, and Undo restores the previous grid color. Existing charts keep their saved palettes and grid colors.

**Add color** and the existing-color editor (double-click a swatch) offer small preset squares for the six default yarns plus **teal** `#8aa7a8`, **burntorange** `#ba6b51`, **purple** `#8b7090`, and **sage green** `#6a8363`. A preset fills the color and name; the HSV controls remain available for adjustments. Click **Add** for a new yarn or **Apply** to update the existing yarn everywhere it is used. **Cancel** discards the draft; Undo restores a change. New charts still start with six colors.

My charts offers compact **List** and **Previews** views, with **Open**, **Make copy**, **Rename**, and **×** on each list row. Preview cards keep these actions in a **⋯** menu. Double-click a chart name in either view to rename it. Copies have separate files; renaming also updates the `.purl` filename. Names already in use get a numbered suffix. **New chart** asks for exact column and row counts.

Use **Pan (P)** or drag outside the chart to move it. With Select active, click or drag to select quietly. Arrow keys move the selection one cell; Shift-arrow expands it by one row or column on that side, without moving stitches. Right-click inside the selection to open its action menu, including row and column deletion. Right-click works with any tool and preserves an existing selection. Pencil paste uses the last clicked cell as its top-left destination. Selections never restrict where Pencil or Eraser can draw. When deleting a yarn, choose its replacement from color squares, then confirm with **Merge & delete**. **Tab** switches back to the last-used yarn color. In Pencil mode, **Shift–Up/Down** chooses the previous/next palette color, stopping at either end. Zoom buttons and +/− use 12% steps; trackpad zoom follows gesture distance. The selection menu adds rows above/below or columns left/right with a count; insertion keeps both endpoints of existing drawn lines at their original coordinates.

Copy a selection with **⌘/Ctrl+C**, open another chart through **My charts**, select the destination cell, and paste with **⌘/Ctrl+V**. The copied top-left lands on that cell. Colors, stitch symbols, and drawn lines come with it; missing yarns and definitions are added automatically. This clipboard stays available while switching or creating charts in the same Purl tab, until you refresh or close it. It does not span separate tabs.

The stitch palette includes 12 left/right knit-over-purl cable variants: 1/1, 2/1, 2/2, 3/1, 3/2, and 3/3. Dots mark the purl stitches; the first count is knit stitches and the second is purl stitches. Older charts gain these definitions without replacing customized symbols. Canvas, SVG, PNG, and PDF share the same cable drawings. Common cable definitions were checked against the [Craft Yarn Council reference](https://www.craftyarncouncil.com/standards/knit-chart-symbols).

Use **D / S / E / P** for Draw / Select / Erase / Pan, directly or after Escape. Typing fields keep their normal behavior; B/M/H remain available as aliases. New charts support up to **1,000 columns × 1,000 rows**.

See [Start here](outputs/Start%20here.md) for the complete user guide and [Sharing and hosting](outputs/Sharing%20and%20hosting.md) for Stitch Fiddle migration and hosting options.

**Export → Download PDF** generates a PDF entirely offline and downloads it without opening the print dialog. By default it fits the chart and title on one A4 page with ¾-inch margins. **Include yarn & stitch key** starts unchecked; enable it to add the key. It supports selected areas. PDF page orientation defaults to automatic fitting without rotating the chart; choose Horizontal (landscape) or Vertical (portrait) to set the page direction yourself. Choose **Split chart across pages** for larger, consistently sized stitches and a separate key. Pages use 300 dpi rendered artwork (lossless compression where supported); SVG remains available for editable vector graphics. **Print chart** opens the browser's normal print dialog.

## Share it

Share this repository, the generated HTML alone, or the offline kit. Each person chooses their own folder. No absolute paths, usernames, API keys, browser profiles, or personal chart folders are included in the app. The HTML does not contain your saved library; charts remain in your selected folder and browser recovery storage. Share `.purl` files separately when you intend to share charts.

The `work/` and `test-results/` directories contain local development artifacts and are ignored. Personal chart storage should live outside the code repository; `charts/` is also ignored. The two charts under `outputs/Example charts/` are bundled examples.

## Updating another checkout and publishing

The source ZIP contains the contents of a `Purl/` project folder and no `.git` directory. Copy its **contents into your existing repository**, matching `src/`, `scripts/`, `tests/`, `outputs/`, and `docs/`. Keep your repository folder and `.git` intact. Commit your current work first, merge folders instead of replacing the whole project, and review Git's changed files before committing the update. If you edited the same source files on the other device, compare and merge those edits. Preserve any custom `.gitignore`, `.github/` workflows, or Pages configuration you already added.

The ZIP includes a ready-to-publish `docs/index.html` and `docs/.nojekyll`. After committing and pushing them, choose **Settings → Pages → Deploy from a branch → main → /docs → Save**, using your own branch name if it differs. GitHub shows the published URL on that page. The build script keeps the Pages copy in sync with the offline HTML. See [Sharing and hosting](outputs/Sharing%20and%20hosting.md) for full update and publishing instructions.

## Build

Python 3 is the only build requirement:

```sh
python3 scripts/build.py
```

The script resolves all paths relative to itself, so the repository can live anywhere. It combines the readable files in `src/` into the standalone HTML under `outputs/` and an identical `docs/index.html` for GitHub Pages. The generated app has no runtime packages or external resources.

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
- `docs/index.html`, `docs/.nojekyll`: generated GitHub Pages site; rebuild after source edits.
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

**Save file** writes to the chosen folder immediately; autosave writes to the same file. Without a folder, Save file downloads a separate editable `.purl` backup. A downloaded backup is not a live save location. **Insert → Open chart file** imports a new local copy; use My charts to reopen a chart already in your folder. **Export → Editable .purl file** downloads a full editable backup, without changing the active folder or save target. PDF, image, vector and spreadsheet exports remain available. Hover over the save status to see the folder filename or browser recovery information.

Purl uses the [File System Access API](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access/) for a folder the user chooses. The directory handle is remembered in IndexedDB; the browser controls access permission. Browser recovery copies use `localStorage`. These locations belong to the current browser profile, not to this repository.

The folder library is rebuilt from valid `.purl` files. Ordinary saves update the existing file. Editable files use compact JSON so a fully filled 1,000 × 1,000 colorwork chart fits the file reader limit. Renaming creates the new filename successfully before deleting the old one; a filename collision receives a numbered suffix. Saving an older chart also updates its old generated filename to match the current title. Failed renames keep the original file, and edits made outside Purl block stale writes. Writes are serialized, committed when the writable stream closes, and checked against the last-read file contents. When another version is detected, Purl stops the overwrite and offers recovery choices. Unsaved browser edits restored on reconnection become separate recovered charts if a disk version exists. Invalid or unrelated files are left untouched.

Wait for the **Saved to [folder]** indicator before closing. A sudden shutdown can interrupt an asynchronous folder write; the browser copy provides a recovery path, but keeping regular backups of the folder is still useful. This is a local editor, not a concurrent collaboration system. Browser permission and storage behavior can vary, especially for directly opened HTML files. See [MDN on localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).
