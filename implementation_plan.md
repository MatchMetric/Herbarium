# Milestone 1 Implementation Plan — Faithful Port, One Garden

## Goal

Port `reference/artifact-index.html` into a standalone static web app (no frameworks, no build step, no runtime dependencies, relative URLs only) backed by the Anthropic Messages API and IndexedDB, with a Settings dialog and Demo mode. Keep the existing layout, typography, colours, light/dark themes, Australian English copy, and Claude prompts intact, and leave `reference/` untouched.

## Architecture: Replace the Runtime

Follow `BRIEF.md` Section 3: split `reference/artifact-index.html` by cutting and pasting into `index.html`, `css/app.css`, and `js/app.js`, and provide `window.claude.use(name)` in `js/runtime.js` so `js/app.js` moves across with minimal, auditable changes.

### File Layout (Milestone 1)

| File | Purpose |
|---|---|
| `index.html` | HTML shell from `reference/artifact-index.html` with relative links to `css/app.css` and scripts `js/demo.js`, `js/runtime.js`, `js/app.js` in order. Adds a `Settings` button beside `Garden details`, a slim `#demo-bar` notice, and `<dialog id="settings-dlg">`. |
| `css/app.css` | Styles cut-and-pasted verbatim from `reference/artifact-index.html`, plus matching styles for `#settings-dlg` and `#demo-bar` using the existing CSS variables (`--paper`, `--sheet`, `--ink`, `--ink-2`, `--line`, `--gum`, `--stone`, `--waratah`, `--ok`, `--bad`) so light and dark themes work automatically. |
| `js/demo.js` | Canned Demo mode replies built directly from the exact JSON shapes written in each matching prompt in `js/app.js`, plus streamed *Ask Claude* answers and short abortable delays. |
| `js/runtime.js` | Implements `window.claude.use('db' \| 'sample' \| 'assets' \| 'user' \| 'downloads')`, `window.photoURL(id)`, Settings persistence (`localStorage`), IndexedDB storage with an in-memory collection cache, Anthropic Messages API calls (JSON + SSE streaming), and API key testing. |
| `js/app.js` | Script cut-and-pasted from `reference/artifact-index.html` with only the minimal targeted changes listed below. |

---

## Component Details

### 1. Storage (`js/runtime.js` — IndexedDB + In-Memory Collection Cache)

- Single IndexedDB database `herbarium` (version 1) structured for Milestones 1–3:
  - `gardens` store (`keyPath: 'id'`): seeds a single active garden record (`id: 'default'`) in Milestone 1 so later multi-garden work needs no schema migration.
  - `docs` store (`keyPath: ['gardenId', 'collection', 'id']`, indexes `by_collection` on `['gardenId', 'collection']` and `by_garden` on `'gardenId'`): holds collections `plants`, `zones`, `beds`, and `meta` (`meta/garden`, `meta/plan`).
  - `photos` store (`keyPath: 'id'`, index `by_garden` on `'gardenId'`): holds `{id, gardenId, blob, type, createdAt}`.
- Call `navigator.storage?.persist?.()` on first run.
- **In-memory copy & pre-resolve notifications**:
  - During runtime init (awaited inside `window.claude.use(...)` before `db` resolves), load all `docs` for the active garden from IndexedDB into an in-memory `Map<collection, Map<id, obj>>`.
  - `db.collection(coll).onSnapshot(next, onError)` and `db.doc('meta/garden' | 'meta/plan').onSnapshot(next, onError)` subscribe and emit immediately from the in-memory copy (`{docs: [{id, exists: true, data: () => clone(obj)}], metadata: {fromCache: false}}` for collections; `{exists, id, data: () => clone(obj)}` for documents).
  - `set(obj)` and `delete()` write to IndexedDB in the same call, then update the in-memory map and **synchronously notify all matching `onSnapshot` subscribers before the returned Promise resolves**. This ensures callers like `saveDraft()` (which sets `location.hash = 'p-' + p.id` and calls `render()` immediately after `await savePlant(p)`) always find the new plant in `S.plants`, while leaving the in-memory cache untouched if an IndexedDB write fails.
  - IndexedDB `QuotaExceededError` rejects with `{code: 'quota_exceeded'}`; other IndexedDB failures reject with `{code: 'unavailable', storage: true}` so `app.js` separates storage errors from Claude API errors.

### 2. Photos (`js/runtime.js` — `assets` + `photoURL`)

- During runtime init (awaited before `db`/`assets` resolve so object URLs exist before `app.js` renders): load all `photos` for the active garden from IndexedDB, call `URL.createObjectURL(blob)` for each, and store them in an in-memory `Map<id, objectUrl>`.
- Expose `window.photoURL(id)` returning the cached object URL (or `''` if missing).
- `assets.upload(blob, {type})`: generates an id, writes `{id, gardenId, blob, type, createdAt}` to the `photos` store, caches its object URL, and resolves `{id}`.
- `assets.delete(id)`: deletes the record from `photos`, revokes the object URL, and removes it from the map.

