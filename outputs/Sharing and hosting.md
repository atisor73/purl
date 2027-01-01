# Sharing, importing, and hosting Purl

## Bringing a Stitch Fiddle chart into Purl

Stitch Fiddle offers downloadable charts, including vector formats and Excel exports. These are different from Purl's editable `.purl` format. Purl currently has no direct Stitch Fiddle SVG/XLSX importer. [Stitch Fiddle downloads](https://www.stitchfiddle.com/en/help/1pe3-3svb1t/download-print), [available export formats](https://www.stitchfiddle.com/en/premium/pricing).

For colorwork, the existing image importer is a useful route:

1. Obtain a clean PNG of the chart itself. A grid-free image without numbers, symbols, borders, or a legend is best. If Stitch Fiddle's download menu offers a pixel-only image, use that.
2. In Purl, choose **Insert → Import image**.
3. Turn off **Update rows when width changes**, then enter the original column and row counts exactly.
4. Use **Stretch to chart**, **Sharp (pixel art)**, and turn dithering off. Set the color count to cover the original palette. Automatic image import currently supports up to 32 colors.
5. Review the result, then use **Save file** or **Export → Editable .purl file**.

This recreates colorwork, not the original chart's structure. Image import does not recover yarn names, stitch definitions, cables, layers, repeats, or drawn-line objects. Grid lines and labels in the image can be mistaken for colors. Do not treat an image conversion as a lossless knitting-symbol conversion.

A dedicated SVG/XLSX importer could retain more information, but it needs a representative exported chart and its stitch key to establish how Stitch Fiddle encodes cells, symbols, and cables. The public integration documentation describes chart-creation links and sharing; it does not document a chart-data export endpoint. [Stitch Fiddle integrations](https://www.stitchfiddle.com/en/help/1pes-1xd7hq/integrations-api).

## Updating your existing Git repository

The source ZIP contains a top-level `Purl/` folder with source files, guides, built HTML, and a Pages-ready `docs/` folder. It contains no `.git` directory or Git history.

1. On the other device, commit your current work and pull any changes from GitHub before importing the update.
2. Unzip the source archive into a separate folder. Copy the **contents inside `Purl/`** into your existing repository, matching the corresponding folders. Merge folders and replace the intended project files; keep the existing repository folder itself and its `.git` directory or file. Git stores the repository's metadata through that `.git` location. [Git repository layout](https://git-scm.com/docs/gitrepository-layout).
3. If you changed the same files on that device, compare and merge those changes instead of blindly overwriting them. Preserve your custom `.gitignore` rules, `.github/` workflows, and any site configuration. Ordinary copying does not automatically merge code changes or remove obsolete files.
4. Review the Changes view in your Git client, or run `git status` and `git diff`. Test the app, then commit and push the update. [Git status](https://git-scm.com/docs/git-status), [Git diff](https://git-scm.com/docs/git-diff).

The included ZIP does not change your remotes, branches, or existing commits when copied this way. Your own uncommitted working files can still be overwritten, which is why the first commit and review matter. Personal chart files stay in your chart folder and browser storage; they are not part of this source update.

## Hosting the current editor

The generated HTML contains the application, styles, and drawing code. GitHub Pages can serve this static app from a public repository on GitHub Free. Hosting the app does not put users' chart files into that repository. [GitHub Pages overview](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

The source ZIP already includes `docs/index.html` and `docs/.nojekyll`. After copying the update into your existing repository:

1. Commit and push the updated files, including `docs/`.
2. Open the repository's **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose **main** (or your intended branch), choose **/docs**, then **Save**.
5. Wait for the deployment to finish; the Pages settings page shows the live site URL. [GitHub publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

For future source changes, run `python3 scripts/build.py`, then commit and push the updated source and `docs/`. The build produces both the downloadable HTML and an identical Pages copy automatically. Publishing the template `src/index.html` directly will not work: it needs the build's embedded scripts and styles. This project does not configure or publish your repository automatically.

If by “release” you mean a downloadable version, GitHub **Releases** is a separate feature: create a release/tag and attach `Purl — Offline Kit.zip`. Publishing a release does not enable the website. [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).

The hosted editor still uses each person's browser recovery storage and their chosen local folder. Each person chooses their own folder. A new website address has separate browser storage and remembered folder permissions, so users should choose their existing chart folder when moving from the downloaded app to the website. Direct folder saving is available in supporting desktop browsers such as Chrome and Edge over HTTPS. [File System Access documentation](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access).

An already loaded tab can edit without a connection, but the hosted version currently has no service worker guaranteeing an offline reload. Keep the downloadable HTML for dependable offline opening.

GitHub Pages alone supplies neither application accounts nor a private chart-storage backend. It also excludes commercial SaaS as a permitted primary use. If the plan is to sell accounts or storage after a free allowance, use a host intended for that app rather than building the paid service around GitHub Pages. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

## Accounts and “500 charts free”

Accounts, cloud saving, and quotas are not implemented in the current Purl release. They would be a separate addition: sign-in, per-user chart ownership, private file storage, a chart index, quota checks, and reconciliation between cloud and local edits.

| Approach | What you would manage | Cost model |
| --- | --- | --- |
| Hosted editor with local files | Publish the editor; users keep their files | No chart-storage or chart-download bill for the app owner. No built-in account sync. |
| Supabase | One service for sign-in, chart metadata, and private file storage | Free tier includes 50,000 monthly active users, 500 MB database, 1 GB file storage, and 5 GB uncached plus 5 GB cached egress. These are shared project allowances, not per-user quotas. Free projects can pause after a week of inactivity. [Supabase pricing](https://supabase.com/pricing). |
| Cloudflare R2 plus an application backend and sign-in | Object storage, authentication, metadata, and API integration | Standard storage includes 10 GB-month, 1 million write-class operations, and 10 million read-class operations monthly. Direct R2 egress is free; storage and operations above the allowance cost money. R2 does not provide your application's user accounts. [R2 pricing](https://developers.cloudflare.com/r2/pricing/). |

Cloudflare Workers can also serve the static frontend: static-asset requests are free and unlimited, with no additional asset-storage charge. Backend Worker requests have separate pricing. [Workers static-asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).

My recommendation is to share the local-storage edition first. If accounts are needed, Supabase is the simpler prototype; if avoiding file egress charges is the priority, R2 is a better fit for the chart files, with an auth/API layer alongside it. Neither is a promise of unlimited free private storage.

“500 charts” should be paired with a byte allowance. As an illustration, 500 files averaging 100 KB use about 50 MB per person; 100 such users use about 5 GB before backups or version history. Actual `.purl` files vary substantially: a fully filled 1,000 × 1,000 colorwork chart in the current test suite produces about 26 MB of compact JSON, so 500 charts of that size would be roughly 13 GB per person. Limit versions and save frequency as well as chart count if predictable storage and request usage matter.

To avoid paying for users' chart storage at all, keep files on their devices or in their own synchronized folders. A cloud service with accounts and automatic cross-device storage necessarily has someone providing and limiting those resources.

## Where Stitch Fiddle stores charts

Stitch Fiddle's privacy policy says its servers, databases, chart files, and backups are hosted by **TransIP in the Netherlands**. Its storage is therefore an operated server service, not browser-only persistence. [Stitch Fiddle privacy policy](https://www.stitchfiddle.com/en/legal/privacy).

Provider allowances and policies can change; the linked official pages are the references for current limits.
