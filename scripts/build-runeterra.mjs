/**
 * Builds src/data/runeterra.json for the DISCOVER (Runeterra archive) page.
 *
 * Sources — all official Riot Games material:
 *   - League of Legends Universe (ko_KR): region overview text, region art & video,
 *     official image-gallery records, story videos, region champion lists
 *   - map.leagueoflegends.com: the flat world map texture and each region's pin position
 *   - Data Dragon champion lore (already in src/data/champions/<id>.json)
 *
 * Accuracy guard: factions, conflicts and timeline entries below are made only of QUOTES.
 * Every quote is searched for in its official source text; if it is not found word for word,
 * the build stops. Headings are short neutral labels; nothing is written as lore that is not
 * in the quoted text. Event order inside an era follows the sources only where they state it.
 *
 * Run after build-champions.mjs:  npm run data:runeterra
 */
import { readFile, writeFile } from 'node:fs/promises';

const UNIVERSE_API = 'https://universe-meeps.leagueoflegends.com/v1/ko_kr';
const UNIVERSE_SITE = 'https://universe.leagueoflegends.com/ko_KR';
const MAP_SITE = 'https://map.leagueoflegends.com';
const MAP_IMAGE = `${MAP_SITE}/assets/images/tiles/terrain_z1.jpg`;
const MAP_SIZE = 2048; // the map plane is 2048×2048 units centred on (0,0), y pointing up

/**
 * The twelve regions, in display order.
 * slug = Universe faction slug · pin = official map pin slug · nameEn / color = presentation only.
 * Piltover and Zaun share one official pin ("piltover-zaun"); they are drawn side by side.
 */
const REGIONS = [
  { slug: 'demacia', pin: 'demacia', nameEn: 'Demacia', color: '#D9C894' },
  { slug: 'noxus', pin: 'noxus', nameEn: 'Noxus', color: '#D2443A' },
  { slug: 'ionia', pin: 'ionia', nameEn: 'Ionia', color: '#E88FB5' },
  { slug: 'piltover', pin: 'piltover-zaun', pinOffset: -16, nameEn: 'Piltover', color: '#D99A4E' },
  { slug: 'zaun', pin: 'piltover-zaun', pinOffset: 16, nameEn: 'Zaun', color: '#52C98C' },
  { slug: 'freljord', pin: 'freljord', nameEn: 'Freljord', color: '#86CDF2' },
  { slug: 'shurima', pin: 'shurima', nameEn: 'Shurima', color: '#F1C35A' },
  { slug: 'mount-targon', pin: 'targon', id: 'targon', nameEn: 'Targon', color: '#9AA8F5' },
  { slug: 'bilgewater', pin: 'bilgewater', nameEn: 'Bilgewater', color: '#4C8FE0' },
  { slug: 'shadow-isles', pin: 'shadow-isles', nameEn: 'Shadow Isles', color: '#35D6B8' },
  { slug: 'ixtal', pin: 'ixtal', nameEn: 'Ixtal', color: '#B9D45A' },
  { slug: 'void', pin: 'the-void', nameEn: 'The Void', color: '#A86CF2' },
];

/** Universe champion slugs that differ from our Data Dragon ids (lower-cased). */
const SLUG_ALIASES = { renataglasc: 'renata' };

// ---------------------------------------------------------------------------
// Curated content — quotes only. `from` = region id (overview or gallery text) or `champion:<Id>`.
// ---------------------------------------------------------------------------

