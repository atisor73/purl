# Purl — Offline Knitting Studio

## Open and save

Double-click **Purl — Offline Knitting Studio.html** and open it in desktop Chrome or Edge for folder saving. The file contains the whole app; no installation, server, account, or internet connection is needed. Other modern browsers can use the editor with browser autosave and downloaded backups.

1. Open **My charts → Choose folder**.
2. Create or select a dedicated folder anywhere on your computer, then allow the browser to edit its files.
3. Existing browser charts are copied into that folder. Matching chart IDs are kept rather than overwritten. Invalid files are left alone and listed in My charts.

Each chart has one `.purl` file. Edits autosave after a short pause. **Save file** saves immediately to that same file, without making another download. Wait for **Saved to [folder name]** before closing. Renaming a chart also updates its filename; My charts displays both.

Purl remembers the folder in this browser. If permission is needed again, use **My charts → Reconnect folder**. On another computer, browser, or copy of the app, choose the folder yourself. No directory paths are built into Purl. **Refresh** rereads the folder after you add or change files outside the app. **Copy browser charts to folder** brings in other browser-only charts without overwriting matching files.

A browser recovery copy is kept alongside folder saving. If folder writing fails, Purl shows the failure and retains pending edits. Reconnecting after an interrupted session saves those pending edits as a recovered chart when a version already exists in the folder, so both versions survive. If a chart changes externally while you are editing, **Save file** offers to download a backup, reload the folder version, or save your work as a new chart. Folder deletion requires confirmation and deletes the corresponding file.

**My charts → Export entire collection** downloads all charts together as a JSON backup. **Insert → Open chart file** imports a chart as a new local copy. With a folder connected, that copy also gets its own file.

Without a folder, edits are stored only in this browser and **Save file** downloads a backup each time. Closing normally keeps browser autosave, but clearing browser data, private browsing, switching browsers, or moving the HTML file can affect access. Browser storage is not written into the HTML. The app does not upload or sync charts.

## My charts

**New chart** asks for an exact number of columns and rows (1–1,000 each). Enter both before creating the chart; they do not need to match.

Switch between **List** and **Previews**. List view uses two compact lines per chart: name and dimensions together, with the `.purl` filename below. Preview view shows the chart colors, stitches, and drawn lines. Purl remembers your chosen view in this browser.

List view has **Open**, **Make copy**, **Rename**, and **×** on each row. Preview cards show the image, name, dimensions, and filename; use the **⋯** button for Open, Make copy, Rename, or Delete. Double-click a chart name in either view to rename it. Make copy duplicates the entire chart with a new identity and its own file; it leaves the original open. Rename updates the title and its folder filename, and also updates the main title if that chart is open. If the filename is taken, Purl adds a number and keeps the other file untouched. You can still rename from the main title. Open another chart before deleting the currently open one.

## Compact palette

Click the **sidebar button just before Edit** to replace the left panel with a fixed **40px color strip** extending down the left edge. Square swatches are stacked one above another. The strip takes its own space beside the chart and never covers any cells. Click a color to select it; double-click to edit it. The + at the bottom adds a color; the arrow at the top restores the full sidebar.

The collapsed state is remembered in this browser. **Tab**, while the chart or a palette swatch is focused, switches back to the last-used yarn color. Press it again to toggle between the two colors. Use the sidebar button to collapse or expand the panel. Large palettes scroll vertically within the strip.

## Drawing tools

- **Pencil (D):** click or drag to draw using the selected yarn or symbol. Arrow keys focus individual cells without drawing; Space or Enter applies the selected yarn or symbol to the focused cell. Pencil and Eraser work throughout the chart, even when an area is selected.
- **Eraser (E):** click or drag to clear cells on the active layer. Arrow keys focus a cell; Space or Enter erases there, following the same line-first behavior as clicking the cell center.
- **Line (L):** drag a colored line at cell centers, borders, or half-cell positions. It snaps horizontally, vertically, or at 45°. The color, snapping mode, and line weight appear beside the tool. Cell borders is first and selected by default. The two weights are Medium (3px at 100% zoom, the default) and Thick (5px). Existing charts retain their saved line widths.
- **Select (S):** click a cell or drag to select an area; right-click inside the selection to open its action menu.
- **Pan (P):** drag anywhere to move the chart, even when it fits on screen. **Fit** recenters it.

