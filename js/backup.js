(() => {
'use strict';

/* Backup parsing, validation, id remapping, sub-area letter migration and v1 export builder. */

const BACKUP_FORMAT = 'blackheath-herbarium-backup';
const LIBRARY_FORMAT = 'herbarium-library';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWX'; // 24 letters (A to X, matching MAX_SUBS)
const DATA_URL_HEAD_RE = /^data:(image\/[a-z0-9.+-]+);base64,/i;

const str = v => typeof v === 'string' ? v.trim() : (v == null ? '' : String(v));
const arr = v => Array.isArray(v) ? v : [];
const clone = o => JSON.parse(JSON.stringify(o, (k, v) => k.startsWith('_') ? undefined : v));

let idSeq = 0;
function newId(prefix) {
  idSeq = (idSeq + 1) % 1679616;
  return prefix + Date.now().toString(36) + idSeq.toString(36).padStart(3, '0') + Math.random().toString(36).slice(2, 6);
}

function photoIdsIn(o, out = new Set()) {
  if (Array.isArray(o)) { o.forEach(x => photoIdsIn(x, out)); return out; }
  if (!o || typeof o !== 'object') return out;
  for (const [k, v] of Object.entries(o)) {
    if (k === 'photo' && v && typeof v.id === 'string') out.add(v.id);
    else if (k === 'photos' && Array.isArray(v)) v.forEach(x => { if (x && typeof x.id === 'string') out.add(x.id); });
    else if (v && typeof v === 'object') photoIdsIn(v, out);
  }
  return out;
}

function isValidImageDataUrl(v) {
  if (typeof v !== 'string') return false;
  const m = DATA_URL_HEAD_RE.exec(v);
  return !!(m && v.length > m[0].length);
}

function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const m = DATA_URL_HEAD_RE.exec(dataUrl);
  if (!m || dataUrl.length <= m[0].length) return null;
  try {
    const mime = m[1].toLowerCase();
    const b64 = dataUrl.slice(m[0].length).replace(/\s+/g, '');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], {type: mime});
  } catch (_) {
    return null;
  }
}

function summariseGardenBackup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {ok: false, error: 'That file isn’t a Herbarium backup. Choose a backup file downloaded from the Herbarium.'};
  }
  if (raw.format !== BACKUP_FORMAT) {
    return {ok: false, error: 'That file isn’t a Herbarium backup. Choose a backup file downloaded from the Herbarium.'};
  }
  if (raw.version !== 1) {
    return {ok: false, error: `This backup uses version ${str(raw.version) || 'unknown'}, which this app can’t read.`};
  }

  const zones = arr(raw.zones).filter(z => z && typeof z === 'object');
  const plants = arr(raw.plants).filter(p => p && typeof p === 'object');
  const beds = arr(raw.beds).filter(b => b && typeof b === 'object');
  const plan = raw.plan && typeof raw.plan === 'object' && !Array.isArray(raw.plan) ? raw.plan : null;
  const photosMap = raw.photos && typeof raw.photos === 'object' && !Array.isArray(raw.photos) ? raw.photos : {};

  const zoneIdSet = new Set(zones.map(z => str(z.id)).filter(Boolean));
  const subAreas = zones.filter(z => {
    const pid = str(z.parentId);
    return pid && pid !== str(z.id) && zoneIdSet.has(pid);
  }).length;
  const topZones = zones.length - subAreas;

  const validPhotoIds = new Set();
  for (const [k, v] of Object.entries(photosMap)) {
    if (k && isValidImageDataUrl(v)) validPhotoIds.add(k);
  }

  const refIds = photoIdsIn([plan, zones, plants, beds]);
  const missingSet = new Set();
  for (const id of refIds) {
    if (!validPhotoIds.has(id)) missingSet.add(id);
  }
  for (const id of arr(raw.missingPhotos)) {
    if (typeof id === 'string' && id && !validPhotoIds.has(id)) missingSet.add(id);
  }

  const g = raw.garden && typeof raw.garden === 'object' ? raw.garden : {};
  return {
    ok: true,
    entry: {
      raw,
      name: str(g.name) || 'Imported garden',
      place: str(g.place),
      climate: str(g.climate),
      counts: {
        plants: plants.length,
        zones: topZones,
        subAreas,
        beds: beds.length,
        hasPlan: !!plan,
        photos: validPhotoIds.size,
        missingPhotos: missingSet.size
      }
    }
  };
}