/** "정치적 구조 및 주요 세력": groups each region's official text names. */
const FACTIONS = {
  demacia: [
    { name: '데마시아 왕가', from: 'demacia', quote: '바로 이곳에서 데마시아 왕가는 오랫동안 외딴 마을과 농지, 숲, 광물 자원이 풍부한 산지를 방어해 왔다.' },
    { name: '귀족들', from: 'demacia', quote: '유일한 후계자로서 왕좌에 오른 왕자 자르반 4세를 귀족들은 여전히 인정하지 않고 있다.' },
  ],
  noxus: [
    { name: '오래된 귀족 가문', from: 'noxus', quote: '이같이 능력을 중시하는 풍조에도 불구하고 오래된 귀족 가문들은 아직 상당한 힘을 행사하고 있습니다.' },
  ],
  ionia: [
    { name: '쇼진 수도원 · 킨코우 결사단', from: 'ionia', quote: '쇼진 수도원, 킨코우 결사단 등은 과거의 고립된 평화로 돌아가 목가적 전통을 유지하고자 합니다.' },
    { name: '나보리 형제단 · 그림자단', from: 'ionia', quote: '나보리 형제단이나 그림자단과 같은 급진적 집단은 아이오니아의 마법을 무기화해 녹서스에 복수할 단일 국가를 세워야 한다고 주장합니다.' },
  ],
  freljord: [
    { name: '아바로사', from: 'freljord', quote: '거칠고 독립적인 부족과 집단들은 좀 더 평화로운 미래를 위해 아바로사의 젊은 여왕 애쉬에게 충성을 바치기 시작했습니다.' },
    { name: '겨울 발톱', from: 'freljord', quote: '겨울 발톱 부족 약탈자들은 남쪽으로 데마시아, 동쪽으로 녹서스의 국경을 침범하며 해가 갈수록 세력을 넓혀 가고 있습니다.' },
    { name: '서리방패', from: 'freljord', quote: '서리방패의 부단한 노력에도 불구하고 고대 신들과 수수께끼의 설인, 잠들지 못하는 정령 주술사의 신화와 전설은 사라지지 않았습니다.' },
  ],
  shurima: [
    { name: '사막의 유목 민족', from: 'shurima', quote: '현재 슈리마 사막의 유목 민족들은 척박한 환경 속에서 겨우 목숨을 부지하고 있죠.' },
  ],
  targon: [
    { name: '라코어 부족', from: 'targon', quote: '수천 년 동안 유목민인 라코어 부족은 산을 직접 깎아 시장, 계절용 주거지, 의식의 방을 만들었습니다.' },
  ],
  bilgewater: [
    { name: '선장들', from: 'bilgewater', quote: "빌지워터의 마지막 '해적왕'이 사라지면서 도시는 과도기에 접어들었습니다. 유력한 선장들 대부분도 도시의 미래를 위해 노력하기로 합의했죠." },
  ],
  ixtal: [
    { name: '윤 탈', from: 'ixtal', quote: '이샤오칸의 지배 가문 윤 탈이 자리한 대도시는 고대 슈리마인들이 최초의 태양 원판을 세우기 전부터 존재했습니다.' },
  ],
};

