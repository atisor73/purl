# Purl

A self-contained, offline knitting chart editor focused on colorwork. Open the HTML file in a browser. There is no account, server, installation step, or network dependency. Files are created, stored, and managed locally. It is recommended to back-up your .purl files to GoogleDrive. 



![](screenshot.png)

## Use it

- Open [Purl — Offline Knitting Studio.html](outputs/Purl%20%E2%80%94%20Offline%20Knitting%20Studio.html). For direct folder saving, use desktop Chrome or Edge.

- Choose **My charts → Choose folder**, select or create a chart folder, and allow file access. Each chart autosaves to one editable `.purl` file.
- New charts support up to **1,000 columns × 1,000 rows**.

- Use **D / S / E / P** for Draw / Select / Erase / Pan, directly or after Escape. 
- Tab switches between previously used colors.

- Export options: PDF, PNG, CSV, .purl. By default, PDF fits A4 page with ¾ inch margins. Options to set page direction to rotate chart for better fit.
- **My charts → Export entire collection** downloads a library backup.

- If you make edits to code, run `python3 scripts/build.py` to re-build HTML and GitHub Pages
