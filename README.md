# AdaptStock

Living research desk for **firm-level climate adaptation** — abstracts, data sources, and methods for PhD students, professionals, and professors.

## What it does

- **Live library** pulls recent papers from [OpenAlex](https://openalex.org) on page load (and reuses a 6-hour browser cache).
- Each entry shows title, authors, venue, abstract, plus heuristic **data** and **method** tags inferred from the abstract.
- **Maintenance track** spotlights curated papers on capital durability, maintenance, and firm capital responses to climate risk.
- Filters for maintenance/capital, extreme weather, developing economies, and macro / GE work.

## Run locally

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000`.

## Stack

Static HTML / CSS / JS. No build step. No API keys for the public OpenAlex feed.
