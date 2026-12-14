(() => {
'use strict';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MON = ['J','F','M','A','M','J','J','A','S','O','N','D'];
const MONS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const CUR = new Date().getMonth() + 1;
const NEXT = CUR % 12 + 1;
const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); };
const fmtDate = iso => { if (!iso) return ''; const d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso); return isNaN(d) ? '' : d.toLocaleDateString('en-AU', {day:'numeric', month:'short', year:'numeric'}); };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const str = v => typeof v === 'string' ? v.trim() : (v == null ? '' : String(v));
const arr = v => Array.isArray(v) ? v : [];
const monthsOf = v => [...new Set(arr(v).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 12))].sort((a, b) => a - b);
const pick = (v, opts, d) => { const s = str(v).toLowerCase(); return opts.find(o => s === o) || opts.find(o => s.includes(o)) || d; };
const hexOf = v => /^#[0-9a-f]{6}$/i.test(str(v)) ? str(v) : '';
const clone = o => JSON.parse(JSON.stringify(o, (k, v) => k.startsWith('_') ? undefined : v));
const accNo = n => 'No. ' + String(n || 0).padStart(4, '0');
const monthRange = ms => {
  if (!ms.length) return '';
  if (ms.length === 12) return 'All year';
  const set = new Set(ms), runs = [];
  let start = ms.find(m => !set.has(m === 1 ? 12 : m - 1)) ?? ms[0], m = start, guard = 0;
  do {
    if (set.has(m) && !set.has(m === 1 ? 12 : m - 1)) {
      let e = m; while (set.has(e % 12 + 1) && e % 12 + 1 !== m) e = e % 12 + 1;
      runs.push(m === e ? MONS[m-1] : MONS[m-1] + ' to ' + MONS[e-1]);
    }
    m = m % 12 + 1;
  } while (m !== start && ++guard < 13);
  return runs.join(', ');
};
let toastT;
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 4200); };

/* ---------- pressed-sprig drawing for sheets without a photo ---------- */
function sprig(seed, hex, kind) {
  let s = 2166136261; for (const ch of String(seed)) { s ^= ch.charCodeAt(0); s = Math.imul(s, 16777619) >>> 0; }
  const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const fine = /fern|grass|herb|bulb/.test(kind || ''), broad = /tree|shrub|climber/.test(kind || '');
  const n = (fine ? 9 : 5) + Math.floor(rnd() * 4), lean = (rnd() - .5) * 34;
  const L = (fine ? 15 : broad ? 26 : 21) + rnd() * 8, W = (fine ? 3 : broad ? 9 : 6) + rnd() * 3;
  const P0 = [60, 144], P1 = [60 - lean * .7, 86], P2 = [60 + lean, 28];
  const at = t => [(1-t)*(1-t)*P0[0] + 2*(1-t)*t*P1[0] + t*t*P2[0], (1-t)*(1-t)*P0[1] + 2*(1-t)*t*P1[1] + t*t*P2[1]];
  const f = v => v.toFixed(1);
  let out = `<path d="M${P0[0]} ${P0[1]} Q ${f(P1[0])} ${P1[1]} ${f(P2[0])} ${P2[1]}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`;
  for (let i = 1; i <= n; i++) {
    const t = .14 + .78 * i / (n + 1), [x, y] = at(t), side = i % 2 ? 1 : -1;
    const a = (38 + rnd() * 26) * Math.PI / 180, len = L * (1 - .4 * t), wid = W * (1 - .3 * t);
    const dx = side * Math.sin(a) * len, dy = -Math.cos(a) * len, px = -dy / len, py = dx / len;
    const mx = x + dx * .45, my = y + dy * .45;
    out += `<path d="M${f(x)} ${f(y)} Q ${f(mx + px*wid)} ${f(my + py*wid)} ${f(x+dx)} ${f(y+dy)} Q ${f(mx - px*wid)} ${f(my - py*wid)} ${f(x)} ${f(y)}Z" fill="var(--gum)" fill-opacity=".8" stroke="currentColor" stroke-width=".5"/>`;
  }
  if (hex) {
    for (let k = 0; k < 5; k++) out += `<ellipse cx="${f(P2[0])}" cy="${f(P2[1] - 7)}" rx="4" ry="7.5" transform="rotate(${k*72} ${f(P2[0])} ${P2[1]})" fill="${hex}" stroke="currentColor" stroke-width=".5"/>`;
    out += `<circle cx="${f(P2[0])}" cy="${P2[1]}" r="2.6" fill="var(--stone)" stroke="currentColor" stroke-width=".5"/>`;
  }
  return `<svg viewBox="0 0 120 150" role="img" aria-label="Drawing of a pressed sprig">${out}</svg>`;
}

/* ---------- example sheets, shown only while the catalogue is empty ---------- */
const EXAMPLES = [
  { id:'ex-waratah', example:true, acc:1, det:'Example', createdAt:'2026-11-01', commonName:'Waratah', botanicalName:'Telopea speciosissima', family:'Proteaceae', confidence:100,
    kind:'shrub', foliage:'evergreen', nativeStatus:'local native',
    summary:'The floral emblem of New South Wales, carrying crimson flower heads the size of a fist on tall, leathery stems. It grows wild on the sandstone ridges around the Blue Mountains.',
    origin:{region:'Central and southern coast and ranges of New South Wales', habitat:'Open eucalypt forest on deep, sandy, well-drained sandstone soils', story:'Telopea comes from the Greek for "seen from afar", and speciosissima means "most beautiful". It sprouts again from a woody lignotuber after bushfire.'},
    weed:{level:'none', note:''},
    care:{light:'Morning sun with shelter from hot afternoon sun', water:'Deep soak weekly in dry spells for the first two summers, then mostly rainfall', soil:'Acidic, sandy and sharply drained. It rots in heavy clay', feeding:'Low-phosphorus native fertiliser only, in early spring', pruning:'Cut flowered stems back by half straight after flowering', frost:'Hardy to moderate frost once established. Protect young plants', difficulty:'moderate'},
    flowering:{months:[9,10,11], colour:'Crimson', hex:'#b3202c', note:'Large domed heads of up to 250 small flowers ringed by red bracts.'},
    size:{height:'3 to 4 m', spread:'1.5 to 2 m', habit:'Upright, multi-stemmed shrub', growth:'moderate'},
    toxicity:'Not known to be toxic to people, dogs or cats.',
    tasks:[{months:[8], task:'Feed lightly with low-phosphorus native fertiliser and top up leaf mulch.'},{months:[11,12], task:'Prune flowered stems back by half to keep it bushy.'},{months:[1,2], task:'Water deeply once a week through hot, dry spells.'}],
    health:[{date:'2026-11-01', status:'thriving', observations:['Example entry: firm, dark green leaves and full flower heads.'], actions:[]}],
    fact:'Honeyeaters do most of the pollinating. The flower heads hold enough nectar to drip.', alternatives:[], location:'Front bed', planted:'', notes:'' },
  { id:'ex-rhododendron', example:true, acc:2, det:'Example', createdAt:'2026-11-01', commonName:'Rhododendron', botanicalName:'Rhododendron cv.', family:'Ericaceae', confidence:100,
    kind:'shrub', foliage:'evergreen', nativeStatus:'exotic',
    summary:'A classic cool-climate woodland shrub, covering itself in trusses of bell-shaped flowers in late spring. It thrives in cool mountain air and acidic, leafy soil.',
    origin:{region:'Himalaya, south-west China and the mountains of South-East Asia', habitat:'Cool, misty mountain forest with acidic, leafy soil', story:'The name joins the Greek rhodon, "rose", and dendron, "tree". Cool mountain gardens across eastern Australia have prized them since the nineteenth century for their bold November displays.'},
    weed:{level:'none', note:''},
    care:{light:'Dappled shade or morning sun', water:'Keep evenly moist. The fine roots sit near the surface and dry out fast', soil:'Acidic, humus-rich and free-draining', feeding:'Azalea and camellia food after flowering', pruning:'Snap off spent trusses. Shape lightly after flowering if needed', frost:'Hardy. Late frosts can brown open flowers', difficulty:'easy'},
    flowering:{months:[10,11], colour:'Rose pink', hex:'#d6588a', note:'Rounded trusses of ten or more flowers at the tip of each branch.'},
    size:{height:'2 to 3 m', spread:'2 to 3 m', habit:'Dense, rounded shrub', growth:'slow'},
    toxicity:'All parts are toxic to people, dogs and cats if eaten.',
    tasks:[{months:[11,12], task:'Deadhead spent trusses and feed with azalea and camellia food.'},{months:[1,2], task:'Mulch with leaf litter and water during dry weeks.'},{months:[8], task:'Check for lace bug on the underside of leaves before spring growth.'}],
    health:[{date:'2026-11-01', status:'fair', observations:['Example entry: pale stippling on older leaves suggests lace bug.'], actions:['Check leaf undersides and hose them off or treat if insects are present.']}],
    fact:'Honey made from some rhododendron species is toxic, and has been known as "mad honey" since ancient Greece.', alternatives:[], location:'Side path', planted:'', notes:'' },
  { id:'ex-maple', example:true, acc:3, det:'Example', createdAt:'2026-11-01', commonName:'Japanese maple', botanicalName:'Acer palmatum', family:'Sapindaceae', confidence:100,
    kind:'tree', foliage:'deciduous', nativeStatus:'exotic',
    summary:'A small, layered tree grown for its finely cut leaves, which turn scarlet and gold in autumn. Cold mountain nights bring out the strongest colour.',
    origin:{region:'Japan, Korea and eastern China', habitat:'Understorey of cool, moist woodland', story:'Palmatum refers to the hand-shaped leaf. Japanese gardeners have selected hundreds of forms over about three centuries.'},
    weed:{level:'none', note:''},
    care:{light:'Morning sun or bright dappled shade, out of hot wind', water:'Regular water in summer. Leaf edges scorch when it dries out', soil:'Moist, well-drained and slightly acidic', feeding:'Light feed of slow-release fertiliser in early spring', pruning:'Remove crossing branches in midwinter while fully dormant', frost:'Fully hardy. Late frost can nip new leaves', difficulty:'easy'},
    flowering:{months:[9,10], colour:'Small and reddish', hex:'#8f2f3a', note:'Flowers are tiny. It is grown for foliage, with autumn colour in April and May.'},
    size:{height:'4 to 6 m', spread:'3 to 5 m', habit:'Rounded, layered small tree', growth:'slow'},
    toxicity:'Not known to be toxic to dogs or cats.',
    tasks:[{months:[4,5], task:'Enjoy the autumn colour and rake fallen leaves onto beds as mulch.'},{months:[7], task:'Prune out crossing or dead branches while dormant.'},{months:[12,1,2], task:'Water deeply in hot weeks to prevent leaf scorch.'}],
    health:[{date:'2026-11-01', status:'thriving', observations:['Example entry: fresh spring growth with no scorch.'], actions:[]}],
    fact:'The winged seeds spin like helicopter blades, which slows their fall and carries them away from the parent tree.', alternatives:[], location:'Back lawn', planted:'', notes:'' }
];

/* ---------- state ---------- */
const BLANK_GARDEN = () => ({ id:'', name:'', place:'', climate:'', client:{name:'', phone:'', email:'', address:''}, notes:'', createdAt:'', lastOpened:'', lastBackup:'', archived:false });
const freshIntake = () => ({ items:[], zoneId:'', location:'', hint:'', busy:false, reading:false, error:'', ctl:null });
const freshBed = () => ({ items:[], zoneId:'', note:'', busy:false, reading:false, error:'', ctl:null });
const photosLink = name => name ? `<a class="more" href="${esc('https://www.google.com/search?udm=2&q=' + encodeURIComponent(name + ' plant'))}">See photos</a>` : '';
const S = {
  db:null, sample:null, assets:null, user:null, ready:false, loaded:false, slow:false, local:false,
  canWrite:true, sampleOff:false, maxImages:0,
  hasGarden:false, gardenCount:0, gardens:null, gardensLoading:false, gardenQuery:'', gardenEditId:'',
  libBackingUp:false, libStatus:'', gBackupBusy:{},
  garden:BLANK_GARDEN(), plants:[], beds:[],
  filter:{q:'', flag:'', loc:'', sort:'new'},
  intake:freshIntake(), draft:null, saving:false,
  form:{}, photoIdx:0, confirm:'', busy:{}, ask:{id:'', q:'', text:'', busy:false, error:''},
  bed:freshBed(),
  dirty:false, lastRoute:''
};
const FULL_OK = new Set();

const baseList = () => S.plants.length ? S.plants : (S.loaded ? EXAMPLES : []);
const findPlant = id => S.plants.find(p => p.id === id) || (!S.plants.length ? EXAMPLES.find(p => p.id === id) : null);
const latest = p => arr(p.health)[0] || null;
const inFlower = (p, m = CUR) => arr(p.flowering?.months).includes(m);
const jobsFor = m => baseList().flatMap(p => arr(p.tasks).filter(t => arr(t.months).includes(m)).map(t => ({p, task:t.task})));
const canAsk = () => !!S.sample && !S.sampleOff;
const canPhoto = () => canAsk() && S.maxImages > 0;

/* ---------- Claude ---------- */
const gardenCtx = () => `Garden: ${S.garden.place}. Gardener's climate and soil notes: ${S.garden.climate} Southern Hemisphere. Today is ${todayISO()} (${MONTHS[CUR-1]}).`;
const STYLE = 'Write in Australian English with metric units, for a capable home gardener. Be concrete and specific to this garden\'s climate. Keep each text field to one or two plain sentences. No markdown.';
const SHEET_SHAPE = `{
"isPlant": true,
"commonName": "the name most used in Australia",
"botanicalName": "Genus species for a species; Genus 'Cultivar Name' with no species for a garden hybrid; Genus species 'Cultivar Name' for a selection of one species",
"parentage": "for a hybrid or cultivar, its parent species written as Genus species × Genus species, otherwise empty",
"family": "",
"confidence": 0,
"confidenceNote": "what the identification rests on, and the one extra photo or check that would confirm it",
"alternatives": [{"commonName":"","botanicalName":"","tell":"how to tell it from your first choice"}],
"kind": "tree | shrub | perennial | annual | bulb | climber | groundcover | grass | fern | succulent | herb | vegetable | other",
"foliage": "evergreen | deciduous | semi-deciduous",
"summary": "two sentences a visitor would enjoy on a garden label",
"origin": {"region":"where it grows wild","habitat":"the conditions it evolved in","story":"two or three sentences: history in gardens, meaning of the name, cultural notes"},
"nativeStatus": "local native | Australian native | exotic",
"weed": {"level":"none | watch | weed","note":"if it is a known environmental weed or garden escapee in this region, say so and how to contain it, otherwise empty"},
"care": {"light":"","water":"","soil":"","feeding":"","pruning":"","frost":"how it copes with this garden's winters","difficulty":"easy | moderate | demanding"},
"flowering": {"months":[9,10,11],"colour":"","hex":"#rrggbb of the typical flower","note":"what the display is like, or what it is grown for if not flowers"},
"size": {"height":"","spread":"","habit":"","growth":"slow | moderate | fast"},
"toxicity": "risk to people, dogs and cats, or 'Not known to be toxic'",
"tasks": [{"months":[8],"task":"one seasonal job for this garden"}],
"health": {"status":"thriving | fair | needs attention | cannot tell","observations":["what is visible"],"actions":["what to do, if anything"]},
"fact": "one surprising, true detail"
}`;
const SHEET_RULES = 'Rules: confidence is an integer from 0 to 100. Give up to three alternatives, or an empty list if certain. Months are numbers 1 to 12 as they fall in THIS garden (Southern Hemisphere, this climate); use an empty months list if it does not flower. Give three to six tasks spread across the year.';

function identifyPrompt(it) {
  return `You are a careful botanist and horticulturist helping a home gardener catalogue their garden.
${gardenCtx()}
The attached photo${it.items.length > 1 ? 's show' : ' shows'} one plant growing in this garden${placeText(it.zoneId, it.location) ? ', in ' + placeText(it.zoneId, it.location) : ''}.${zoneOf(it.zoneId) ? ' Fit the care advice to the conditions of that zone.' : ''}${it.hint ? ' The gardener adds: "' + it.hint + '".' : ''}
Identify it and write its catalogue sheet. This is a home garden, so nursery-bought cultivars and hybrids are far more likely than wild species: when the features fit a widely sold cultivar or hybrid, name that rather than one of its parent species, and never give a parent species as the botanical name of a hybrid. Be honest about certainty: foliage alone is often ambiguous, so give a real confidence figure and the closest look-alikes, including a parent species or sister cultivar where that is a real possibility. Judge health only from what is visible in the photo.
${STYLE}
Reply with only one JSON object in exactly this shape:
${SHEET_SHAPE}
${SHEET_RULES}
If the photo does not show a plant, reply only {"isPlant":false,"reason":"what it shows instead"}.`;
}
function namePrompt(name, p) {
  return `You are a careful botanist and horticulturist helping a home gardener catalogue their garden.
${gardenCtx()}
The gardener has determined that a plant in their garden${placeText(p.zoneId, p.location) ? ' (growing in ' + placeText(p.zoneId, p.location) + ')' : ''} is: "${name}". Write its catalogue sheet for that plant. If the name is ambiguous, choose the form most commonly grown in gardens in this region. If it is a hybrid or cultivar, write the sheet for that cultivar itself, not for a parent species.
${STYLE}
Reply with only one JSON object in exactly this shape:
${SHEET_SHAPE}
${SHEET_RULES}
Set confidence to 100, alternatives to [], and health to {"status":"cannot tell","observations":[],"actions":[]}. If "${name}" is not a plant you can recognise, reply only {"isPlant":false,"reason":"why"}.`;
}
function healthPrompt(p) {
  const last = latest(p);
  return `You are a plant health adviser. ${gardenCtx()}
The attached photo is a new picture of the gardener's ${p.commonName} (${p.botanicalName})${placeText(p.zoneId, p.location) ? ', growing in ' + placeText(p.zoneId, p.location) : ''}.${last ? ` The last check on ${last.date} recorded: ${last.status}. ${arr(last.observations).join(' ')}` : ''}
Assess its health from what is visible: leaf colour, spots, pests, wilting, dieback, new growth, flowering. Take the season into account. Name a likely cause only when the evidence supports it, and say what to check when it does not.
${STYLE}
Reply with only one JSON object: {"status":"thriving | fair | needs attention | cannot tell","observations":["up to four things you can see"],"actions":["up to four things to do, most important first, or an empty list"],"samePlant":true}
Set samePlant to false if the photo clearly shows a different plant.`;
}
function askPrompt(p, q) {
  return `You are a knowledgeable, plain-spoken gardening adviser. ${gardenCtx()}
The gardener is asking about their ${p.commonName} (${p.botanicalName}, ${p.family})${placeText(p.zoneId, p.location) ? ', growing in ' + placeText(p.zoneId, p.location) : ''}.
Latest health check: ${latest(p) ? latest(p).status + '. ' + arr(latest(p).observations).join(' ') : 'none recorded'}.
${p.notes ? 'Their own notes: ' + p.notes : ''}
Question: ${q}
Answer in under 160 words of plain text with no markdown. Be specific to this plant and this climate. If the answer depends on something you cannot know, say what to check.`;
}
function bedPrompt(note, n, zoneId) {
  const have = S.plants.map(p => p.commonName + ' (' + p.botanicalName + ')').slice(0, 120).join('; ');
  const views = n > 1
    ? `Two photos are attached. Photo 1 is the main view and defines the spot to plant: the ground in its foreground and centre. Photo 2 shows the same spot from the opposite direction. Use photo 2 only to understand depth, light, shelter and what surrounds the spot, and do not plan for ground that appears only in photo 2. Give every position as it appears in photo 1. If the two photos do not appear to show the same spot, set sameSpot to false and plan from photo 1 alone.`
    : `The attached photo shows one section of the gardener's garden.`;
  return `You are a garden designer and horticulturist. ${gardenCtx()}
${views}${note ? ' The gardener says: "' + note + '".' : ''}${zoneOf(zoneId) ? ' This spot is in ' + placeText(zoneId, '') + '.' : ''}
Already growing elsewhere in the garden: ${have || 'nothing catalogued yet'}.
Read the spot from the photo, then suggest exactly five plants that would do well right there. Choose a mix of heights and flowering seasons so something is in flower for as much of the year as possible. Include at least two Australian natives suited to this region if they fit. Never suggest a plant that is an environmental weed in this region, and do not repeat plants already in the garden.
${STYLE}
Reply with only one JSON object in exactly this shape:
{
"isGarden": true,
"title": "three to five words naming this spot",
"sameSpot": true,
"reading": {"area":"one sentence saying exactly which patch of ground you are planning for, using landmarks visible in the photo, so the gardener can check you understood","light":"the light you can see and your best guess at aspect","conditions":"soil, moisture, shelter and competition as far as visible","seen":["plants or features you can make out"],"style":"the character of the planting so far"},
"suggestions": [{"commonName":"","botanicalName":"","kind":"tree | shrub | perennial | bulb | climber | groundcover | grass | fern | other","why":"why it suits this exact spot and climate","where":"where in the picture to plant it and what to pair it with","months":[10,11],"colour":"","hex":"#rrggbb of the flower","size":"height by spread","nativeStatus":"local native | Australian native | exotic"}],
"avoid": [{"name":"","why":"a tempting choice that would struggle or misbehave here"}]
}
Months are flowering months, numbers 1 to 12, as they fall in this garden. Give one or two entries in avoid. If the photo does not show a garden or outdoor planting space, reply only {"isGarden":false,"reason":"what it shows instead"}.`;
}
const KEY_ERRS = new Set([
  'Add your Claude API key in Settings to use photo identification.',
  'Claude refused the API key. Check it in Settings.'
]);
const errHTML = msg => !msg ? '' : `<p class="err" role="alert">${esc(msg)}${KEY_ERRS.has(msg) ? ' <button class="linkbtn" type="button" data-act="settings">Open Settings</button>' : ''}</p>`;
function sampleCopy(e) {
  switch (e?.code) {
    case 'no_key': return 'Add your Claude API key in Settings to use photo identification.';
    case 'bad_key': return 'Claude refused the API key. Check it in Settings.';
    case 'not_granted': case 'sampling_disabled': case 'not_declared': case 'capability_disabled': case 'capability_removed':
      S.sampleOff = true; return 'Claude isn’t available in this view, so photo identification is switched off here.';
    case 'images_unavailable': S.maxImages = 0; return 'This view can’t send photos to Claude.';
    case 'rate_limited': return 'You’ve reached a usage limit for now. Try again a little later.';
    case 'session_expired': return 'Your Claude session has expired. Sign in again, then retry.';
    case 'image_rejected': return 'Claude couldn’t accept that photo. Try a JPEG or PNG under 20 MB.';
    case 'refused': return 'Claude declined that request. Try a different photo.';
    case 'invalid_json': case 'empty_completion': return 'The answer came back incomplete. Try again.';
    default: return 'Couldn’t reach Claude just now. Try again.';
  }
}
function normHealth(h, date) {
  return { date: date || todayISO(), status: pick(h?.status, ['needs attention','thriving','fair','cannot tell'], 'cannot tell'),
    observations: arr(h?.observations).map(str).filter(Boolean).slice(0, 6), actions: arr(h?.actions).map(str).filter(Boolean).slice(0, 6) };
}
function normSheet(r) {
  return {
    commonName: str(r.commonName) || str(r.botanicalName) || 'Unnamed plant', botanicalName: str(r.botanicalName), parentage: str(r.parentage), family: str(r.family),
    confidence: Math.max(0, Math.min(100, Math.round(Number(r.confidence) || 0))), confidenceNote: str(r.confidenceNote),
    alternatives: arr(r.alternatives).map(a => ({commonName:str(a?.commonName), botanicalName:str(a?.botanicalName), tell:str(a?.tell)})).filter(a => a.commonName || a.botanicalName).slice(0, 3),
    kind: pick(r.kind, ['groundcover','tree','shrub','perennial','annual','bulb','climber','grass','fern','succulent','herb','vegetable'], 'other'),
    foliage: pick(r.foliage, ['semi-deciduous','evergreen','deciduous'], ''),
    summary: str(r.summary),
    origin: {region:str(r.origin?.region), habitat:str(r.origin?.habitat), story:str(r.origin?.story)},
    nativeStatus: pick(r.nativeStatus, ['local native','australian native','exotic'], ''),
    weed: {level: pick(r.weed?.level, ['none','watch','weed'], 'none'), note: str(r.weed?.note)},
    care: {light:str(r.care?.light), water:str(r.care?.water), soil:str(r.care?.soil), feeding:str(r.care?.feeding), pruning:str(r.care?.pruning), frost:str(r.care?.frost), difficulty: pick(r.care?.difficulty, ['easy','moderate','demanding'], '')},
    flowering: {months: monthsOf(r.flowering?.months), colour:str(r.flowering?.colour), hex:hexOf(r.flowering?.hex), note:str(r.flowering?.note)},
    size: {height:str(r.size?.height), spread:str(r.size?.spread), habit:str(r.size?.habit), growth: pick(r.size?.growth, ['slow','moderate','fast'], '')},
    toxicity: str(r.toxicity),
    tasks: arr(r.tasks).map(t => ({months: monthsOf(t?.months), task: str(t?.task)})).filter(t => t.task && t.months.length).slice(0, 8),
    fact: str(r.fact)
  };
}

