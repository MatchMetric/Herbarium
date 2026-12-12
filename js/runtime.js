(() => {
'use strict';

/* Standalone runtime providing window.claude.use(...) over IndexedDB and the Anthropic Messages API. */

const SETTINGS_KEY = 'herbarium.settings';
const ACTIVE_GARDEN_KEY = 'herbarium.activeGardenId';
const DB_NAME = 'herbarium';
const DB_VERSION = 1;
const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2023-06-01';
const DEFAULT_MODEL = 'claude-sonnet-5-5';
const MODELS = [
  {id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5'},
  {id: 'claude-opus-5-5', label: 'Claude Opus 5.5'},
  {id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5'}
];

const clone = o => JSON.parse(JSON.stringify(o));
let urlDemoActive = new URLSearchParams(location.search).has('demo');

/* ---------- settings (localStorage only) ---------- */
function readSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    const model = MODELS.some(m => m.id === raw.model) ? raw.model : DEFAULT_MODEL;
    return {
      apiKey: typeof raw.apiKey === 'string' ? raw.apiKey : '',
      model,
      demo: !!raw.demo
    };
  } catch (_) {
    return {apiKey: '', model: DEFAULT_MODEL, demo: false};
  }
}

function writeSettings(patch) {
  const next = {...readSettings(), ...patch};
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch (_) {}
  return next;
}

const isDemo = () => urlDemoActive || !!readSettings().demo;

/* ---------- IndexedDB + in-memory collection cache ---------- */
let idb = null;
let readyPromise = null;
let activeGardenId = (() => {
  try { return localStorage.getItem(ACTIVE_GARDEN_KEY) || ''; }
  catch (_) { return ''; }
})();
const collections = new Map(); // collection -> Map<id, obj>
const collSubs = new Map();    // collection -> Set<fn>
const docSubs = new Map();     // "collection/id" -> Set<fn>
const photoURLs = new Map();   // photoId -> objectURL (active garden)
const coverURLs = new Map();   // photoId -> objectURL (Gardens page covers)

function collMap(name) {
  let m = collections.get(name);
  if (!m) { m = new Map(); collections.set(name, m); }
  return m;
}

function idbErr(err) {
  const name = err?.name || err?.target?.error?.name || '';
  if (name === 'QuotaExceededError') return {code: 'quota_exceeded', storage: true};
  return {code: 'unavailable', storage: true};
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('gardens')) {
        db.createObjectStore('gardens', {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains('docs')) {
        const docs = db.createObjectStore('docs', {keyPath: ['gardenId', 'collection', 'id']});
        docs.createIndex('by_collection', ['gardenId', 'collection']);
        docs.createIndex('by_garden', 'gardenId');
      }
      if (!db.objectStoreNames.contains('photos')) {
        const photos = db.createObjectStore('photos', {keyPath: 'id'});
        photos.createIndex('by_garden', 'gardenId');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(idbErr(req.error));
  });
}

function reqPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(idbErr(req.error));
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(idbErr(tx.error));
    tx.onerror = () => reject(idbErr(tx.error));
  });
}

function firstOneCursor(index, key) {
  return new Promise((resolve, reject) => {
    const req = index.openCursor(IDBKeyRange.only(key));
    req.onsuccess = () => {
      const cur = req.result;
      resolve(cur ? cur.value : null);
    };
    req.onerror = () => reject(idbErr(req.error));
  });
}

function newestFirst(a, b) {
  const ta = a?.lastOpened || a?.createdAt || '';
  const tb = b?.lastOpened || b?.createdAt || '';
  return String(tb).localeCompare(String(ta));
}

