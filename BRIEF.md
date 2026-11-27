# Herbarium: build brief

**Owner:** Graeme (Blackheath, Blue Mountains NSW)
**Reference implementation:** `reference/artifact-index.html`, a working single-file app that runs inside Claude as an artifact.
**Goal:** the same app as a standalone static site on GitHub Pages, using Graeme's own Claude API key, with two new features: several gardens in one app (a landscaper might keep 20 client gardens), and sub-areas shown on the site plan as 2A, 2B and so on.

## 1. What the app is

A garden catalogue that works like PictureThis, presented as a herbarium: each plant is a mounted specimen sheet with a typed label. Graeme already uses it on his own garden. It does the following, and all of it must keep working:

- **Identify a plant** from one to three photos. Claude returns a full plant sheet: names (handling cultivars and hybrids correctly, with a parentage line, for example *Grevillea* 'Robyn Gordon', not its parent species), family, origin, native or weed status, care, size, flowering months and colour, toxicity, monthly tasks, a health reading and an interesting fact. A confidence figure and alternatives are shown when Claude is unsure.
- **The catalogue:** cards with accession numbers (No. 0001…), search, filters (zone, in flower, needs attention), sorting, and grouping by zone and sub-area. Example sheets appear only while the catalogue is empty.
- **The plant sheet:** photos, label, every section above, health checks over time (add a photo and Claude assesses it), *Ask Claude about this plant* (streamed answer), rename, notes, zone and spot, removal.
- **Flowering calendar:** what flowers in each month, plus jobs for the month.
- **Planting ideas:** one or two photos of a spot (the second is an opposite view for context only). Claude reads the spot and suggests plants, with a wish list and "See photos" links to Google Images.
- **Garden zones:** photograph a site plan or a sketch and Claude proposes zones with approximate marker positions. The gardener corrects them before saving. Each zone can have photos, from which Claude records light, soil, moisture and shelter, and these conditions feed every later plant prompt for plants in that zone. A full-screen plan viewer has zoom, a zone list, select, open, and moving markers by tapping or dragging.
- **Sub-areas:** a second level under a zone (for example "North-east boundary border › Section 3"). They can be added by name or as numbered sections, and a zone can be moved under another with "Part of". A sub-area borrows its parent's conditions until it has photos of its own. Removing a sub-area moves its plants up to the parent; removing a zone removes its sub-areas and leaves the plants unplaced. One level deep only, at most 24 per zone.
- **Garden details:** catalogue name, place and climate notes, which every prompt uses. Also a **Download a backup** button (see section 6).

Read the reference source before planning. Everything above lives in that one file.

## 2. What's in this folder

| Path | What it is |
|---|---|
| `AGENTS.md` | Standing rules. Loaded automatically. |
| `BRIEF.md` | This specification. |
| `reference/artifact-index.html` | The working app as published in Claude. Read-only. |
| `reference/runtime-mock.js` | The test double used to test the reference: it shows the exact `window.claude` API the app calls, with canned replies. |
| `samples/sample-backup.json` | A small backup in the artifact's format, made from test data. It has three photos and one deliberately missing photo id. |
| `data/` | Graeme puts his real backup here for testing the import. Never commit it. |

## 3. Approach: port by replacing the runtime

The reference talks to its host only through `await window.claude.use(name)`, which returns a namespace or `null`. Build `js/runtime.js` that provides the same interface on top of the Anthropic API and IndexedDB. The app code then moves across with very few changes, which keeps regressions low. This is the recommended approach. If you want to depart from it, explain why in your Milestone 1 plan.

Split the reference into `index.html`, `css/app.css` and `js/app.js` by cutting and pasting, without rewriting. Then add `js/runtime.js` and load it before `app.js`.

### 3.1 What the app calls (everything `runtime.js` must provide)

**`sample`** asks Claude.
- `sample(prompt, {onText, signal, cache:false})` resolves `{text, truncated}`. It streams, and calls `onText({text})` with the text **so far** (cumulative) as it arrives. Used by *Ask Claude*.
- `sample.json(prompt, {images, signal})` resolves a parsed JSON object. `images` is an array of JPEG Blobs. Used for identification, health checks, planting ideas, reading the plan and reading zone photos.
- `sample.limits()` resolves `{images:{maxCount: n}}`. Return 3.
- Errors are thrown as objects with a `code`. The app's `sampleCopy()` turns codes into messages. Map API outcomes like this:

| API outcome | `code` |
|---|---|
| No key set | `no_key` (new: add a `sampleCopy` case saying "Add your Claude API key in Settings to use photo identification." with a link that opens Settings) |
| HTTP 401 or 403 | `bad_key` (new: "Claude refused the API key. Check it in Settings.") |
| HTTP 429 | `rate_limited` |
| HTTP 400 mentioning an image | `image_rejected` |
| `stop_reason` of `refusal` | `refused` |
| Reply that won't parse as JSON, or is empty | `invalid_json` / `empty_completion` |
| Aborted through `signal` | `cancelled` |
| Anything else (network, 5xx, 529 overloaded) | `unavailable` |