/* ---------- photos ---------- */
async function prepImage(file, thumbMax = 380) {
  let src;
  try { src = await createImageBitmap(file, {imageOrientation:'from-image'}); }
  catch (_) {
    src = await new Promise((res, rej) => { const im = new Image(), u = URL.createObjectURL(file); im.onload = () => res(im); im.onerror = () => rej(new Error('decode')); im.src = u; });
  }
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  const draw = max => { const k = Math.min(1, max / Math.max(sw, sh)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; };
  const big = draw(1568);
  const blob = await new Promise(r => big.toBlob(r, 'image/jpeg', .86));
  if (!blob) throw new Error('encode');
  return { blob, url: URL.createObjectURL(blob), thumb: draw(thumbMax).toDataURL('image/jpeg', .7) };
}
async function readFiles(files, max, thumbMax) {
  const out = [], list = [...files].filter(f => !f.type || f.type.startsWith('image/')).slice(0, max);
  for (const f of list) { try { out.push(await prepImage(f, thumbMax)); } catch (_) { toast('One photo couldn’t be read. Try a JPEG or PNG.'); } }
  return out;
}
async function storePhoto(item) {
  if (!S.assets) return null;
  try { const up = await S.assets.upload(item.blob, {type:'image/jpeg'}); const u = photoURL(up.id); if (u) FULL_OK.add(u); return {id: up.id, date: todayISO()}; }
  catch (e) { return null; }
}
function imgTag(thumb, full, alt) {
  if (full && (FULL_OK.has(full) || !thumb)) return `<img src="${esc(full)}" alt="${esc(alt)}" loading="lazy">`;
  return `<img src="${esc(thumb)}" ${full ? `data-full="${esc(full)}"` : ''} alt="${esc(alt)}" loading="lazy">`;
}
function upgradeImages() {
  document.querySelectorAll('img[data-full]').forEach(img => {
    const full = img.dataset.full; img.removeAttribute('data-full');
    const im = new Image(); im.onload = () => { FULL_OK.add(full); img.src = full; }; im.src = full;
  });
}
function photosOf(p) {
  if (p._items) return p._items.map(x => ({thumb:x.url, full:''}));
  const ph = arr(p.photos);
  if (ph.length) return ph.map((x, i) => ({thumb: i === 0 ? (p.thumb || '') : '', full: photoURL(x.id)})).filter(x => x.thumb || x.full);
  return p.thumb ? [{thumb:p.thumb, full:''}] : [];
}

/* ---------- saving ---------- */
function writeFail(e) {
  if (e?.code === 'quota_exceeded') toast('The catalogue is full. Remove something before adding more.');
  else if (e?.code === 'invalid_argument') { S.canWrite = false; toast('This view is read-only, so that change wasn’t saved.'); }
  else toast('That didn’t save. Check your connection and try again.');
}
async function putDoc(coll, key, obj) {
  const doc = clone(obj); delete doc.id;
  if (S.db) { await S.db.collection(coll).doc(obj.id).set(doc); return; }
  const list = S[key], i = list.findIndex(x => x.id === obj.id);
  if (i >= 0) list[i] = {...doc, id: obj.id}; else list.push({...doc, id: obj.id});
}
async function delDoc(coll, key, id) {
  if (S.db) { await S.db.collection(coll).doc(id).delete(); return; }
  S[key] = S[key].filter(x => x.id !== id);
}
const savePlant = p => putDoc('plants', 'plants', p);

/* ---------- views ---------- */
function route() {
  const h = location.hash.replace(/^#/, '');
  if (S.loaded && !S.hasGarden) {
    return S.gardenCount > 0 ? {v:'gardens'} : {v:'welcome'};
  }
  if (h === 'gardens') return {v:'gardens'};
  if (h === 'calendar' || h === 'ideas' || h === 'zones') return {v:h};
  if (h.startsWith('z-') && zoneOf(h.slice(2))) return {v:'zone', id:h.slice(2)};
  if (h === 'draft' && S.draft) return {v:'draft'};
  if (h.startsWith('p-') && findPlant(h.slice(2))) return {v:'plant', id:h.slice(2)};
  return {v:'catalogue'};
}
function statusPill(h) {
  if (!h) return '';
  const m = {'thriving':['ok','● Thriving'], 'fair':['warn','◐ Fair'], 'needs attention':['bad','▲ Needs attention'], 'cannot tell':['mute','? Not assessed']}[h.status] || ['mute','? Not assessed'];
  return `<span class="pill ${m[0]}">${m[1]}</span>`;
}
function monthStrip(months, hex, mini) {
  return `<div class="months${mini ? ' mini' : ''}" role="img" aria-label="${esc(months.length ? 'Flowers ' + monthRange(months) : 'No flowering months recorded')}">` +
    MON.map((l, i) => { const on = months.includes(i + 1); return `<span class="m${on ? ' on' : ''}${i + 1 === CUR ? ' now' : ''}"><i${on ? ` style="background:${hex || 'var(--gum)'}"` : ''}></i><b>${l}</b></span>`; }).join('') + '</div>';
}
function mountHTML(p, idx) {
  const ph = photosOf(p), cur = ph[Math.min(idx || 0, ph.length - 1)];
  return `<div class="mount"><span class="tape a"></span><span class="tape b"></span>${cur ? imgTag(cur.thumb, cur.full, p.commonName) : sprig(p.botanicalName || p.commonName, p.flowering?.hex, p.kind)}</div>`;
}
function cardHTML(p) {
  const h = latest(p);
  return `<a class="card" href="#p-${esc(p.id)}">${mountHTML(p, 0)}
    <div class="lab"><span class="acc">${accNo(p.acc)}</span><h3>${esc(p.commonName)}</h3><p class="binomial">${esc(p.botanicalName)}</p>
    <div class="meta">${p.example ? '<span class="chip eg">Example</span>' : ''}${placeChip(p) ? `<span class="chip">${esc(placeChip(p))}</span>` : ''}${inFlower(p) ? '<span class="pill mute">✿ In flower</span>' : ''}${h && h.status !== 'thriving' && h.status !== 'cannot tell' ? statusPill(h) : ''}${p.weed?.level === 'weed' ? '<span class="chip weed">Weed</span>' : ''}</div></div></a>`;
}
function shownPlants() {
  const f = S.filter, q = f.q.trim().toLowerCase();
  const loc = S.zones.length ? (f.loc === '_none' || zoneOf(f.loc) ? f.loc : '') : f.loc;
  let list = baseList().filter(p => (!q || [p.commonName, p.botanicalName, p.family, p.location, p.kind, zoneName(p)].some(v => str(v).toLowerCase().includes(q)))
    && (!loc || (S.zones.length ? (loc === '_none' ? !zoneOf(p.zoneId) : zoneIdsUnder(loc).includes(p.zoneId)) : p.location === loc))
    && (f.flag !== 'flower' || inFlower(p))
    && (f.flag !== 'attention' || latest(p)?.status === 'needs attention'));
  return list.slice().sort(f.sort === 'az' ? (a, b) => a.commonName.localeCompare(b.commonName) : (a, b) => (b.acc || 0) - (a.acc || 0));
}
function gridHTML() {
  if (!S.loaded) return `<div class="grid">${'<div class="skel"></div>'.repeat(4)}</div>${S.slow ? '<p class="empty">The catalogue can’t be reached yet. It will appear when the connection returns.</p>' : ''}`;
  const list = shownPlants();
  if (!list.length) return '<p class="empty">No plants match that search.</p>';
  if (!S.zones.length || !S.filter.group || !S.plants.length) return `<div class="grid">${list.map(cardHTML).join('')}</div>`;
  const nPl = n => `<span class="mono muted">${n} ${n === 1 ? 'plant' : 'plants'}</span>`;
  const groups = topZones().map(z => ({z, own: list.filter(p => p.zoneId === z.id), subs: subZones(z.id).map(sz => ({z: sz, items: list.filter(p => p.zoneId === sz.id)})).filter(g => g.items.length)})).filter(g => g.own.length || g.subs.length);
  const loose = list.filter(p => !zoneOf(p.zoneId));
  return groups.map(g => `<section class="zgroup"><h3><a href="#z-${esc(g.z.id)}"><span class="mono muted">${esc(zoneNo(g.z))}</span> ${esc(g.z.name)}</a>${aspectChip(g.z)}${nPl(g.own.length + g.subs.reduce((t, x) => t + x.items.length, 0))}</h3>${g.own.length ? `<div class="grid">${g.own.map(cardHTML).join('')}</div>` : ''}${g.subs.map(x => `<h4 class="subhead"><a href="#z-${esc(x.z.id)}">${esc(zoneNo(x.z))} · ${esc(x.z.name)}</a>${nPl(x.items.length)}</h4><div class="grid">${x.items.map(cardHTML).join('')}</div>`).join('')}</section>`).join('')
    + (loose.length ? `<section class="zgroup"><h3><span>Not placed yet</span><span class="mono muted">${loose.length} ${loose.length === 1 ? 'plant' : 'plants'}</span></h3><div class="grid">${loose.map(cardHTML).join('')}</div></section>` : '');
}
function intakeHTML() {
  const it = S.intake;
  if (!S.canWrite) return '';
  let body;
  if (it.busy) {
    body = `<div class="working"><div class="scan"><img src="${esc(it.items[0].url)}" alt=""></div><div><p><strong>Identifying your plant.</strong></p><p class="muted">This usually takes 10 to 40 seconds.</p><p style="margin-top:10px"><button class="btn ghost sm" type="button" data-act="stop-identify">Stop</button></p></div></div>`;
  } else if (it.items.length) {
    body = `<div class="thumbs">${it.items.map((x, i) => `<figure><img src="${esc(x.url)}" alt="Photo ${i + 1}"><button type="button" data-act="drop-photo" data-i="${i}" aria-label="Remove photo ${i + 1}">×</button></figure>`).join('')}</div>
      <div class="fields">${zoneField('in-zone', 'in-zone', it.zoneId)}<div class="field"><label for="in-loc">${S.zones.length ? 'Spot within the zone' : 'Where in the garden'}</label><input id="in-loc" type="text" maxlength="60" list="locs" placeholder="Front bed, by the gate" data-bind="in-loc" value="${esc(it.location)}"></div>
      <div class="field"><label for="in-hint">Anything you know about it</label><input id="in-hint" type="text" maxlength="140" placeholder="Optional. The tag said camellia" data-bind="in-hint" value="${esc(it.hint)}"></div></div>
      <div class="row"><button class="btn" type="button" data-act="identify" ${canPhoto() ? '' : 'disabled'}>Identify this plant</button>${it.items.length < S.maxImages || !S.maxImages ? '<button class="btn ghost" type="button" data-act="pick" data-which="plant">Add another photo</button>' : ''}<button class="linkbtn" type="button" data-act="clear-intake">Start over</button></div>`;
  } else {
    body = `<div class="drop" data-drop="plant"><button class="btn" type="button" data-act="pick" data-which="plant">Choose or take photos</button><small>${it.reading ? 'Reading photos…' : 'Or drop photos here, or paste one from the clipboard.'}</small></div>`;
  }
  const note = !S.ready ? '' : !canAsk() ? '<p class="err">Identification works when this page is open in Claude and you are signed in.</p>' : !canPhoto() ? '<p class="err">This view can’t send photos to Claude, so identification is off here.</p>' : '';
  return `<section class="intake" aria-labelledby="add-h"><div class="copy"><h2 id="add-h">Add a plant</h2><p>Photograph the whole plant, then a leaf or flower up close. Two or three photos give a surer name than one.</p></div>
    <div>${body}${errHTML(it.error)}${note}</div></section>`;
}
function vCatalogue() {
  const base = baseList(), real = S.plants, eg = S.loaded && !real.length;
  const locs = [...new Set(real.map(p => p.location).filter(Boolean))].sort();
  const flowerN = base.filter(p => inFlower(p)).length, attn = base.filter(p => latest(p)?.status === 'needs attention').length, jobs = jobsFor(CUR).length;
  const f = S.filter;
  return `<div class="ledger" aria-label="Summary">${S.loaded ? `<span><b>${real.length}</b> ${real.length === 1 ? 'specimen' : 'specimens'}${eg ? ' (3 examples shown)' : ''}</span><span><b>${flowerN}</b> in flower this ${MONTHS[CUR-1]}</span><span class="${attn ? 'flag' : ''}"><b>${attn}</b> ${attn === 1 ? 'needs' : 'need'} attention</span><span><b>${jobs}</b> ${jobs === 1 ? 'job' : 'jobs'} for ${MONTHS[CUR-1]}</span>` : '<span>Opening the catalogue…</span>'}</div>
    ${intakeHTML()}
    <datalist id="locs">${locs.map(l => `<option value="${esc(l)}">`).join('')}</datalist>
    <div class="tools"><h2>${eg ? 'Example sheets' : 'The catalogue'}</h2>
      <label class="sr" for="q">Search the catalogue</label><input class="search" id="q" type="search" placeholder="Search names" data-bind="q" value="${esc(f.q)}">
      ${S.zones.length ? `<label class="sr" for="loc">Filter by zone</label><select id="loc" data-bind="loc"><option value="">All zones</option>${zoneOptions(f.loc)}<option value="_none" ${f.loc === '_none' ? 'selected' : ''}>Not placed yet</option></select><button class="chipbtn" type="button" data-act="group" aria-pressed="${!!f.group}">Group by zone</button>` : locs.length > 1 ? `<label class="sr" for="loc">Filter by place</label><select id="loc" data-bind="loc"><option value="">All of the garden</option>${locs.map(l => `<option ${f.loc === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
      <button class="chipbtn" type="button" data-act="flag" data-flag="flower" aria-pressed="${f.flag === 'flower'}">In flower</button>
      <button class="chipbtn" type="button" data-act="flag" data-flag="attention" aria-pressed="${f.flag === 'attention'}">Needs attention</button>
      <label class="sr" for="sort">Sort</label><select id="sort" data-bind="sort"><option value="new" ${f.sort === 'new' ? 'selected' : ''}>Newest first</option><option value="az" ${f.sort === 'az' ? 'selected' : ''}>A to Z</option></select>
    </div>
    ${eg ? '<p class="muted" style="margin:-6px 0 18px;max-width:65ch">These three sheets show what an entry looks like. They disappear when you add your first plant.</p>' : ''}
    <div id="grid">${gridHTML()}</div>`;
}

function vPlant(p, isDraft) {
  const ro = p.example || !S.canWrite, h = latest(p), fl = p.flowering || {months:[]}, care = p.care || {}, size = p.size || {}, org = p.origin || {};
  const ph = photosOf(p), form = S.form[p.id] || {zoneId:p.zoneId || '', location:p.location || '', planted:p.planted || '', notes:p.notes || ''};
  const busy = S.busy[p.id] || '';
  const pz = zoneOf(p.zoneId);
  const chips = (pz ? `<a class="chip" href="#z-${esc(p.zoneId)}">${esc(zoneNo(pz))} · ${esc(zoneName(p))}</a>` : '') + [p.kind, p.foliage, p.nativeStatus === 'australian native' ? 'Australian native' : p.nativeStatus === 'local native' ? 'Local native' : p.nativeStatus, care.difficulty ? care.difficulty + ' to grow' : ''].filter(Boolean)
    .map(c => `<span class="chip">${esc(c)}</span>`).join('') + (p.weed?.level === 'weed' ? '<span class="chip weed">Environmental weed</span>' : p.weed?.level === 'watch' ? '<span class="chip weed">Weed watch</span>' : '') + (p.example ? '<span class="chip eg">Example sheet</span>' : '');
  const careRows = [['Light',care.light],['Water',care.water],['Soil',care.soil],['Feeding',care.feeding],['Pruning',care.pruning],['Frost',care.frost]].filter(r => r[1]);
  const sizeRows = [['Height',size.height],['Spread',size.spread],['Habit',size.habit],['Growth',size.growth]].filter(r => r[1]);
  const tasks = arr(p.tasks).slice().sort((a, b) => ((a.months[0] - CUR + 12) % 12) - ((b.months[0] - CUR + 12) % 12));
  const ask = S.ask.id === p.id ? S.ask : {q:'', text:'', busy:false, error:''};
  const unsure = p.det !== 'Gardener' && !p.example && p.confidence < 70;

  return `${isDraft ? '' : '<a class="back" href="#catalogue">← Back to the catalogue</a>'}
  ${isDraft ? '<div class="banner" style="margin-bottom:18px">This sheet isn’t saved yet. Check the name, then add it to the catalogue.</div>' : ''}
  ${p.example ? '<div class="banner" style="margin-bottom:18px">This is an example sheet. It disappears when you add your first plant.</div>' : ''}
  <article class="sheet">
    <div class="side">
      ${mountHTML(p, S.photoIdx)}
      ${ph.length > 1 ? `<div class="strip-ph">${ph.map((x, i) => `<button type="button" data-act="photo" data-i="${i}" aria-pressed="${i === Math.min(S.photoIdx, ph.length - 1)}" aria-label="Show photo ${i + 1}">${imgTag(x.thumb, x.full, '')}</button>`).join('')}</div>` : ''}
      <div class="label">
        <div class="head">${esc(S.garden.name)}</div>
        <div class="no">${accNo(p.acc)}</div>
        <dl><dt>Sp.</dt><dd><i>${esc(p.botanicalName || p.commonName)}</i></dd>
        ${p.parentage ? `<dt>Par.</dt><dd><i>${esc(p.parentage)}</i></dd>` : ''}
        ${p.family ? `<dt>Fam.</dt><dd>${esc(p.family)}</dd>` : ''}
        ${zoneName(p) || p.location ? `<dt>Loc.</dt><dd>${esc([pz ? zoneNo(pz) + ' · ' + zoneName(p) : '', p.location].filter(Boolean).join(', '))}</dd>` : ''}
        <dt>Coll.</dt><dd>${esc(fmtDate(p.createdAt))}</dd>
        <dt>Det.</dt><dd>${p.det === 'Gardener' ? 'by the gardener' : p.example ? 'example' : `Claude, ${p.confidence}% sure`}</dd></dl>
      </div>
    </div>
    <div>
      <div class="title"><h2>${esc(p.commonName)}</h2><p class="binomial">${esc(p.botanicalName)}</p>${p.parentage ? `<p class="mono muted" style="margin-top:6px">Hybrid parentage: ${esc(p.parentage)}</p>` : ''}<div class="chips">${chips}</div></div>
      <p class="lede">${esc(p.summary)}</p>
      ${unsure ? `<div class="banner bad">Claude is only ${p.confidence}% sure of this name. ${esc(p.confidenceNote)}</div>` : p.confidenceNote && !p.example && p.det !== 'Gardener' ? `<p class="muted" style="margin-top:10px;font-size:var(--t-sm);max-width:65ch">${esc(p.confidenceNote)}</p>` : ''}
      ${p.weed?.note && p.weed.level !== 'none' ? `<div class="banner bad"><strong>${p.weed.level === 'weed' ? 'Environmental weed.' : 'Weed watch.'}</strong> ${esc(p.weed.note)}</div>` : ''}

      <section class="sec"><h3><span>Health</span>${!ro && !isDraft ? `<button class="btn ghost sm" type="button" data-act="health" ${busy || !canPhoto() ? 'disabled' : ''}>${busy === 'health' ? 'Checking…' : 'New health check from a photo'}</button>` : ''}</h3>
        ${h ? `<p>${statusPill(h)} <span class="muted mono">${esc(fmtDate(h.date))}</span></p>
          ${arr(h.observations).length ? `<ul class="list" style="margin-top:10px">${h.observations.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
          ${arr(h.actions).length ? `<p style="margin-top:12px"><strong>What to do</strong></p><ul class="list">${h.actions.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}` : '<p class="muted">No health check recorded yet.</p>'}
        ${arr(p.health).length > 1 ? `<details style="margin-top:12px"><summary>Earlier checks (${p.health.length - 1})</summary><ul class="log">${p.health.slice(1).map(e => `<li>${statusPill(e)} <span class="muted mono">${esc(fmtDate(e.date))}</span><br>${esc(arr(e.observations).join(' '))}</li>`).join('')}</ul></details>` : ''}
      </section>

      ${careRows.length ? `<section class="sec"><h3>Care in this garden</h3><dl class="care">${careRows.map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl></section>` : ''}

      <section class="sec"><h3>Flowering</h3>${monthStrip(arr(fl.months), fl.hex)}
        <p style="margin-top:12px">${fl.months?.length ? `<strong>${esc(monthRange(fl.months))}</strong>${fl.colour ? ', ' + esc(fl.colour.toLowerCase()) : ''}. ` : ''}${esc(fl.note)}</p></section>

      ${tasks.length ? `<section class="sec"><h3>Through the year</h3><ul class="tasks">${tasks.map(t => `<li class="${t.months.includes(CUR) ? 'now' : ''}"><span class="when">${esc(monthRange(t.months))}</span><span>${esc(t.task)}</span></li>`).join('')}</ul></section>` : ''}

      ${sizeRows.length ? `<section class="sec"><h3>Size and habit</h3><dl class="care">${sizeRows.map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl></section>` : ''}

      <section class="sec"><h3>Origin and background</h3>
        ${org.region ? `<p><strong>Grows wild in</strong> ${esc([org.region, org.habitat].filter(Boolean).map(t => /[.!?]$/.test(t) ? t : t + '.').join(' '))}</p>` : ''}
        ${org.story ? `<p>${esc(org.story)}</p>` : ''}${p.fact ? `<p class="muted">${esc(p.fact)}</p>` : ''}
        ${p.toxicity ? `<p><strong>Safety.</strong> ${esc(p.toxicity)}</p>` : ''}</section>

      ${!p.example && S.canWrite ? `<section class="sec"><h3>Is the name right?</h3>
        ${arr(p.alternatives).length ? `<div class="alts">${p.alternatives.map((a, i) => `<div class="alt"><div><strong>${esc(a.commonName)}</strong> <span class="binomial">${esc(a.botanicalName)}</span><br><span class="muted" style="font-size:var(--t-sm)">${esc(a.tell)}</span> ${photosLink(a.botanicalName || a.commonName)}</div><button class="btn ghost sm" type="button" data-act="rename-alt" data-i="${i}" ${busy || !canAsk() ? 'disabled' : ''}>It’s this one</button></div>`).join('')}</div>` : ''}
        <div class="row" style="margin-top:14px"><div class="field" style="flex:1;min-width:200px"><label for="rename">Correct name, if you know it</label><input id="rename" type="text" maxlength="80" placeholder="Common or botanical name" data-bind="rename" value="${esc(S.form._rename || '')}"></div>
        <button class="btn ghost" type="button" data-act="rename" style="align-self:flex-end" ${busy || !canAsk() ? 'disabled' : ''}>${busy === 'rename' ? 'Rewriting…' : 'Rewrite the sheet'}</button></div></section>` : ''}

      ${!ro && !isDraft ? `<section class="sec"><h3>Your notes</h3><div class="formgrid">
        ${zoneField('f-zone', 'f-zone', form.zoneId)}<div class="field"><label for="f-loc">${S.zones.length ? 'Spot within the zone' : 'Where in the garden'}</label><input id="f-loc" type="text" maxlength="60" list="locs2" data-bind="f-loc" value="${esc(form.location)}"></div>
        <div class="field"><label for="f-planted">Planted</label><input id="f-planted" type="text" maxlength="40" placeholder="Spring 2023" data-bind="f-planted" value="${esc(form.planted)}"></div>
        <div class="field wide"><label for="f-notes">Notes</label><textarea id="f-notes" maxlength="2000" data-bind="f-notes">${esc(form.notes)}</textarea></div></div>
        <datalist id="locs2">${[...new Set(S.plants.map(x => x.location).filter(Boolean))].map(l => `<option value="${esc(l)}">`).join('')}</datalist>
        <p style="margin-top:12px"><button class="btn" type="button" data-act="save-notes">Save notes</button></p></section>

      <section class="sec"><h3>Ask about this plant</h3>
        <div class="row"><div class="field" style="flex:1;min-width:220px"><label for="ask-q">Your question</label><input id="ask-q" type="text" maxlength="300" placeholder="Why are the lower leaves yellowing?" data-bind="ask-q" value="${esc(ask.q)}"></div>
        <button class="btn" type="button" data-act="${ask.busy ? 'ask-stop' : 'ask'}" style="align-self:flex-end" ${canAsk() ? '' : 'disabled'}>${ask.busy ? 'Stop' : 'Ask Claude'}</button></div>
        ${ask.busy || ask.text ? `<div class="answer" id="ask-out" aria-live="polite">${esc(ask.text || 'Thinking…')}</div>` : ''}${errHTML(ask.error)}</section>

      <section class="sec"><h3>Remove</h3>${S.confirm === p.id
        ? `<p>Remove ${esc(p.commonName)} and its photos for good?</p><div class="row" style="margin-top:10px"><button class="btn danger" type="button" data-act="remove-yes">Remove for good</button><button class="btn ghost" type="button" data-act="remove-no">Keep it</button></div>`
        : '<button class="btn danger sm" type="button" data-act="remove">Remove from the catalogue</button>'}</section>` : ''}
    </div>
  </article>
  ${isDraft ? `<div class="draftbar"><span><strong>${esc(p.commonName)}</strong>, ${accNo(p.acc)}</span><span class="row"><button class="btn" type="button" data-act="save-draft" ${S.saving ? 'disabled' : ''}>${S.saving ? 'Saving…' : 'Add to the catalogue'}</button><button class="btn ghost" type="button" data-act="discard-draft" ${S.saving ? 'disabled' : ''}>Discard</button></span></div>` : ''}`;
}

function vCalendar() {
  const base = baseList(), eg = S.loaded && !S.plants.length;
  const first = p => { const ms = arr(p.flowering?.months); if (!ms.length) return 99; return Math.min(...ms.map(m => (m - CUR + 12) % 12)); };
  const rows = base.slice().sort((a, b) => first(a) - first(b) || a.commonName.localeCompare(b.commonName));
  const jobList = m => { const j = jobsFor(m); return j.length ? `<ul class="jobs">${j.map(x => `<li><a href="#p-${esc(x.p.id)}">${esc(x.p.commonName)}</a><br>${esc(x.task)}</li>`).join('')}</ul>` : '<p class="muted">Nothing listed.</p>'; };
  const gaps = MONTHS.filter((_, i) => !base.some(p => inFlower(p, i + 1)));
  return `<div class="tools"><h2>Flowering calendar</h2></div>
    ${eg ? '<p class="muted" style="margin:-6px 0 18px">Shown with the three example sheets until you add your own plants.</p>' : ''}
    ${!S.loaded ? '<p class="empty">Opening the catalogue…</p>' : `<div class="scroll"><table class="cal"><caption class="sr">Months each plant flowers in this garden</caption>
      <thead><tr><th scope="col" style="text-align:left;padding-left:14px">Plant</th>${MONS.map((m, i) => `<th scope="col" class="${i + 1 === CUR ? 'now' : ''}">${m}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(p => { const ms = arr(p.flowering?.months), hex = p.flowering?.hex || 'var(--gum)';
        return `<tr><th scope="row"><a href="#p-${esc(p.id)}">${esc(p.commonName)}</a><span class="binomial">${esc(p.botanicalName)}</span></th>${MONS.map((m, i) => `<td class="${i + 1 === CUR ? 'now' : ''}">${ms.includes(i + 1) ? `<span class="bloom" style="background:${hex}" title="${esc(p.commonName)} flowers in ${MONTHS[i]}"><span class="sr">flowers</span></span>` : ''}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>
    <p class="muted" style="margin-top:10px;font-size:var(--t-sm)">Bars are drawn in each plant’s flower colour. The shaded column is this month.${gaps.length && gaps.length < 12 ? ` Nothing is recorded in flower in ${esc(gaps.join(', '))}. The Planting ideas page can help fill the gap.` : ''}</p>
    <div class="cols" style="margin-top:34px"><section><h3 style="font-size:var(--t-lg);margin-bottom:12px">Jobs for ${MONTHS[CUR-1]}</h3>${jobList(CUR)}</section>
    <section><h3 style="font-size:var(--t-lg);margin-bottom:12px">Coming up in ${MONTHS[NEXT-1]}</h3>${jobList(NEXT)}</section></div>`}`;
}

function sugHTML(bed, s, i) {
  return `<div class="sug">${sprig(s.botanicalName || s.commonName, s.hex, s.kind)}
    <div><h4>${esc(s.commonName)}</h4><p class="binomial">${esc(s.botanicalName)}</p>${photosLink(s.botanicalName || s.commonName)}</div>
    ${monthStrip(arr(s.months), s.hex, true)}
    <p><span class="k">Why here</span><br>${esc(s.why)}</p>
    <p><span class="k">Where</span><br>${esc(s.where)}</p>
    <p class="muted">${esc([s.size, s.nativeStatus === 'exotic' ? '' : s.nativeStatus === 'local native' ? 'Local native' : s.nativeStatus === 'australian native' ? 'Australian native' : ''].filter(Boolean).join(' · '))}</p>
    ${S.canWrite ? `<button class="btn ${s.wish ? '' : 'ghost'} sm" type="button" data-act="wish" data-bed="${esc(bed.id)}" data-i="${i}" aria-pressed="${!!s.wish}">${s.wish ? '✓ On the wish list' : 'Add to wish list'}</button>` : ''}</div>`;
}
function bedHTML(b) {
  const r = b.reading || {}, bFull = b.photo ? photoURL(b.photo.id) : '';
  return `<article class="bed"><div class="top">${b.thumb || bFull ? imgTag(b.thumb || '', bFull, 'The garden section') : ''}
    <div><h3>${esc(b.title || 'Garden section')}</h3><p class="mono muted">${esc(fmtDate(b.createdAt))}${zoneOf(b.zoneId) ? ' · ' + esc(zoneLabel(zoneOf(b.zoneId))) : ''}${b.note ? ' · “' + esc(b.note) + '”' : ''}</p>
      <div class="reading">${b.mismatch ? '<p class="err" style="margin:0">The two photos didn’t look like the same spot, so these ideas are for the main view only.</p>' : ''}${r.area ? `<p><strong>Planning for.</strong> ${esc(r.area)}</p>` : ''}${r.light ? `<p><strong>Light.</strong> ${esc(r.light)}</p>` : ''}${r.conditions ? `<p><strong>Conditions.</strong> ${esc(r.conditions)}</p>` : ''}${arr(r.seen).length ? `<p><strong>Already there.</strong> ${esc(r.seen.join(', '))}</p>` : ''}${r.style ? `<p><strong>Character.</strong> ${esc(r.style)}</p>` : ''}</div></div></div>
    <div class="sugs">${arr(b.suggestions).map((s, i) => sugHTML(b, s, i)).join('')}</div>
    ${arr(b.avoid).length ? `<p style="margin-top:16px;font-size:var(--t-sm)"><strong>Think twice about</strong> ${b.avoid.map(a => `${esc(a.name)}: ${esc(a.why)}`).join(' ')}</p>` : ''}
    ${S.canWrite ? `<p style="margin-top:14px">${S.confirm === b.id ? `<span class="row"><span>Remove these ideas?</span><button class="btn danger sm" type="button" data-act="bed-remove-yes" data-bed="${esc(b.id)}">Remove</button><button class="btn ghost sm" type="button" data-act="remove-no">Keep</button></span>` : `<button class="linkbtn" type="button" data-act="bed-remove" data-bed="${esc(b.id)}">Remove these ideas</button>`}</p>` : ''}</article>`;
}
function vIdeas() {
  const bd = S.bed, beds = S.beds.slice().sort((a, b) => str(b.createdAt).localeCompare(str(a.createdAt)));
  const wishes = beds.flatMap(b => arr(b.suggestions).map((s, i) => ({b, s, i})).filter(x => x.s.wish));
  let body;
  if (bd.busy) body = `<div class="working"><div class="scan"><img src="${esc(bd.items[0].url)}" alt=""></div><div><p><strong>Reading the spot and choosing plants.</strong></p><p class="muted">This usually takes 20 to 60 seconds.</p><p style="margin-top:10px"><button class="btn ghost sm" type="button" data-act="stop-bed">Stop</button></p></div></div>`;
  else if (bd.items.length) body = `<div class="thumbs">${bd.items.map((x, i) => `<figure><img src="${esc(x.url)}" alt="${i ? 'Opposite view of the spot' : 'Main view of the spot'}"><figcaption>${i ? 'Opposite' : 'Main view'}</figcaption><button type="button" data-act="drop-bed-photo" data-i="${i}" aria-label="Remove the ${i ? 'opposite' : 'main'} view">×</button></figure>`).join('')}</div>
    <p class="muted" style="font-size:var(--t-sm);margin-top:10px;max-width:52ch">${bd.items.length > 1 ? 'Ideas are placed on the main view. The opposite view only helps Claude judge depth and light.' : 'Optional: add a second photo taken from the opposite side, so Claude can judge depth and light.'}</p>
    <div class="fields">${zoneField('bed-zone', 'bed-zone', bd.zoneId)}<div class="field"><label for="bed-note">What you want here</label><input id="bed-note" type="text" maxlength="200" placeholder="Optional. Low and colourful, nothing over a metre" data-bind="bed-note" value="${esc(bd.note)}"></div></div>
    <div class="row"><button class="btn" type="button" data-act="suggest" ${canPhoto() ? '' : 'disabled'}>Suggest plants for this spot</button>${bd.items.length < 2 && S.maxImages !== 1 ? '<button class="btn ghost" type="button" data-act="pick" data-which="bed">Add the opposite view</button>' : ''}</div>`;
  else body = `<div class="drop" data-drop="bed"><button class="btn" type="button" data-act="pick" data-which="bed">Choose or take a photo</button><small>${bd.reading ? 'Reading the photo…' : 'A wide shot of one bed or corner works best. You can add the opposite view next.'}</small></div>`;
  return `${S.canWrite ? `<section class="intake" aria-labelledby="bed-h"><div class="copy"><h2 id="bed-h">Plan a spot</h2><p>Photograph a section of the garden. Claude reads the light and what is growing, then suggests five plants that suit the spot, your climate and what you already have.</p></div>
    <div>${body}${errHTML(bd.error)}${S.ready && !canPhoto() ? '<p class="err">Suggestions work when this page is open in Claude and you are signed in.</p>' : ''}</div></section>` : ''}
    ${wishes.length ? `<div class="tools"><h2>Wish list</h2></div><ul class="wish">${wishes.map(x => `<li><span><strong>${esc(x.s.commonName)}</strong> <span class="binomial">${esc(x.s.botanicalName)}</span> <span class="muted">for ${esc(x.b.title || 'a garden section')}${arr(x.s.months).length ? ', flowers ' + esc(monthRange(x.s.months)) : ''}</span> ${photosLink(x.s.botanicalName || x.s.commonName)}</span>${S.canWrite ? `<button class="linkbtn" type="button" data-act="wish" data-bed="${esc(x.b.id)}" data-i="${x.i}">Take off the list</button>` : ''}</li>`).join('')}</ul>` : ''}
    <div class="tools"><h2>Ideas so far</h2></div>
    ${beds.length ? beds.map(bedHTML).join('') : `<p class="empty" style="padding-top:0">${S.loaded ? 'No spots planned yet. Each set of suggestions is kept here once you make one.' : 'Opening the catalogue…'}</p>`}`;
}

function render() {
  S.dirty = false;
  const r = route(), key = r.v + (r.id || '');
  const showGarden = S.hasGarden;
  $('#mast-name').textContent = showGarden ? (S.garden.name || 'Herbarium') : 'Herbarium';
  $('#mast-name').setAttribute('href', showGarden ? '#catalogue' : '#gardens');
  $('#mast-place').textContent = showGarden ? (S.garden.place || '') : '';
  document.title = !showGarden ? 'Herbarium' : (r.v === 'gardens' ? 'Gardens — Herbarium' : (S.garden.name || 'Herbarium'));
  const chg = $('#mast-change');
  if (chg) {
    chg.hidden = !showGarden;
    r.v === 'gardens' ? chg.setAttribute('aria-current', 'page') : chg.removeAttribute('aria-current');
  }
  document.querySelectorAll('[data-garden-nav]').forEach(el => { el.hidden = !showGarden; });
  document.querySelectorAll('.tabs a').forEach(a => { const on = showGarden && (a.dataset.tab === r.v || (a.dataset.tab === 'catalogue' && (r.v === 'plant' || r.v === 'draft')) || (a.dataset.tab === 'zones' && r.v === 'zone')); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $('#notices').innerHTML = (S.ready && S.local ? '<div class="banner">This view can’t save. Open the page in Claude, signed in, and your catalogue will be kept.</div>' : '') + (S.ready && !S.local && !S.canWrite ? '<div class="banner">You’re viewing this catalogue. Only its owner can add or change plants.</div>' : '');
  if (r.v === 'gardens') {
    if (S.gardens === null && !S.gardensLoading) loadGardenSummaries();
  } else {
    if (!S.libBackingUp && S.libStatus) S.libStatus = '';
    if (S.gardens !== null) {
      S.gardens = null;
      window.herbariumStorage?.revokeCoverURLs();
    }
  }
  const p = r.v === 'plant' ? findPlant(r.id) : null;
  $('#view').innerHTML = !S.loaded ? '<p class="empty">Opening the herbarium…</p>'
    : r.v === 'welcome' ? vWelcome()
    : r.v === 'gardens' ? vGardens()
    : r.v === 'calendar' ? vCalendar()
    : r.v === 'ideas' ? vIdeas()
    : r.v === 'zones' ? vZones()
    : r.v === 'zone' ? vZone(zoneOf(r.id))
    : r.v === 'draft' ? vPlant(S.draft, true)
    : p ? vPlant(p, false)
    : vCatalogue();
  if (key !== S.lastRoute) { if (S.lastRoute) window.scrollTo(0, 0); S.lastRoute = key; }
  upgradeImages();
  if (S.viewer) renderViewer();
}
function softRender() {
  const a = document.activeElement;
  if (drag || (a && $('#view').contains(a) && a.matches('input:not([type=file]), textarea, select'))) { S.dirty = true; return; }
  render();
}

/* ---------- garden zones ---------- */
const ASPECTS = ['north-east','north-west','south-east','south-west','north','south','east','west','unknown'];
const ASPECT_LIST = ['unknown','north','north-east','east','south-east','south','south-west','west','north-west'];
const COMMON_ZONES = ['Front garden','Back garden','North side','South side','East side','West side','Patio','Balcony','Nature strip'];
const freshPlan = () => ({ item:null, note:'', busy:false, reading:false, error:'', ctl:null });
Object.assign(S, { zones:[], plan:null, planIntake:freshPlan(), planDraft:null, zform:{}, zoneNew:'', subNew:'', subN:'5' });
S.filter.group = true;
let drag = null, pinMoved = false;
const pct = v => { const n = Number(v); return Number.isFinite(n) ? Math.max(3, Math.min(97, Math.round(n))) : 50; };

const SUB_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWX';
const PLAN_SUB_KEY = 'herbarium.planSubMode';
const isValidZoneNo = n => Number.isInteger(Number(n)) && Number(n) >= 1;
const isValidLetter = ch => typeof ch === 'string' && ch.length === 1 && SUB_LETTERS.includes(ch);
function readPlanSubMode() {
  try {
    const v = localStorage.getItem(PLAN_SUB_KEY);
    return v === 'all' || v === 'none' || v === 'selected' ? v : 'selected';
  } catch (_) { return 'selected'; }
}
function writePlanSubMode(m) {
  try { localStorage.setItem(PLAN_SUB_KEY, m); } catch (_) {}
}

function zoneOf(id) { return id ? S.zones.find(z => z.id === id) || null : null; }
function sortedZones() { return S.zones.slice().sort((a, b) => (a.order || 0) - (b.order || 0) || str(a.name).localeCompare(str(b.name))); }
function parentOf(z) { return z && z.parentId && z.parentId !== z.id ? zoneOf(z.parentId) : null; }
function topZones() {
  return S.zones.filter(z => !parentOf(z)).slice().sort((a, b) =>
    (isValidZoneNo(a.no) ? Number(a.no) : 1e9) - (isValidZoneNo(b.no) ? Number(b.no) : 1e9)
    || (a.order || 0) - (b.order || 0)
    || str(a.name).localeCompare(str(b.name)));
}
function subZones(id) {
  return S.zones.filter(z => z.parentId === id && z.id !== id).slice().sort((a, b) =>
    (isValidLetter(a.letter) ? a.letter : 'ZZ').localeCompare(isValidLetter(b.letter) ? b.letter : 'ZZ')
    || (a.order || 0) - (b.order || 0)
    || str(a.name).localeCompare(str(b.name)));
}
function nextZoneNo(excludeId) {
  const used = new Set(topZones().filter(z => z.id !== excludeId && isValidZoneNo(z.no)).map(z => Number(z.no)));
  let n = 1;
  while (used.has(n)) n++;
  return n;
}
function nextSubLetter(parentId, excludeId) {
  const used = new Set(subZones(parentId).filter(z => z.id !== excludeId && isValidLetter(z.letter)).map(z => z.letter));
  for (const ch of SUB_LETTERS) if (!used.has(ch)) return ch;
  return '';
}
function zoneTree() { return topZones().flatMap(z => [z, ...subZones(z.id)]); }
function zoneLabel(z) { const p = parentOf(z); return p ? p.name + ' › ' + z.name : str(z?.name); }
function zoneName(p) { const z = zoneOf(p?.zoneId); return z ? zoneLabel(z) : ''; }
function zoneIdsUnder(id) { return [id, ...subZones(id).map(z => z.id)]; }
function plantsIn(id, deep) { const ids = deep ? zoneIdsUnder(id) : [id]; return S.plants.filter(p => ids.includes(p.zoneId)); }
function zoneNo(z) {
  if (!z) return '';
  const p = parentOf(z);
  if (p) {
    const lt = isValidLetter(z.letter) ? z.letter : (SUB_LETTERS[subZones(p.id).findIndex(x => x.id === z.id)] || '');
    return zoneNo(p) + lt;
  }
  return String(isValidZoneNo(z.no) ? Number(z.no) : (topZones().findIndex(x => x.id === z.id) + 1));
}
function zoneOptions(value) { return zoneTree().map(z => `<option value="${esc(z.id)}" ${value === z.id ? 'selected' : ''}>${parentOf(z) ? '&nbsp;&nbsp;› ' : ''}${esc(zoneNo(z))} ${esc(z.name)}</option>`).join(''); }
function siblingNameTaken(name, parentId, selfId) { return S.zones.some(z => z.id !== selfId && (parentOf(z)?.id || '') === (parentId || '') && str(z.name).toLowerCase() === name.toLowerCase()); }
function aspectOf(z) { const own = z?.aspect && z.aspect !== 'unknown' ? z.aspect : '', p = parentOf(z); return own || (p?.aspect && p.aspect !== 'unknown' ? p.aspect : ''); }
function aspectChip(z) { const a = aspectOf(z); return a ? `<span class="chip">${esc(a)} aspect</span>` : ''; }
function placeChip(p) {
  const z = zoneOf(p.zoneId);
  if (!z) return p.location || '';
  const code = zoneNo(z);
  return route().v === 'catalogue' && !S.filter.group ? `${code} ${zoneLabel(z)}` : `${code} ${z.name}`;
}
const MAX_SUBS = 24;
let zoneMigrated = false;
async function migrateZoneLabels() {
  if (!S.zones.length || !S.canWrite) return;
  const ordered = sortedZones();
  const byId = new Map(ordered.map(z => [z.id, z]));
  const tops = [], byParent = new Map();
  for (const z of ordered) {
    if (z.parentId && z.parentId !== z.id && byId.has(z.parentId)) {
      let list = byParent.get(z.parentId);
      if (!list) { list = []; byParent.set(z.parentId, list); }
      list.push(z);
    } else {
      tops.push(z);
    }
  }
  const dirty = [];
  const usedNos = new Set();
  const assignedNo = new Map();
  for (const z of tops) {
    if (isValidZoneNo(z.no) && !usedNos.has(Number(z.no))) {
      usedNos.add(Number(z.no));
      assignedNo.set(z.id, Number(z.no));
    }
  }
  for (const z of tops) {
    let n = assignedNo.get(z.id);
    if (!n) {
      n = 1;
      while (usedNos.has(n)) n++;
      usedNos.add(n);
    }
    if (z.no !== n || 'letter' in z) {
      const next = {...clone(z), id: z.id, no: n};
      delete next.letter;
      dirty.push(next);
    }
  }
  for (const subs of byParent.values()) {
    const used = new Set();
    const assigned = new Map();
    for (const z of subs) {
      const lt = typeof z.letter === 'string' ? z.letter.trim().toUpperCase() : '';
      if (isValidLetter(lt) && !used.has(lt)) {
        used.add(lt);
        assigned.set(z.id, lt);
      }
    }
    for (const z of subs) {
      let lt = assigned.get(z.id);
      if (!lt) {
        for (const ch of SUB_LETTERS) {
          if (!used.has(ch)) { lt = ch; used.add(ch); break; }
        }
      }
      if (z.letter !== lt || 'no' in z) {
        const next = {...clone(z), id: z.id};
        if (lt) next.letter = lt;
        delete next.no;
        dirty.push(next);
      }
    }
  }
  for (const next of dirty) {
    try { await putDoc('zones', 'zones', next); } catch (_) {}
  }
}
function guessAspect(name) { const s = str(name).toLowerCase(); return ASPECTS.find(a => a !== 'unknown' && s.includes(a)) || 'unknown'; }
function zoneCtx(z) {
  const p = parentOf(z), c = z.conditions || {}, pc = p?.conditions || {};
  const aspect = aspectOf(z);
  const f = (label, a, b) => a || b ? label + (a || b) : '';
  const notes = [p?.notes, z.notes].filter(Boolean).join(' ');
  return [aspect ? aspect + ' aspect.' : '', z.where || p?.where || '', f('Sun: ', z.sun, p?.sun), f('Light: ', c.light, pc.light), f('Soil: ', c.soil, pc.soil),
    f('Moisture: ', c.moisture, pc.moisture), f('Shelter: ', c.shelter, pc.shelter), notes ? 'Gardener’s notes: ' + notes : ''].filter(Boolean).join(' ').slice(0, 900);
}
function placeText(zoneId, location) {
  const z = zoneOf(zoneId), ctx = z ? zoneCtx(z) : '';
  return [z ? `the garden zone "${zoneLabel(z)}"${ctx ? ' (' + ctx + ')' : ''}` : '', location ? (z ? 'spot within it: ' + location : location) : ''].filter(Boolean).join('; ');
}
function zoneField(id, bind, value) {
  if (!S.zones.length) return '';
  return `<div class="field"><label for="${id}">Garden zone</label><select id="${id}" data-bind="${bind}"><option value="">Not placed yet</option>${zoneOptions(value)}</select></div>`;
}
function aspectSelect(id, bind, value, attrs) {
  return `<select id="${id}" data-bind="${bind}" ${attrs || ''}>${ASPECT_LIST.map(a => `<option value="${a}" ${(value || 'unknown') === a ? 'selected' : ''}>${a === 'unknown' ? 'Aspect not sure' : a[0].toUpperCase() + a.slice(1)}</option>`).join('')}</select>`;
}
function pinsHTML(list, kind) {
  return list.map(z => {
    const cls = (z.sub ? ' sub' : '') + (z.cls ? ' ' + z.cls : '');
    const lbl = `${z.sub ? 'Sub-area' : 'Zone'} ${z.n}, ${z.name}`;
    return `<button class="pin${cls}" type="button" data-pin="${kind}:${esc(z.key)}" data-act="pin-open" style="left:${pct(z.x)}%;top:${pct(z.y)}%" aria-label="${esc(lbl)}">${z.sub ? `<span class="pin-dot">${esc(z.n)}</span>` : esc(z.n)}</button>`;
  }).join('');
}

function planPrompt(note) {
  return `You are helping a home gardener divide their property into garden zones for a plant catalogue. ${gardenCtx()}
The attached image is a site plan, survey drawing or hand sketch of the property.${note ? ' The gardener says: "' + note + '".' : ''}
Find the north point if one is drawn or stated. Then propose the distinct planting zones a gardener would use to group plants: garden beds, lawns, patios, balconies, courtyards, side passages, the nature strip and similar. Use the labels written on the plan where there are any. Do not invent features that are not drawn: if the plan shows only the house and the boundaries, propose zones by position around the house, such as front, back and each side. Propose between three and ten zones.
${STYLE}
Reply with only one JSON object in exactly this shape:
{
"isPlan": true,
"north": "where north points on the image, such as 'up' or 'toward the top-left', or 'not shown'",
"summary": "one sentence describing the layout of the property",
"zones": [{"name":"short name a gardener would use, such as North patio","where":"one sentence locating it on the plan by the features drawn","aspect":"north | north-east | east | south-east | south | south-west | west | north-west | unknown","sun":"your estimate of sun through the day and across the year, given the aspect, the shade of the house and this latitude","x":50,"y":50}]
}
aspect is the side of the house the zone lies on, or the direction an open zone mainly faces; use unknown if north is not shown and the gardener has not said. x and y are the centre of the zone on the image, as percentages from the left edge and the top edge.
If the image is not a plan or sketch of a property, reply only {"isPlan":false,"reason":"what it shows instead"}.`;
}
function zonePrompt(z, n) {
  return `You are a horticulturist assessing one zone of a home garden. ${gardenCtx()}
The zone is called "${z.name}"${parentOf(z) ? ', a sub-area of the larger zone "' + parentOf(z).name + '". What is known about the larger zone: ' + zoneCtx(parentOf(z)) : '.'}${z.where ? ' On the site plan: ' + z.where : ''}${z.aspect && z.aspect !== 'unknown' ? ' Aspect: ' + z.aspect + '.' : ''}${z.sun ? ' Sun estimate from the plan: ' + z.sun : ''}${z.notes ? ' The gardener notes: "' + z.notes + '".' : ''}
The attached photo${n > 1 ? 's show' : ' shows'} this zone. Describe its growing conditions from what is visible, combined with the aspect and this climate. Be plain about what a photo cannot show, such as drainage, and say what to check.
${STYLE}
Reply with only one JSON object: {"isGarden":true,"light":"sun and shade through the day and across the seasons","soil":"what the soil or potting mix looks like and what to check","moisture":"how wet or dry it is likely to be, allowing for eaves and tree roots","shelter":"wind, frost pockets and reflected heat","seen":["plants and features you can make out"],"suits":"the kinds of plants this zone suits","watch":"the main thing to watch for here, or empty"}
If the photos do not show a garden or outdoor space, reply only {"isGarden":false,"reason":"what they show instead"}.`;
}

function planPanelHTML() {
  const pi = S.planIntake, d = S.planDraft;
  if (d) {
    const northKnown = d.north && !/not shown|unknown/i.test(d.north);
    return `<p><strong>${d.zones.length} ${d.zones.length === 1 ? 'zone' : 'zones'} proposed.</strong> ${esc(d.summary)}</p>
      <p class="muted" style="font-size:var(--t-sm);margin:6px 0 12px;max-width:60ch">${northKnown ? 'North on the plan: ' + esc(d.north) + '. ' : 'Claude couldn’t find a north point, so set each aspect yourself. '}Rename or remove zones in the list. Tap the plan to enlarge it and move a marker. Nothing is saved until you press Save.${S.zones.length ? ' A zone whose name you already have is updated, and the rest are added.' : ''}</p>
      <div class="planwrap mini" role="button" tabindex="0" data-act="pv-open" data-kind="draft" aria-label="Open the plan to select a zone or move its marker"><img src="${esc(d.item.url)}" alt="Your site plan">${pinsHTML(d.zones.map((z, i) => ({key:i, n:i + 1, x:z.x, y:z.y, name:z.name})), 'draft')}</div>
      <ol class="zedit">${d.zones.map((z, i) => `<li><span class="pinno">${i + 1}</span><input type="text" id="pz-name-${i}" maxlength="40" aria-label="Name of zone ${i + 1}" data-bind="pz-name" data-i="${i}" value="${esc(z.name)}">${aspectSelect('pz-aspect-' + i, 'pz-aspect', z.aspect, `data-i="${i}" aria-label="Aspect of zone ${i + 1}" class="asp"`)}<button class="linkbtn" type="button" data-act="pz-drop" data-i="${i}">Remove</button><p class="muted">${esc([z.where, z.sun].filter(Boolean).join(' '))}</p></li>`).join('')}</ol>
      <div class="row"><button class="btn" type="button" data-act="plan-save" ${S.saving || !d.zones.length ? 'disabled' : ''}>${S.saving ? 'Saving…' : 'Save these zones'}</button><button class="btn ghost" type="button" data-act="plan-discard" ${S.saving ? 'disabled' : ''}>Discard</button></div>`;
  }
  if (pi.busy) return `<div class="working"><div class="scan"><img src="${esc(pi.item.url)}" alt=""></div><div><p><strong>Reading the plan.</strong></p><p class="muted">This usually takes 20 to 60 seconds.</p><p style="margin-top:10px"><button class="btn ghost sm" type="button" data-act="plan-stop">Stop</button></p></div></div>`;
  if (pi.item) return `<div class="thumbs"><figure><img src="${esc(pi.item.url)}" alt="The plan you chose"><button type="button" data-act="plan-clear" aria-label="Remove the plan photo">×</button></figure></div>
      <div class="fields"><div class="field"><label for="plan-note">Anything to explain</label><input id="plan-note" type="text" maxlength="200" placeholder="Optional. North is toward the street" data-bind="plan-note" value="${esc(pi.note)}"></div></div>
      <div class="row"><button class="btn" type="button" data-act="plan-read" ${canPhoto() ? '' : 'disabled'}>Read the plan</button></div>`;
  return `<div class="drop" data-drop="plan"><button class="btn" type="button" data-act="pick" data-which="plan">Choose or take a photo of the plan</button><small>${pi.reading ? 'Reading the photo…' : 'A hand sketch works: draw the block and the house, mark north, and label the areas.'}</small></div>`;
}
function savedPlanHTML(zs) {
  const all = zs.map(z => ({key:z.id, n:zoneNo(z), x:z.x, y:z.y, name:z.name, on: typeof z.x === 'number' && typeof z.y === 'number'}));
  const off = all.filter(z => !z.on);
  const pFull = S.plan.photo?.id ? photoURL(S.plan.photo.id) : '';
  const pImg = S.plan.thumb || pFull ? imgTag(S.plan.thumb || '', pFull, 'Site plan of the garden') : '<div class="nophoto">Site plan photo unavailable</div>';
  return `<div class="tools"><h2>The plan</h2></div>
    <div class="planwrap mini" role="button" tabindex="0" data-act="pv-open" data-kind="zone" aria-label="Open the plan to select a zone or move its marker">${pImg}${pinsHTML(all.filter(z => z.on), 'zone')}</div>
    <p class="muted" style="font-size:var(--t-sm);margin-top:10px;max-width:65ch">Tap the plan to open it full screen. There you can select a zone from a list, open it${S.canWrite ? ', or move its marker' : ''}.</p>
    ${S.canWrite ? `
    ${off.length ? `<div class="row" style="margin-top:10px">${off.map(z => `<button class="chipbtn" type="button" data-act="pin-place" data-id="${esc(z.key)}">Put ${z.n}, ${esc(z.name)}, on the plan</button>`).join('')}</div>` : ''}
    <div class="row" style="margin-top:12px">${S.confirm === 'plan' ? '<span>Remove the plan picture? The zones stay.</span><button class="btn danger sm" type="button" data-act="plan-remove-yes">Remove</button><button class="btn ghost sm" type="button" data-act="remove-no">Keep</button>' : '<button class="btn ghost sm" type="button" data-act="pick" data-which="plan">Read a new plan</button><button class="linkbtn" type="button" data-act="plan-remove">Remove the plan picture</button>'}</div>` : ''}`;
}
function zoneCardHTML(z) {
  const ps = plantsIn(z.id, true), fl = ps.filter(p => inFlower(p)).length, subs = parentOf(z) ? [] : subZones(z.id);
  const ph = photosOf(z)[0], desc = z.conditions?.light || z.sun || z.where || (parentOf(z) ? '' : 'No conditions recorded yet. Add a photo of the zone.');
  return `<a class="zcard" href="#z-${esc(z.id)}">${ph ? imgTag(ph.thumb, ph.full, '') : ''}<span class="acc">${parentOf(z) ? 'Sub-area' : 'Zone'} ${zoneNo(z)}</span><h3>${esc(z.name)}</h3>${(parentOf(z) ? z.aspect && z.aspect !== 'unknown' : true) && aspectChip(z) ? `<span>${aspectChip(z)}</span>` : ''}
    ${desc ? `<p class="muted">${esc(desc)}</p>` : ''}
    <p class="mono">${ps.length} ${ps.length === 1 ? 'plant' : 'plants'}${ps.length ? ' · ' + fl + ' in flower' : ''}${subs.length ? ' · ' + subs.length + (subs.length === 1 ? ' sub-area' : ' sub-areas') : ''}</p></a>`;
}
function vZones() {
  const zs = topZones(), pi = S.planIntake, d = S.planDraft;
  const loose = S.plants.filter(p => !zoneOf(p.zoneId));
  const showIntake = S.canWrite && (!S.plan || pi.item || pi.busy || pi.reading || d);
  const quick = COMMON_ZONES.filter(n => !siblingNameTaken(n, '', ''));
  return `${showIntake ? `<section class="intake" aria-labelledby="plan-h"><div class="copy"><h2 id="plan-h">${S.plan ? 'Read a new plan' : 'Start from a site plan'}</h2><p>Photograph a site plan, a survey drawing or your own sketch of the block, with north marked if you can. Claude proposes the zones, and you correct them before anything is saved.</p></div>
      <div>${planPanelHTML()}${errHTML(pi.error)}${S.ready && !canPhoto() ? '<p class="err">Reading a plan works when this page is open in Claude and you are signed in. You can still add zones by name.</p>' : ''}</div></section>` : ''}
    ${S.plan && !d ? savedPlanHTML(zs) : ''}
    <div class="tools"><h2>Garden zones</h2></div>
    ${zs.length ? `<div class="zcards">${zs.map(z => zoneCardHTML(z)).join('')}</div>` : `<p class="empty" style="padding-top:0;max-width:65ch">${S.loaded ? 'No zones yet. Zones group your plants by where they grow, and tell Claude the light and shelter in each part of the garden. Read a plan above, or add zones by name below.' : 'Opening the catalogue…'}</p>`}
    ${S.canWrite ? `<div class="row" style="margin-top:22px"><div class="field" style="flex:1;min-width:200px;max-width:320px"><label for="zone-new">Add a zone by name</label><input id="zone-new" type="text" maxlength="40" placeholder="North patio" data-bind="zone-new" value="${esc(S.zoneNew)}"></div><button class="btn ghost" type="button" data-act="zone-add" style="align-self:flex-end">Add zone</button></div>
      ${quick.length ? `<div class="row" style="margin-top:12px">${quick.map(n => `<button class="chipbtn" type="button" data-act="zone-quick" data-name="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>` : ''}` : ''}
    ${zs.length && loose.length && S.canWrite ? `<div class="tools"><h2>Not placed yet</h2></div><ul class="assign">${loose.map(p => `<li><span><a href="#p-${esc(p.id)}">${esc(p.commonName)}</a> <span class="binomial">${esc(p.botanicalName)}</span></span><select aria-label="Zone for ${esc(p.commonName)}" data-bind="assign" data-id="${esc(p.id)}"><option value="">Choose a zone</option>${zoneOptions('')}</select></li>`).join('')}</ul>` : ''}`;
}
function vZone(z) {
  const par = parentOf(z), subs = par ? [] : subZones(z.id), kind = par ? 'sub-area' : 'zone';
  const n = zoneNo(z), ro = !S.canWrite, c = z.conditions || {}, busy = S.busy[z.id] || '';
  const byName = (x, y) => str(x.commonName).localeCompare(str(y.commonName));
  const own = plantsIn(z.id).sort(byName), ps = plantsIn(z.id, true).sort(byName);
  const ph = photosOf(z), cur = ph[Math.min(S.photoIdx, ph.length - 1)];
  const f = S.zform[z.id] || {name:z.name || '', aspect:z.aspect || 'unknown', notes:z.notes || '', parentId:z.parentId || ''};
  const borrowed = !!par && !c.date, src = borrowed ? (par.conditions || {}) : c;
  const rows = [['Sun, from the plan', z.sun || par?.sun], ['Light', src.light], ['Soil', src.soil], ['Moisture', src.moisture], ['Shelter', src.shelter], ['Suits', src.suits], ['Watch for', src.watch]].filter(r => r[1]);
  const gaps = ps.length ? MONTHS.filter((_, i) => !ps.some(p => inFlower(p, i + 1))) : [];
  const count = `${ps.length} ${ps.length === 1 ? 'plant' : 'plants'}`;
  const groups = subs.map(sz => ({z: sz, items: plantsIn(sz.id).sort(byName)})).filter(g => g.items.length);
  const full = subs.length >= MAX_SUBS;
  const plantsHTML = !ps.length ? `<p class="muted">No plants placed here yet. Choose this ${kind} when you add a plant, or place existing plants from the zones page.</p>`
    : `${groups.map(g => `<h4 class="subhead"><a href="#z-${esc(g.z.id)}">${esc(zoneNo(g.z))} · ${esc(g.z.name)}</a><span class="mono muted">${g.items.length} ${g.items.length === 1 ? 'plant' : 'plants'}</span></h4><div class="grid">${g.items.map(cardHTML).join('')}</div>`).join('')}
      ${own.length ? `${subs.length ? `<h4 class="subhead"><span>Not in a sub-area yet</span><span class="mono muted">${own.length} ${own.length === 1 ? 'plant' : 'plants'}</span></h4>` : ''}<div class="grid">${own.map(cardHTML).join('')}</div>` : ''}
      ${subs.length && own.length && !ro ? `<ul class="assign" style="margin-top:16px">${own.map(p => `<li><span><a href="#p-${esc(p.id)}">${esc(p.commonName)}</a> <span class="binomial">${esc(p.botanicalName)}</span></span><select aria-label="Sub-area for ${esc(p.commonName)}" data-bind="assign" data-id="${esc(p.id)}"><option value="">Move to a sub-area</option>${subs.map(sz => `<option value="${esc(sz.id)}">${esc(zoneNo(sz))} ${esc(sz.name)}</option>`).join('')}</select></li>`).join('')}</ul>` : ''}
      ${gaps.length && gaps.length < 12 ? `<p class="muted" style="margin-top:14px;font-size:var(--t-sm)">Nothing is recorded in flower here in ${esc(gaps.join(', '))}.</p>` : ''}`;
  const hasPos = typeof z.x === 'number' && typeof z.y === 'number';
  const planImgUrl = S.plan ? (photoURL(S.plan.photo?.id) || S.plan.thumb || '') : '';
  const planCropHTML = par && S.plan && hasPos && planImgUrl ? (() => {
    const cx = pct(z.x), cy = pct(z.y);
    const leftPct = Math.max(-140, Math.min(0, 50 - cx * 2.4)).toFixed(1);
    const topShift = Math.max(18, Math.min(82, cy)).toFixed(1);
    return `<div class="plan-crop-wrap"><div class="plan-crop" role="button" tabindex="0" data-act="sub-mark" data-id="${esc(z.id)}" aria-label="Open ${esc(n)} ${esc(z.name)} on the plan"><div class="plan-crop-inner" style="width:240%;left:${leftPct}%;top:50%;transform:translateY(-${topShift}%)"><img src="${esc(planImgUrl)}" alt="Position of ${esc(z.name)} on the site plan"><span class="pin sub" style="left:${cx}%;top:${cy}%"><span class="pin-dot">${esc(n)}</span></span></div></div></div>`;
  })() : '';
  return `<a class="back" href="#${par ? 'z-' + esc(par.id) : 'zones'}">← Back to ${par ? esc(par.name) : 'the zones'}</a>
  <article class="sheet">
    <div class="side">
      <div class="mount"><span class="tape a"></span><span class="tape b"></span>${cur ? imgTag(cur.thumb, cur.full, z.name) : `<div class="nophoto">No photo of this ${kind} yet</div>`}</div>
      ${ph.length > 1 ? `<div class="strip-ph">${ph.map((x, i) => `<button type="button" data-act="photo" data-i="${i}" aria-pressed="${i === Math.min(S.photoIdx, ph.length - 1)}" aria-label="Show photo ${i + 1}">${imgTag(x.thumb, x.full, '')}</button>`).join('')}</div>` : ''}
      <div class="label"><div class="head">${esc(S.garden.name)}</div><div class="no">${par ? 'Sub-area' : 'Zone'} ${n}</div>
        <dl><dt>Name</dt><dd>${esc(z.name)}</dd>${par ? `<dt>Part of</dt><dd>${esc(par.name)}</dd>` : ''}${aspectOf(z) ? `<dt>Asp.</dt><dd>${esc(aspectOf(z))}</dd>` : ''}<dt>Plants</dt><dd>${ps.length}</dd>${subs.length ? `<dt>Sub-areas</dt><dd>${subs.length}</dd>` : ''}${c.date ? `<dt>Read</dt><dd>${esc(fmtDate(c.date))}</dd>` : ''}</dl></div>
    </div>
    <div>
      <div class="title"><h2>${esc(z.name)}</h2><div class="chips">${par ? `<a class="chip" href="#z-${esc(par.id)}">Part of ${esc(par.name)}</a>` : ''}${aspectChip(z)}<span class="chip">${count}</span>${subs.length ? `<span class="chip">${subs.length} ${subs.length === 1 ? 'sub-area' : 'sub-areas'}</span>` : ''}</div>${par && S.plan && !ro ? `<p style="margin-top:10px"><button class="btn ghost sm" type="button" data-act="sub-mark" data-id="${esc(z.id)}">${hasPos ? 'Move on the plan' : 'Mark it on the plan'}</button></p>` : ''}</div>
      ${planCropHTML}
      ${z.where ? `<p class="lede">${esc(z.where)}</p>` : ''}
      <section class="sec"><h3><span>Conditions</span>${!ro ? `<button class="btn ghost sm" type="button" data-act="pick" data-which="zone" ${busy || !canPhoto() ? 'disabled' : ''}>${busy === 'photos' ? 'Reading the photos…' : 'Add photos of this ' + kind}</button>` : ''}</h3>
        ${borrowed && rows.length ? `<p class="muted" style="margin-bottom:12px">These are the conditions recorded for ${esc(par.name)}. Add photos of this sub-area and it gets its own.</p>` : ''}
        ${rows.length ? `<dl class="care">${rows.map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>` : ''}
        ${!c.date && !(borrowed && rows.length) ? `<p class="muted" ${rows.length ? 'style="margin-top:12px"' : ''}>Add a photo or two and Claude describes the light, soil and shelter here. Care advice for plants in this ${kind} then takes them into account.</p>` : ''}
        ${arr(z.seen).length ? `<p style="margin-top:12px"><strong>Seen here.</strong> ${esc(z.seen.join(', '))}</p>` : ''}
      </section>
      ${par ? '' : `<section class="sec"><h3><span>Sub-areas</span></h3>
        ${subs.length ? `<div class="zcards">${subs.map(sz => zoneCardHTML(sz)).join('')}</div><p class="muted" style="margin-top:10px;font-size:var(--t-sm)">A sub-area borrows the conditions of this zone until it has photos of its own.</p>` : '<p class="muted">Split a long border or a large bed into sub-areas. Each one holds its own plants, photos and conditions, and borrows the conditions of this zone until it has its own.</p>'}
        ${ro ? '' : full ? `<p class="muted" style="margin-top:14px">This zone has ${MAX_SUBS} sub-areas, which is the most it can hold.</p>` : `<div class="row" style="margin-top:18px;align-items:flex-end">
          <div class="field" style="flex:1;min-width:180px;max-width:300px"><label for="sub-new">Add a sub-area by name</label><input id="sub-new" type="text" maxlength="40" placeholder="By the gate" data-bind="sub-new" value="${esc(S.subNew)}"></div>
          <button class="btn ghost" type="button" data-act="sub-add">Add sub-area</button></div>
        <div class="row" style="margin-top:12px;align-items:flex-end">
          <div class="field" style="width:120px"><label for="sub-n">Or how many</label><input id="sub-n" type="number" inputmode="numeric" min="1" max="12" data-bind="sub-n" value="${esc(S.subN)}"></div>
          <button class="btn ghost" type="button" data-act="sub-number" ${busy ? 'disabled' : ''}>${busy === 'sections' ? 'Adding…' : 'Add numbered sections'}</button></div>
        <p class="muted" style="margin-top:8px;font-size:var(--t-sm)">Numbered sections are named Section 1, Section 2 and so on. Rename any of them on its own page.</p>`}
      </section>`}
      <section class="sec"><h3><span>Plants in this ${kind}</span>${!ro ? '<button class="btn ghost sm" type="button" data-act="zone-plan">Plan a spot here</button>' : ''}</h3>
        ${plantsHTML}
      </section>
      ${!ro ? `<section class="sec"><h3>${par ? 'Sub-area' : 'Zone'} details</h3><div class="formgrid">
        <div class="field"><label for="z-name">Name</label><input id="z-name" type="text" maxlength="40" data-bind="z-name" value="${esc(f.name)}"></div>
        <div class="field"><label for="z-aspect">Aspect</label>${aspectSelect('z-aspect', 'z-aspect', f.aspect)}</div>
        ${subs.length ? '' : `<div class="field"><label for="z-parent">Part of</label><select id="z-parent" data-bind="z-parent"><option value="">Nothing, it is a main zone</option>${topZones().filter(t => t.id !== z.id).map(t => `<option value="${esc(t.id)}" ${f.parentId === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>`}
        <div class="field wide"><label for="z-notes">Your notes on this ${kind}</label><textarea id="z-notes" maxlength="1000" placeholder="Gets the afternoon westerly. Clay under the top 20 cm." data-bind="z-notes">${esc(f.notes)}</textarea></div></div>
        <p style="margin-top:12px"><button class="btn" type="button" data-act="zone-save">Save ${kind} details</button></p></section>
      <section class="sec"><h3>Remove</h3>${S.confirm === z.id
        ? `<p>Remove the ${kind} ${esc(z.name)}${subs.length ? `, its ${subs.length} ${subs.length === 1 ? 'sub-area' : 'sub-areas'}` : ''} and ${subs.length ? 'their' : 'its'} photos? ${ps.length ? `${ps.length === 1 ? 'Its plant stays' : 'Its ' + ps.length + ' plants stay'} in the catalogue, ${par ? 'in ' + esc(par.name) : 'unplaced'}.` : ''}</p><div class="row" style="margin-top:10px"><button class="btn danger" type="button" data-act="zone-remove-yes">Remove the ${kind}</button><button class="btn ghost" type="button" data-act="remove-no">Keep it</button></div>`
        : `<button class="btn danger sm" type="button" data-act="zone-remove">Remove this ${kind}</button>`}</section>` : ''}
    </div>
  </article>`;
}

function curZone() { const r = route(); return r.v === 'zone' ? zoneOf(r.id) : null; }
function zformFor() { const z = curZone(); if (!z) return null; return S.zform[z.id] || (S.zform[z.id] = {name:z.name || '', aspect:z.aspect || 'unknown', notes:z.notes || '', parentId:z.parentId || ''}); }
const isStoreErr = e => !e?.code || (e.code === 'unavailable' ? !!e.storage : /^(invalid_argument|quota_exceeded|revoked|resource_exhausted)$/.test(e.code));

async function addPlanFile(files) {
  const pi = S.planIntake; if (pi.busy || !files?.length) return;
  pi.reading = true; pi.error = ''; render();
  const [item] = await readFiles(files, 1, 720);
  if (!item) { pi.reading = false; render(); return; }
  S.planIntake = {...freshPlan(), item}; S.planDraft = null; render();
}
async function readPlan() {
  const pi = S.planIntake; if (!pi.item || pi.busy || !canPhoto()) return;
  pi.busy = true; pi.error = ''; pi.ctl = new AbortController(); render();
  try {
    const r = await S.sample.json(planPrompt(pi.note.trim()), {images: [pi.item.blob], signal: pi.ctl.signal});
    if (!r || typeof r !== 'object' || r.isPlan === false) pi.error = 'That doesn’t look like a site plan' + (r?.reason ? ': ' + str(r.reason) : '.') + ' Try another photo, or add zones by name below.';
    else {
      const raw = arr(r.zones), frac = raw.length && raw.every(z => Number(z?.x) <= 1 && Number(z?.y) <= 1);
      const zones = raw.map(z => ({name: str(z?.name).slice(0, 40), where: str(z?.where), aspect: pick(z?.aspect, ASPECTS, 'unknown'), sun: str(z?.sun), x: pct(frac ? Number(z?.x) * 100 : z?.x), y: pct(frac ? Number(z?.y) * 100 : z?.y)})).filter(z => z.name).slice(0, 12);
      if (!zones.length) pi.error = 'Claude couldn’t make out any zones on that plan. Try a clearer photo, or add zones by name below.';
      else S.planDraft = {item: pi.item, north: str(r.north), summary: str(r.summary), zones};
    }
  } catch (e) { if (e?.code !== 'cancelled') pi.error = sampleCopy(e); }
  pi.busy = false; render();
}
async function savePlan() {
  const d = S.planDraft; if (!d || S.saving) return;
  S.saving = true; render();
  try {
    const ph = await storePhoto(d.item);
    const plan = {thumb: d.item.thumb, north: d.north, summary: d.summary, readAt: todayISO()}; if (ph) plan.photo = ph;
    const oldId = S.plan?.photo?.id;
    if (S.db) await S.db.doc('meta/plan').set(plan);
    S.plan = plan;
    if (oldId && S.assets) { try { await S.assets.delete(oldId); } catch (_) {} }
    let order = Math.max(0, ...S.zones.map(z => z.order || 0));
    const kept = new Set();
    for (const pz of d.zones) {
      const name = str(pz.name).slice(0, 40); if (!name) continue;
      const old = topZones().find(z => str(z.name).toLowerCase() === name.toLowerCase());
      const z = old ? {...clone(old), id: old.id} : {id: uid('z'), no: nextZoneNo(), createdAt: todayISO(), order: ++order, notes: '', photos: [], conditions: {}};
      if (!isValidZoneNo(z.no)) z.no = nextZoneNo(z.id);
      Object.assign(z, {name, where: pz.where, aspect: pz.aspect, sun: pz.sun, x: pz.x, y: pz.y});
      kept.add(z.id);
      await putDoc('zones', 'zones', z);
    }
    let clearedSubs = 0;
    for (const old of S.zones.filter(z => !kept.has(z.id) && (typeof z.x === 'number' || typeof z.y === 'number'))) {
      const isSub = !!parentOf(old);
      const z = {...clone(old), id: old.id};
      delete z.x; delete z.y;
      await putDoc('zones', 'zones', z);
      if (isSub) clearedSubs++;
    }
    S.planDraft = null; S.planIntake = freshPlan();
    toast(clearedSubs ? 'Sub-area markers were cleared. Place them again on the new plan.' : 'Zones saved.');
  } catch (e) { writeFail(e); }
  S.saving = false; render();
}
async function removePlan() {
  const id = S.plan?.photo?.id;
  try { if (S.db) await S.db.doc('meta/plan').delete(); S.plan = null; if (id && S.assets) { try { await S.assets.delete(id); } catch (_) {} } S.confirm = ''; } catch (e) { writeFail(e); }
  render();
}
async function movePin(ref, x, y) {
  const [kind, key] = ref.split(':');
  if (kind === 'draft') { const z = S.planDraft?.zones[+key]; if (z) { z.x = pct(x); z.y = pct(y); } return; }
  const old = zoneOf(key); if (!old) return;
  const z = {...clone(old), id: old.id, x: pct(x), y: pct(y)};
  try { await putDoc('zones', 'zones', z); } catch (e) { writeFail(e); }
}
function blankZone(name, order, par) {
  const z = {id: uid('z'), name, where: '', aspect: par ? 'unknown' : guessAspect(name), sun: '', notes: '', photos: [], conditions: {}, order, createdAt: todayISO()};
  if (par) { z.parentId = par.id; z.letter = nextSubLetter(par.id); }
  else z.no = nextZoneNo();
  return z;
}
async function addZone(name, parentId) {
  name = str(name).slice(0, 40); if (!name) return;
  const par = parentId ? zoneOf(parentId) : null;
  if (parentId && (!par || parentOf(par))) return;
  if (par && subZones(par.id).length >= MAX_SUBS) { toast('A zone holds up to ' + MAX_SUBS + ' sub-areas.'); return; }
  if (siblingNameTaken(name, par?.id || '', '')) { toast(par ? par.name + ' already has a sub-area called ' + name + '.' : 'There is already a zone called ' + name + '.'); return; }
  const z = blankZone(name, Math.max(0, ...S.zones.map(x => x.order || 0)) + 1, par);
  try { await putDoc('zones', 'zones', z); if (par) S.subNew = ''; else S.zoneNew = ''; } catch (e) { writeFail(e); }
  render();
}
async function addSections() {
  const par = curZone(); if (!par || parentOf(par) || S.busy[par.id]) return;
  const have = subZones(par.id), n = Math.max(1, Math.min(12, parseInt(S.subN, 10) || 0));
  if (have.length + n > MAX_SUBS) { toast('A zone holds up to ' + MAX_SUBS + ' sub-areas. This one has ' + have.length + '.'); return; }
  let no = Math.max(0, ...have.map(z => Number(/^section (\d+)$/i.exec(str(z.name))?.[1] || 0)));
  let order = Math.max(0, ...S.zones.map(x => x.order || 0));
  S.busy[par.id] = 'sections'; render();
  try {
    for (let i = 0; i < n; i++) await putDoc('zones', 'zones', blankZone('Section ' + (++no), ++order, par));
    toast(n === 1 ? 'One section added.' : n + ' sections added.');
  } catch (e) { writeFail(e); }
  delete S.busy[par.id]; render();
}
async function saveZone() {
  const z = curZone(), f = z && S.zform[z.id]; if (!z) return;
  if (!f) { toast('Nothing to save yet.'); return; }
  const name = str(f.name).slice(0, 40), was = parentOf(z);
  if (!name) { toast('Give it a name.'); return; }
  let par = subZones(z.id).length ? null : zoneOf(f.parentId);
  if (par && (par.id === z.id || parentOf(par))) par = null;
  if (par && par.id !== was?.id && subZones(par.id).length >= MAX_SUBS) { toast(par.name + ' already holds ' + MAX_SUBS + ' sub-areas.'); return; }
  if (siblingNameTaken(name, par?.id || '', z.id)) { toast(par ? par.name + ' already has a sub-area called ' + name + '.' : 'There is already a zone called ' + name + '.'); return; }
  const next = {...clone(z), id: z.id, name, aspect: f.aspect || 'unknown', notes: str(f.notes)};
  if (par) {
    next.parentId = par.id;
    delete next.no;
    if (!was || was.id !== par.id || !isValidLetter(next.letter)) next.letter = nextSubLetter(par.id, z.id);
  } else {
    delete next.parentId;
    delete next.letter;
    if (!isValidZoneNo(next.no)) next.no = nextZoneNo(z.id);
  }
  try { await putDoc('zones', 'zones', next); delete S.zform[z.id]; toast(par ? 'Sub-area saved.' : 'Zone saved.'); } catch (e) { writeFail(e); }
  render();
}
async function removeZone() {
  const z = curZone(); if (!z) return;
  const par = parentOf(z), subs = par ? [] : subZones(z.id);
  try {
    if (par) for (const p of plantsIn(z.id)) { const next = clone(p); next.id = p.id; next.zoneId = par.id; await savePlant(next); }
    for (const x of [...subs, z]) {
      await delDoc('zones', 'zones', x.id);
      if (S.assets) for (const ph of arr(x.photos)) { try { await S.assets.delete(ph.id); } catch (_) {} }
      delete S.zform[x.id];
    }
    S.confirm = ''; location.hash = par ? 'z-' + par.id : 'zones'; toast(z.name + ' removed.');
  } catch (e) { writeFail(e); }
  render();
}
async function zonePhotos(files) {
  const z = curZone(); if (!z || S.busy[z.id] || !canPhoto()) return;
  const items = await readFiles(files, Math.min(3, S.maxImages || 3)); if (!items.length) return;
  S.busy[z.id] = 'photos'; render();
  try {
    const res = await S.sample.json(zonePrompt(z, items.length), {images: items.map(x => x.blob)});
    if (!res || typeof res !== 'object' || res.isGarden === false) toast('That doesn’t look like a garden zone' + (res?.reason ? ': ' + str(res.reason) : '.'));
    else {
      const next = {...clone(z), id: z.id};
      next.conditions = {light: str(res.light), soil: str(res.soil), moisture: str(res.moisture), shelter: str(res.shelter), suits: str(res.suits), watch: str(res.watch), date: todayISO()};
      next.seen = arr(res.seen).map(str).filter(Boolean).slice(0, 12);
      const stored = []; for (const x of items) { const ph = await storePhoto(x); if (ph) stored.push(ph); }
      const all = [...stored, ...arr(next.photos)], dropped = all.slice(8);
      next.photos = all.slice(0, 8);
      if (stored.length || !arr(z.photos).length) next.thumb = items[0].thumb;
      await putDoc('zones', 'zones', next);
      if (S.assets) for (const ph of dropped) { try { await S.assets.delete(ph.id); } catch (_) {} }
      S.photoIdx = 0; toast('Zone conditions updated.');
    }
  } catch (e) { isStoreErr(e) ? writeFail(e) : toast(sampleCopy(e)); }
  delete S.busy[z.id]; render();
}
async function assignZone(pid, zid) {
  const p = S.plants.find(x => x.id === pid); if (!p || !zid) return;
  const next = clone(p); next.id = p.id; next.zoneId = zid;
  try { await savePlant(next); toast(p.commonName + ' placed in ' + (zoneOf(zid) ? zoneLabel(zoneOf(zid)) : 'the zone') + '.'); } catch (e) { writeFail(e); }
  render();
}

document.addEventListener('pointerdown', e => {
  const pin = e.target.closest?.('[data-pin]'), wrap = pin?.closest('.planwrap');
  if (!pin || !wrap || !S.canWrite) return;
  drag = {pin, wrap, moved: false, sx: e.clientX, sy: e.clientY, x: 0, y: 0};
  try { pin.setPointerCapture(e.pointerId); } catch (_) {}
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
  const r = drag.wrap.getBoundingClientRect(); if (!r.width || !r.height) return;
  drag.moved = true;
  drag.x = Math.max(3, Math.min(97, (e.clientX - r.left) / r.width * 100)); drag.y = Math.max(3, Math.min(97, (e.clientY - r.top) / r.height * 100));
  drag.pin.style.left = drag.x + '%'; drag.pin.style.top = drag.y + '%';
});
function endDrag() {
  if (!drag) return;
  const d = drag; drag = null;
  if (d.moved) { pinMoved = true; setTimeout(() => { pinMoved = false; }, 400); if (S.viewer) S.viewer.sel = d.pin.dataset.pin.split(':')[1]; movePin(d.pin.dataset.pin, d.x, d.y).then(() => { if (S.dirty) softRender(); else if (S.viewer) renderViewer(); }); }
  else if (S.dirty) softRender();
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);

/* ---------- plan viewer ---------- */
S.viewer = null;
function viewerPins() {
  const v = S.viewer;
  if (v.kind === 'draft') return arr(S.planDraft?.zones).map((z, i) => ({key:String(i), n:String(i + 1), sub:false, parentId:'', x:z.x, y:z.y, name:z.name, on:true}));
  const out = [];
  for (const z of topZones()) {
    out.push({key:z.id, n:zoneNo(z), sub:false, parentId:'', x:z.x, y:z.y, name:z.name, on: typeof z.x === 'number' && typeof z.y === 'number'});
    for (const sz of subZones(z.id)) {
      out.push({key:sz.id, n:zoneNo(sz), sub:true, parentId:z.id, x:sz.x, y:sz.y, name:sz.name, on: typeof sz.x === 'number' && typeof sz.y === 'number'});
    }
  }
  return out;
}
function openViewer(kind, sel, moving) {
  if (kind === 'draft' ? !S.planDraft : !S.plan) return;
  S.viewer = {kind, sel: sel || null, moving: !!moving, subMode: readPlanSubMode(), zoom: Math.min(4, Math.max(1, Math.round(900 / Math.min(window.innerWidth || 900, 1100) * 2) / 2)), ratio: 0, recentre: null};
  renderViewer();
}
function renderViewer() {
  const dlg = $('#plan-dlg'), v = S.viewer;
  const has = v && (v.kind === 'draft' ? !!S.planDraft : !!S.plan);
  if (!has) { S.viewer = null; if (dlg.open) dlg.close(); return; }
  const pins = viewerPins(), sel = pins.find(p => p.key === v.sel) || null;
  if (!sel) { v.sel = null; v.moving = false; }
  const selTopId = sel ? (sel.sub ? sel.parentId : sel.key) : null;
  const showSub = p => v.subMode === 'all' || (v.subMode === 'selected' && !!selTopId && p.parentId === selTopId) || (!!sel && p.key === sel.key);
  const shownPins = pins.filter(p => p.on && (!p.sub || showSub(p)));
  const shownChips = pins.filter(p => !p.sub || showSub(p));
  const old = $('.pv-stage', dlg), sl = old ? old.scrollLeft : 0, st = old ? old.scrollTop : 0;
  const pFull = S.plan?.photo?.id ? photoURL(S.plan.photo.id) : '';
  const img = v.kind === 'draft' ? `<img src="${esc(S.planDraft.item.url)}" alt="Your site plan">` : (S.plan.thumb || pFull ? imgTag(S.plan.thumb || '', pFull, 'Site plan of the garden') : '<div class="nophoto">Site plan photo unavailable</div>');
  const subCtl = v.kind === 'zone'
    ? `<span class="pv-subctl"><span class="pv-sublbl">Sub-areas</span><span class="pv-seg" role="group" aria-label="Sub-areas on the plan"><button type="button" data-act="pv-submode" data-mode="selected" aria-pressed="${v.subMode === 'selected'}">Selected zone</button><button type="button" data-act="pv-submode" data-mode="all" aria-pressed="${v.subMode === 'all'}">All</button><button type="button" data-act="pv-submode" data-mode="none" aria-pressed="${v.subMode === 'none'}">None</button></span></span>`
    : '';
  const selKind = sel?.sub ? 'sub-area' : 'zone';
  dlg.innerHTML = `<div class="pv">
    <div class="pv-bar"><h2>The plan</h2><span class="row">${subCtl}<button class="btn ghost sm" type="button" data-act="pv-zoom" data-d="-1" aria-label="Zoom out" ${v.zoom <= 1 ? 'disabled' : ''}>−</button><span class="mono">${Math.round(v.zoom * 100)}%</span><button class="btn ghost sm" type="button" data-act="pv-zoom" data-d="1" aria-label="Zoom in" ${v.zoom >= 5 ? 'disabled' : ''}>+</button><button class="btn sm" type="button" data-act="pv-close">Done</button></span></div>
    <div class="pv-stage"><div class="planwrap big${v.moving ? ' moving' : ''}" data-act="pv-place" style="width:${v.zoom * 100}%${v.ratio ? ';aspect-ratio:' + v.ratio : ''}">${img}${pinsHTML(shownPins.map(p => ({...p, cls: sel ? (p.key === sel.key ? 'sel' : 'dim') : ''})), v.kind)}</div></div>
    <div class="pv-foot">
      <div class="row">${sel ? `<strong>${esc(sel.n)} · ${esc(sel.name)}</strong>${v.moving ? `<span>Tap the plan where this ${selKind} belongs.</span><button class="btn ghost sm" type="button" data-act="pv-move">Cancel</button>` : `${v.kind === 'zone' ? `<button class="btn sm" type="button" data-act="pv-go">Open this ${selKind}</button>` : ''}${S.canWrite ? `<button class="btn ghost sm" type="button" data-act="pv-move">${sel.on ? 'Move its marker' : 'Put it on the plan'}</button>` : ''}`}` : `<span class="muted">Select a zone from the list${S.canWrite ? ', then open it or move its marker' : ' to open it'}. Zoom in to separate crowded numbers.</span>`}</div>
      <div class="pv-chips">${shownChips.map(p => `<button class="chipbtn${p.sub ? ' sub-chip' : ''}" type="button" data-act="pv-sel" data-key="${esc(p.key)}" aria-pressed="${!!sel && p.key === sel.key}">${esc(p.n)} ${esc(p.name)}</button>`).join('')}</div>
    </div></div>`;
  const stage = $('.pv-stage', dlg), im = $('.planwrap img', stage);
  if (im && !v.ratio) im.addEventListener('load', () => { if (S.viewer === v && im.naturalWidth && im.naturalHeight) v.ratio = im.naturalWidth / im.naturalHeight; });
  if (!dlg.open) { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); }
  if (v.recentre) { stage.scrollLeft = v.recentre.x * stage.scrollWidth - stage.clientWidth / 2; stage.scrollTop = v.recentre.y * stage.scrollHeight - stage.clientHeight / 2; v.recentre = null; }
  else { stage.scrollLeft = sl; stage.scrollTop = st; }
  upgradeImages();
}
$('#plan-dlg').addEventListener('close', () => { if (S.viewer) { S.viewer = null; render(); } });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button][data-act]')) { e.preventDefault(); e.target.click(); } });

/* ---------- gardens & welcome ---------- */
const BACKUP_OVERDUE_MS = 30 * 86400000;
function isBackupOverdue(g) {
  const ref = g?.lastBackup || g?.createdAt;
  if (!ref) return false;
  const t = Date.parse(ref);
  return !isNaN(t) && (Date.now() - t) >= BACKUP_OVERDUE_MS;
}
async function loadGardenSummaries() {
  if (!window.herbariumStorage || S.gardensLoading) return;
  S.gardensLoading = true;
  try {
    const list = await window.herbariumStorage.listGardenSummaries();
    S.gardens = list;
    S.gardenCount = list.length;
  } catch (_) {
    S.gardens = [];
  }
  S.gardensLoading = false;
  if (route().v === 'gardens' || route().v === 'welcome') render();
}
function vWelcome() {
  return `<section class="welcome" aria-labelledby="wel-h">
    <h2 id="wel-h">Start your herbarium</h2>
    <p>Identify plants from photos, record care notes for your climate, plan planting spots, and map garden zones. Everything stays in this browser.</p>
    <div class="row">
      <button class="btn" type="button" data-act="garden-new">New garden</button>
      <button class="btn ghost" type="button" data-act="import-pick">Import a backup</button>
    </div>
  </section>`;
}
function gardenCardHTML(item) {
  const g = item.garden, active = g.id === S.garden.id && !g.archived;
  const delKey = 'g:' + g.id, busy = !!S.gBackupBusy[g.id];
  const cover = item.coverUrl
    ? `<img src="${esc(item.coverUrl)}" alt="" loading="lazy">`
    : sprig(g.name || g.id, '', 'shrub');
  const zText = `${item.zoneCount} ${item.zoneCount === 1 ? 'zone' : 'zones'}${item.subAreaCount ? ` (${item.subAreaCount} ${item.subAreaCount === 1 ? 'sub-area' : 'sub-areas'})` : ''}`;
  const opened = fmtDate(g.lastOpened || g.createdAt);
  const acts = S.confirm === delKey
    ? `<div class="gcard-confirm">
        <p>Delete ${esc(g.name || 'this garden')}, its ${item.plantCount} ${item.plantCount === 1 ? 'plant' : 'plants'} and ${item.photoCount} ${item.photoCount === 1 ? 'photo' : 'photos'} for good?</p>
        <div class="row"><button class="btn danger sm" type="button" data-act="garden-del-yes" data-id="${esc(g.id)}">Delete for good</button><button class="btn ghost sm" type="button" data-act="remove-no">Keep it</button></div>
      </div>`
    : `<div class="gcard-acts">
        ${g.archived
          ? `<button class="btn sm" type="button" data-act="garden-restore" data-id="${esc(g.id)}">Restore</button>`
          : `<button class="btn sm" type="button" data-act="garden-open" data-id="${esc(g.id)}">${active ? 'Return to garden' : 'Open'}</button>
             <button class="btn ghost sm" type="button" data-act="garden-edit" data-id="${esc(g.id)}">Edit details</button>`}
        <button class="linkbtn" type="button" data-act="garden-backup" data-id="${esc(g.id)}" ${busy ? 'disabled' : ''}>${busy ? 'Backing up…' : 'Download a backup'}</button>
        ${g.archived ? '' : `<button class="linkbtn" type="button" data-act="garden-archive" data-id="${esc(g.id)}">Archive</button>`}
        <button class="linkbtn" type="button" data-act="garden-del" data-id="${esc(g.id)}">Delete</button>
      </div>`;
  return `<article class="gcard${active ? ' active' : ''}">
    <div class="gcard-top">
      <div class="gcover">${cover}</div>
      <div style="min-width:0">
        <div class="gcard-head"><h3>${esc(g.name || 'Unnamed garden')}</h3>${active ? '<span class="chip">Open</span>' : ''}</div>
        ${g.place ? `<p class="mono gplace">${esc(g.place)}</p>` : ''}
        ${g.client?.name ? `<p class="gclient">${esc(g.client.name)}</p>` : ''}
        <p class="mono gstats">${item.plantCount} ${item.plantCount === 1 ? 'plant' : 'plants'} · ${zText}${opened ? ' · ' + esc(opened) : ''}</p>
        ${isBackupOverdue(g) ? '<p class="gwarn">Not backed up for over 30 days</p>' : ''}
      </div>
    </div>
    ${acts}
  </article>`;
}
function gardensListHTML() {
  if (S.gardens === null) return '<p class="empty">Loading gardens…</p>';
  const q = S.gardenQuery.trim().toLowerCase();
  const match = item => !q || [item.garden.name, item.garden.place, item.garden.client?.name].some(v => str(v).toLowerCase().includes(q));
  const filtered = S.gardens.filter(match);
  const active = filtered.filter(x => !x.garden.archived);
  const archived = filtered.filter(x => x.garden.archived);
  const activeHTML = active.length
    ? `<div class="gcards">${active.map(gardenCardHTML).join('')}</div>`
    : `<p class="empty">${q ? 'No active gardens match that search.' : (archived.length ? 'All gardens are archived. Restore one below, or start a new garden.' : 'No gardens yet.')}</p>`;
  const archHTML = archived.length
    ? `<details class="arch-wrap"${q && !active.length ? ' open' : ''}><summary>Archived gardens (${archived.length})</summary><div class="gcards">${archived.map(gardenCardHTML).join('')}</div></details>`
    : '';
  return activeHTML + archHTML;
}
function vGardens() {
  const hasAny = Array.isArray(S.gardens) && S.gardens.length > 0;
  return `<div class="gtools">
    <h2>Gardens</h2>
    <label class="sr" for="gq">Search gardens</label>
    <input class="search" id="gq" type="search" placeholder="Search name, place or client" data-bind="gq" value="${esc(S.gardenQuery)}">
    <button class="btn" type="button" data-act="garden-new">New garden</button>
    <button class="btn ghost" type="button" data-act="import-pick">Import a backup</button>
    ${hasAny ? `<button class="btn ghost" type="button" data-act="backup-all" id="lib-btn" ${S.libBackingUp ? 'disabled' : ''}>${S.libBackingUp ? 'Preparing library…' : 'Download all gardens'}</button>` : ''}
  </div>
  ${S.libStatus ? `<p id="lib-status" class="muted" role="status">${esc(S.libStatus)}</p>` : '<p id="lib-status" class="muted" role="status" hidden></p>'}
  <div id="gardens-list">${gardensListHTML()}</div>`;
}
async function openGardenDialog(gardenId) {
  const dlg = $('#garden-dlg');
  if (!dlg) return;
  const isNew = !gardenId;
  let g = BLANK_GARDEN();
  if (!isNew) {
    const loaded = (gardenId === S.garden.id && S.hasGarden)
      ? S.garden
      : await window.herbariumStorage?.getGarden(gardenId).catch(() => null);
    if (!loaded) return;
    g = {...BLANK_GARDEN(), ...loaded, client: {...BLANK_GARDEN().client, ...(loaded.client || {})}};
  }
  S.gardenEditId = isNew ? '' : g.id;
  $('#garden-h').textContent = isNew ? 'New garden' : 'Garden details';
  $('#g-save-btn').textContent = isNew ? 'Create garden' : 'Save details';
  $('#g-name').value = g.name || '';
  $('#g-place').value = g.place || '';
  $('#g-climate').value = g.climate || '';
  $('#g-client-name').value = g.client?.name || '';
  $('#g-client-phone').value = g.client?.phone || '';
  $('#g-client-email').value = g.client?.email || '';
  $('#g-client-address').value = g.client?.address || '';
  $('#g-notes').value = g.notes || '';
  ['g-name','g-place','g-climate','g-client-name','g-client-phone','g-client-email','g-client-address','g-notes'].forEach(id => {
    const el = $('#' + id); if (el) el.disabled = !S.canWrite;
  });
  const errEl = $('#g-err'); if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
  $('#backup-wrap').hidden = isNew || !S.downloads || !S.db;
  if (!S.backingUp) backupStatus('');
  dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
  if (isNew) $('#g-name')?.focus();
}
async function saveGardenDialog() {
  if (!S.canWrite || !window.herbariumStorage) return;
  const name = $('#g-name').value.trim();
  const place = $('#g-place').value.trim();
  const errEl = $('#g-err');
  if (!name) {
    if (errEl) { errEl.textContent = 'Enter a name for the garden.'; errEl.hidden = false; }
    $('#g-name')?.focus(); return;
  }
  if (!place) {
    if (errEl) { errEl.textContent = 'Enter where the garden is.'; errEl.hidden = false; }
    $('#g-place')?.focus(); return;
  }
  if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
  const payload = {
    name,
    place,
    climate: $('#g-climate').value.trim(),
    client: {
      name: $('#g-client-name').value.trim(),
      phone: $('#g-client-phone').value.trim(),
      email: $('#g-client-email').value.trim(),
      address: $('#g-client-address').value.trim()
    },
    notes: $('#g-notes').value.trim()
  };
  try {
    if (!S.gardenEditId) {
      const created = await window.herbariumStorage.createGarden(payload);
      $('#garden-dlg').close();
      window.herbariumStorage.setActiveGardenId(created.id);
      location.hash = 'catalogue';
      location.reload();
      return;
    }
    const updated = await window.herbariumStorage.updateGarden(S.gardenEditId, payload);
    $('#garden-dlg').close();
    if (updated && S.gardenEditId === S.garden.id) {
      S.garden = {...BLANK_GARDEN(), ...updated};
    }
    toast('Garden details saved.');
    if (route().v === 'gardens') { S.gardens = null; await loadGardenSummaries(); }
    else render();
  } catch (e) {
    writeFail(e);
  }
}
async function openGarden(id) {
  if (!id || !window.herbariumStorage) return;
  if (id === S.garden.id && S.hasGarden) {
    location.hash = 'catalogue';
    render();
    return;
  }
  await window.herbariumStorage.updateGarden(id, {lastOpened: new Date().toISOString()}).catch(() => {});
  window.herbariumStorage.setActiveGardenId(id);
  location.hash = 'catalogue';
  location.reload();
}
async function setGardenArchived(id, archived) {
  if (!id || !window.herbariumStorage) return;
  try {
    await window.herbariumStorage.updateGarden(id, {archived});
    if (archived && id === S.garden.id) {
      const all = await window.herbariumStorage.listGardens();
      const next = all.find(g => !g.archived);
      window.herbariumStorage.setActiveGardenId(next ? next.id : '');
      location.hash = 'gardens';
      location.reload();
      return;
    }
    toast(archived ? 'Garden archived.' : 'Garden restored.');
    S.gardens = null;
    await loadGardenSummaries();
  } catch (e) { writeFail(e); }
}
async function deleteGarden(id) {
  if (!id || !window.herbariumStorage) return;
  try {
    const wasActive = id === S.garden.id;
    await window.herbariumStorage.deleteGardenData(id);
    S.confirm = '';
    const remaining = await window.herbariumStorage.listGardens();
    if (wasActive || !remaining.length) {
      const next = remaining.find(g => !g.archived);
      window.herbariumStorage.setActiveGardenId(next ? next.id : '');
      location.hash = remaining.length ? 'gardens' : 'catalogue';
      location.reload();
      return;
    }
    toast('Garden deleted.');
    S.gardens = null;
    await loadGardenSummaries();
  } catch (e) { writeFail(e); }
}

/* ---------- backup ---------- */
const BACKUP_FORMAT = 'blackheath-herbarium-backup';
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
const blobToDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
async function photoData(id, gardenId) {
  try {
    const b = await window.herbariumStorage?.getPhotoBlob(id, gardenId);
    if (b && b.size) return await blobToDataURL(b);
  } catch (_) {}
  if (gardenId && gardenId !== S.garden.id) return null;
  const url = photoURL(id);
  if (!url) return null;
  try { const r = await fetch(url); if (r.ok) { const b = await r.blob(); if (b.size && /^image\//.test(b.type || 'image/')) return await blobToDataURL(b); } } catch (_) {}
  try {
    const im = new Image(); im.src = url; await im.decode();
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/jpeg', .92);
  } catch (_) { return null; }
}
function backupStatus(t) { const el = $('#backup-status'); if (el) el.textContent = t; }
function libStatus(t) {
  S.libStatus = t || '';
  const el = $('#lib-status');
  if (el) { el.textContent = S.libStatus; el.hidden = !S.libStatus; }
}
async function buildSingleGardenBackup(gardenId, onPhotoProgress) {
  const exported = await window.herbariumStorage?.getGardenDocsForExport(gardenId);
  if (!exported) throw new Error('Garden not found');
  const {gardenRecord, gardenMeta, plan, zones, plants, beds} = exported;
  const photos = {}, missingPhotos = [];
  const ids = [...photoIdsIn([plan, zones, plants, beds])];
  for (let i = 0; i < ids.length; i++) {
    onPhotoProgress?.(i, ids.length);
    const d = await photoData(ids[i], gardenId);
    if (d) photos[ids[i]] = d; else missingPhotos.push(ids[i]);
  }
  const data = window.herbariumBackup
    ? window.herbariumBackup.buildBackupObject({gardenMeta, gardenRecord, plan, zones, plants, beds, photos, missingPhotos})
    : {format: BACKUP_FORMAT, version: 1, exportedAt: new Date().toISOString(), garden: gardenMeta, plan, zones, plants, beds, photos, missingPhotos};
  return {data, name: gardenMeta.name, totalIds: ids.length};
}
async function downloadBackup(gardenId) {
  const gid = gardenId || S.gardenEditId || S.garden.id;
  if (!gid || S.backingUp || !S.downloads) return;
  const fromCard = !!gardenId;
  S.backingUp = true;
  if (fromCard) { S.gBackupBusy[gid] = true; render(); }
  const btn = $('#backup-btn'); if (btn) btn.disabled = true;
  try {
    const {data, name, totalIds} = await buildSingleGardenBackup(gid, (done, total) => {
      if (!fromCard) backupStatus(`Gathering photos, ${done} of ${total}…`);
    });
    if (!fromCard) backupStatus('Preparing the file…');
    const blob = new Blob([JSON.stringify(data)], {type: 'application/json'});
    const slug = (str(name) || 'herbarium').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'herbarium';
    await S.downloads.save({filename: `${slug}-backup-${todayISO()}.json`, data: blob});
    const now = new Date().toISOString();
    await window.herbariumStorage?.recordLastBackup(now, gid).catch(() => {});
    if (gid === S.garden.id) S.garden.lastBackup = now;
    const mb = (blob.size / 1048576).toFixed(1);
    const msg = data.missingPhotos.length
      ? `Saved (${mb} MB). ${data.missingPhotos.length} ${data.missingPhotos.length === 1 ? 'photo' : 'photos'} couldn’t be read and ${data.missingPhotos.length === 1 ? 'isn’t' : 'aren’t'} in the file.`
      : `Saved, ${mb} MB with ${totalIds} ${totalIds === 1 ? 'photo' : 'photos'}.`;
    if (fromCard) toast(`${name || 'Garden'}: ${msg}`);
    else backupStatus(msg);
    if (route().v === 'gardens') { S.gardens = null; loadGardenSummaries(); }
  } catch (e) {
    const c = e?.code;
    const msg = c === 'declined' ? 'Download cancelled.' : c === 'rate_limited' ? 'Another download is waiting for an answer. Try again in a moment.' : c === 'too_large' ? 'The backup is too large to save here.' : 'The download didn’t work in this view.';
    if (fromCard) toast(msg); else backupStatus(msg);
  }
  S.backingUp = false;
  if (fromCard) { delete S.gBackupBusy[gid]; render(); }
  if (btn) btn.disabled = false;
}
async function downloadAllGardens() {
  if (S.libBackingUp || !S.downloads || !window.herbariumStorage) return;
  S.libBackingUp = true;
  render();
  try {
    const gardens = await window.herbariumStorage.listGardens();
    if (!gardens.length) { S.libBackingUp = false; render(); return; }
    const exportedAt = new Date().toISOString();
    // Build library file incrementally as Blob parts (one garden at a time) so large libraries never allocate one huge JSON string.
    const parts = [
      new Blob([`{"format":"${window.herbariumBackup?.LIBRARY_FORMAT || 'herbarium-library'}","version":1,"exportedAt":${JSON.stringify(exportedAt)},"gardens":[`], {type: 'application/json'})
    ];
    for (let i = 0; i < gardens.length; i++) {
      const g = gardens[i];
      libStatus(`Gathering garden ${i + 1} of ${gardens.length} (${g.name || 'Unnamed garden'})…`);
      const {data} = await buildSingleGardenBackup(g.id, (done, total) => {
        if (total) libStatus(`Garden ${i + 1} of ${gardens.length}: photo ${done} of ${total}…`);
      });
      parts.push(new Blob([i > 0 ? ',' : '', JSON.stringify(data)], {type: 'application/json'}));
      await new Promise(r => setTimeout(r, 0));
    }
    parts.push(new Blob([']}'], {type: 'application/json'}));
    libStatus('Preparing the file…');
    const finalBlob = new Blob(parts, {type: 'application/json'});
    await S.downloads.save({filename: `herbarium-library-backup-${todayISO()}.json`, data: finalBlob});
    const now = new Date().toISOString();
    for (const g of gardens) {
      await window.herbariumStorage.recordLastBackup(now, g.id).catch(() => {});
      if (g.id === S.garden.id) S.garden.lastBackup = now;
    }
    const mb = (finalBlob.size / 1048576).toFixed(1);
    libStatus(`Saved all ${gardens.length} ${gardens.length === 1 ? 'garden' : 'gardens'} (${mb} MB).`);
    S.gardens = null;
    loadGardenSummaries();
  } catch (e) {
    libStatus('Couldn’t download all gardens. Try backing up gardens one at a time.');
  }
  S.libBackingUp = false;
  render();
}

/* ---------- backup import ---------- */
S.imp = null;
function importStatus(t) { const el = $('#import-status'); if (el) el.textContent = t; }
function plural(n, one, many) { return `${n} ${n === 1 ? one : many}`; }
function impCountsHTML(c) {
  const parts = [
    `<span><b>${c.plants}</b> ${c.plants === 1 ? 'plant' : 'plants'}</span>`,
    `<span><b>${c.zones}</b> ${c.zones === 1 ? 'zone' : 'zones'}</span>`,
    c.subAreas ? `<span><b>${c.subAreas}</b> ${c.subAreas === 1 ? 'sub-area' : 'sub-areas'}</span>` : '',
    `<span><b>${c.beds}</b> ${c.beds === 1 ? 'planting idea' : 'planting ideas'}</span>`,
    c.hasPlan ? '<span><b>Site plan</b> included</span>' : '',
    `<span><b>${c.photos}</b> ${c.photos === 1 ? 'photo' : 'photos'}</span>`,
    c.missingPhotos ? `<span><b>${c.missingPhotos}</b> missing ${c.missingPhotos === 1 ? 'photo' : 'photos'}</span>` : ''
  ].filter(Boolean);
  return `<div class="imp-counts">${parts.join('')}</div>`;
}
function renderImportDialog() {
  const dlg = $('#import-dlg'), imp = S.imp;
  if (!dlg || !imp) return;
  const open = () => { if (!dlg.open) { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); } };
  if (imp.error && !imp.parsed) {
    dlg.innerHTML = `<h2 id="import-h">Import a backup</h2>
      <p class="err" role="alert">${esc(imp.error)}</p>
      <div class="row" style="margin-top:18px"><button class="btn ghost" type="button" data-act="import-pick">Choose another file</button><button class="btn ghost" type="button" data-act="import-close">Close</button></div>`;
    open(); return;
  }
  const entries = imp.parsed.entries, multi = entries.length > 1;
  const hasClash = i => {
    const nm = str(imp.names[i]).toLowerCase();
    return !!nm && imp.existingNames.has(nm);
  };
  const body = multi
    ? `<p class="muted" style="font-size:var(--t-sm)">This library file holds ${entries.length} gardens. Each will be imported as a new garden.</p>
       <div class="imp-list">${entries.map((e, i) => `<div class="imp-item">
         <div class="field" style="margin-bottom:6px"><label for="imp-name-${i}">Garden ${i + 1} name</label><input id="imp-name-${i}" type="text" maxlength="60" data-bind="imp-name" data-i="${i}" value="${esc(imp.names[i])}" ${imp.busy ? 'disabled' : ''}></div>
         <p class="imp-warn" id="imp-clash-${i}" ${hasClash(i) ? '' : 'hidden'}>A garden with this name already exists — you can rename it here.</p>
         ${impCountsHTML(e.counts)}
       </div>`).join('')}</div>`
    : (() => {
        const e = entries[0], c = e.counts;
        return `<div class="field"><label for="imp-name-0">Garden name</label><input id="imp-name-0" type="text" maxlength="60" data-bind="imp-name" data-i="0" value="${esc(imp.names[0])}" ${imp.busy ? 'disabled' : ''}>
          <p class="imp-warn" id="imp-clash-0" ${hasClash(0) ? '' : 'hidden'}>A garden with this name already exists — you can rename it here.</p></div>
          <div class="imp-summary">
            ${e.place ? `<p class="mono muted">${esc(e.place)}</p>` : ''}
            ${impCountsHTML(c)}
            ${c.missingPhotos ? `<p class="imp-note">${plural(c.missingPhotos, 'photo wasn’t', 'photos weren’t')} included in the backup. Those entries will show a thumbnail or a pressed sprig instead.</p>` : ''}
          </div>`;
      })();
  dlg.innerHTML = `<h2 id="import-h">Import a backup</h2>
    ${body}
    <p class="imp-note">Importing creates a new garden and never overwrites an existing one.</p>
    ${imp.error ? `<p class="err" role="alert">${esc(imp.error)}</p>` : ''}
    <div class="row" style="margin-top:16px">
      <button class="btn" type="button" data-act="import-run" ${imp.busy ? 'disabled' : ''}>${imp.busy ? 'Importing…' : (multi ? `Import ${entries.length} gardens` : 'Import')}</button>
      <button class="btn ghost" type="button" data-act="import-close" ${imp.busy ? 'disabled' : ''}>Cancel</button>
      <span id="import-status" class="muted" role="status">${esc(imp.status || '')}</span>
    </div>`;
  open();
}
async function openImportFile(file) {
  if (!file || !window.herbariumBackup) return;
  const gDlg = $('#garden-dlg');
  if (gDlg?.open) gDlg.close();
  S.imp = {fileName: file.name, parsed: null, names: [], existingNames: new Set(), error: '', busy: false, status: ''};
  const maxLibBytes = window.herbariumBackup.MAX_LIBRARY_IMPORT_BYTES || (200 * 1024 * 1024);
  if (file.size > maxLibBytes) {
    const head = await file.slice(0, 512).text().catch(() => '');
    if (head.includes(window.herbariumBackup.LIBRARY_FORMAT || 'herbarium-library')) {
      S.imp.error = 'This library backup is over 200 MB, which is too large to import all at once. Please import gardens one at a time from single-garden backups instead.';
      renderImportDialog();
      return;
    }
  }
  let text;
  try { text = await file.text(); }
  catch (_) { S.imp.error = 'Couldn’t read that file. Try choosing it again.'; renderImportDialog(); return; }
  const res = window.herbariumBackup.parseBackupText(text);
  if (!res.ok) { S.imp.error = res.error; renderImportDialog(); return; }
  const existing = await window.herbariumStorage?.listGardens().catch(() => []) || [];
  S.imp.parsed = res;
  S.imp.names = res.entries.map(e => e.name);
  S.imp.existingNames = new Set(existing.map(g => str(g.name).toLowerCase()).filter(Boolean));
  renderImportDialog();
}
async function runImport() {
  const imp = S.imp;
  if (!imp || !imp.parsed || imp.busy || !window.herbariumBackup || !window.herbariumStorage) return;
  imp.busy = true; imp.error = ''; imp.status = 'Preparing import…';
  renderImportDialog();
  const entries = imp.parsed.entries;
  const createdIds = [];
  try {
    for (let i = 0; i < entries.length; i++) {
      const label = entries.length > 1 ? `Garden ${i + 1} of ${entries.length}: ` : '';
      importStatus(`${label}Preparing…`);
      const prepared = window.herbariumBackup.prepareGardenImport(entries[i].raw, imp.names[i]);
      await window.herbariumStorage.importGarden(prepared, (done, total) => {
        importStatus(total ? `${label}Importing photos, ${done} of ${total}…` : `${label}Saving…`);
      });
      createdIds.push(prepared.gardenId);
    }
    window.herbariumStorage.setActiveGardenId(createdIds[0]);
    location.hash = 'catalogue';
    location.reload();
  } catch (e) {
    for (const gid of createdIds) {
      await window.herbariumStorage.deleteGardenData(gid).catch(() => {});
    }
    imp.busy = false;
    imp.status = '';
    imp.error = e?.code === 'quota_exceeded'
      ? 'Not enough browser storage space for this backup. Free some space and try again.'
      : 'The import couldn’t finish. Nothing was changed.';
    renderImportDialog();
  }
}

/* ---------- actions ---------- */
async function addPlantFiles(files) {
  const it = S.intake; if (it.busy || !files?.length) return;
  const room = (S.maxImages || 3) - it.items.length;
  if (room <= 0) { toast('That’s the most photos Claude can take at once.'); return; }
  it.reading = true; it.error = ''; render();
  const got = await readFiles(files, room);
  it.reading = false; it.items.push(...got); render();
}
async function identify() {
  const it = S.intake; if (!it.items.length || it.busy || !canPhoto()) return;
  it.busy = true; it.error = ''; it.ctl = new AbortController(); render();
  try {
    const r = await S.sample.json(identifyPrompt(it), {images: it.items.map(x => x.blob), signal: it.ctl.signal});
    if (!r || typeof r !== 'object' || r.isPlant === false) it.error = 'That doesn’t look like a plant' + (r?.reason ? ': ' + str(r.reason) : '.') + ' Try another photo.';
    else {
      S.draft = { id: uid('p'), acc: Math.max(0, ...S.plants.map(p => p.acc || 0)) + 1, createdAt: todayISO(), det: 'Claude', ...normSheet(r),
        health: [normHealth(r.health)], zoneId: it.zoneId || '', location: it.location.trim(), planted: '', notes: '', thumb: it.items[0].thumb, photos: [], _items: it.items };
      S.intake = freshIntake(); S.photoIdx = 0; location.hash = 'draft';
    }
  } catch (e) { if (e?.code !== 'cancelled') it.error = sampleCopy(e); }
  it.busy = false; render();
}
async function saveDraft() {
  const d = S.draft; if (!d || S.saving) return;
  S.saving = true; render();
  const photos = [];
  for (const x of d._items) { const ph = await storePhoto(x); if (ph) photos.push(ph); }
  const p = clone(d); p.id = d.id; p.photos = photos;
  try {
    await savePlant(p);
    S.draft = null; S.saving = false; location.hash = 'p-' + p.id;
    toast(S.db ? (photos.length || !S.assets ? 'Added to the catalogue.' : 'Added. The full-size photo couldn’t be stored, so a small copy is kept.') : 'Added for this visit only.');
  } catch (e) { S.saving = false; writeFail(e); }
  render();
}
async function healthCheck(files) {
  const r = route(), p = r.v === 'plant' && findPlant(r.id); if (!p || p.example || S.busy[p.id] || !canPhoto()) return;
  const [item] = await readFiles(files, 1); if (!item) return;
  S.busy[p.id] = 'health'; render();
  try {
    const res = await S.sample.json(healthPrompt(p), {images: [item.blob]});
    const entry = normHealth(res);
    if (res?.samePlant === false) entry.observations.unshift('This photo may show a different plant from the one on this sheet.');
    const ph = await storePhoto(item), next = clone(p); next.id = p.id;
    next.health = [entry, ...arr(next.health)].slice(0, 24);
    if (ph) next.photos = [...arr(next.photos), ph].slice(-12);
    await savePlant(next); toast('Health check added.');
  } catch (e) { isStoreErr(e) ? writeFail(e) : toast(sampleCopy(e)); }
  delete S.busy[p.id]; render();
}
async function rename(name) {
  const r = route(), isDraft = r.v === 'draft', p = isDraft ? S.draft : r.v === 'plant' && findPlant(r.id);
  name = str(name); if (!p || p.example || !name || S.busy[p.id] || !canAsk()) return;
  S.busy[p.id] = 'rename'; render();
  try {
    const res = await S.sample.json(namePrompt(name, p));
    if (!res || res.isPlant === false) toast('Claude doesn’t recognise that as a plant name' + (res?.reason ? ': ' + str(res.reason) : '.'));
    else {
      const sheet = normSheet(res); sheet.confidence = 100; sheet.alternatives = []; sheet.confidenceNote = '';
      if (isDraft) Object.assign(S.draft, sheet, {det: 'Gardener'});
      else { const next = {...clone(p), ...sheet, det: 'Gardener', id: p.id}; await savePlant(next); }
      S.form._rename = ''; toast('Sheet rewritten as ' + sheet.commonName + '.');
    }
  } catch (e) { isStoreErr(e) ? writeFail(e) : toast(sampleCopy(e)); }
  delete S.busy[p.id]; render();
}
let askCtl = null;
async function askPlant() {
  const r = route(), p = r.v === 'plant' && findPlant(r.id); if (!p || !canAsk()) return;
  const q = str(S.ask.id === p.id ? S.ask.q : ''); if (!q || S.ask.busy) return;
  S.ask = {id: p.id, q, text: '', busy: true, error: ''}; askCtl = new AbortController(); render();
  const mine = S.ask;
  try {
    const out = await S.sample(askPrompt(p, q), {signal: askCtl.signal, cache: false, onText: ({text}) => { mine.text = text; const el = $('#ask-out'); if (el && S.ask === mine) el.textContent = text; }});
    mine.text = out.text + (out.truncated ? '\n\n(Cut short. Ask a narrower question for the rest.)' : '');
  } catch (e) { mine.text = e?.text || mine.text; if (e?.code !== 'cancelled') mine.error = sampleCopy(e); }
  mine.busy = false; if (S.ask === mine) render();
}
async function saveNotes() {
  const r = route(), p = r.v === 'plant' && findPlant(r.id), f = p && S.form[p.id]; if (!p || p.example) return;
  if (!f) { toast('Nothing to save yet.'); return; }
  const next = clone(p); next.id = p.id; next.zoneId = f.zoneId || ''; next.location = f.location.trim(); next.planted = f.planted.trim(); next.notes = f.notes.trim();
  try { await savePlant(next); delete S.form[p.id]; toast('Notes saved.'); } catch (e) { writeFail(e); }
  render();
}
async function removePlant() {
  const r = route(), p = r.v === 'plant' && findPlant(r.id); if (!p || p.example) return;
  try {
    await delDoc('plants', 'plants', p.id);
    if (S.assets) for (const ph of arr(p.photos)) { try { await S.assets.delete(ph.id); } catch (_) {} }
    S.confirm = ''; location.hash = 'catalogue'; toast(p.commonName + ' removed.');
  } catch (e) { writeFail(e); }
  render();
}
async function addBedFile(files) {
  const bd = S.bed; if (bd.busy || !files?.length) return;
  const room = (S.maxImages === 1 ? 1 : 2) - bd.items.length;
  if (room <= 0) { toast('Two photos is the most for one spot. Remove one to swap it.'); return; }
  bd.reading = true; bd.error = ''; render();
  const got = await readFiles(files, room);
  bd.reading = false; bd.items.push(...got); render();
}
async function suggest() {
  const bd = S.bed; if (!bd.items.length || bd.busy || !canPhoto()) return;
  bd.busy = true; bd.error = ''; bd.ctl = new AbortController(); render();
  try {
    const r = await S.sample.json(bedPrompt(bd.note.trim(), bd.items.length, bd.zoneId), {images: bd.items.map(x => x.blob), signal: bd.ctl.signal});
    if (!r || typeof r !== 'object' || r.isGarden === false) bd.error = 'That doesn’t look like a garden spot' + (r?.reason ? ': ' + str(r.reason) : '.') + ' Try another photo.';
    else {
      const ph = await storePhoto(bd.items[0]);
      const bed = { id: uid('b'), createdAt: new Date().toISOString(), note: bd.note.trim(), title: str(r.title), thumb: bd.items[0].thumb, photo: ph,
        zoneId: bd.zoneId || '', views: bd.items.length, mismatch: bd.items.length > 1 && r.sameSpot === false,
        reading: {area:str(r.reading?.area), light:str(r.reading?.light), conditions:str(r.reading?.conditions), seen:arr(r.reading?.seen).map(str).filter(Boolean).slice(0, 10), style:str(r.reading?.style)},
        suggestions: arr(r.suggestions).map(s => ({commonName:str(s?.commonName), botanicalName:str(s?.botanicalName), kind:str(s?.kind).toLowerCase(), why:str(s?.why), where:str(s?.where), months:monthsOf(s?.months), colour:str(s?.colour), hex:hexOf(s?.hex), size:str(s?.size), nativeStatus:pick(s?.nativeStatus, ['local native','australian native','exotic'], ''), wish:false})).filter(s => s.commonName).slice(0, 6),
        avoid: arr(r.avoid).map(a => ({name:str(a?.name), why:str(a?.why)})).filter(a => a.name).slice(0, 3) };
      if (!bed.photo) delete bed.photo;
      await putDoc('beds', 'beds', bed);
      S.bed = freshBed();
    }
  } catch (e) { if (e?.code !== 'cancelled') { isStoreErr(e) ? writeFail(e) : (bd.error = sampleCopy(e)); } }
  bd.busy = false; render();
}
async function toggleWish(bedId, i) {
  const b = S.beds.find(x => x.id === bedId); if (!b || !b.suggestions?.[i]) return;
  const next = clone(b); next.id = b.id; next.suggestions[i].wish = !next.suggestions[i].wish;
  try { await putDoc('beds', 'beds', next); } catch (e) { writeFail(e); }
  render();
}
async function removeBed(bedId) {
  const b = S.beds.find(x => x.id === bedId); if (!b) return;
  try { await delDoc('beds', 'beds', bedId); if (S.assets && b.photo?.id) { try { await S.assets.delete(b.photo.id); } catch (_) {} } S.confirm = ''; } catch (e) { writeFail(e); }
  render();
}
function formFor() { const r = route(), p = r.v === 'plant' && findPlant(r.id); if (!p) return null; return S.form[p.id] || (S.form[p.id] = {zoneId:p.zoneId || '', location:p.location || '', planted:p.planted || '', notes:p.notes || ''}); }

const ACT = {
  pick: t => $('#pick-' + t.dataset.which).click(),
  identify, 'stop-identify': () => S.intake.ctl?.abort(),
  'drop-photo': t => { S.intake.items.splice(+t.dataset.i, 1); render(); },
  'clear-intake': () => { S.intake = freshIntake(); render(); },
  flag: t => { S.filter.flag = S.filter.flag === t.dataset.flag ? '' : t.dataset.flag; render(); },
  photo: t => { S.photoIdx = +t.dataset.i; render(); },
  'save-draft': saveDraft,
  'discard-draft': () => { S.draft = null; location.hash = 'catalogue'; render(); },
  health: () => $('#pick-health').click(),
  'rename-alt': t => { const r = route(), p = r.v === 'draft' ? S.draft : findPlant(r.id), a = p?.alternatives?.[+t.dataset.i]; if (a) rename(a.botanicalName || a.commonName); },
  rename: () => rename(S.form._rename),
  'save-notes': saveNotes, ask: askPlant, 'ask-stop': () => askCtl?.abort(),
  remove: () => { S.confirm = route().id; render(); }, 'remove-no': () => { S.confirm = ''; render(); }, 'remove-yes': removePlant,
  suggest, 'stop-bed': () => S.bed.ctl?.abort(), 'drop-bed-photo': t => { S.bed.items.splice(+t.dataset.i, 1); S.bed.error = ''; render(); },
  wish: t => toggleWish(t.dataset.bed, +t.dataset.i),
  'bed-remove': t => { S.confirm = t.dataset.bed; render(); }, 'bed-remove-yes': t => removeBed(t.dataset.bed),
  group: () => { S.filter.group = !S.filter.group; render(); },
  'plan-read': readPlan, 'plan-stop': () => S.planIntake.ctl?.abort(), 'plan-clear': () => { S.planIntake = freshPlan(); render(); },
  'plan-save': savePlan, 'plan-discard': () => { S.planDraft = null; S.planIntake = freshPlan(); render(); },
  'pz-drop': t => { S.planDraft?.zones.splice(+t.dataset.i, 1); render(); },
  'pin-open': t => { if (pinMoved) { pinMoved = false; return; } const v = S.viewer; if (!v) return; v.sel = t.dataset.pin.split(':')[1]; v.moving = false; renderViewer(); },
  'pin-place': t => openViewer('zone', t.dataset.id, true),
  'pv-open': t => openViewer(t.dataset.kind),
  'pv-close': () => { S.viewer = null; renderViewer(); render(); },
  'pv-sel': t => { const v = S.viewer; if (!v) return; v.sel = v.sel === t.dataset.key ? null : t.dataset.key; v.moving = false; renderViewer(); $('#plan-dlg .pin.sel')?.scrollIntoView({block: 'center', inline: 'center'}); },
  'pv-submode': t => { const v = S.viewer; if (!v) return; const m = t.dataset.mode; if (m !== 'selected' && m !== 'all' && m !== 'none') return; v.subMode = m; writePlanSubMode(m); if (m === 'none' && v.sel && parentOf(zoneOf(v.sel))) { v.sel = parentOf(zoneOf(v.sel)).id; v.moving = false; } renderViewer(); },
  'sub-mark': t => { const z = zoneOf(t.dataset.id); if (!z || !S.plan) return; const placed = typeof z.x === 'number' && typeof z.y === 'number'; openViewer('zone', z.id, !placed); if (placed) $('#plan-dlg .pin.sel')?.scrollIntoView({block: 'center', inline: 'center'}); },
  'pv-zoom': t => { const v = S.viewer, st = $('#plan-dlg .pv-stage'); if (!v) return; if (st && st.scrollWidth && st.scrollHeight) v.recentre = {x: (st.scrollLeft + st.clientWidth / 2) / st.scrollWidth, y: (st.scrollTop + st.clientHeight / 2) / st.scrollHeight}; v.zoom = Math.min(5, Math.max(1, v.zoom + (+t.dataset.d) * 0.5)); renderViewer(); },
  'pv-move': () => { const v = S.viewer; if (!v || v.sel == null || !S.canWrite) return; v.moving = !v.moving; renderViewer(); },
  'pv-go': () => { const key = S.viewer?.sel; if (!key) return; S.viewer = null; renderViewer(); location.hash = 'z-' + key; },
  'pv-place': (t, e) => { const v = S.viewer; if (!v || !v.moving || v.sel == null || !S.canWrite) return; const r = t.getBoundingClientRect(); if (!r.width || !r.height) return; v.moving = false; movePin(v.kind + ':' + v.sel, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100).then(() => renderViewer()); },
  'plan-remove': () => { S.confirm = 'plan'; render(); }, 'plan-remove-yes': removePlan,
  'zone-add': () => addZone(S.zoneNew), 'zone-quick': t => addZone(t.dataset.name),
  'sub-add': () => addZone(S.subNew, curZone()?.id), 'sub-number': addSections,
  'zone-save': saveZone, 'zone-remove': () => { S.confirm = route().id; render(); }, 'zone-remove-yes': removeZone,
  'zone-plan': () => { const z = curZone(); if (!z) return; S.bed = {...freshBed(), zoneId: z.id}; location.hash = 'ideas'; },
  garden: () => openGardenDialog(S.garden.id),
  'garden-new': () => openGardenDialog(''),
  'garden-edit': t => openGardenDialog(t.dataset.id),
  'garden-open': t => openGarden(t.dataset.id),
  'garden-backup': t => downloadBackup(t.dataset.id),
  'garden-archive': t => setGardenArchived(t.dataset.id, true),
  'garden-restore': t => setGardenArchived(t.dataset.id, false),
  'garden-del': t => { S.confirm = 'g:' + t.dataset.id; render(); },
  'garden-del-yes': t => deleteGarden(t.dataset.id),
  backup: () => downloadBackup(),
  'backup-all': downloadAllGardens,
  'import-pick': () => { if (S.imp?.busy) return; $('#pick-import')?.click(); },
  'import-run': runImport,
  'import-close': () => { if (S.imp?.busy) return; S.imp = null; $('#import-dlg')?.close(); },
  'garden-close': () => $('#garden-dlg').close(),
  'garden-save': saveGardenDialog,
  settings: openSettings,
  'settings-close': () => $('#settings-dlg')?.close(),
  'settings-show': () => {
    const inp = $('#s-key'), btn = $('#s-show'); if (!inp || !btn) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Hide' : 'Show';
  },
  'settings-save-key': () => {
    const hs = window.herbariumSettings, inp = $('#s-key'); if (!hs || !inp) return;
    const val = inp.value.trim();
    hs.setApiKey(val);
    setKeyStatus(val ? 'Key saved in this browser.' : 'Key cleared.', val ? 'ok' : '');
  },
  'settings-forget': () => {
    const hs = window.herbariumSettings, inp = $('#s-key'); if (!hs || !inp) return;
    hs.forgetApiKey();
    inp.value = '';
    setKeyStatus('Key forgotten.', '');
  },
  'settings-test': async () => {
    const hs = window.herbariumSettings, inp = $('#s-key'), sel = $('#s-model'), btn = $('#s-test');
    if (!hs || !inp || !btn) return;
    const key = inp.value.trim();
    if (!key) { setKeyStatus('Enter an API key first.', 'bad'); return; }
    btn.disabled = true; setKeyStatus('Testing…', '');
    try {
      await hs.testKey(key, sel?.value);
      hs.setApiKey(key);
      setKeyStatus('Key works — saved in this browser.', 'ok');
    } catch (e) {
      setKeyStatus(sampleCopy(e), 'bad');
    }
    btn.disabled = false;
  }
};
function syncDemoBar() {
  const bar = $('#demo-bar');
  if (bar) bar.hidden = !window.herbariumSettings?.isDemo();
}
function setKeyStatus(msg, cls) {
  const el = $('#s-key-status');
  if (!el) return;
  el.textContent = msg || '';
  el.className = 'status-msg' + (cls ? ' ' + cls : '');
}
function fmtBytes(n) {
  if (!Number.isFinite(n) || n < 0) return '0 B';
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
  return (n / 1073741824).toFixed(2) + ' GB';
}
async function openSettings() {
  const hs = window.herbariumSettings, dlg = $('#settings-dlg');
  if (!hs || !dlg) return;
  const cur = hs.get();
  const inp = $('#s-key'), showBtn = $('#s-show'), sel = $('#s-model'), demo = $('#s-demo'), st = $('#s-storage');
  if (inp) { inp.value = cur.apiKey; inp.type = 'password'; }
  if (showBtn) showBtn.textContent = 'Show';
  if (sel) sel.value = cur.model;
  if (demo) demo.checked = cur.demo;
  setKeyStatus('', '');
  if (st) st.textContent = 'Storage: checking…';
  dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
  const est = await hs.storageEstimate();
  if (st) st.textContent = est && typeof est.usage === 'number' && typeof est.quota === 'number'
    ? `Storage: ${fmtBytes(est.usage)} used of ${fmtBytes(est.quota)} available`
    : 'Storage: unavailable in this browser';
}
$('#s-model')?.addEventListener('change', e => { window.herbariumSettings?.setModel(e.target.value); });
$('#s-demo')?.addEventListener('change', e => { window.herbariumSettings?.setDemo(e.target.checked); syncDemoBar(); });
const BIND = {
  q: v => { S.filter.q = v; $('#grid').innerHTML = gridHTML(); upgradeImages(); },
  gq: v => { S.gardenQuery = v; const el = $('#gardens-list'); if (el) el.innerHTML = gardensListHTML(); },
  loc: v => { S.filter.loc = v; render(); }, sort: v => { S.filter.sort = v; render(); },
  'in-loc': v => { S.intake.location = v; }, 'in-hint': v => { S.intake.hint = v; },
  'f-loc': v => { const f = formFor(); if (f) f.location = v; }, 'f-planted': v => { const f = formFor(); if (f) f.planted = v; }, 'f-notes': v => { const f = formFor(); if (f) f.notes = v; },
  rename: v => { S.form._rename = v; },
  'ask-q': v => { const id = route().id; if (S.ask.id !== id) S.ask = {id, q:'', text:'', busy:false, error:''}; S.ask.q = v; },
  'bed-note': v => { S.bed.note = v; },
  'in-zone': v => { S.intake.zoneId = v; }, 'bed-zone': v => { S.bed.zoneId = v; },
  'f-zone': v => { const f = formFor(); if (f) f.zoneId = v; },
  'plan-note': v => { S.planIntake.note = v; },
  'pz-name': (v, el) => { const z = S.planDraft?.zones[+el.dataset.i]; if (z) z.name = v; },
  'pz-aspect': (v, el) => { const z = S.planDraft?.zones[+el.dataset.i]; if (z) z.aspect = v; },
  'zone-new': v => { S.zoneNew = v; }, 'sub-new': v => { S.subNew = v; }, 'sub-n': v => { S.subN = v; },
  'z-parent': v => { const f = zformFor(); if (f) f.parentId = v; },
  'z-name': v => { const f = zformFor(); if (f) f.name = v; }, 'z-aspect': v => { const f = zformFor(); if (f) f.aspect = v; }, 'z-notes': v => { const f = zformFor(); if (f) f.notes = v; },
  'imp-name': (v, el) => { if (!S.imp) return; const i = +el.dataset.i; S.imp.names[i] = v; const w = $('#imp-clash-' + i); if (w) w.hidden = !(str(v).toLowerCase() && S.imp.existingNames.has(str(v).toLowerCase())); },
  assign: (v, el) => assignZone(el.dataset.id, v)
};
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (t && !t.disabled && ACT[t.dataset.act]) ACT[t.dataset.act](t, e); });
document.addEventListener('input', e => { const k = e.target.dataset?.bind; if (k && BIND[k] && e.target.tagName !== 'SELECT') BIND[k](e.target.value, e.target); });
document.addEventListener('change', e => { const k = e.target.dataset?.bind; if (k && BIND[k] && e.target.tagName === 'SELECT') BIND[k](e.target.value, e.target); });
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; const id = e.target.id; if (id === 'ask-q') askPlant(); else if (id === 'rename') rename(S.form._rename); else if (id === 'in-loc' || id === 'in-hint') identify(); else if (id === 'bed-note') suggest(); else if (id === 'plan-note') readPlan(); else if (id === 'zone-new') addZone(S.zoneNew); else if (id === 'sub-new') addZone(S.subNew, curZone()?.id); else if (id === 'sub-n') addSections(); });
document.addEventListener('focusout', () => { if (S.dirty) setTimeout(() => { if (S.dirty) softRender(); }, 350); });
$('#pick-plant').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; addPlantFiles(f); });
$('#pick-health').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; healthCheck(f); });
$('#pick-bed').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; addBedFile(f); });
$('#pick-plan').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; addPlanFile(f); });
$('#pick-zone').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; zonePhotos(f); });
$('#pick-import')?.addEventListener('change', e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) openImportFile(f); });
$('#import-dlg')?.addEventListener('cancel', e => { if (S.imp?.busy) e.preventDefault(); else S.imp = null; });
document.addEventListener('dragover', e => { const z = e.target.closest?.('[data-drop]'); if (z) { e.preventDefault(); z.classList.add('over'); } });
document.addEventListener('dragleave', e => { e.target.closest?.('[data-drop]')?.classList.remove('over'); });
document.addEventListener('drop', e => { const z = e.target.closest?.('[data-drop]'); if (!z) return; e.preventDefault(); z.classList.remove('over'); const f = [...(e.dataTransfer?.files || [])]; z.dataset.drop === 'bed' ? addBedFile(f) : z.dataset.drop === 'plan' ? addPlanFile(f) : addPlantFiles(f); });
document.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].filter(x => x.type.startsWith('image/')); if (!f.length || !S.canWrite) return; const v = route().v; if (v === 'catalogue') addPlantFiles(f); else if (v === 'ideas') addBedFile(f); else if (v === 'zones') addPlanFile(f); });
window.addEventListener('hashchange', () => { S.photoIdx = 0; S.confirm = ''; if (S.viewer) { S.viewer = null; renderViewer(); } render(); });

/* ---------- start ---------- */
async function init() {
  syncDemoBar();
  const use = n => (window.claude?.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null));
  const [db, sample, assets, user, downloads] = await Promise.all(['db', 'sample', 'assets', 'user', 'downloads'].map(use));
  S.db = db; S.sample = sample; S.assets = assets; S.user = user; S.downloads = downloads; S.local = !db;
  if (sample) { const lim = await sample.limits().catch(() => null); S.maxImages = Math.min(3, lim?.images?.maxCount || 0); }
  if (user) { try { if (await user.can('data.write') === false) S.canWrite = false; } catch (_) {} }
  if (window.herbariumStorage) {
    const [allG, activeG] = await Promise.all([
      window.herbariumStorage.listGardens().catch(() => []),
      window.herbariumStorage.getActiveGarden().catch(() => null)
    ]);
    S.gardenCount = allG.length;
    S.hasGarden = !!activeG;
    S.garden = activeG ? {...BLANK_GARDEN(), ...activeG, client: {...BLANK_GARDEN().client, ...(activeG.client || {})}} : BLANK_GARDEN();
  }
  S.ready = true;
  if (!db || !S.hasGarden) { S.loaded = true; render(); return; }
  const slow = setTimeout(() => { if (!S.loaded) { S.slow = true; softRender(); } }, 10000);
  db.collection('plants').onSnapshot(snap => { S.plants = snap.docs.map(d => ({...d.data(), id: d.id})); const cached = !!snap.metadata?.fromCache; if (!cached || S.plants.length) S.loaded = true; if (!cached) { S.slow = false; clearTimeout(slow); } softRender(); },
    () => { S.loaded = true; clearTimeout(slow); toast('The catalogue stopped updating. Reopen the page to reconnect.'); softRender(); });
  db.collection('beds').onSnapshot(snap => { S.beds = snap.docs.map(d => ({...d.data(), id: d.id})); softRender(); }, () => {});
  db.collection('zones').onSnapshot(snap => {
    S.zones = snap.docs.map(d => ({...d.data(), id: d.id}));
    if (!zoneMigrated) { zoneMigrated = true; migrateZoneLabels(); }
    softRender();
  }, () => {});
  db.doc('meta/plan').onSnapshot(snap => { S.plan = snap.exists ? {...snap.data()} : null; softRender(); }, () => {});
  db.doc('meta/garden').onSnapshot(snap => { if (snap.exists) { const g = snap.data(); S.garden = {...S.garden, name: str(g.name), place: str(g.place), climate: str(g.climate)}; softRender(); } }, () => {});
  render();
}
render();
init();
})();