function initStorage() {
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    try { navigator.storage?.persist?.().catch(() => {}); } catch (_) {}
    idb = await openDB();

    const gTx = idb.transaction('gardens', 'readwrite');
    const gStore = gTx.objectStore('gardens');
    const now = new Date().toISOString();
    const all = await reqPromise(gStore.getAll());
    let picked = activeGardenId ? all.find(g => g.id === activeGardenId && !g.archived) : null;
    if (!picked) {
      const openable = all.filter(g => !g.archived).sort(newestFirst);
      picked = openable[0] || null;
    }

    if (picked) {
      activeGardenId = picked.id;
      try { localStorage.setItem(ACTIVE_GARDEN_KEY, activeGardenId); } catch (_) {}
      gStore.put({...picked, lastOpened: now});
    } else {
      activeGardenId = '';
      try { localStorage.removeItem(ACTIVE_GARDEN_KEY); } catch (_) {}
    }
    await txDone(gTx);

    collections.clear();
    for (const url of photoURLs.values()) { try { URL.revokeObjectURL(url); } catch (_) {} }
    photoURLs.clear();

    if (!picked) return;

    // Preload all documents and photo URLs for the active garden before app.js renders.
    const rTx = idb.transaction(['docs', 'photos'], 'readonly');
    const [docRows, photoRows] = await Promise.all([
      reqPromise(rTx.objectStore('docs').index('by_garden').getAll(activeGardenId)),
      reqPromise(rTx.objectStore('photos').index('by_garden').getAll(activeGardenId))
    ]);

    for (const row of docRows) {
      collMap(row.collection).set(row.id, row.data);
    }
    if (!collMap('meta').has('garden')) {
      collMap('meta').set('garden', {
        name: picked.name || '',
        place: picked.place || '',
        climate: picked.climate || ''
      });
    }

    for (const row of photoRows) {
      if (row.blob) photoURLs.set(row.id, URL.createObjectURL(row.blob));
    }
  })();
  return readyPromise;
}

window.photoURL = id => (id && photoURLs.get(id)) || '';

function makeCollSnap(coll) {
  const m = collMap(coll);
  const docs = [...m.entries()].map(([id, data]) => ({id, exists: true, data: () => clone(data)}));
  return {docs, size: docs.length, empty: !docs.length, metadata: {fromCache: false}};
}

function makeDocSnap(coll, id) {
  const m = collMap(coll);
  const exists = m.has(id);
  return {exists, id, data: () => (exists ? clone(m.get(id)) : undefined)};
}

function notify(coll, id) {
  const dSet = docSubs.get(coll + '/' + id);
  if (dSet) {
    const snap = makeDocSnap(coll, id);
    for (const fn of [...dSet]) fn(snap);
  }
  const cSet = collSubs.get(coll);
  if (cSet) {
    const snap = makeCollSnap(coll);
    for (const fn of [...cSet]) fn(snap);
  }
}

async function idbPutDoc(coll, id, data) {
  if (!activeGardenId) throw {code: 'invalid_argument', storage: true};
  const stores = coll === 'meta' && id === 'garden' ? ['docs', 'gardens'] : ['docs'];
  const tx = idb.transaction(stores, 'readwrite');
  tx.objectStore('docs').put({gardenId: activeGardenId, collection: coll, id, data});
  if (coll === 'meta' && id === 'garden') {
    const gStore = tx.objectStore('gardens');
    const cur = await reqPromise(gStore.get(activeGardenId));
    if (cur) {
      gStore.put({
        ...cur,
        name: data.name ?? cur.name,
        place: data.place ?? cur.place,
        climate: data.climate ?? cur.climate
      });
    }
  }
  await txDone(tx);
}

async function idbDeleteDoc(coll, id) {
  if (!activeGardenId) throw {code: 'invalid_argument', storage: true};
  const tx = idb.transaction('docs', 'readwrite');
  tx.objectStore('docs').delete([activeGardenId, coll, id]);
  await txDone(tx);
}

function docRef(coll, id) {
  const key = coll + '/' + id;
  return {
    async set(obj) {
      await initStorage();
      const data = clone(obj);
      await idbPutDoc(coll, id, data);
      collMap(coll).set(id, data);
      notify(coll, id);
    },
    async delete() {
      await initStorage();
      await idbDeleteDoc(coll, id);
      collMap(coll).delete(id);
      notify(coll, id);
    },
    onSnapshot(next, onError) {
      let set = docSubs.get(key);
      if (!set) { set = new Set(); docSubs.set(key, set); }
      set.add(next);
      try { next(makeDocSnap(coll, id)); } catch (e) { onError?.(e); }
      return () => { set.delete(next); };
    }
  };
}