Dragging outside the chart temporarily pans with any tool. You can also hold **Space** and drag, or use the middle mouse button. With a keyboard-focused cell in Pencil or Eraser, tapping Space applies the tool when released. A Space-drag pans without painting or erasing. **Alt-click** picks the color and stitch under the pointer. The palette shows two square color swatches per row; the outlined swatch is selected. Hover to see the yarn name and hex color. Double-click a swatch to open its color picker directly. Drag the hue bar to choose a color family, then use the rectangle to choose saturation (left to right) and brightness (bottom to top). You can also enter a hex color. Arrow keys adjust the rectangle when it is focused; hold Shift for larger adjustments. Click Apply to commit. The + button and **Add color** beneath the palette both add a yarn.

In **Add color** and the existing-color editor (double-click a swatch), small preset squares offer the six default colors plus teal `#8aa7a8`, burntorange `#ba6b51`, purple `#8b7090`, and sage green `#6a8363`. Hover over a square to see its name. Clicking it sets the color and name; you can still adjust the HSV picker or name before clicking **Add** for a new yarn or **Apply** for an existing yarn. Apply updates every stitch using that yarn. **Cancel** makes no changes, and **Undo** restores the previous palette. These are optional choices; new charts still start with the six default yarns.

The **Yarn colors** tab paints colors; the **Stitch symbols** tab paints symbols while keeping each cell’s color. No separate brush settings are needed.

Right-click a swatch in either palette layout and choose **Delete color…**, then click a replacement color square under **Merge into** (the outlined square is selected) and click **Merge & delete**. The choice appears even for unused colors. All stitches using that yarn, including on hidden layers, move to the chosen color. Delete is also available in the color editor and palette manager. Background colors can be merged too. Undo restores a deleted color and its stitches. “Change color” updates the appearance of the same yarn everywhere; deleting/merging consolidates two yarns into one.

Zoom buttons and +/− adjust by 12% per step, between the original 18% and the gentler 6% version. Trackpad/pinch zoom responds proportionally to the gesture, with a limit on each event to prevent sudden jumps. In Pencil mode, Shift–Up/Down steps through palette colors and stops at the first/last swatch.

The stitch palette includes left/right **purl cables** in 1/1, 2/1, 2/2, 3/1, 3/2, and 3/3 sizes. The first count is the knit strand; the second is the purl strand. Dots mark the purl stitches. Search “purl cable” to see the variations. They occupy the correct number of cells, mirror in pairs, and keep their dots in PDF, PNG, and SVG exports.

## The selection menu

With Select active, a single click or drag selects without opening a menu. Clicking a palette color fills the selected cells, in either palette layout and with any tool active. The fill preserves stitch symbols and lines, and Undo restores the previous colors. Press Escape to deselect when you only want to choose a drawing color. Keyboard color switching (Tab and Shift–Up/Down) chooses the drawing color without filling. Arrow keys move the selection one cell without moving any stitches. Hold Shift with an arrow to add one column on the left/right or one row above/below; repeated presses keep growing that side up to the chart edge. **⌘/Ctrl–Shift–Left/Right** selects every column of the rows touched by your selection. **⌘/Ctrl–Shift–Up/Down** selects every row of its columns. These shortcuts select complete rows/columns in either direction. The view follows the selection when needed. Right-click a cell or inside the selected area to open its action menu. Clicking inside an existing selection preserves it, including when your pointer moves slightly during the click. The chart stays visible. Right-click works with any tool and never paints. Right-clicking inside an existing selection keeps the whole area selected; right-clicking a different cell selects that cell for the menu.