function parseBackupText(text) {
  let obj;
  try {
    obj = JSON.parse(String(text || ''));
  } catch (_) {
    return {ok: false, error: 'That file isn’t valid JSON. Choose a backup file downloaded from the Herbarium.'};
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return {ok: false, error: 'That file isn’t a Herbarium backup. Choose a backup file downloaded from the Herbarium.'};
  }

  if (obj.format === BACKUP_FORMAT) {
    const res = summariseGardenBackup(obj);
    if (!res.ok) return res;
    return {ok: true, kind: 'single', entries: [res.entry]};
  }

  if (obj.format === LIBRARY_FORMAT) {
    if (obj.version !== 1) {
      return {ok: false, error: `This library backup uses version ${str(obj.version) || 'unknown'}, which this app can’t read.`};
    }
    const list = arr(obj.gardens);
    if (!list.length) {
      return {ok: false, error: 'This library backup doesn’t contain any gardens.'};
    }
    const entries = [];
    for (let i = 0; i < list.length; i++) {
      const res = summariseGardenBackup(list[i]);
      if (!res.ok) {
        return {ok: false, error: `Garden ${i + 1} in this library backup isn’t valid: ${res.error}`};
      }
      entries.push(res.entry);
    }
    return {ok: true, kind: 'library', entries};
  }

  return {ok: false, error: 'That file isn’t a Herbarium backup. Choose a backup file downloaded from the Herbarium.'};
}

function migrateSubAreaLetters(zones) {
  const byId = new Map(zones.map(z => [z.id, z]));
  const sorted = zones.slice().sort((a, b) => (a.order || 0) - (b.order || 0) || str(a.name).localeCompare(str(b.name)));
  const tops = [];
  const byParent = new Map();

  for (const z of sorted) {
    if (z.parentId && z.parentId !== z.id && byId.has(z.parentId)) {
      delete z.no;
      let list = byParent.get(z.parentId);
      if (!list) { list = []; byParent.set(z.parentId, list); }
      list.push(z);
    } else {
      delete z.letter;
      tops.push(z);
    }
  }

  // Assign stable positive integer `no` to main zones.
  const usedNos = new Set();
  for (const z of tops) {
    const n = Number(z.no);
    if (Number.isInteger(n) && n >= 1 && !usedNos.has(n)) {
      z.no = n;
      usedNos.add(n);
    } else {
      delete z.no;
    }
  }
  for (const z of tops) {
    if (z.no) continue;
    let n = 1;
    while (usedNos.has(n)) n++;
    z.no = n;
    usedNos.add(n);
  }

  // Assign stable A-X `letter` to each parent's sub-areas.
  for (const subs of byParent.values()) {
    const used = new Set();
    for (const z of subs) {
      const cur = typeof z.letter === 'string' ? z.letter.trim().toUpperCase() : '';
      if (cur.length === 1 && LETTERS.includes(cur) && !used.has(cur)) {
        z.letter = cur;
        used.add(cur);
      } else {
        delete z.letter;
      }
    }
    for (const z of subs) {
      if (z.letter) continue;
      for (const ch of LETTERS) {
        if (!used.has(ch)) {
          z.letter = ch;
          used.add(ch);
          break;
        }
      }
    }
  }

  return zones;
}