const dbApi = {
  collection(coll) {
    return {
      doc: id => docRef(coll, id),
      onSnapshot(next, onError) {
        let set = collSubs.get(coll);
        if (!set) { set = new Set(); collSubs.set(coll, set); }
        set.add(next);
        try { next(makeCollSnap(coll)); } catch (e) { onError?.(e); }
        return () => { set.delete(next); };
      }
    };
  },
  doc(path) {
    const parts = String(path).split('/');
    const id = parts.pop();
    const coll = parts.join('/');
    return docRef(coll, id);
  }
};

/* ---------- photos (assets) ---------- */
const assetsApi = {
  async upload(blob, opts = {}) {
    await initStorage();
    if (!activeGardenId) throw {code: 'invalid_argument', storage: true};
    const id = 'ph' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const rec = {id, gardenId: activeGardenId, blob, type: opts.type || blob.type || 'image/jpeg', createdAt: new Date().toISOString()};
    const tx = idb.transaction('photos', 'readwrite');
    tx.objectStore('photos').put(rec);
    await txDone(tx);
    photoURLs.set(id, URL.createObjectURL(blob));
    return {id};
  },
  async delete(id) {
    if (!id) return;
    await initStorage();
    const tx = idb.transaction('photos', 'readwrite');
    tx.objectStore('photos').delete(id);
    await txDone(tx);
    const url = photoURLs.get(id);
    if (url) { try { URL.revokeObjectURL(url); } catch (_) {} photoURLs.delete(id); }
  }
};

/* ---------- Anthropic Messages API (sample) ---------- */
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = String(r.result || '');
      const i = s.indexOf(',');
      resolve(i >= 0 ? s.slice(i + 1) : s);
    };
    r.onerror = () => reject({code: 'image_rejected'});
    r.readAsDataURL(blob);
  });
}

function mapHttpError(status, bodyText) {
  if (status === 401 || status === 403) return {code: 'bad_key'};
  if (status === 429) return {code: 'rate_limited'};
  if (status === 400 && /image|media_type|base64|vision/i.test(bodyText || '')) return {code: 'image_rejected'};
  return {code: 'unavailable'};
}

async function callAnthropic(payload, {apiKey, signal}) {
  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': API_VERSION,
        'content-type': 'application/json',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify(payload),
      signal
    });
  } catch (e) {
    if (e?.name === 'AbortError' || signal?.aborted) throw {code: 'cancelled'};
    throw {code: 'unavailable'};
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw mapHttpError(res.status, txt);
  }
  return res;
}

function parseJsonReply(raw) {
  const cleaned = String(raw || '').replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
  if (!cleaned) throw {code: 'empty_completion'};
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) throw {code: 'invalid_json'};
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch (_) {
    throw {code: 'invalid_json'};
  }
}

async function sampleStream(prompt, opts = {}) {
  if (isDemo()) return window.herbariumDemo.ask(prompt, opts);
  const {apiKey, model} = readSettings();
  if (!apiKey.trim()) throw {code: 'no_key'};
  const res = await callAnthropic({
    model,
    max_tokens: 2000,
    stream: true,
    messages: [{role: 'user', content: prompt}]
  }, {apiKey: apiKey.trim(), signal: opts.signal});

  if (!res.body) throw {code: 'unavailable'};
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let text = '';
  let stopReason = '';

  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      buf += dec.decode(value, {stream: true});
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        let ev;
        try { ev = JSON.parse(payload); } catch (_) { continue; }
        if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta' && typeof ev.delta.text === 'string') {
          text += ev.delta.text;
          opts.onText?.({text});
        } else if (ev.type === 'message_delta' && ev.delta?.stop_reason) {
          stopReason = ev.delta.stop_reason;
        } else if (ev.type === 'error') {
          const et = ev.error?.type || '';
          if (et === 'rate_limit_error') throw {code: 'rate_limited', text};
          if (et === 'authentication_error' || et === 'permission_error') throw {code: 'bad_key', text};
          throw {code: 'unavailable', text};
        }
      }
    }
  } catch (e) {
    if (e?.name === 'AbortError' || opts.signal?.aborted) throw {code: 'cancelled', text};
    if (e?.code) throw e;
    throw {code: 'unavailable', text};
  }

  if (stopReason === 'refusal') throw {code: 'refused', text};
  if (!text.trim()) throw {code: 'empty_completion'};
  return {text, truncated: stopReason === 'max_tokens'};
}

