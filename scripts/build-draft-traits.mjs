// Builds src/features/draft-lab/data/championTraits.json for AI DRAFT LAB.
//
// Every value is derived from Riot Data Dragon data already stored in
// src/data/champions/<id>.json (class tags, the official 1–10 playstyle ratings,
// base stats and the Korean ability descriptions). Nothing here is a win rate or
// a match statistic: the traits describe what a champion's kit does, and the
// keyword evidence for each trait is kept so the UI can show where it came from.
//
// Run: npm run data:draft
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src/data/champions');
const outFile = join(root, 'src/features/draft-lab/data/championTraits.json');

/** Ability-description keywords (ko_KR Data Dragon text). */
const HARD_CC = ['기절', '공중으로 띄', '띄워', '에어본', '속박', '매혹', '홀립', '홀린', '홀려', '도발', '공포', '제압', '수면', '잠들', '변이', '끌어당', '밀어내', '밀쳐', '넉백', '이동 불가', '움직일 수 없', '묶'];
const SOFT_CC = ['둔화', '느려', '침묵', '실명', '무장 해제', '지면 고정', '이동 속도를 낮', '이동 속도가 감소', '느리게', '감속'];
const DASH = ['돌진', '도약', '순간이동', '점멸', '질주', '뛰어', '날아', '달려', '미끄러', '굴러'];
const SUSTAIN = ['보호막', '회복', '치유', '흡혈'];
const ZONE = ['장판', '구역', '지역에', '영역', '벽'];
const LONG_RANGE_MIN = 900;

const slots = (c) => [
  { slot: 'P', text: c.passive.description, range: null },
  ...c.spells.map((s) => ({ slot: s.slot, text: s.description, range: s.range })),
];

/** First keyword per ability. With onEnemy, only sentences that name a target count (skips self-roots). */
function hits(c, words, onEnemy = false) {
  const found = [];
  for (const { slot, text } of slots(c)) {
    const sentences = text.split(/(?<=[.!?])\s+/).filter((t) => !onEnemy || /적|대상|맞은|챔피언/.test(t));
    const w = words.find((k) => sentences.some((t) => t.includes(k)));
    if (w) found.push(`${slot}:${w}`);
  }
  return found;
}

const clamp = (v, lo = 0, hi = 10) => Math.max(lo, Math.min(hi, Math.round(v)));

const traits = {};
for (const file of readdirSync(srcDir).filter((f) => f.endsWith('.json'))) {
  const c = JSON.parse(readFileSync(join(srcDir, file), 'utf8'));
  const { attack, defense, magic } = c.info;
  const tags = c.tags;
  const has = (t) => tags.includes(t);

  // Damage profile from Riot's attack / magic ratings.
  const total = attack + magic || 1;
  const apShare = magic / total;
  const damage = Math.abs(attack - magic) <= 2 && attack >= 5 && magic >= 5 ? 'Mixed' : apShare > 0.5 ? 'AP' : 'AD';

  const hard = hits(c, HARD_CC, true);
  const soft = hits(c, SOFT_CC, true);
  const dash = hits(c, DASH);
  const sustain = hits(c, SUSTAIN);
  const zone = hits(c, ZONE);
  const longSpells = c.spells.filter((s) => Number(s.range) >= LONG_RANGE_MIN || s.range === '전역').map((s) => `${s.slot}:${s.range}`);
  const range = c.stats.attackrange;
  const melee = range < 300;

  const cc = clamp(hard.length * 2.5 + soft.length * 1.2);
  const tank = clamp(defense * 0.7 + (has('Tank') ? 2 : 0) + (has('Fighter') ? 0.5 : 0) + c.stats.hpperlevel / 120);
  const mobility = clamp(dash.length * 3 + (has('Assassin') ? 2 : 0));
  // Engage: a way in (dash or a long-range opener) plus crowd control, weighted to frontliners.
  const engage = clamp((dash.length ? 3 : 0) + hard.length * 2 + (has('Tank') ? 2 : 0) + (has('Fighter') ? 1 : 0) - (has('Marksman') ? 2 : 0));
  const poke = clamp(longSpells.length * 2.5 + (has('Mage') ? 2 : 0) + (has('Marksman') ? 1.5 : 0) + (range >= 550 ? 1 : 0) - (melee ? 2 : 0));
  const utility = clamp(sustain.length * 2 + soft.length + (has('Support') ? 3 : 0));
  const burst = clamp((has('Assassin') ? 5 : 0) + (has('Mage') ? 3 : 0) + Math.max(attack, magic) * 0.4);

  // Game-phase curve (1–10). Rule of thumb from class + growth stats; shown in the UI as an estimate.
  let early = 5, mid = 5, late = 5;
  if (has('Marksman')) { early -= 1; late += 3; }
  if (has('Assassin')) { early += 1; mid += 3; late -= 1; }
  if (has('Fighter')) { early += 2; mid += 1; }
  if (has('Tank')) { mid += 1; late += 1; }
  if (has('Mage')) { mid += 1; late += 1; }
  if (has('Support')) { early += 1; mid += 1; }
  if (melee && attack >= 6) early += 1;
  if (c.stats.attackdamageperlevel >= 3.5) late += 1;
  if (/영구|중첩될 때마다|스택/.test(c.passive.description)) late += 2;

  traits[c.id] = {
    damage,
    apShare: Math.round(apShare * 100) / 100,
    range,
    melee,
    tank,
    cc,
    engage,
    poke,
    mobility,
    utility,
    burst,
    phase: { early: clamp(early, 1), mid: clamp(mid, 1), late: clamp(late, 1) },
    evidence: { hardCC: hard, softCC: soft, dash, sustain, zone, longRange: longSpells },
  };
}

mkdirSync(dirname(outFile), { recursive: true });
const version = JSON.parse(readFileSync(join(root, 'src/data/champions.json'), 'utf8')).version;
writeFileSync(outFile, JSON.stringify({ version, traits }, null, 0) + '\n');
console.log(`draft traits: ${Object.keys(traits).length} champions (Data Dragon ${version})`);
