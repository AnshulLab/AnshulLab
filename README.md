# AdaptStock

Living research desk for **firm-level climate adaptation** — abstracts, affiliations, data sources, methods, and replication links for PhD students, professionals, and professors.

## What it does

- **Live library** pulls recent papers from [OpenAlex](https://openalex.org) on page load (and reuses a 6-hour browser cache).
- Dedicated sweep of top economics & finance journals, plus filters for replication packages, maintenance/capital, extreme weather, developing economies, and macro / GE work.
- Each entry shows title, authors, **affiliations**, venue, abstract, heuristic **data** / **method** tags, and a replication link when OpenAlex indexes one.

## Run locally

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000`.

## Host on GitHub Pages (Student Developer Pack)

You already have the [GitHub Student Developer Pack](https://education.github.com/pack), which includes **GitHub Pro**. That means you can:

1. Keep this **repository private** (source code not public).
2. Still enable **GitHub Pages** from the private repo.

**Important privacy note:** Once Pages is turned on, the **website URL is public** (anyone with the link can open it). Private repo ≠ private website. For a login-only private site, keep using the Cursor/Grok Build private app until you are ready for a public URL.

### Enable Pages when you are ready

1. (Optional) Make the repo private: **Settings → General → Danger zone → Change repository visibility → Private**.
2. **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Branch: `main` / folder: `/ (root)` → **Save**.
5. After a minute, open the site at:
   `https://anshullab.github.io/AnshulLab/`  
   (exact URL is shown on the Pages settings screen).

This repo already has `index.html` at the root and a `.nojekyll` file so GitHub serves the static files as-is.

## Stack

Static HTML / CSS / JS. No build step. No API keys for the public OpenAlex feed.