### 3. Claude API (`js/runtime.js` — `sample`, `user`, `downloads`)

- Endpoint: `POST https://api.anthropic.com/v1/messages`
- Headers: `x-api-key`, `anthropic-version: 2023-06-01`, `content-type: application/json`, `anthropic-dangerous-direct-browser-access: true`.
- `sample.limits()` resolves `{images: {maxCount: 3}}`.
- **`sample(prompt, {onText, signal, cache: false})`** (*Ask Claude*):
  - `max_tokens: 2000`, `stream: true`, forwards `signal` to `fetch`.
  - Parses SSE `data:` frames, accumulates `content_block_delta` text deltas, calls `onText({text})` cumulatively, checks `stop_reason === 'refusal'` and `stop_reason === 'max_tokens'` (`truncated: true`), and resolves `{text, truncated}`.
- **`sample.json(prompt, {images, signal})`**:
  - Converts JPEG Blobs to base64 `image` blocks (`media_type: 'image/jpeg'`), appends `"Reply with one JSON object only, with no code fences and no commentary."`, uses `max_tokens: 8000`, forwards `signal` to `fetch`.
  - Parses defensively: strips code fences and slices from the first `{` to the last `}` before `JSON.parse`.
- **Error code mapping**:
  - No API key -> `no_key`
  - `AbortError` -> `cancelled`
  - HTTP 401 / 403 -> `bad_key`
  - HTTP 429 -> `rate_limited`
  - HTTP 400 mentioning an image -> `image_rejected`
  - `stop_reason === 'refusal'` -> `refused`
  - Empty reply / invalid JSON -> `empty_completion` / `invalid_json`
  - Network error, 5xx, 529 overloaded, other -> `unavailable`
- **`user` & `downloads`**:
  - `user.can('data.write')` resolves `true`.
  - `downloads.save({filename, data})` downloads via a temporary `<a download>` element and resolves `{status: 'saved'}`.

### 4. Settings Dialog & `localStorage`

- Stored under `localStorage['herbarium.settings']` as `{apiKey, model, demo}` (never written to IndexedDB or backups).
- Opened from a **Settings** button in the masthead beside **Garden details** (and from the inline Settings link on `no_key` / `bad_key` errors and the `#demo-bar`).
- Controls:
  - **Claude API key**: password input with **Show / Hide**, **Save**, **Test key** (sends a minimal 1-token request and shows success or the mapped error inline), and **Forget key**.
  - Privacy note underneath: *"Your key is kept in this browser only. Anyone who uses this browser profile can use it. Set a monthly spending limit in the Anthropic Console."* with a link to `https://console.anthropic.com`.
  - **Model** select:
    - `claude-sonnet-5-5` — Claude Sonnet 5.5 (default)
    - `claude-opus-5-5` — Claude Opus 5.5
    - `claude-haiku-5-5` — Claude Haiku 5.5
    - One-line trade-off note: Opus is most accurate and costs most; Haiku is cheapest; Sonnet is the everyday balance.
  - **Demo mode** toggle (also enabled automatically when `?demo` is in the URL). Toggles the slim `"Demo mode: answers are made up"` bar immediately.
  - **Storage** readout from `navigator.storage.estimate()` (used / available), refreshed when the dialog opens.

### 5. Demo Mode (`js/demo.js`)