function prepareGardenImport(raw, nameOverride) {
  const gardenId = newId('g');
  const now = new Date().toISOString();

  const rawZones = arr(raw.zones).filter(z => z && typeof z === 'object');
  const rawPlants = arr(raw.plants).filter(p => p && typeof p === 'object');
  const rawBeds = arr(raw.beds).filter(b => b && typeof b === 'object');
  const rawPlan = raw.plan && typeof raw.plan === 'object' && !Array.isArray(raw.plan) ? raw.plan : null;
  const photosMap = raw.photos && typeof raw.photos === 'object' && !Array.isArray(raw.photos) ? raw.photos : {};

  // Map every photo id (both present in photosMap and referenced in docs) to a brand-new id.
  const photoIdMap = new Map();
  const mapPhotoId = oldId => {
    const key = str(oldId);
    if (!key) return '';
    let mapped = photoIdMap.get(key);
    if (!mapped) {
      mapped = newId('ph');
      photoIdMap.set(key, mapped);
    }
    return mapped;
  };
  for (const oldId of Object.keys(photosMap)) mapPhotoId(oldId);
  for (const oldId of photoIdsIn([rawPlan, rawZones, rawPlants, rawBeds])) mapPhotoId(oldId);

  const remapPhotosArray = list => arr(list)
    .filter(x => x && typeof x === 'object' && typeof x.id === 'string' && x.id)
    .map(x => ({...clone(x), id: mapPhotoId(x.id)}));

  const remapPhotoObj = obj => (obj && typeof obj === 'object' && typeof obj.id === 'string' && obj.id)
    ? {...clone(obj), id: mapPhotoId(obj.id)}
    : null;

  // Map every zone id to a brand-new id before rewriting parentId and zoneId references.
  const zoneIdMap = new Map();
  const zoneDrafts = rawZones.map(rawZ => {
    const oldId = str(rawZ.id);
    const id = newId('z');
    if (oldId) zoneIdMap.set(oldId, id);
    return {rawZ, id};
  });

  const zones = zoneDrafts.map(({rawZ, id}) => {
    const z = clone(rawZ);
    z.id = id;
    const oldParent = str(rawZ.parentId);
    const mappedParent = oldParent ? zoneIdMap.get(oldParent) : '';
    if (mappedParent && mappedParent !== id) z.parentId = mappedParent;
    else delete z.parentId;
    if (Array.isArray(rawZ.photos)) z.photos = remapPhotosArray(rawZ.photos);
    else z.photos = [];
    return z;
  });

  // Ensure sub-areas stay at most one level deep.
  const zoneById = new Map(zones.map(z => [z.id, z]));
  for (const z of zones) {
    if (z.parentId) {
      const par = zoneById.get(z.parentId);
      if (!par || par.parentId) delete z.parentId;
    }
  }
  migrateSubAreaLetters(zones);

  const plants = rawPlants.map(rawP => {
    const p = clone(rawP);
    p.id = newId('p');
    const oldZone = str(rawP.zoneId);
    p.zoneId = oldZone && zoneIdMap.has(oldZone) ? zoneIdMap.get(oldZone) : '';
    if (Array.isArray(rawP.photos)) p.photos = remapPhotosArray(rawP.photos);
    else p.photos = [];
    return p;
  });

  const beds = rawBeds.map(rawB => {
    const b = clone(rawB);
    b.id = newId('b');
    const oldZone = str(rawB.zoneId);
    b.zoneId = oldZone && zoneIdMap.has(oldZone) ? zoneIdMap.get(oldZone) : '';
    const ph = remapPhotoObj(rawB.photo);
    if (ph) b.photo = ph;
    else delete b.photo;
    return b;
  });

  let plan = null;
  if (rawPlan) {
    plan = clone(rawPlan);
    const ph = remapPhotoObj(rawPlan.photo);
    if (ph) plan.photo = ph;
    else delete plan.photo;
  }

  const photoEntries = [];
  for (const [oldId, dataUrl] of Object.entries(photosMap)) {
    if (!oldId || !isValidImageDataUrl(dataUrl)) continue;
    photoEntries.push({id: mapPhotoId(oldId), dataUrl});
  }

  const g = raw.garden && typeof raw.garden === 'object' ? raw.garden : {};
  const gr = raw.gardenRecord && typeof raw.gardenRecord === 'object' ? raw.gardenRecord : {};
  const cl = gr.client && typeof gr.client === 'object' ? gr.client : {};
  const name = str(nameOverride) || str(g.name) || 'Imported garden';
  const place = str(g.place);
  const climate = str(g.climate);

  const gardenMeta = {name, place, climate};
  const gardenRecord = {
    id: gardenId,
    name,
    place,
    climate,
    client: {
      name: str(cl.name),
      phone: str(cl.phone),
      email: str(cl.email),
      address: str(cl.address)
    },
    notes: str(gr.notes),
    createdAt: now,
    lastOpened: now,
    lastBackup: '',
    archived: false
  };

  return {
    gardenId,
    gardenRecord,
    gardenMeta,
    plan,
    zones,
    plants,
    beds,
    photoEntries
  };
}

function buildBackupObject({gardenMeta, gardenRecord, plan, zones, plants, beds, photos, missingPhotos}) {
  const cl = gardenRecord?.client && typeof gardenRecord.client === 'object' ? gardenRecord.client : {};
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    garden: clone(gardenMeta),
    gardenRecord: {
      client: {
        name: str(cl.name),
        phone: str(cl.phone),
        email: str(cl.email),
        address: str(cl.address)
      },
      notes: str(gardenRecord?.notes)
    },
    plan: plan ? clone(plan) : null,
    zones: arr(zones).map(clone),
    plants: arr(plants).map(clone),
    beds: arr(beds).map(clone),
    photos: photos || {},
    missingPhotos: arr(missingPhotos)
  };
}

const MAX_LIBRARY_IMPORT_BYTES = 200 * 1024 * 1024;

window.herbariumBackup = {
  BACKUP_FORMAT,
  LIBRARY_FORMAT,
  MAX_LIBRARY_IMPORT_BYTES,
  parseBackupText,
  prepareGardenImport,
  migrateSubAreaLetters,
  dataUrlToBlob,
  photoIdsIn,
  buildBackupObject
};
})();