/** "FACTIONS & CONFLICTS". kind drives the line style on the map (war, divide, internal, curse). */
const CONFLICTS = [
  {
    id: 'demacia-noxus',
    title: '데마시아와 녹서스',
    titleEn: 'Demacia × Noxus',
    kind: 'war',
    regions: ['demacia', 'noxus'],
    champions: ['Sion', 'XinZhao'],
    quotes: [
      { from: 'champion:Sion', quote: '과거 사이온은 데마시아 왕을 맨손으로 목 졸라 살해한 전공으로 녹서스에서 존경을 받았다.' },
      { from: 'champion:XinZhao', quote: '신 짜오는 한 때 녹서스의 검투사로 싸우는 형벌에 처해져 셀 수 없이 많은 시합에서 살아남았지만 데마시아 군이 신 짜오를 해방시켜 준 후, 용감한 해방군인 데마시아 군에 목숨을 다해 충성하기로 맹세했다.' },
    ],
  },
  {
    id: 'noxus-ionia',
    title: '녹서스의 아이오니아 침공',
    titleEn: 'The Invasion of Ionia',
    kind: 'war',
    regions: ['noxus', 'ionia'],
    champions: [],
    quotes: [
      { from: 'ionia', quote: '그러나 12년 전 녹서스가 최초의 땅을 침략했을 때 모든 것이 바뀌었습니다.' },
      { from: 'ionia', quote: '제국의 군대가 끊임없이 아이오니아를 공격했고, 아이오니아는 몇 년 뒤 큰 희생을 치르고 나서야 이들을 몰아낼 수 있었습니다.' },
      { from: 'ionia', quote: '현재 아이오니아는 불안정한 평화 속에 자리 잡고 있습니다. 전쟁은 각 지역 사이에 분열을 가져왔습니다.' },
    ],
  },
  {
    id: 'piltover-zaun',
    title: '필트오버와 자운',
    titleEn: 'Piltover & Zaun',
    kind: 'divide',
    regions: ['piltover', 'zaun'],
    champions: [],
    quotes: [
      { from: 'zaun', quote: '자운과 필트오버는 원래 한 도시였고, 갈라선 지금도 공생 관계를 유지하고 있다.' },
      { from: 'zaun', quote: '필트오버로 들어오는 상품들의 상당 부분이 자운의 암시장으로 흘러들며, 필트오버의 규제가 너무 갑갑하다고 생각하는 마법공학 연구자들은 모든 것이 허용되는 자운으로 와 위험한 연구를 진행하기도 한다.' },
    ],
  },
  {
    id: 'freljord-tribes',
    title: '프렐요드의 세 부족',
    titleEn: 'The Three Tribes',
    kind: 'internal',
    regions: ['freljord'],
    champions: ['Ashe', 'Sejuani', 'Lissandra'],
    quotes: [
      { from: 'freljord', quote: '수천 년 전, 세 자매 아바로사, 세릴다, 리산드라 사이의 동맹이 룬테라 전체를 소리 없이 위협한 전쟁으로 인해 깨졌습니다.' },
      { from: 'champion:Ashe', quote: '아바로사 부족의 냉기의 화신이자 전쟁의 어머니인 애쉬는 북방에서 가장 규모가 큰 군단을 이끌고 있다.' },
      { from: 'champion:Sejuani', quote: '세주아니는 프렐요드에서 가장 공포스러운 부족 중 하나로 꼽히는 겨울 발톱 부족의 잔혹하고 무자비한 냉기의 화신이자 전쟁의 어머니이다.' },
      { from: 'freljord', quote: '서리방패의 부단한 노력에도 불구하고 고대 신들과 수수께끼의 설인, 잠들지 못하는 정령 주술사의 신화와 전설은 사라지지 않았습니다.' },
    ],
  },
  {
    id: 'black-mist',
    title: '그림자 군도와 검은 안개',
    titleEn: 'The Black Mist',
    kind: 'curse',
    regions: ['shadow-isles'],
    champions: [],
    quotes: [
      { from: 'shadow-isles', quote: '현재는 사악한 검은 안개가 군도를 영원히 뒤덮고 있으며, 토양은 암흑 마법에 의해 더럽혀지고 말았습니다.' },
      { from: 'shadow-isles', quote: '검은 안개 안에서 목숨을 잃는 자는 영원히 이 악몽 같은 땅을 떠도는 저주에 걸리게 됩니다.' },
      { from: 'shadow-isles', quote: '그림자 군도의 힘은 해가 갈수록 더 강해지고 있으며, 그 힘을 빌려 강력한 망령들이 룬테라를 점점 잠식하고 있습니다.' },
    ],
  },
  {
    id: 'shurima-void',
    title: '슈리마, 이케시아, 그리고 공허',
    titleEn: 'Icathia & the Void',
    kind: 'war',
    regions: ['shurima', 'void'],
    champions: [],
    quotes: [
      { from: 'shurima', quote: '종종 이케시아 같은 국가가 반란을 일으켰지만, 무자비하게 짓밟혔습니다.' },
      { from: 'void', quote: '고대 도시 이케시아의 장벽 앞에서 공허와의 위대하고도 끔찍한 전투가 펼쳐졌습니다.' },
    ],
  },
];

/**
 * "LORE TIMELINE". Eras use only the time words the sources give.
 * `ordered: false` marks an era whose events have no stated order between them.
 */