async function sampleJson(prompt, opts = {}) {
  if (isDemo()) return window.herbariumDemo.json(prompt, opts);
  const {apiKey, model} = readSettings();
  if (!apiKey.trim()) throw {code: 'no_key'};

  const imgs = opts.images ? [].concat(opts.images) : [];
  const content = [];
  for (const blob of imgs) {
    const data = await blobToBase64(blob);
    content.push({type: 'image', source: {type: 'base64', media_type: 'image/jpeg', data}});
  }
  content.push({type: 'text', text: prompt + '\n\nReply with one JSON object only, with no code fences and no commentary.'});

  const res = await callAnthropic({
    model,
    max_tokens: 8000,
    messages: [{role: 'user', content}]
  }, {apiKey: apiKey.trim(), signal: opts.signal});

  let data;
  try { data = await res.json(); } catch (_) { throw {code: 'invalid_json'}; }
  if (data?.stop_reason === 'refusal') throw {code: 'refused'};
  const raw = Array.isArray(data?.content) ? data.content.filter(b => b.type === 'text').map(b => b.text).join('') : '';
  if (!raw.trim()) throw {code: 'empty_completion'};
  return parseJsonReply(raw);
}

const sampleApi = Object.assign(sampleStream, {
  json: sampleJson,
  limits: async () => ({images: {maxCount: 3}})
});

/* ---------- user & downloads ---------- */
const userApi = {
  can: async cap => cap === 'data.write'
};