The menu contains **Copy, Paste, Cut, Fill with color, Invert colors, Mirror left/right, Rotate 90°, Repeat, Add rows/columns, Delete selected rows, and Delete selected columns**.

- Copy samples the visible selection. Cut clears it from the active layer. Paste aligns the copied motif’s **top-left cell** with the selected cell, or the top-left cell of a selected area. With Pencil active, click the destination cell and paste: the copied top-left lands on that cell. Right-click can select a destination without painting. Without a selection or a clicked destination, Paste starts at the chart’s top-left; Escape clears both. Content beyond the chart is clipped without shifting the anchor.
- **Paste between charts:** copy your selection, open the destination through **My charts** in the same Purl tab, select its top-left destination cell, then paste (⌘/Ctrl+C and ⌘/Ctrl+V, or the selection menu). Colors, symbols, and lines are preserved; matching yarn colors are reused and missing ones are added. Creating or importing a chart also keeps the clipboard. Refreshing or closing Purl clears it, and separate tabs do not share it.
- **Fill with color** opens a small grid of your palette colors. Click one to fill all selected cells on the active layer. It preserves stitch symbols and drawn lines, and can be undone in one step.
- Invert swaps the two colors of a two-color motif. For multicolor selections, it pairs their colors from light to dark. A one-color selection swaps with the background; a background-only selection uses the active yarn.
- Mirror flips the selection horizontally, including directional stitch symbols.
- Rotate turns the selection clockwise. Multi-stitch cable symbols cannot be rotated.
- **Add rows / columns:** enter the count, then choose above/below or left/right of the selection. New cells use the background yarn. Both endpoints of every drawn line stay at their original chart coordinates.
- **Delete selected rows / columns** removes the full rows or columns touched by the selection, across all layers. Undo restores them.
- Repeat opens a small panel for copies across and upward. Counts include the original motif. It can expand the chart or mirror alternating copies.

Drawn lines are chart-wide overlays above the cell layers. They are included in copying, cutting, mirroring, rotating, repeating, cropping, resizing, and file/image/vector exports. Eraser removes a whole line when clicked near it; if the gesture begins on a line, it leaves cell colors alone. Lines have their own color and are not recolored by yarn-palette merges. Adding rows or columns leaves their start and end coordinates unchanged; lines do not stretch, shift, or split during insertion.

Cell transformations affect the active layer. Full-chart rotation, insertion, deletion, and cropping affect all layers. Use Undo if you want to reverse a change.

## Edit and Insert

**Edit** and the right-click selection menu both contain row/column insertion. Enter a number in **Rows / columns to add**, then choose:

- Add rows above or below the selection.
- Add columns left or right of the selection.

The selection stays on the original stitches after insertion. Without a selection, additions go to the corresponding chart edge. Edit also deletes selected rows/columns, crops to a selection, selects all, and deselects. An insertion/deletion crossing a multi-cell cable or repeat outline removes that crossed object.

**Insert** contains **Open chart file** and **Import image**. Image conversion runs entirely on your device and can use an automatically generated yarn palette or your current palette.

## A quieter sidebar

New charts use cream `#ececeb`, darkbrown `#453e38`, red `#b03811`, lightblue `#cbd2dd`, pink `#ddc2be`, and navy `#2a343b`. Their grid starts at RGB (196, 196, 196), or `#c4c4c4`. Existing charts retain their saved colors.

The left panel contains yarn colors and stitch symbols. At its bottom are two collapsible sections:

- **Layers:** add, show/hide, lock, reorder, rename, and delete layers.
- **Grid & display:** grid color, gutter width, optional bold-line spacing, stitch symbols, yarn labels, repeat outlines, numbering, and flat/round knitting. Colored fills stop inside each cell, so the gaps stay visible between identical colors. Click the grid color swatch for the same hue bar and saturation/brightness rectangle used for yarn colors. Apply commits the change, Cancel discards it, and Undo restores the previous color. Uniform lines are the default; set the bold interval to 0 for no emphasis. Older charts adopt this default when first opened in this version.

