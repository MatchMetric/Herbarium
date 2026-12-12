(() => {
'use strict';

/* Canned Demo mode replies matching every prompt's exact JSON shape in js/app.js. */

const clone = o => JSON.parse(JSON.stringify(o));

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject({code: 'cancelled'}); return; }
    const onAbort = () => { clearTimeout(t); reject({code: 'cancelled'}); };
    const t = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, ms);
    signal?.addEventListener('abort', onAbort, {once: true});
  });
}

let identifyCount = 0;
let healthCount = 0;

const SHEET_GREVILLEA = {
  isPlant: true,
  commonName: 'Robyn Gordon grevillea',
  botanicalName: "Grevillea 'Robyn Gordon'",
  parentage: 'Grevillea banksii × Grevillea bipinnatifida',
  family: 'Proteaceae',
  confidence: 92,
  confidenceNote: 'Deeply divided fern-like foliage and large crimson toothbrush flower heads identify this widely grown cultivar. A close-up of the coppery new shoots would confirm it further.',
  alternatives: [],
  kind: 'shrub',
  foliage: 'evergreen',
  summary: 'A vigorous Australian hybrid shrub carrying bold red flower heads for most of the year. Honeyeaters and spinebills visit it daily, even through the cooler months.',
  origin: {
    region: 'Garden hybrid bred in Queensland from Queensland and Western Australian parents',
    habitat: 'Parent species come from sunny, well-drained sandy and gravelly slopes',
    story: 'Raised by David Gordon in the 1960s and named for his daughter Robyn, it helped spark the modern boom in Australian native cultivars. Its long flowering season made it a staple of home gardens across the east coast.'
  },
  nativeStatus: 'Australian native',
  weed: {level: 'none', note: ''},
  care: {
    light: 'Full sun for best flowering; tolerates light afternoon shade',
    water: 'Deep soak once a week while establishing, then mostly rainfall with a drink in dry spells',
    soil: 'Acidic, sandy and sharply drained; dislikes heavy, waterlogged clay',
    feeding: 'Low-phosphorus native fertiliser lightly in early spring only',
    pruning: 'Tip-prune after flushes of bloom to keep it compact and stop it going leggy',
    frost: 'Handles light to moderate mountain frost once settled; shelter young plants over their first winter',
    difficulty: 'easy'
  },
  flowering: {
    months: [9, 10, 11, 12, 1, 2, 3, 4],
    colour: 'Crimson red',
    hex: '#b8242e',
    note: 'Large terminal toothbrush heads of nectar-rich red flowers through the warmer months and into autumn.'
  },
  size: {
    height: '1.5 m',
    spread: '1.5 to 2 m',
    habit: 'Dense, rounded to spreading shrub',
    growth: 'fast'
  },
  toxicity: 'Not known to be toxic to people, dogs or cats, though the sap and flower hairs can irritate sensitive skin.',
  tasks: [
    {months: [9], task: 'Feed lightly with low-phosphorus native fertiliser and refresh coarse bark mulch.'},
    {months: [11, 12], task: 'Tip-prune spent flowering stems by a third to keep the bush full.'},
    {months: [2], task: 'Give a deep soak during hot, dry weeks without wetting the foliage.'},
    {months: [6], task: 'Check young plants after heavy frosts and leave any browned tips until spring.'}
  ],
  health: {
    status: 'thriving',
    observations: [
      'Foliage is a rich mid-green with fresh shoots at the branch tips.',
      'Flower buds are forming cleanly with no sign of scale or dieback.'
    ],
    actions: []
  },
  fact: 'Because its two parents come from opposite sides of Australia, it rarely sets viable seed and is almost always grown from cuttings.'
};