const TIMELINE = [
  {
    era: '태초',
    eraEn: 'The Beginning',
    ordered: true,
    events: [
      { id: 'void-born', title: '공허의 탄생', regions: ['void'], quotes: [{ from: 'void', quote: '이 우주가 탄생하던 날, 공허도 함께 생겨났다.' }] },
    ],
  },
  {
    era: '수천 년 전',
    eraEn: 'Thousands of Years Ago',
    ordered: false,
    note: '이 시대 사건들 사이의 정확한 순서는 공식 자료에 명시되어 있지 않아요.',
    events: [
      { id: 'ixtal-elder', title: '슈리마보다 오래된 이쉬탈 문명', regions: ['ixtal'], quotes: [{ from: 'ixtal', quote: '사실 이쉬탈 문화는 슈리마보다 훨씬 오래된 것으로' }] },
      { id: 'shurima-empire', title: '슈리마 제국의 번영', regions: ['shurima'], quotes: [{ from: 'shurima', quote: '슈리마 제국은 대륙 전체를 다스릴 정도로 번성했던 문명이었습니다.' }, { from: 'shurima', quote: '과거 막강한 신성전사와 초월체 군단을 통해 남부의 여러 민족을 통일했고, 항구적인 평화를 유지했죠.' }] },
      { id: 'icathia', title: '이케시아와 공허의 전투', regions: ['shurima', 'void'], quotes: [{ from: 'void', quote: '고대 도시 이케시아의 장벽 앞에서 공허와의 위대하고도 끔찍한 전투가 펼쳐졌습니다.' }] },
      { id: 'shurima-fall', title: '마지막 황제의 초월 실패', regions: ['shurima'], quotes: [{ from: 'shurima', quote: '슈리마의 마지막 황제가 초월에 실패하면서 수도는 폐허가 되었고 제국의 영광스러운 역사는 신화로 전락했습니다.' }] },
      { id: 'three-sisters', title: '세 자매의 동맹이 깨지다', regions: ['freljord'], champions: ['Lissandra'], quotes: [{ from: 'freljord', quote: '수천 년 전, 세 자매 아바로사, 세릴다, 리산드라 사이의 동맹이 룬테라 전체를 소리 없이 위협한 전쟁으로 인해 깨졌습니다.' }] },
    ],
  },
  {
    era: '약 천 년 전',
    eraEn: 'About a Thousand Years Ago',
    ordered: true,
    note: '대몰락 → 룬 전쟁 → 데마시아 건국 순서는 공식 자료에 근거해요.',
    events: [
      { id: 'ruination', title: '축복의 빛 군도의 대몰락', regions: ['shadow-isles'], quotes: [{ from: 'shadow-isles', quote: '약 천 년 전, 마법으로 인해 전례 없는 대재앙이 발생하면서 물질 세계와 영혼 세계 사이의 장벽이 파괴되었고' }] },
      { id: 'rune-wars', title: '룬 전쟁', regions: ['ixtal', 'demacia'], quotes: [{ from: 'ixtal', quote: '축복의 빛 군도의 대몰락과 뒤이은 룬 전쟁을 멀리서 지켜본' }] },
      { id: 'demacia-founded', title: '데마시아 건국', regions: ['demacia'], quotes: [{ from: 'demacia', quote: '악몽 같은 룬 전쟁 이후 마법을 피하기 위한 피신처로 세워진 수도' }] },
    ],
  },
  {
    era: '시기 미상',
    eraEn: 'Undated',
    ordered: false,
    note: '공식 자료에 시기가 명시되지 않은 사건이에요.',
    events: [
      { id: 'noxus-rise', title: '녹서스의 건국과 확장', regions: ['noxus'], quotes: [{ from: 'noxus', quote: '녹시이는 한때 사나운 야만 부족이었으나 현재 영토의 수도가 된 고대 도시를 파괴한 뒤 그곳에 자리 잡았습니다.' }, { from: 'noxus', quote: '해를 거듭할수록 국경을 넓혀 갔습니다.' }] },
      { id: 'demacian-king', title: '데마시아 왕의 죽음', regions: ['demacia', 'noxus'], champions: ['Sion'], quotes: [{ from: 'champion:Sion', quote: '과거 사이온은 데마시아 왕을 맨손으로 목 졸라 살해한 전공으로 녹서스에서 존경을 받았다.' }] },
    ],
  },
  {
    era: '12년 전',
    eraEn: 'Twelve Years Ago',
    ordered: true,
    events: [
      { id: 'ionia-invasion', title: '녹서스의 아이오니아 침공', regions: ['noxus', 'ionia'], quotes: [{ from: 'ionia', quote: '그러나 12년 전 녹서스가 최초의 땅을 침략했을 때 모든 것이 바뀌었습니다.' }] },
    ],
  },
  {
    era: '현재',
    eraEn: 'The Present',
    ordered: false,
    events: [
      { id: 'jarvan', title: '자르반 4세의 즉위', regions: ['demacia'], champions: ['JarvanIV'], quotes: [{ from: 'demacia', quote: '하지만 자르반 3세의 갑작스러운 죽음으로 유일한 후계자로서 왕좌에 오른 왕자 자르반 4세를 귀족들은 여전히 인정하지 않고 있다.' }] },
      { id: 'ionia-peace', title: '아이오니아의 불안한 평화', regions: ['ionia'], quotes: [{ from: 'ionia', quote: '현재 아이오니아는 불안정한 평화 속에 자리 잡고 있습니다.' }] },
      { id: 'ashe-tribes', title: '애쉬에게 모여드는 부족들', regions: ['freljord'], champions: ['Ashe'], quotes: [{ from: 'freljord', quote: '거칠고 독립적인 부족과 집단들은 좀 더 평화로운 미래를 위해 아바로사의 젊은 여왕 애쉬에게 충성을 바치기 시작했습니다.' }] },
      { id: 'azir-rumor', title: '아지르 부활의 소문', regions: ['shurima'], champions: ['Azir'], quotes: [{ from: 'shurima', quote: '바로 슈리마의 황제 아지르가 부활해 자신들을 새로운 번영의 시대로 이끌 것이라는 소문 말이죠.' }] },
      { id: 'pirate-king', title: "빌지워터 '해적왕'의 실종", regions: ['bilgewater'], quotes: [{ from: 'bilgewater', quote: "빌지워터의 마지막 '해적왕'이 사라지면서 도시는 과도기에 접어들었습니다." }] },
      { id: 'mist-spreads', title: '검은 안개의 확장', regions: ['shadow-isles'], quotes: [{ from: 'shadow-isles', quote: '그림자 군도의 힘은 해가 갈수록 더 강해지고 있으며' }] },
    ],
  },
];