**`db`** is a small Firestore-like document store.
- `db.collection(path).doc(id).set(obj)` and `.delete()`
- `db.collection(path).onSnapshot(next, onError)`: call `next({docs:[{id, data:()=>obj}], metadata:{fromCache:false}})` now and after every change to that collection.
- `db.doc(path).set(obj)`, `.delete()`, `.onSnapshot(next, onError)`: the snapshot is `{exists, id, data:()=>obj}`.
- Collections used: `plants`, `zones`, `beds`. Documents used: `meta/garden`, `meta/plan`.
- Throw `{code:'quota_exceeded'}` when IndexedDB reports a quota error.

**`assets`** stores photos.
- `assets.upload(blob, {type})` resolves `{id}`. `assets.delete(id)`.
- The reference shows a stored photo by building the URL `'/_blob/' + id` in about six places (search the source for `/_blob/`). Replace each one with `photoURL(id)`. The runtime keeps a map from id to object URL for the open garden, fills it from IndexedDB **before** the app starts, and adds to it on upload. This works on GitHub Pages and from a local server without a service worker.

**`user`**: `user.can('data.write')` resolves `true`.

**`downloads`**: `downloads.save({filename, data})` saves a Blob or string with a temporary `<a download>` link and resolves `{status:'saved'}`.

### 3.2 Calling Claude

- `POST https://api.anthropic.com/v1/messages` with headers `x-api-key`, `anthropic-version: 2023-06-01`, `content-type: application/json` and `anthropic-dangerous-direct-browser-access: true`. The last header is what allows a browser to call the API directly.
- Photos go as base64 `image` content blocks (`media_type: image/jpeg`). The reference resizes photos to 1600 px on the long edge. Change that to 1568 px, the size the API works with natively.
- For `sample.json`, add to the end of the prompt: "Reply with one JSON object only, with no code fences and no commentary." Parse defensively: strip code fences, take the text from the first `{` to the last `}`, then `JSON.parse`.
- Use `max_tokens` of 8000 for JSON calls (plant sheets are long) and 2000 for *Ask*.
- *Ask* streams with `stream: true`. Parse the server-sent events and accumulate the text deltas.
- Pass the `signal` through to `fetch` so Stop buttons work.
- Default model `claude-sonnet-5-5`. Check the current model names at https://docs.claude.com before hard-coding the list.

### 3.3 Settings

Add a Settings dialog, opened from the header beside Garden details:

- **Claude API key:** a password field with Show, Save, **Test key** (one tiny request, reporting success or the error) and **Forget key**. Under it: "Your key is kept in this browser only. Anyone who uses this browser profile can use it. Set a monthly spending limit in the Anthropic Console." Link to https://console.anthropic.com.
- **Model:** a select with the current Sonnet, Opus and Haiku models, Sonnet the default, and a one-line note on the trade-off (Opus is most accurate and costs most; Haiku is cheapest).
- **Demo mode:** a toggle (see 3.4).
- **Storage:** space used and available, from `navigator.storage.estimate()`.

The key and settings live in `localStorage` under one prefix, for example `herbarium.settings`. They never go into backups or exports.

### 3.4 Demo mode

A Settings toggle, also switched on by opening the app with `?demo`. In demo mode `sample` returns canned answers after a short delay instead of calling the API. Adapt the replies in `reference/runtime-mock.js` and add one for *Ask*. Show a slim "Demo mode: answers are made up" bar while it is on. Use demo mode for all automated and browser testing.

### 3.5 Storage

IndexedDB, one database (for example `herbarium`), with these object stores: `gardens`, `docs` (key `[gardenId, collection, id]`, which holds plants, zones, beds and the meta documents) and `photos` (key `id`, value `{id, gardenId, blob, type, createdAt}`). Call `navigator.storage.persist()` on first run.

## 4. Feature: several gardens

Graeme's case is a landscaper with about 20 client gardens. Each garden is a complete, separate catalogue.

**Data.** A `gardens` record: `{id, name, place, climate, client:{name, phone, email, address}, notes, createdAt, lastOpened, lastBackup, archived}`. `name`, `place` and `climate` take over from the artifact's `meta/garden` document. Plants, zones, beds, the plan and photos all belong to one garden. Accession numbers count per garden.

**Switching.** The runtime scopes every `db` and `assets` call to the active garden. Switching gardens can set the active garden id in `localStorage` and reload the page. That is simple and acceptable, because the app subscribes to its collections once at start-up.