const SHEET_CAMELLIA_SASANQUA = {
  isPlant: true,
  commonName: 'Sasanqua camellia',
  botanicalName: 'Camellia sasanqua',
  parentage: '',
  family: 'Theaceae',
  confidence: 58,
  confidenceNote: 'Small, glossy, finely toothed leaves suggest a sasanqua camellia, but foliage alone overlaps closely with other camellias. A photo of an open flower and the month it blooms would confirm it.',
  alternatives: [
    {
      commonName: 'Japonica camellia',
      botanicalName: 'Camellia japonica',
      tell: 'Larger, thicker leaves with duller undersides, flowering in winter and spring rather than autumn.'
    },
    {
      commonName: 'Williamsii camellia',
      botanicalName: 'Camellia × williamsii',
      tell: 'Mid-sized matt-green leaves and abundant late-winter blooms that drop cleanly from the bush when spent.'
    }
  ],
  kind: 'shrub',
  foliage: 'evergreen',
  summary: 'A graceful autumn-flowering evergreen shrub with glossy dark leaves and lightly scented blooms. It handles more sun than winter camellias and suits cool mountain acid soils.',
  origin: {
    region: 'Southern Japan, especially Kyushu and Shikoku',
    habitat: 'Moist, acidic woodland slopes and forest margins with cool summers',
    story: 'Cultivated in Japan for centuries for both garden hedging and tea-seed oil pressed from its seeds. The species name comes from its Japanese name, sazanka.'
  },
  nativeStatus: 'exotic',
  weed: {level: 'none', note: ''},
  care: {
    light: 'Morning sun to dappled shade; copes with full sun in cool mountain air',
    water: 'Keep evenly moist in summer while flower buds are setting',
    soil: 'Acidic, humus-rich and free-draining, mulched well with leaf litter',
    feeding: 'Camellia and azalea food in early spring and again lightly in early autumn',
    pruning: 'Shape lightly straight after autumn flowering finishes',
    frost: 'Very hardy to mountain frost; late cold snaps can brown open petals',
    difficulty: 'easy'
  },
  flowering: {
    months: [4, 5, 6],
    colour: 'Soft rose pink',
    hex: '#d97a9b',
    note: 'Open, lightly fragrant flowers with golden stamens in autumn, shedding their petals like confetti.'
  },
  size: {
    height: '2.5 to 4 m',
    spread: '2 to 3 m',
    habit: 'Upright, arching evergreen shrub',
    growth: 'moderate'
  },
  toxicity: 'Not known to be toxic to people, dogs or cats.',
  tasks: [
    {months: [3], task: 'Water well during dry spells so developing autumn flower buds do not drop.'},
    {months: [6, 7], task: 'Trim lightly after flowering and clear fallen petals from the mulch.'},
    {months: [9], task: 'Feed with camellia and azalea fertiliser and top up acidic leaf mulch.'}
  ],
  health: {
    status: 'fair',
    observations: [
      'Most foliage is glossy and firm, though a few older leaves show faint yellowing along the margins.',
      'No obvious scale insects are visible on the upper leaf surfaces.'
    ],
    actions: [
      'Check the undersides of older leaves for scale or mites.',
      'Top up acidic mulch around the drip line without piling it against the trunk.'
    ]
  },
  fact: 'Unlike winter camellias, whose spent blooms stay intact when they fall, sasanqua flowers shatter petal by petal onto the ground.'
};