- Active when the Settings toggle is on or the page opens with `?demo`.
- Every canned JSON reply is built directly from the exact JSON schema written in the matching prompt in `js/app.js`, returned after a short abortable delay (~350 ms) with zero network requests:
  - **Plant identification** (`identifyPrompt` / `SHEET_SHAPE`, all fields populated): alternates between:
    1. A high-confidence hybrid/cultivar sheet (*Grevillea* 'Robyn Gordon', `parentage: "Grevillea banksii × Grevillea bipinnatifida"`, `confidence: 92`, `alternatives: []`, `nativeStatus: "Australian native"`, full `origin`, `weed`, `care`, `flowering`, `size`, `toxicity`, 4 seasonal `tasks`, `health`, `fact`).
    2. A low-confidence identification with alternatives (*Camellia sasanqua*, `confidence: 55` so the `< 70%` uncertainty banner renders, `confidenceNote` explaining foliage-only ambiguity, and 2–3 `alternatives` with `commonName`, `botanicalName`, and `tell`, plus full `SHEET_SHAPE`).
  - **Rename / rewrite** (`namePrompt` / `SHEET_SHAPE`): extracts the requested plant name from the prompt and returns a full `SHEET_SHAPE` with `confidence: 100`, `alternatives: []`, `confidenceNote: ""`, and `health: {status: "cannot tell", observations: [], actions: []}` (tailored sheets for the demo alternatives, plus a clean fallback for any custom name).
  - **Health check** (`healthPrompt`: `{status, observations, actions, samePlant}`): alternates between:
    1. A `fair` assessment with `samePlant: true`, realistic observations, and prioritised actions.
    2. A check with `samePlant: false`, observations, and actions so the `"This photo may show a different plant from the one on this sheet."` warning path is exercised.
  - ***Ask Claude*** (`askPrompt`): streams a ~60-word plain-text Australian-English answer chunk by chunk via `onText({text})` (abortable via `signal`), resolving `{text, truncated: false}`.
  - **Planting ideas** (`bedPrompt`: `{isGarden, title, sameSpot, reading: {area, light, conditions, seen, style}, suggestions[5], avoid[2]}`): 5 suggestions with all fields (`commonName`, `botanicalName`, `kind`, `why`, `where`, `months`, `colour`, `hex`, `size`, `nativeStatus`), including at least two Australian/local natives, plus 2 `avoid` entries.
  - **Site plan reading** (`planPrompt`: `{isPlan, north, summary, zones: [{name, where, aspect, sun, x, y}]}`): 4 Blackheath zones with valid lowercase `aspect` values and `x`/`y` percentages.
  - **Zone photo reading** (`zonePrompt`: `{isGarden, light, soil, moisture, shelter, seen, suits, watch}`): all 8 fields populated in Australian English.

### 6. Minimal Edits to `js/app.js`

Only the following targeted changes from `reference/artifact-index.html`:

1. Replace all 6 occurrences of `'/_blob/' + id` (`storePhoto`, `photosOf`, `bedHTML`, `savedPlanHTML`, `renderViewer`, `photoData`) with `photoURL(id)` (and return `null` in `photoData` when `photoURL(id)` is empty).
2. In `prepImage()`, change `draw(1600)` to `draw(1568)`.
3. In `sampleCopy(e)`, add `no_key` (`"Add your Claude API key in Settings to use photo identification."`) and `bad_key` (`"Claude refused the API key. Check it in Settings."`). Add one small helper `errHTML(msg)` that escapes `msg` via `esc(msg)` and appends a `data-act="settings"` **Open Settings** button when `msg` is the `no_key` or `bad_key` copy, used at the 4 inline error slots (`intakeHTML`, *Ask*, `vIdeas`, `vZones`).
4. Update `isStoreErr(e)` so `unavailable` only counts as a storage error when `e?.storage` is true, and reuse `isStoreErr(e)` in `healthCheck`, `rename`, and `suggest` so Claude network/5xx errors show `sampleCopy(e)` instead of `"That didn't save."`.
5. Wire the Settings dialog open/save/test/forget/show/demo-toggle handlers and `#demo-bar` visibility.

---

## Verification Plan (Milestone 1 Acceptance Checks)

Serve the folder locally with `python -m http.server 8000` and verify in a real browser using Demo mode (`?demo`) so no paid API calls are made during testing:

1. **Empty catalogue**: opens with `?demo` and empty IndexedDB to the 3 example sheets.
2. **Full Demo mode workflow + reload persistence**:
   - Identify a plant with 3 photos -> draft -> **Add to the catalogue** -> verify immediate navigation to `#p-<id>` (proving pre-resolve `onSnapshot` notification works) -> reload and verify sheet + all 3 photos still display.
   - Identify a second plant -> verify the low-confidence (`< 70%`) warning banner and alternatives list -> test **"It's this one"** rename flow.
   - Add two health checks -> verify normal `samePlant: true` check and `samePlant: false` mismatch warning; stream an *Ask Claude* answer; edit & save notes; verify Flowering calendar updates.
   - Planting ideas with 2 photos + wish list toggle; verify survival after reload.
   - Zones: read a site plan, edit/save zones; open full-screen plan viewer and verify zoom, select, tap-to-move, and drag; add zone photos to produce conditions.
   - Sub-areas: add a sub-area by name and add 5 numbered sections; move plants into sub-areas; remove a sub-area (plants move up to parent) and remove a zone (sub-areas removed, plants become unplaced).
   - Delete a plant and confirm its photos are deleted from the IndexedDB `photos` store.
3. **No key + Demo mode off**: browsing works; photo actions show the `"Add your Claude API key in Settings..."` message with the inline **Open Settings** link opening the Settings dialog.
4. **Responsive & theme check**: inspect at `390 px` (phone) and `1280 px` (desktop) in both light and dark themes with zero console errors.
5. **Real API key handoff**: pause for Graeme to enter his key in Settings, run **Test key**, and run one real plant identification himself.
6. **Git hygiene**: once Git is available on this machine, verify `git status` and `git diff` contain no API keys and nothing from `data/`, and commit with a clear Milestone 1 message.
