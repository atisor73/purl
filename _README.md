# Purl

A self-contained, offline knitting chart editor focused on colorwork. Open the HTML file in a browser; there is no account, server, installation step, or network dependency.



![](screenshot.png)



## Use it

Open [Purl — Offline Knitting Studio.html](outputs/Purl%20%E2%80%94%20Offline%20Knitting%20Studio.html). For direct folder saving, use desktop Chrome or Edge.

Choose **My charts → Choose folder**, select or create a chart folder, and allow file access. Each chart autosaves to one editable `.purl` file. **Save file** updates it immediately. **My charts → Export entire collection** downloads a library backup. Reconnect access through My charts when requested. Other browsers retain the browser-autosave/download workflow.

Click the sidebar button before Edit to use the fixed 40px strip of square colors down the left edge and give the chart almost the full window width. Double-click a swatch to edit its color with a hue bar and saturation/brightness rectangle; right-click a swatch to delete it and choose a yarn to merge it into. Expand the palette to restore stitch symbols, layers, and grid settings.

My charts offers compact **List** and **Previews** views, with **Open**, **Make copy**, **Rename**, and **×** on each list row. Preview cards keep these actions in a **⋯** menu. Double-click a chart name in either view to rename it. Copies have separate files; renaming also updates the `.purl` filename. Names already in use get a numbered suffix. **New chart** asks for exact column and row counts.

Use **Pan (H)** or drag outside the chart to move it. With Select active, click or drag to select quietly. Arrow keys move the selection one cell; Shift-arrow expands it by one row or column on that side, without moving stitches. Right-click inside the selection to open its action menu, including row and column deletion. Right-click works with any tool and preserves an existing selection. Pencil paste uses the last clicked cell as its top-left destination. Selections never restrict where Pencil or Eraser can draw. When deleting a yarn, choose its replacement from color squares, then confirm with **Merge & delete**. **Tab** switches back to the last-used yarn color. In Pencil mode, **Shift–Up/Down** chooses the previous/next palette color, stopping at either end. Zoom buttons and +/− use gentle 6% steps; trackpad zoom follows gesture distance. The selection menu adds rows above/below or columns left/right with a count; insertion keeps both endpoints of existing drawn lines at their original coordinates.

The stitch palette includes 12 left/right knit-over-purl cable variants: 1/1, 2/1, 2/2, 3/1, 3/2, and 3/3. Dots mark the purl stitches; the first count is knit stitches and the second is purl stitches. Older charts gain these definitions without replacing customized symbols. Canvas, SVG, PNG, and PDF share the same cable drawings. Common cable definitions were checked against the [Craft Yarn Council reference](https://www.craftyarncouncil.com/standards/knit-chart-symbols).

See [Start here](outputs/Start%20here.md) for the complete user guide.



## Share it

Share this repository, the generated HTML alone, or the offline kit. Each person chooses their own folder. No absolute paths, usernames, API keys, browser profiles, or personal chart folders are included in the app. The HTML does not contain your saved library; charts remain in your selected folder and browser recovery storage. Share `.purl` files separately when you intend to share charts.

The `work/` and `test-results/` directories contain local development artifacts and are ignored. Personal chart storage should live outside the code repository; `charts/` is also ignored. The two charts under `outputs/Example charts/` are bundled examples.
