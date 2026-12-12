# Website

Portfolio site for photographs and artworks. Plain HTML, CSS and JavaScript: no build step, hosted on GitHub Pages.

- Computers and tablets in landscape: series rows on the home page, each series opens as a horizontal row.
- Phones and upright tablets: the same content stacked vertically.

## Editing (the portal)

Open `/admin/` on the live site (for example `https://<your-domain>/admin/`).

First time on each device:
1. GitHub › Settings › Developer settings › Personal access tokens › Fine-grained tokens › Generate new token.
2. Repository access: only this repository. Permissions › Contents: Read and write. Expiry: 1 year.
3. Paste the token into the portal. It is stored in that browser only.

In the portal you can edit the site name, about text and contact details; add, rename, reorder, hide and delete series; add images (resized in the browser to 2400 px and an 800 px thumbnail), reorder them, caption them and remove them. **Publish** sends everything as one commit; the live site updates about a minute later.

## Files

| Path | What |
|---|---|
| `index.html`, `assets/` | The site |
| `content/site.json` | All text and the list of works (edited by the portal) |
| `images/<series>/` | Web images (`wXX.jpg`) and thumbnails (`wXX-t.jpg`) |
| `admin/` | The portal |
| `CNAME` | Your custom domain (added when you set it up) |

Fonts: Inter Tight and IBM Plex Mono, self-hosted, SIL Open Font Licence (see `assets/fonts`).

Keep full-resolution masters off GitHub: the portal uploads web sizes only.