**The Gardens page** (`#gardens`, linked from the header as the current garden's name with a "Change garden" control):
- A card per garden: cover picture (plan thumbnail, otherwise the first plant photo, otherwise the procedural sprig the app already draws), garden name, place, client name, number of plants and zones, and when it was last opened. Newest opened first.
- A search box that matches the garden name, place and client name.
- **New garden:** name and place required; climate notes, client details and notes optional.
- Per garden: Open, Edit details, Download a backup, Archive or restore (archived gardens sit in a collapsed list at the bottom), and Delete. Delete uses the app's usual two-step in-page confirmation, states how many plants and photos will go, and removes the garden's photos too.
- **Import a backup** creates a new garden from a backup file (section 6). It never overwrites an existing garden.
- If a garden hasn't been backed up for 30 days, its card says so.

**Start-up.** With no gardens, show a short welcome with New garden and Import a backup. With one or more, open the last garden used. A person with only one garden should hardly notice the feature: the header shows the garden's name with a small "Change garden" link.

**Garden details** keeps its dialog but edits the active garden's record, client details included. Prompts keep using that garden's place and climate exactly as they do now.

## 5. Feature: sub-areas on the plan, labelled 2A, 2B…

Graeme asked whether sub-areas on the plan would get out of hand. They would if every one were always shown: six zones with six sections each is 36 more markers on a small plan. So sub-area markers appear only when they're wanted.

**Labels.** Main zones keep their numbers (1, 2, 3…, in zone order). A sub-area is labelled with its parent's number plus a letter: 2A, 2B, 2C. This replaces the current "2.1" style everywhere: zone cards, the specimen label, the plan, the chip lists and the catalogue headings.
- Letters are **stable**. Store a `letter` field on each sub-area and give a new one the first unused letter from A to X (24, the existing limit). Removing 2B does not rename 2C, because Graeme may have written "2C" in his notes or on a plant tag.
- Existing sub-areas without a letter get one on first load, in their current order, and it is saved.
- If a sub-area moves to a different parent, it gets the first free letter there.

**Positions.** Sub-areas may now have `x` and `y` like main zones. Two changes to existing behaviour:
- `saveZone()` currently deletes `x` and `y` when a zone becomes a sub-area. Keep them instead.
- `savePlan()` (reading a new plan) clears the positions of zones that are not in the new reading. When a new plan is read, also clear **all** sub-area positions, because they were placed on the old picture, and say so in the confirmation toast: "Sub-area markers were cleared. Place them again on the new plan."

**The small plan preview** on the Zones page: main zone markers only, as now.

**The full-screen plan viewer:**
- Main zone markers as now. Sub-area markers are smaller and visually secondary: a white or paper fill with a green (`--gum`) border and text, showing "2A". Keep a hit area of at least 36 px around each, even though the visible marker is smaller.
- A three-way control in the viewer bar: **Sub-areas: Selected zone · All · None**, defaulting to Selected zone and remembered on the device.
  - *Selected zone:* when zone 2, or any of its sub-areas, is selected, 2A to 2F are shown. Every other sub-area marker is hidden.
  - *All:* every placed sub-area marker is shown.
  - *None:* main zones only.
- The chip list groups each zone's sub-areas after it, as smaller chips ("2A By the gate"), following the same rule (only the selected zone's, all, or none).
- Selecting a sub-area chip works like a main zone: Open it, Move its marker, or Put it on the plan if it has no position yet. Placing starts tap-to-place mode. Don't drop the marker at a default spot. Dragging works as for main zones.
- When zoomed in, keep markers at a constant screen size so they separate as the plan grows.

**The sub-area page** gets a **Mark it on the plan** button when a plan exists. It opens the viewer with that sub-area selected, in tap-to-place mode if it has no position yet. If it has a position, show a small crop of the plan centred on its marker at the top of the page (nice to have; skip if it costs a lot).

## 6. Backup format and import

The artifact now has a **Download a backup** button (Garden details), so Graeme can move his real catalogue across. The file is JSON:

```json
{
  "format": "blackheath-herbarium-backup",
  "version": 1,
  "exportedAt": "2026-11-27T08:16:35.692Z",
  "garden": {"name": "...", "place": "...", "climate": "..."},
  "plan": {"thumb": "data:image/jpeg;base64,...", "north": "...", "summary": "...", "readAt": "2026-11-16", "photo": {"id": "abc"}} ,
  "zones": [{"id": "z1", "name": "...", "parentId": "z0", "photos": [{"id": "def", "date": "..."}], "...": "..."}],
  "plants": [{"id": "p1", "acc": 2, "zoneId": "z1", "thumb": "data:...", "photos": [{"id": "ghi", "date": "..."}], "...": "..."}],
  "beds": [{"id": "b1", "zoneId": "z1", "thumb": "data:...", "photo": {"id": "jkl"}, "...": "..."}],
  "photos": {"abc": "data:image/jpeg;base64,...", "def": "data:..."},
  "missingPhotos": ["xyz"]
}
```