// ---------------------------------------------------------------------------

const getJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

const clean = (html) =>
  html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
const paragraphs = (html) => html.split(/<\/p>/i).map(clean).filter(Boolean);
const hasKorean = (s) => /[가-힣]/.test(s ?? '');

const champions = JSON.parse(await readFile(new URL('../src/data/champions.json', import.meta.url), 'utf8')).champions;
const ourIds = new Map(champions.map((c) => [c.id.toLowerCase(), c.id]));
const loreOf = async (id) =>
  JSON.parse(await readFile(new URL(`../src/data/champions/${id.toLowerCase()}.json`, import.meta.url), 'utf8')).lore;

// Official map pins → pixel positions on the 2048×2048 map texture.
const pins = await getJson(`${MAP_SITE}/loc/pins-ko_kr.json`);
const pinBySlug = new Map(Object.values(pins).map((p) => [p.slug, p]));

const unmatched = [];
const regions = [];
const sourceText = new Map(); // region id → all official text (for quote checks)

for (const def of REGIONS) {
  const id = def.id ?? def.slug;
  const data = await getJson(`${UNIVERSE_API}/factions/${def.slug}/index.json`);
  const f = data.faction;

  const pin = pinBySlug.get(def.pin);
  if (!pin) throw new Error(`No official map pin "${def.pin}"`);

  const championIds = (data['associated-champions'] ?? [])
    .map((c) => {
      const cid = ourIds.get(SLUG_ALIASES[c.slug] ?? c.slug);
      if (!cid) unmatched.push(`${id}:${c.slug}`);
      return cid;
    })
    .filter(Boolean);

  const videos = (data.modules ?? [])
    .filter((m) => m.type === 'featured-video' && /youtube\.com|youtu\.be/.test(m.uri ?? '') && hasKorean(m.title))
    .map((m) => ({ title: m.title, description: m.description || null, url: m.uri, image: m['featured-image']?.uri ?? null }));

  const gallery = (data.modules ?? [])
    .filter((m) => m.type === 'image-gallery')
    .flatMap((m) => m.assets ?? [])
    .filter((a) => a.uri)
    .map((a) => ({
      title: hasKorean(a.title) ? a.title.trim() : null,
      description: hasKorean(a.description) ? clean(a.description) : null,
      image: a.uri,
    }));

  const overview = paragraphs(f.overview?.short ?? '');
  sourceText.set(id, [overview.join(' '), ...gallery.map((g) => `${g.title ?? ''} ${g.description ?? ''}`)].join(' '));

  regions.push({
    id,
    name: f.name.replace(/\s+/g, ' ').trim(),
    nameEn: def.nameEn,
    color: def.color,
    map: { x: pin.position.x + MAP_SIZE / 2 + (def.pinOffset ?? 0), y: MAP_SIZE / 2 - pin.position.y },
    overview,
    image: f.image?.uri ?? null,
    video: f.video?.uri ?? null,
    universeUrl: `${UNIVERSE_SITE}/region/${def.slug}/`,
    videos,
    gallery,
    factions: [],
    champions: championIds,
  });
}