const SHEET_CAMELLIA_JAPONICA = {
  isPlant: true,
  commonName: 'Japonica camellia',
  botanicalName: 'Camellia japonica',
  parentage: '',
  family: 'Theaceae',
  confidence: 100,
  confidenceNote: '',
  alternatives: [],
  kind: 'shrub',
  foliage: 'evergreen',
  summary: 'A classic winter- and spring-flowering evergreen shrub prized for its formal blooms and deep, leathery foliage. Cool mountain winters and acidic sandstone soils suit it down to the ground.',
  origin: {
    region: 'Japan, Korea and eastern China',
    habitat: 'Sheltered, cool-temperate forest understorey with rich, acidic soil',
    story: 'Named for the Moravian botanist Georg Kamel, Camellia japonica reached Australian gardens in the early nineteenth century and became a hallmark of Blue Mountains estates.'
  },
  nativeStatus: 'exotic',
  weed: {level: 'none', note: ''},
  care: {
    light: 'Morning sun or dappled shade, sheltered from hot afternoon sun and drying winds',
    water: 'Keep soil evenly moist through summer and autumn while buds form',
    soil: 'Acidic, well-drained soil rich in organic matter',
    feeding: 'Azalea and camellia fertiliser in spring once flowering ends',
    pruning: 'Prune lightly in spring after flowering to shape and open the centre',
    frost: 'Foliage is frost hardy, though heavy frost can mark pale open blooms',
    difficulty: 'easy'
  },
  flowering: {
    months: [7, 8, 9, 10],
    colour: 'Deep rose pink',
    hex: '#c43c64',
    note: 'Formal, layered blooms opening from midwinter through spring.'
  },
  size: {
    height: '3 to 5 m',
    spread: '2.5 to 3.5 m',
    habit: 'Dense, upright evergreen shrub or small tree',
    growth: 'slow'
  },
  toxicity: 'Not known to be toxic to people, dogs or cats.',
  tasks: [
    {months: [2, 3], task: 'Water deeply in dry weeks while next winter’s flower buds are setting.'},
    {months: [10], task: 'Feed with camellia food and prune lightly once the last flowers finish.'},
    {months: [11], task: 'Refresh leaf-litter mulch to keep shallow roots cool over summer.'}
  ],
  health: {status: 'cannot tell', observations: [], actions: []},
  fact: 'Individual Camellia japonica bushes can live for well over a century, and several nineteenth-century plantings still flower across the Blue Mountains.'
};

const SHEET_CAMELLIA_WILLIAMSII = {
  isPlant: true,
  commonName: 'Williamsii camellia',
  botanicalName: 'Camellia × williamsii',
  parentage: 'Camellia japonica × Camellia saluenensis',
  family: 'Theaceae',
  confidence: 100,
  confidenceNote: '',
  alternatives: [],
  kind: 'shrub',
  foliage: 'evergreen',
  summary: 'A free-flowering hybrid camellia bred for cool climates, carrying generous flushes of blooms from late winter into spring. Spent flowers drop cleanly rather than browning on the bush.',
  origin: {
    region: 'Garden hybrid group first raised in Cornwall, England, from East Asian species',
    habitat: 'Derived from cool, moist woodland camellias of China and Japan',
    story: 'Created by J. C. Williams at Caerhays Castle in the 1920s to combine the hardiness of Camellia japonica with the profuse flowering of Camellia saluenensis.'
  },
  nativeStatus: 'exotic',
  weed: {level: 'none', note: ''},
  care: {
    light: 'Morning sun or bright dappled shade',
    water: 'Regular deep watering in dry summer spells',
    soil: 'Acidic, leafy and well-drained',
    feeding: 'Camellia and azalea food in spring after flowering',
    pruning: 'Light tip-pruning in late spring to maintain shape',
    frost: 'Very hardy in mountain winters and recovers quickly after cold snaps',
    difficulty: 'easy'
  },
  flowering: {
    months: [7, 8, 9, 10],
    colour: 'Clear pink',
    hex: '#d86c93',
    note: 'Abundant semi-double to single pink flowers that drop cleanly when finished.'
  },
  size: {
    height: '2.5 to 3.5 m',
    spread: '2 to 2.5 m',
    habit: 'Graceful, bushy evergreen shrub',
    growth: 'moderate'
  },
  toxicity: 'Not known to be toxic to people, dogs or cats.',
  tasks: [
    {months: [2], task: 'Water during dry spells to support bud development.'},
    {months: [10], task: 'Feed with camellia fertiliser and shape lightly after flowering.'},
    {months: [11], task: 'Mulch with composted bark or leaf litter.'}
  ],
  health: {status: 'cannot tell', observations: [], actions: []},
  fact: 'Gardeners prize Williamsii hybrids as self-cleaning camellias because faded blooms fall off on their own instead of lingering brown on the stems.'
};

