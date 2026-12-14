# Herbarium

A standalone garden catalogue presented as a botanical herbarium: each plant is a mounted specimen sheet with a typed label, accession number, flowering calendar, seasonal jobs, health history, and site-plan zones. Built in plain HTML, CSS, and JavaScript with no frameworks, no build step, and no backend server—powered by your own Claude API key directly from the browser.

![Herbarium catalogue showing the masthead, Add a plant intake, and mounted example specimen sheets](docs/screenshot.png)

**Live site:** <https://matchmetric.github.io/Herbarium/>  
**Try it without an API key (Demo mode):** <https://matchmetric.github.io/Herbarium/?demo>

## What it does

- **Identify plants from photos:** upload one to three photos and Claude writes a complete specimen sheet—common and botanical names (including cultivars, hybrids, and parentage), family, origin, native or environmental-weed status, climate-specific care, flowering months and colour, toxicity, monthly tasks, a health reading, and an interesting fact. When Claude is unsure, it shows its confidence and look-alike alternatives.
- **Catalogue & flowering calendar:** browse accessioned specimen sheets (`No. 0001…`), search, filter by zone, in flower, or needs attention, group by zone and sub-area, and view a 12-month flowering chart alongside jobs for this month and next.
- **Health checks & Ask Claude:** add follow-up photos over time to track a plant's health, or ask questions about a specific plant with streamed answers tailored to your garden's climate and zone conditions.
- **Planting ideas:** photograph a garden spot (with an optional opposite view for light and depth) to get five plant suggestions suited to the spot, your climate, and what you already grow, complete with a wish list.
- **Garden zones, sub-areas & site plan:** photograph a site plan or hand sketch to place numbered main zones (`1`, `2`, `3…`) and lettered sub-areas (`2A`, `2B`, `2C…`). Record zone conditions from photos so every later plant prompt knows that zone's light, soil, moisture, and shelter.
- **Several gardens:** keep separate catalogues for multiple gardens (including client details and notes), search and archive gardens, and switch cleanly between them.

## Getting a Claude API key & setting a spending limit

To use live photo identification, health checks, planting ideas, plan reading, and *Ask Claude*, you need an Anthropic API key:

1. Sign in to the [Claude Console](https://platform.claude.com/settings/keys) and create an API key under **API keys**.
2. **Set a monthly spending limit** in the Claude Console under **Limits** / **Billing** before using the key in a browser, so usage can never exceed your budget.
3. Open Herbarium, click **Settings** in the header, paste your key, click **Save**, and click **Test key** to confirm it works.
4. Choose your model in **Settings**: **Claude Sonnet 5.5** (default balance), **Claude Opus 5.5** (most accurate, costs most), or **Claude Haiku 5.5** (cheapest).

Your API key is kept in `localStorage` in that browser profile only—never sent to any third-party server and never included in backups. Anyone who uses that browser profile can use the stored key; click **Forget key** in Settings to remove it at any time.

To explore the interface without spending anything, switch on **Demo mode** in Settings or open the app with `?demo`.

## Privacy, storage & backups

- **Everything stays in your browser:** gardens, plants, zones, planting ideas, and full-size photos are stored locally in IndexedDB on your device. There are no accounts and no cloud sync.
- **Back up a single garden:** open **Garden details** (or the garden's card on **Change garden**) and click **Download a backup**. This saves one `.json` file containing the garden's records, site plan, and photos.
- **Back up all gardens:** open **Change garden** and click **Download all gardens** to save your entire library in one `.json` file.
- **Restore or move to another device:** open **Change garden** and click **Import a backup** to import either a single-garden backup or a full-library backup as new independent garden(s).

## Running it locally

Serve the repository root with any static HTTP server (opening `index.html` directly via `file://` is not recommended because browsers restrict IndexedDB and storage APIs across file URLs):

```bash
# Python 3
python -m http.server 8000

# or Node.js
npx serve .
```

Then open <http://localhost:8000/> (or <http://localhost:8000/?demo> for Demo mode).

## Licence

Copyright © 2026 Graeme Smith. All rights reserved. See [LICENSE](LICENSE).