if (unmatched.length) throw new Error(`Champions not in champions.json: ${unmatched.join(', ')} — add to SLUG_ALIASES.`);

/** Every quote must appear word for word in its official source. */
const verified = [];
async function checkQuote({ from, quote }) {
  let text;
  let source;
  if (from.startsWith('champion:')) {
    const cid = from.slice('champion:'.length);
    text = await loreOf(cid);
    source = { type: 'champion', id: cid };
  } else {
    text = sourceText.get(from);
    source = { type: 'region', id: from };
  }
  if (!text) throw new Error(`Unknown source "${from}"`);
  if (!text.includes(quote)) throw new Error(`Quote not found in ${from}: "${quote}"`);
  verified.push(quote);
  return { text: quote, source };
}

const regionIds = new Set(regions.map((r) => r.id));
const checkRefs = (where, regionRefs = [], championRefs = []) => {
  for (const r of regionRefs) if (!regionIds.has(r)) throw new Error(`${where}: unknown region ${r}`);
  for (const c of championRefs) if (!ourIds.has(c.toLowerCase())) throw new Error(`${where}: unknown champion ${c}`);
};

for (const r of regions) {
  r.factions = await Promise.all(
    (FACTIONS[r.id] ?? []).map(async (fa) => ({ name: fa.name, quote: await checkQuote(fa) })),
  );
}

const conflicts = [];
for (const c of CONFLICTS) {
  checkRefs(c.id, c.regions, c.champions);
  conflicts.push({ ...c, quotes: await Promise.all(c.quotes.map(checkQuote)) });
}

const timeline = [];
for (const era of TIMELINE) {
  const events = [];
  for (const e of era.events) {
    checkRefs(e.id, e.regions, e.champions);
    events.push({ ...e, champions: e.champions ?? [], quotes: await Promise.all(e.quotes.map(checkQuote)) });
  }
  timeline.push({ ...era, note: era.note ?? null, events });
}

await writeFile(
  new URL('../src/data/runeterra.json', import.meta.url),
  JSON.stringify(
    {
      sources: { universe: UNIVERSE_SITE, map: MAP_SITE },
      map: { image: MAP_IMAGE, size: MAP_SIZE },
      regions,
      conflicts,
      timeline,
    },
    null,
    2,
  ) + '\n',
);

console.log(`Regions: ${regions.map((r) => `${r.id}(${r.champions.length}ch, ${r.gallery.length}img)`).join(', ')}`);
console.log(`Verified ${verified.length} quotes · ${conflicts.length} conflicts · ${timeline.reduce((n, e) => n + e.events.length, 0)} timeline events`);