function sheetForName(name) {
  const low = name.toLowerCase();
  if (low.includes('japonica')) return clone(SHEET_CAMELLIA_JAPONICA);
  if (low.includes('williamsii')) return clone(SHEET_CAMELLIA_WILLIAMSII);
  if (low.includes('sasanqua')) {
    const s = clone(SHEET_CAMELLIA_SASANQUA);
    s.confidence = 100; s.confidenceNote = ''; s.alternatives = [];
    s.health = {status: 'cannot tell', observations: [], actions: []};
    return s;
  }
  if (low.includes('robyn gordon') || low.includes('grevillea')) {
    const s = clone(SHEET_GREVILLEA);
    s.confidence = 100; s.confidenceNote = ''; s.alternatives = [];
    s.health = {status: 'cannot tell', observations: [], actions: []};
    return s;
  }
  const clean = name.trim();
  const looksBinomial = /^[A-Z][a-z]+(\s+[a-z×'’-]+)+/.test(clean);
  return {
    isPlant: true,
    commonName: clean,
    botanicalName: looksBinomial ? clean : clean + ' cv.',
    parentage: '',
    family: 'Myrtaceae',
    confidence: 100,
    confidenceNote: '',
    alternatives: [],
    kind: 'shrub',
    foliage: 'evergreen',
    summary: `${clean} is a hardy garden specimen well suited to cool mountain conditions and acidic sandstone soils. It adds steady structure through the year with a reliable seasonal display.`,
    origin: {
      region: 'Temperate regions suited to cool-climate gardens',
      habitat: 'Well-drained, lightly acidic soils with seasonal rainfall',
      story: `Widely grown in cool-climate Australian gardens for its resilience and tidy habit. Demo mode generated this placeholder sheet for ${clean}.`
    },
    nativeStatus: 'Australian native',
    weed: {level: 'none', note: ''},
    care: {
      light: 'Full sun to light dappled shade',
      water: 'Water deeply while establishing, then during dry spells',
      soil: 'Acidic, well-drained garden soil enriched with leaf mulch',
      feeding: 'Light feed in early spring with a slow-release fertiliser suited to the plant',
      pruning: 'Trim lightly straight after flowering to keep growth dense',
      frost: 'Handles typical mountain frosts once established; shelter young growth',
      difficulty: 'easy'
    },
    flowering: {
      months: [9, 10, 11],
      colour: 'Creamy pink',
      hex: '#c96f7b',
      note: 'Spring flush of garden flowers lasting several weeks.'
    },
    size: {
      height: '1.5 to 2.5 m',
      spread: '1.5 to 2 m',
      habit: 'Bushy, well-branched shrub',
      growth: 'moderate'
    },
    toxicity: 'Not known to be toxic to people, dogs or cats.',
    tasks: [
      {months: [8, 9], task: 'Feed lightly in early spring and top up mulch.'},
      {months: [12], task: 'Prune lightly once flowering finishes.'},
      {months: [1, 2], task: 'Water deeply during dry summer weeks.'}
    ],
    health: {status: 'cannot tell', observations: [], actions: []},
    fact: 'Demo mode builds this entry from the exact catalogue sheet shape used for real Claude identifications.'
  };
}

const HEALTH_SAME = {
  status: 'fair',
  observations: [
    'Older inner leaves show mild yellowing and a few scattered dark spots.',
    'Outer stems carry firm, upright new shoots with no visible pests.'
  ],
  actions: [
    'Rake away fallen leaves from beneath the plant to reduce fungal spores.',
    'Check moisture 10 cm down before watering, and avoid wetting foliage late in the afternoon.'
  ],
  samePlant: true
};

const HEALTH_DIFFERENT = {
  status: 'needs attention',
  observations: [
    'The broad, pale-veined leaves in this shot differ noticeably in shape and texture from the recorded specimen.',
    'Several leaf tips are dry and crisp, pointing to wind scorch or dry soil.'
  ],
  actions: [
    'Confirm that this photo was taken of the same plant on this sheet.',
    'Give the root zone a deep soak and top up coarse mulch to 5 cm.'
  ],
  samePlant: false
};

const PLAN_REPLY = {
  isPlan: true,
  north: 'up',
  summary: 'A mountain block with the house set centrally, a sunny northern back garden and a cooler southern front setback.',
  zones: [
    {
      name: 'North patio',
      where: 'Directly behind the house on the northern side.',
      aspect: 'north',
      sun: 'Bright sun for most of the day in summer and good low winter sun.',
      x: 52,
      y: 24
    },
    {
      name: 'North-east border',
      where: 'Along the eastern boundary fence toward the back corner.',
      aspect: 'north-east',
      sun: 'Strong morning sun with dappled afternoon shade from neighbouring trees.',
      x: 82,
      y: 34
    },
    {
      name: 'West side passage',
      where: 'Narrow strip running down the western side of the house.',
      aspect: 'west',
      sun: 'Shaded all morning, catching sharp afternoon sun in summer.',
      x: 18,
      y: 54
    },
    {
      name: 'Front garden',
      where: 'Between the front verandah and the street boundary.',
      aspect: 'south',
      sun: 'Cool and partly shaded in winter, with filtered morning light in summer.',
      x: 50,
      y: 82
    }
  ]
};

const ZONE_REPLY = {
  isGarden: true,
  light: 'Bright morning sun with light dappled shade from mid-afternoon; winter sun stays lower over the fence.',
  soil: 'Dark, crumbly sandy loam under leaf litter, typical of acidic sandstone soils. Check drainage after heavy rain to be sure clay does not sit shallow underneath.',
  moisture: 'Moderately moist near the centre of the bed, likely drier close to the eaves and mature tree roots.',
  shelter: 'Fairly sheltered from cold westerly winds by the fence and neighbouring shrubs, though frost can still settle on calm mornings.',
  seen: ['sandstone edging', 'bark mulch', 'timber paling fence', 'established shrubs'],
  suits: 'Cool-climate natives such as grevilleas and correas alongside acid-loving woodland shrubs like camellias and hellebores.',
  watch: 'Watch for dry pockets near the fence line and check for root competition from nearby trees before planting.'
};

const BED_REPLY = {
  isGarden: true,
  title: 'Sheltered sandstone border',
  sameSpot: true,
  reading: {
    area: 'The curved mulched bed in the foreground between the stone edging and the timber fence.',
    light: 'Filtered morning sun with bright afternoon shade, suggesting an east to north-east aspect.',
    conditions: 'Acidic, well-mulched soil with reasonable shelter from the fence and moderate competition from nearby shrubs.',
    seen: ['sandstone edging', 'leaf-litter mulch', 'timber fence'],
    style: 'Relaxed cool-climate woodland planting with room for lower colour and winter interest.'
  },
  suggestions: [
    {
      commonName: 'Common correa',
      botanicalName: 'Correa reflexa',
      kind: 'shrub',
      why: 'Thrives in acidic mountain soils, shrugs off frost and brings nectar-rich winter bells when little else is out.',
      where: 'Mid-ground to the left of the bed, tucked slightly forward of the fence.',
      months: [4, 5, 6, 7, 8],
      colour: 'Red and lime green',
      hex: '#c44536',
      size: '1 m by 1.2 m',
      nativeStatus: 'local native'
    },
    {
      commonName: 'Native violet',
      botanicalName: 'Viola hederacea',
      kind: 'groundcover',
      why: 'Loves cool, dappled moisture and knits quickly into a soft green carpet that suppresses weeds.',
      where: 'Along the front sandstone edge where it can spill lightly over the stone.',
      months: [9, 10, 11, 12, 1, 2, 3],
      colour: 'Purple and white',
      hex: '#7e5ba6',
      size: '0.1 m by 1 m',
      nativeStatus: 'local native'
    },
    {
      commonName: 'Winter rose',
      botanicalName: 'Helleborus × hybridus',
      kind: 'perennial',
      why: 'Relishes cold mountain nights and partial shade, holding nodding blooms cleanly through winter frosts.',
      where: 'In a drift of three plants through the shadier centre of the bed.',
      months: [6, 7, 8, 9],
      colour: 'Plum rose',
      hex: '#943a5a',
      size: '0.45 m by 0.5 m',
      nativeStatus: 'exotic'
    },
    {
      commonName: 'Blue flax-lily',
      botanicalName: 'Dianella caerulea',
      kind: 'grass',
      why: 'Provides crisp, strappy evergreen foliage all year plus starry blue spring flowers and berries.',
      where: 'Grouped toward the drier right-hand end of the bed for contrast against broader leaves.',
      months: [9, 10, 11],
      colour: 'Deep blue',
      hex: '#3b5fa6',
      size: '0.6 m by 0.7 m',
      nativeStatus: 'Australian native'
    },
    {
      commonName: 'Mophead hydrangea',
      botanicalName: 'Hydrangea macrophylla',
      kind: 'shrub',
      why: 'Turns rich blue in acidic mountain soil and carries the summer display once spring shrubs finish.',
      where: 'Back right corner where the fence shelters it from hot afternoon wind.',
      months: [12, 1, 2],
      colour: 'Clear blue',
      hex: '#4f7ec9',
      size: '1.5 m by 1.5 m',
      nativeStatus: 'exotic'
    }
  ],
  avoid: [
    {name: 'Agapanthus praecox', why: 'Seeds readily into Blue Mountains bushland and is a recognised environmental weed locally.'},
    {name: 'English ivy (Hedera helix)', why: 'Smothers neighbouring shrubs and escapes easily into cool mountain gullies.'}
  ]
};

async function demoJson(prompt, opts = {}) {
  demoApi.lastPrompt = prompt;
  demoApi.prompts.push({kind: 'json', prompt, images: opts.images ? [].concat(opts.images).length : 0});
  await wait(350, opts.signal);
  if (prompt.includes('site plan, survey drawing or hand sketch')) return clone(PLAN_REPLY);
  if (prompt.includes('assessing one zone of a home garden')) return clone(ZONE_REPLY);
  if (prompt.includes('garden designer and horticulturist')) return clone(BED_REPLY);
  if (prompt.includes('plant health adviser')) {
    healthCount += 1;
    return clone(healthCount % 2 === 1 ? HEALTH_SAME : HEALTH_DIFFERENT);
  }
  if (prompt.includes('The gardener has determined that a plant in their garden')) {
    const m = /is:\s*"([^"]+)"/.exec(prompt);
    return sheetForName(m ? m[1] : 'Garden plant');
  }
  identifyCount += 1;
  return clone(identifyCount % 2 === 1 ? SHEET_GREVILLEA : SHEET_CAMELLIA_SASANQUA);
}

async function demoAsk(prompt, opts = {}) {
  demoApi.lastPrompt = prompt;
  demoApi.prompts.push({kind: 'ask', prompt, images: 0});
  const m = /asking about their ([^(\n]+)/.exec(prompt);
  const name = m ? m[1].trim() : 'this plant';
  const chunks = [
    `For ${name} in a cool mountain garden, `,
    'start by checking the soil moisture about 10 cm down before changing your watering. ',
    'Yellowing older leaves are often just natural turnover or a dry spell under shallow mulch, ',
    'whereas yellowing on fresh tips usually points to poor drainage or hungry roots. ',
    'Top up acidic leaf mulch to 5 cm, keep it clear of the stem, ',
    'and check the leaf undersides for sap-sucking pests before reaching for any spray.'
  ];
  let text = '';
  for (const ch of chunks) {
    await wait(55, opts.signal);
    text += ch;
    opts.onText?.({text});
  }
  return {text, truncated: false};
}

const demoApi = {json: demoJson, ask: demoAsk, lastPrompt: '', prompts: []};
window.herbariumDemo = demoApi;
})();
