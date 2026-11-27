// Test double for the Claude artifact runtime (window.claude.use), used to test the
// reference app without real Claude calls or storage. It shows the exact API surface the app
// expects, and its canned replies are a starting point for the standalone app's demo mode.
// Reference only: do not load this file in the standalone app as-is.

window.__errs = [];
window.addEventListener('error', e => __errs.push('ERR ' + e.message + ' @' + e.lineno));
window.addEventListener('unhandledrejection', e => __errs.push('REJ ' + (e.reason && (e.reason.message || JSON.stringify(e.reason)))));
const store = {
  'plants/p1': {acc:2, commonName:'Callistemon', botanicalName:"Callistemon 'Little John'", family:'Myrtaceae', location:'', flowering:{months:[10,11,12], hex:'#b01030'}, health:[{status:'fair', date:'2026-11-15', observations:['x'], actions:[]}], tasks:[{months:[11], task:'Prune'}], photos:[], createdAt:'2026-11-15', det:'Claude', confidence:0, alternatives:[], care:{light:'Sun'}, size:{}, origin:{}, weed:{level:'none', note:''}, summary:'A shrub.'},
  'plants/p2': {acc:3, commonName:'Convolvulus', botanicalName:'Convolvulus sabatius', location:'by the gate', flowering:{months:[1,2]}, health:[], tasks:[], photos:[], createdAt:'2026-11-15', det:'Gardener', confidence:100, alternatives:[], care:{}, size:{}, origin:{}, weed:{level:'none'}},
  'beds/b1': {createdAt:'2026-11-15T04:01:18.649Z', note:'', title:'Side passage', reading:{light:'Shady'}, suggestions:[{commonName:'Native violet', botanicalName:'Viola hederacea', months:[1,2], wish:false}], avoid:[]}
};
window.__store = store;
const subs = [];
const fire = () => subs.forEach(f => f());
const snapColl = p => { const depth = p.split('/').length + 1; const docs = Object.entries(store).filter(([k]) => k.startsWith(p + '/') && k.split('/').length === depth).map(([k, v]) => ({id: k.split('/').pop(), exists: true, data: () => v})); return {docs, size: docs.length, empty: !docs.length, metadata: {fromCache: false}}; };
const docRef = p => ({
  set: async d => { store[p] = JSON.parse(JSON.stringify(d)); setTimeout(fire, 0); },
  delete: async () => { delete store[p]; setTimeout(fire, 0); },
  onSnapshot: next => { const f = () => next({exists: p in store, data: () => store[p], id: p.split('/').pop()}); subs.push(f); setTimeout(f, 0); return () => {}; }
});
const db = { collection: p => ({ doc: id => docRef(p + '/' + id), onSnapshot: next => { const f = () => next(snapColl(p)); subs.push(f); setTimeout(f, 0); return () => {}; } }), doc: p => docRef(p) };
window.__prompts = [];
const sample = Object.assign(async () => ({text: 'ok', truncated: false}), {
  json: async (prompt, opts) => {
    __prompts.push({p: prompt, n: opts && opts.images ? [].concat(opts.images).length : 0});
    if (prompt.includes('site plan, survey')) return {isPlan: true, north: 'up', summary: 'A house in the middle of the block.', zones: [{name: 'North patio', where: 'Behind the house.', aspect: 'north', sun: 'Sun most of the day.', x: 50, y: 20}, {name: 'Front garden', where: 'On the street side.', aspect: 'South facing', sun: 'Shaded in winter.', x: 50, y: 85}, {name: 'Nature strip', where: 'Outside the fence.', aspect: 'unknown', sun: 'Open.', x: 50, y: 96}]};
    if (prompt.includes('assessing one zone')) return {isGarden: true, light: 'Bright all day.', soil: 'Sandy.', moisture: 'Dry.', shelter: 'Sheltered.', seen: ['pots', 'paving'], suits: 'Sun lovers.', watch: ''};
    if (prompt.includes('garden designer')) return {isGarden: true, title: 'Patio corner', sameSpot: true, reading: {area: 'The corner.', light: 'Sun'}, suggestions: [{commonName: 'Correa', botanicalName: 'Correa reflexa', months: [5, 6]}], avoid: []};
    return {isPlant: true, commonName: 'Test plant', botanicalName: 'Testus plantus', confidence: 90, flowering: {months: [11], hex: '#aa3355'}, health: {status: 'thriving', observations: [], actions: []}, care: {light: 'Sun'}};
  },
  limits: async () => ({images: {maxCount: 5}})
});
window.claude = { use: async n => n === 'db' ? db : n === 'sample' ? sample : n === 'user' ? {can: async () => true} : null };