There is no right sidebar, gauge panel, knit-along tracker, written-pattern feature, or chart-check feature in this simplified interface. Settings from older files remain stored for compatibility.

## Export

**Export → Download PDF** saves a PDF directly, without opening the print dialog. It works offline and respects **Export selected area only** and **Include yarn & stitch key**. The key checkbox starts unchecked. **Fit everything on one page** is the default PDF layout: the chart, title, and optional key share one A4 page with ¾-inch margins. Large charts scale down to fit. **PDF page orientation** defaults to **Automatic — fit without rotating the chart**, choosing a suitable page direction. You can instead choose **Horizontal (landscape)** or **Vertical (portrait)**. The chart stays upright in every mode; only the page direction changes. The key wraps and scales within its allocated space. For a larger stitch size, choose **Split chart across pages**; tiled charts keep a consistent stitch size and place the key on separate pages, up to 200 pages total.

**Print chart** still opens the browser's print dialog. **Print tiled pages** provides adjustable row/column counts for printing. The first export options are **Download PDF**, **PNG image**, and **SVG vector**, in that order. CSV and a standalone yarn/stitch key are also available. Editable `.purl` saving is handled by **Save file** and autosave. PDF pages contain high-resolution rendered artwork; use SVG when you need vector graphics.

## Which copy is being edited?

With a connected folder, **My charts** reads the `.purl` files in that folder. **Save file** and autosave update the same folder file. Renaming updates its filename too, and saving an older chart replaces its original generated filename with one matching its title. Hover over the save status to see the filename.

At launch, Purl shows its browser recovery copy first, then loads the folder version when access is available. If access needs reconnecting, you keep working from the browser recovery copy. **My charts → Reconnect** restores folder access; pending recovery edits are preserved separately if a folder version already exists.

Without a folder, charts autosave in the browser and **Save file** downloads a separate editable `.purl` backup. A downloaded backup is not automatically read or updated. **Insert → Open chart file** imports a new local copy; use **My charts** to reopen an existing folder chart. **Export → Editable .purl file** downloads a full-chart backup, including all layers, symbols, and settings. It ignores the selected-area checkbox and does not change which folder file autosave updates.

## Shortcuts

| Action | Shortcut |
| --- | --- |
| Draw / select / erase / pan | D / S / E / P |
| Line | L |
| Select tool | Escape, then S |
| Move selection | Arrow keys with Select active |
| Focus a drawing/erasing cell | Arrow keys with Pencil or Eraser active |
| Apply Pencil / Eraser to the focused cell | Space or Enter |
| Select whole rows | ⌘/Ctrl + Shift + Left or Right in Select |
| Select whole columns | ⌘/Ctrl + Shift + Up or Down in Select |
| Expand selection on one side | Shift + arrow keys with Select active |
| Draw / select / erase / pan after Escape | Escape, then D / S / E / P |
| Pick yarn and symbol | Alt-click |
| Switch to last-used color | Tab while the chart or palette is focused |
| Previous / next palette color | Shift–Up / Shift–Down in Pencil mode |
| Pan | P (or H), or hold Space and drag |
| Copy / cut / paste | ⌘/Ctrl C / X / V |
| Undo / redo | ⌘/Ctrl Z / ⌘/Ctrl Shift Z |
| Select all | ⌘/Ctrl A |
| Close menu; then deselect | Escape |
| Clear selected cells | Delete or Backspace |
| Save editable file | ⌘/Ctrl S |
| Zoom / fit | + / − / 0 |

For the Escape sequences, press the second key within two seconds. They clear the selection when switching tools, work after closing a cell menu, and do not run while typing. The B/M/H aliases remain available. D/S/E/P work without Escape as well.

Charts support up to 1,000 × 1,000 cells, 250 yarn colors, 200 stitch definitions, and 20 layers, subject to your device and browser storage limits. Imported projects are limited to 60 MB. SVG and tiled printing are best for very large charts.

Purl is an independent offline editor and does not import Stitch Fiddle’s private project format. Its readable source is embedded in the HTML file.

Version 1.23 · December 2026