- Documents carry their own `id`. Field names match the reference app exactly, so the app reads them unchanged.
- `photos` maps each photo id to a data URL. A photo id may appear in `missingPhotos` instead, if the artifact couldn't read it. The app must cope with that: show the thumbnail if there is one, otherwise the sprig.
- `plan` may be `null`. Any list may be empty.

**Import** (Gardens page, Import a backup):
1. Validate `format` and `version`, and show a clear message for anything else.
2. Show a summary before importing: garden name, numbers of plants, zones, sub-areas, ideas and photos, and how many photos are missing. Offer Import and Cancel. Let the person change the garden name first (it may clash with an existing one).
3. Create a new garden. **Give every document and photo a new id** and rewrite the references to match: `plant.zoneId`, `zone.parentId`, `bed.zoneId`, every `photos[].id` and `photo.id`. Importing the same file twice must give two independent gardens.
4. Store photos as Blobs, not data URLs.
5. Run the sub-area letter migration from section 5.

**Export** in the standalone app writes the same format at `version: 1`, with an extra top-level `gardenRecord` holding the client details and notes. Import must accept files with or without it. Also offer **Download all gardens** on the Gardens page: `{"format":"herbarium-library","version":1,"gardens":[<backup>, ...]}`, which Import also accepts (importing each garden inside it). Record `lastBackup` on the garden after a successful export.

## 7. GitHub and hosting

- Repository layout:

```
index.html
css/app.css
js/runtime.js
js/app.js
js/demo.js        (canned answers for demo mode)
README.md
.gitignore        (data/, *-backup-*.json except in samples/)
AGENTS.md  BRIEF.md  reference/  samples/
```

- Publish with GitHub Pages from the `main` branch root. The app must work at a sub-path such as `https://<user>.github.io/herbarium/`, so use relative URLs only.
- `README.md`: what the app is, a screenshot, how to get an API key and set a spending limit, that all data stays in your browser and how to back it up, and how to run it locally.
- Ask Graeme whether the repository is public or private, and which licence he wants, before creating it.

## 8. Milestones

Stop after each one (see `AGENTS.md`).

### Milestone 1: faithful port, one garden
Split the reference into files, build `runtime.js` (API calls, IndexedDB, photos, downloads), Settings and demo mode.
**Done when:**
- With demo mode on and nothing stored, the app opens to the empty catalogue with example sheets.
- In demo mode, these all work and survive a reload: identify a plant with three photos; add a health check; *Ask* streams an answer; rename; notes; flowering calendar; planting ideas with two photos; read a site plan, correct and save the zones; plan viewer zoom, select, move and drag; zone photos producing conditions; sub-areas added by name and as five numbered sections; moving plants into sub-areas; removing a sub-area and then a zone.
- Photos display after a reload, and deleting a plant deletes its photos from IndexedDB.
- No key and demo mode off: browsing works, and photo actions show the "add your key" message.
- A real key: **Test key** succeeds. Graeme runs one real identification himself.
- No console errors. Checked at 390 px and 1280 px wide, light and dark.

### Milestone 2: backup import and export
**Done when:**
- `samples/sample-backup.json` imports: two plants, two zones (one a sub-area of the other), one idea, the plan, three photos, and one missing photo handled without errors.
- Graeme's real backup in `data/` imports, and plant, zone and photo counts match the artifact.
- Exporting and re-importing gives an identical garden apart from ids.

### Milestone 3: several gardens
**Done when:**
- Three gardens with different places hold separate plants, zones, plans and accession numbers. Switching between them shows only that garden's data.
- Prompts use the active garden's place and climate (check the prompt text in demo mode).
- Search, archive, restore and delete work. Delete removes that garden's photos and nothing else.
- With 25 gardens, the Gardens page is quick and usable on a phone.

### Milestone 4: sub-areas on the plan
**Done when:**
- Sub-areas show as 2A, 2B… everywhere the old "2.1" labels appeared, and letters stay put when a sibling is removed.
- In the viewer: Selected zone, All and None behave as described; sub-area markers can be placed, moved and dragged; the setting is remembered.
- Reading a new plan clears sub-area positions and says so.
- A plan with six zones and 30 placed sub-areas stays readable in Selected zone mode on a phone.

### Milestone 5: GitHub Pages and polish
**Done when:**
- The site runs from its GitHub Pages address at a sub-path, with the key entered there.
- The README is complete, and `git log` shows no key and no `data/` file anywhere in history.

## 9. Out of scope for now

Accounts, syncing between devices, sharing a garden with a client online, a service worker or offline install, and any server. Graeme will ask for these separately if he wants them.