const downloadsApi = {
  async save({filename, data}) {
    const blob = data instanceof Blob ? data : new Blob([String(data ?? '')], {type: 'application/octet-stream'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'download';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 10000);
    return {status: 'saved'};
  }
};

/* ---------- Settings helper for UI ---------- */
window.herbariumSettings = {
  models: MODELS,
  get: () => ({...readSettings(), demo: isDemo()}),
  isDemo,
  setApiKey(key) { return writeSettings({apiKey: String(key || '').trim()}); },
  forgetApiKey() { return writeSettings({apiKey: ''}); },
  setModel(model) {
    const valid = MODELS.some(m => m.id === model) ? model : DEFAULT_MODEL;
    return writeSettings({model: valid});
  },
  setDemo(on) {
    urlDemoActive = false;
    return writeSettings({demo: !!on});
  },
  async testKey(key, model) {
    const k = String(key ?? readSettings().apiKey).trim();
    if (!k) throw {code: 'no_key'};
    const m = MODELS.some(x => x.id === model) ? model : readSettings().model;
    await callAnthropic({
      model: m,
      max_tokens: 1,
      messages: [{role: 'user', content: 'Hi'}]
    }, {apiKey: k});
    return true;
  },
  async storageEstimate() {
    if (!navigator.storage?.estimate) return null;
    try { return await navigator.storage.estimate(); } catch (_) { return null; }
  }
};

/* ---------- Storage helpers for backup import/export & gardens ---------- */
async function deleteGardenData(gardenId) {
  await initStorage();
  const tx = idb.transaction(['gardens', 'docs', 'photos'], 'readwrite');
  tx.objectStore('gardens').delete(gardenId);
  const docsStore = tx.objectStore('docs');
  const photosStore = tx.objectStore('photos');
  const [docKeys, photoKeys] = await Promise.all([
    reqPromise(docsStore.index('by_garden').getAllKeys(gardenId)),
    reqPromise(photosStore.index('by_garden').getAllKeys(gardenId))
  ]);
  for (const k of docKeys) docsStore.delete(k);
  for (const k of photoKeys) photosStore.delete(k);
  await txDone(tx);
}

function revokeCoverURLs() {
  for (const url of coverURLs.values()) { try { URL.revokeObjectURL(url); } catch (_) {} }
  coverURLs.clear();
}

function cleanClient(c) {
  const o = c && typeof c === 'object' ? c : {};
  return {
    name: String(o.name || '').trim(),
    phone: String(o.phone || '').trim(),
    email: String(o.email || '').trim(),
    address: String(o.address || '').trim()
  };
}

let gSeq = 0;
function newGardenId() {
  gSeq = (gSeq + 1) % 1679616;
  return 'g' + Date.now().toString(36) + gSeq.toString(36).padStart(3, '0') + Math.random().toString(36).slice(2, 6);
}

window.herbariumStorage = {
  getActiveGardenId: () => activeGardenId,
  setActiveGardenId(id) {
    activeGardenId = id ? String(id) : '';
    try {
      if (activeGardenId) localStorage.setItem(ACTIVE_GARDEN_KEY, activeGardenId);
      else localStorage.removeItem(ACTIVE_GARDEN_KEY);
    } catch (_) {}
  },
  revokeCoverURLs,
  async listGardens() {
    await initStorage();
    const tx = idb.transaction('gardens', 'readonly');
    const all = await reqPromise(tx.objectStore('gardens').getAll());
    return all.sort(newestFirst);
  },
  async getGarden(id) {
    if (!id) return null;
    await initStorage();
    const tx = idb.transaction('gardens', 'readonly');
    return (await reqPromise(tx.objectStore('gardens').get(id))) || null;
  },
  async getActiveGarden() {
    if (!activeGardenId) return null;
    return this.getGarden(activeGardenId);
  },
  async createGarden({name, place, climate, client, notes}) {
    await initStorage();
    const id = newGardenId();
    const now = new Date().toISOString();
    const gName = String(name || '').trim();
    const gPlace = String(place || '').trim();
    const gClimate = String(climate || '').trim();
    const rec = {
      id,
      name: gName,
      place: gPlace,
      climate: gClimate,
      client: cleanClient(client),
      notes: String(notes || '').trim(),
      createdAt: now,
      lastOpened: now,
      lastBackup: '',
      archived: false
    };
    const tx = idb.transaction(['gardens', 'docs'], 'readwrite');
    tx.objectStore('gardens').put(rec);
    tx.objectStore('docs').put({gardenId: id, collection: 'meta', id: 'garden', data: {name: gName, place: gPlace, climate: gClimate}});
    await txDone(tx);
    return rec;
  },
  async updateGarden(id, patch) {
    if (!id) return null;
    await initStorage();
    const tx = idb.transaction(['gardens', 'docs'], 'readwrite');
    const gStore = tx.objectStore('gardens');
    const cur = await reqPromise(gStore.get(id));
    if (!cur) { await txDone(tx); return null; }
    const next = {
      ...cur,
      name: patch.name !== undefined ? String(patch.name || '').trim() : (cur.name || ''),
      place: patch.place !== undefined ? String(patch.place || '').trim() : (cur.place || ''),
      climate: patch.climate !== undefined ? String(patch.climate || '').trim() : (cur.climate || ''),
      client: patch.client !== undefined ? cleanClient(patch.client) : cleanClient(cur.client),
      notes: patch.notes !== undefined ? String(patch.notes || '').trim() : (cur.notes || ''),
      archived: patch.archived !== undefined ? !!patch.archived : !!cur.archived,
      lastOpened: patch.lastOpened !== undefined ? patch.lastOpened : (cur.lastOpened || cur.createdAt || ''),
      lastBackup: patch.lastBackup !== undefined ? patch.lastBackup : (cur.lastBackup || '')
    };
    gStore.put(next);
    const metaData = {name: next.name, place: next.place, climate: next.climate};
    tx.objectStore('docs').put({gardenId: id, collection: 'meta', id: 'garden', data: metaData});
    await txDone(tx);
    if (id === activeGardenId) {
      collMap('meta').set('garden', metaData);
      notify('meta', 'garden');
    }
    return next;
  },
  async recordLastBackup(iso, gardenId) {
    const gid = gardenId || activeGardenId;
    if (!gid) return;
    await initStorage();
    const tx = idb.transaction('gardens', 'readwrite');
    const store = tx.objectStore('gardens');
    const cur = await reqPromise(store.get(gid));
    if (cur) store.put({...cur, lastBackup: iso || new Date().toISOString()});
    await txDone(tx);
  },
  async getPhotoBlob(id, gardenId) {
    const gid = gardenId || activeGardenId;
    if (!id || !gid) return null;
    await initStorage();
    const tx = idb.transaction('photos', 'readonly');
    const rec = await reqPromise(tx.objectStore('photos').get(id));
    if (!rec || rec.gardenId !== gid || !rec.blob) return null;
    return rec.blob;
  },
  async getGardenDocsForExport(gardenId) {
    if (!gardenId) return null;
    await initStorage();
    const tx = idb.transaction(['gardens', 'docs'], 'readonly');
    const [gardenRecord, docRows] = await Promise.all([
      reqPromise(tx.objectStore('gardens').get(gardenId)),
      reqPromise(tx.objectStore('docs').index('by_garden').getAll(gardenId))
    ]);
    if (!gardenRecord) return null;
    let plan = null;
    let gardenMeta = {name: gardenRecord.name || '', place: gardenRecord.place || '', climate: gardenRecord.climate || ''};
    const zones = [], plants = [], beds = [];
    for (const row of docRows) {
      if (row.collection === 'meta' && row.id === 'plan') plan = clone(row.data);
      else if (row.collection === 'meta' && row.id === 'garden') {
        gardenMeta = {
          name: gardenRecord.name || row.data?.name || '',
          place: gardenRecord.place || row.data?.place || '',
          climate: gardenRecord.climate !== undefined ? gardenRecord.climate : (row.data?.climate || '')
        };
      } else if (row.collection === 'zones') zones.push({...clone(row.data), id: row.id});
      else if (row.collection === 'plants') plants.push({...clone(row.data), id: row.id});
      else if (row.collection === 'beds') beds.push({...clone(row.data), id: row.id});
    }
    return {gardenRecord: clone(gardenRecord), gardenMeta, plan, zones, plants, beds};
  },
  async listGardenSummaries() {
    await initStorage();
    revokeCoverURLs();

    // One readonly transaction: counts via IDBIndex.count(), only zone docs for zone/sub-area counts,
    // and cover from meta/plan or a single-record cursor on plants.
    const tx = idb.transaction(['gardens', 'docs', 'photos'], 'readonly');
    const gStore = tx.objectStore('gardens');
    const docsStore = tx.objectStore('docs');
    const docsByColl = docsStore.index('by_collection');
    const photosByGarden = tx.objectStore('photos').index('by_garden');

    const gardens = (await reqPromise(gStore.getAll())).sort(newestFirst);
    const rawSummaries = await Promise.all(gardens.map(async g => {
      const [plantCount, photoCount, zoneRows, planRow, firstPlantRow] = await Promise.all([
        reqPromise(docsByColl.count([g.id, 'plants'])),
        reqPromise(photosByGarden.count(g.id)),
        reqPromise(docsByColl.getAll([g.id, 'zones'])),
        reqPromise(docsStore.get([g.id, 'meta', 'plan'])),
        firstOneCursor(docsByColl, [g.id, 'plants'])
      ]);
      const zoneIdSet = new Set(zoneRows.map(r => r.id));
      let subAreaCount = 0;
      for (const r of zoneRows) {
        const pid = r.data?.parentId;
        if (pid && pid !== r.id && zoneIdSet.has(pid)) subAreaCount++;
      }
      const zoneCount = zoneRows.length - subAreaCount;

      let coverThumb = '';
      let coverPhotoId = '';
      const plan = planRow?.data;
      if (plan?.thumb) coverThumb = plan.thumb;
      else if (plan?.photo?.id) coverPhotoId = plan.photo.id;
      else if (firstPlantRow?.data) {
        const p = firstPlantRow.data;
        if (p.thumb) coverThumb = p.thumb;
        else if (Array.isArray(p.photos) && p.photos[0]?.id) coverPhotoId = p.photos[0].id;
      }

      return {garden: g, plantCount, zoneCount, subAreaCount, photoCount, coverThumb, coverPhotoId};
    }));

    // Fetch single cover blobs only for gardens without an inline thumbnail.
    const needIds = [...new Set(rawSummaries.map(s => (!s.coverThumb && s.coverPhotoId) ? s.coverPhotoId : '').filter(Boolean))];
    if (needIds.length) {
      const pTx = idb.transaction('photos', 'readonly');
      const pStore = pTx.objectStore('photos');
      const rows = await Promise.all(needIds.map(id => reqPromise(pStore.get(id))));
      for (const rec of rows) {
        if (rec?.id && rec.blob) {
          coverURLs.set(rec.id, URL.createObjectURL(rec.blob));
        }
      }
    }

    return rawSummaries.map(s => ({
      garden: s.garden,
      plantCount: s.plantCount,
      zoneCount: s.zoneCount,
      subAreaCount: s.subAreaCount,
      photoCount: s.photoCount,
      coverUrl: s.coverThumb || (s.coverPhotoId ? (coverURLs.get(s.coverPhotoId) || '') : '')
    }));
  },
  deleteGardenData,
  async importGarden(prepared, onProgress) {
    await initStorage();
    const {gardenId, gardenRecord, gardenMeta, plan, zones, plants, beds, photoEntries} = prepared;
    const now = new Date().toISOString();
    let photosStored = 0;

    try {
      // 1. Write garden record and all documents for the new garden.
      const docTx = idb.transaction(['gardens', 'docs'], 'readwrite');
      docTx.objectStore('gardens').put(clone(gardenRecord));
      const docs = docTx.objectStore('docs');
      docs.put({gardenId, collection: 'meta', id: 'garden', data: clone(gardenMeta)});
      if (plan) docs.put({gardenId, collection: 'meta', id: 'plan', data: clone(plan)});

      const putList = (coll, list) => {
        for (const item of list) {
          const data = clone(item);
          const id = data.id;
          delete data.id;
          docs.put({gardenId, collection: coll, id, data});
        }
      };
      putList('zones', zones);
      putList('plants', plants);
      putList('beds', beds);
      await txDone(docTx);

      // 2. Decode and write photos as Blobs in small batches so large backups stay responsive.
      const total = photoEntries.length;
      const BATCH = 5;
      for (let i = 0; i < total; i += BATCH) {
        const slice = photoEntries.slice(i, i + BATCH);
        const blobs = [];
        for (const entry of slice) {
          const blob = window.herbariumBackup?.dataUrlToBlob(entry.dataUrl);
          if (blob) blobs.push({id: entry.id, blob});
        }
        if (blobs.length) {
          const pTx = idb.transaction('photos', 'readwrite');
          const pStore = pTx.objectStore('photos');
          for (const {id, blob} of blobs) {
            pStore.put({id, gardenId, blob, type: blob.type || 'image/jpeg', createdAt: now});
          }
          await txDone(pTx);
          photosStored += blobs.length;
        }
        const done = Math.min(total, i + slice.length);
        onProgress?.(done, total);
        if (done < total) await new Promise(r => setTimeout(r, 0));
      }

      return {gardenId, photosStored};
    } catch (e) {
      await deleteGardenData(gardenId).catch(() => {});
      throw e;
    }
  }
};

/* ---------- window.claude.use ---------- */
window.claude = {
  async use(name) {
    if (name === 'db') { await initStorage(); return dbApi; }
    if (name === 'assets') { await initStorage(); return assetsApi; }
    if (name === 'sample') return sampleApi;
    if (name === 'user') return userApi;
    if (name === 'downloads') return downloadsApi;
    return null;
  }
};
})();
