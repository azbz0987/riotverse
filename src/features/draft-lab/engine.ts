/**
 * Rule-based draft analysis ("테스트용 분석 로직").
 *
 * Everything is computed from the champion traits in data/championTraits.json,
 * which come from Riot Data Dragon. There are no win rates or match statistics:
 * the score measures how complete a composition is (damage mix, frontline, CC,
 * engage, threat, utility, scaling), and every sentence names the traits it is
 * based on. The AI endpoint, when connected, keeps these scores and rewrites
 * the explanations.
 */
import { CHAMPIONS, getChampion } from '@/lib/champions';
import { withJosa } from '@/lib/josa';
import { ROLES, ROLE_LABEL_KO, type Role } from '@/types/champion';
import type { DraftAnalysis, LaneNote, PhaseNote, ScorePart, TeamMetrics, TeamReport } from './analysisTypes';
import { getTraits, type ChampionTraits } from './data/traits';
import { currentStep, other, teamsOf, unavailableIds, type DraftState, type Pick, type Team } from './draft';

const nameOf = (id: string) => getChampion(id)?.name ?? id;
const names = (ids: string[]) => ids.map(nameOf).join(', ');
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Best contributor counts most, the next ones less; a 10 needs depth across three champions. */
function stack(values: number[]) {
  const [a = 0, b = 0, c = 0] = [...values].sort((x, y) => y - x);
  return Math.min(10, (a + 0.6 * b + 0.3 * c) / 1.9);
}

export function teamMetrics(ids: string[]): TeamMetrics {
  const t = ids.map(getTraits);
  const ap = t.length ? Math.round(avg(t.map((x) => x.apShare)) * 100) : 0;
  return {
    ad: t.length ? 100 - ap : 0,
    ap,
    tank: round1(stack(t.map((x) => x.tank))),
    cc: round1(stack(t.map((x) => x.cc))),
    engage: round1(stack(t.map((x) => x.engage))),
    poke: round1(stack(t.map((x) => x.poke))),
    mobility: round1(stack(t.map((x) => x.mobility))),
    utility: round1(stack(t.map((x) => x.utility))),
    burst: round1(stack(t.map((x) => x.burst))),
  };
}

const phasesOf = (ids: string[]) => {
  const t = ids.map(getTraits);
  return {
    early: round1(avg(t.map((x) => x.phase.early))),
    mid: round1(avg(t.map((x) => x.phase.mid))),
    late: round1(avg(t.map((x) => x.phase.late))),
  };
};

/** Composition completeness 0–100 and its parts. */
export function scoreTeam(ids: string[]): { score: number; breakdown: ScorePart[] } {
  if (!ids.length) return { score: 0, breakdown: [] };
  const m = teamMetrics(ids);
  const p = phasesOf(ids);
  const fill = (v: number, full: number) => Math.min(1, v / full);
  const breakdown: ScorePart[] = [
    { key: 'damage', label: 'AD/AP 균형', max: 20, value: 20 * fill(Math.min(m.ad, m.ap), 40) },
    { key: 'frontline', label: '탱킹', max: 15, value: 15 * fill(m.tank, 8.5) },
    { key: 'cc', label: 'CC', max: 15, value: 15 * fill(m.cc, 8.5) },
    { key: 'engage', label: '이니시에이팅', max: 15, value: 15 * fill(m.engage, 8.5) },
    { key: 'threat', label: '딜링', max: 15, value: 15 * fill((Math.max(m.burst, m.poke) * 2 + Math.min(m.burst, m.poke)) / 3, 8.5) },
    { key: 'utility', label: '생존·보조', max: 10, value: 10 * fill(m.utility, 7.5) },
    { key: 'scaling', label: '단계별 강점', max: 10, value: 10 * fill(Math.max(p.early, p.mid, p.late), 8.5) },
  ].map((b) => ({ ...b, value: Math.round(b.value) }) as ScorePart);
  // A partial team is scored on what it has, scaled by how many of the five slots are filled.
  const filled = Math.min(1, ids.length / 5);
  const raw = breakdown.reduce((a, b) => a + b.value, 0);
  return { score: Math.round(raw * (0.4 + 0.6 * filled)), breakdown };
}

// ---------------------------------------------------------------- team text

function synergyNotes(ids: string[], m: TeamMetrics): string[] {
  const t = ids.map((id) => ({ id, ...getTraits(id) }));
  const out: string[] = [];
  const engagers = t.filter((x) => x.engage >= 7).map((x) => x.id);
  const ccFollow = t.filter((x) => x.evidence.hardCC.length > 0 && !engagers.includes(x.id)).map((x) => x.id);
  if (engagers.length && ccFollow.length)
    out.push(`${names(engagers)}의 진입에 ${names(ccFollow)}의 CC가 이어지는 연계가 가능해요`);
  const pokers = t.filter((x) => x.poke >= 7).map((x) => x.id);
  if (pokers.length >= 2) out.push(`${names(pokers)}의 긴 사거리 스킬로 한타 전에 체력을 깎는 포킹 조합이에요`);
  const carries = t.filter((x) => x.phase.late >= 8).map((x) => x.id);
  const protectors = t.filter((x) => x.utility >= 6).map((x) => x.id);
  if (carries.length && protectors.length)
    out.push(`${names(protectors)}의 보호·회복 스킬이 ${names(carries)}의 후반 화력을 지켜 줄 수 있어요`);
  const divers = t.filter((x) => x.mobility >= 6).map((x) => x.id);
  if (divers.length >= 2) out.push(`${names(divers)}의 기동성으로 후방을 동시에 파고드는 돌진 조합이에요`);
  const zoners = t.filter((x) => x.evidence.zone.length > 0).map((x) => x.id);
  if (zoners.length >= 2) out.push(`${names(zoners)}의 지역 스킬로 좁은 지형 한타에서 공간을 장악하기 좋아요`);
  if (!out.length && ids.length >= 3)
    out.push(m.cc >= 4.5 ? '스킬 연계보다는 각자의 CC를 순서대로 쓰는 것이 중요한 조합이에요' : '뚜렷한 스킬 연계 축이 없어 개인 기량 의존도가 높은 조합이에요');
  return out;
}

function strengthsWeaknesses(score: { breakdown: ScorePart[] }, m: TeamMetrics) {
  const ratio = score.breakdown.map((b) => ({ ...b, r: b.value / b.max })).sort((a, b) => b.r - a.r);
  const strong = ratio.filter((b) => b.r >= 0.8).slice(0, 3);
  const weak = ratio.filter((b) => b.r < 0.6).reverse().slice(0, 3);
  const say: Record<ScorePart['key'], [string, string]> = {
    damage: [`AD ${m.ad}% · AP ${m.ap}%로 피해 유형이 고르게 섞여 있어요`, `피해가 ${m.ad >= m.ap ? 'AD' : 'AP'}(${Math.max(m.ad, m.ap)}%)에 몰려 상대가 방어 아이템 하나로 대응하기 쉬워요`],
    frontline: ['앞에서 버텨 줄 탱커 라인이 단단해요', '앞라인이 얇아 한타에서 딜러가 먼저 노출되기 쉬워요'],
    cc: ['군중 제어기가 풍부해 한 명을 확실히 묶을 수 있어요', '확실한 군중 제어기가 부족해 상대를 붙잡기 어려워요'],
    engage: ['먼저 싸움을 거는 이니시에이팅 수단이 확실해요', '싸움을 먼저 열 수단이 부족해 상대가 거는 한타를 기다려야 해요'],
    threat: ['폭딜·포킹 등 상대를 위협할 화력이 충분해요', '상대를 압박할 폭발력이나 포킹 화력이 약해요'],
    utility: ['보호막·회복으로 아군을 지키는 능력이 좋아요', '아군을 보호하거나 회복시킬 수단이 적어요'],
    scaling: ['힘이 확실히 강해지는 게임 단계가 있어요', '어느 단계에서도 뚜렷하게 강한 구간이 없어요'],
  };
  return { strengths: strong.map((b) => say[b.key][0]), weaknesses: weak.map((b) => say[b.key][1]) };
}

function counterNotes(mine: string[], theirs: string[], m: TeamMetrics, e: TeamMetrics): string[] {
  const out: string[] = [];
  if (!mine.length || !theirs.length) return out;
  if (m.engage >= 4.5 && e.poke >= 4.5 && e.mobility < 3.5) out.push('상대 포킹 조합은 기동성이 낮아, 빠르게 진입하면 거리를 벌리기 전에 싸움을 열 수 있어요');
  if (e.mobility >= 6 && m.cc >= 5) out.push('상대의 돌진 챔피언이 파고들 때 풍부한 CC로 받아칠 수 있어요');
  if (e.mobility >= 6 && m.cc < 3.5) out.push('상대 돌진 챔피언을 묶을 CC가 부족해 후방 딜러가 위험해요');
  if (e.tank < 3.5 && m.burst >= 5.5) out.push('상대 앞라인이 얇아 폭발적인 화력으로 핵심 딜러를 먼저 끊어내기 좋아요');
  if (Math.max(e.ad, e.ap) >= 80) out.push(`상대 피해가 ${e.ad >= e.ap ? 'AD' : 'AP'} 위주라 ${e.ad >= e.ap ? '방어력' : '마법 저항력'} 아이템 효율이 높아요`);
  if (e.engage >= 6.5 && m.poke >= 5.5) out.push('상대가 진입을 노리는 조합이라, 포킹으로 체력을 깎아 진입 각을 주지 않는 것이 중요해요');
  if (e.engage < 3 && m.poke >= 4.5) out.push('상대에게 먼저 걸 수단이 적어 포킹으로 일방적인 압박이 가능해요');
  return out.slice(0, 4);
}

function winConditions(ids: string[], m: TeamMetrics, p: TeamReport['phases']): string[] {
  if (!ids.length) return [];
  const out: string[] = [];
  const peak = (['early', 'mid', 'late'] as const).reduce((a, b) => (p[b] > p[a] ? b : a), 'early' as 'early' | 'mid' | 'late');
  if (peak === 'early') out.push('라인전 우위를 살려 초반 오브젝트(공허 유충·드래곤)를 연속으로 챙기기');
  if (peak === 'mid') out.push('중반 합류 싸움과 포탑 압박으로 골드 격차를 벌리기');
  if (peak === 'late') out.push('초반 손해를 최소화하고 후반 한타 구도로 끌고 가기');
  if (m.engage >= 5.5) out.push('오브젝트 앞에서 먼저 진입해 5대5 한타를 강제하기');
  else if (m.poke >= 5.5) out.push('시야를 먼저 잡고 포킹으로 체력 우위를 만든 뒤 오브젝트 싸움하기');
  if (m.mobility >= 5.5) out.push('측면 시야를 활용해 상대 후방 딜러를 노리는 기습');
  if (m.utility >= 5.5) out.push('핵심 딜러를 끝까지 보호하는 포지셔닝 유지');
  return out.slice(0, 3);
}

function teamReport(ids: string[], enemy: string[]): TeamReport {
  const metrics = teamMetrics(ids);
  const s = scoreTeam(ids);
  const phases = phasesOf(ids);
  const { strengths, weaknesses } = ids.length ? strengthsWeaknesses(s, metrics) : { strengths: [], weaknesses: [] };
  return {
    score: s.score,
    breakdown: s.breakdown,
    metrics,
    phases,
    strengths,
    weaknesses,
    synergy: synergyNotes(ids, metrics),
    counters: counterNotes(ids, enemy, metrics, teamMetrics(enemy)),
    winConditions: winConditions(ids, metrics, phases),
  };
}

function laneNote(role: Role, b: string | undefined, r: string | undefined): LaneNote | null {
  if (!b || !r) return null;
  const tb = getTraits(b);
  const tr = getTraits(r);
  const parts: string[] = [];
  if (tb.melee !== tr.melee) {
    const ranged = tb.melee ? r : b;
    parts.push(`${withJosa(nameOf(ranged), '가', '이')} 원거리라 견제에서 유리하고`);
  } else if (Math.abs(tb.range - tr.range) >= 100) {
    parts.push(`${withJosa(nameOf(tb.range > tr.range ? b : r), '가', '이')} 사거리가 길어 견제에 유리하고`);
  }
  const de = tb.phase.early - tr.phase.early;
  if (Math.abs(de) >= 2) parts.push(`초반 힘은 ${withJosa(nameOf(de > 0 ? b : r), '가', '이')} 강한 편이에요`);
  else parts.push('초반 힘은 비슷한 편이에요');
  const dl = tb.phase.late - tr.phase.late;
  if (Math.abs(dl) >= 2) parts.push(`· 후반으로 갈수록 ${withJosa(nameOf(dl > 0 ? b : r), '가', '이')} 유리해져요`);
  return { role, blue: b, red: r, note: parts.join(' ').replace(/고 초반/, '고, 초반') };
}

const PHASE_KO = { early: '초반 라인전', mid: '중반 운영', late: '후반 한타' } as const;

function phaseNotes(blue: string[], red: string[]): PhaseNote[] {
  const pb = phasesOf(blue);
  const pr = phasesOf(red);
  return (['early', 'mid', 'late'] as const).map((phase) => {
    const d = pb[phase] - pr[phase];
    const favored = Math.abs(d) < 0.4 ? 'even' : d > 0 ? 'blue' : 'red';
    const note =
      favored === 'even'
        ? `${PHASE_KO[phase]}은 양 팀 힘이 비슷해요`
        : `${PHASE_KO[phase]}은 ${favored === 'blue' ? '블루팀' : '레드팀'}이 유리한 구간이에요`;
    return { phase, favored, note };
  });
}

/** Full analysis of the current board (works on partial drafts too). */
export function analyzeDraft(state: DraftState): DraftAnalysis {
  const teams = teamsOf(state);
  const ids = (t: Team) => teams[t].picks.filter((p): p is Pick => !!p).map((p) => p.id);
  const byRole = (t: Team, role: Role) => teams[t].picks.find((p) => p?.role === role)?.id;
  const blue = teamReport(ids('blue'), ids('red'));
  const red = teamReport(ids('red'), ids('blue'));
  const d = blue.score - red.score;
  const lead = Math.abs(d) < 4 ? null : d > 0 ? '블루팀' : '레드팀';
  const trail = lead === '블루팀' ? red : blue;
  const gap = [...trail.breakdown].sort((a, b) => a.value / a.max - b.value / b.max)[0];
  const verdict = lead
    ? `조합 완성도는 ${lead}이 ${Math.abs(d)}점 앞서고, ${lead === '블루팀' ? '레드팀' : '블루팀'}은 가장 약한 ${withJosa(gap?.label ?? '부분', '를', '을')} 운영으로 메워야 해요`
    : '두 조합의 완성도가 비슷해, 각 팀이 강한 게임 단계를 얼마나 살리느냐가 승부를 가를 거예요';
  return {
    source: 'local',
    teams: { blue, red },
    lanes: ROLES.map((r) => laneNote(r, byRole('blue', r), byRole('red', r))).filter((x): x is LaneNote => !!x),
    phaseNotes: phaseNotes(ids('blue'), ids('red')),
    verdict,
  };
}

// ---------------------------------------------------------------- recommendations

export interface Recommendation {
  id: string;
  /** Position the champion would fill. */
  role: Role;
  /** Change in the team's completeness score if picked. */
  impact: number;
  reasons: string[];
  vsEnemy: string;
}

const LABEL: Record<keyof TeamMetrics, string> = {
  ad: 'AD 피해', ap: 'AP 피해', tank: '탱킹', cc: 'CC', engage: '이니시에이팅', poke: '포킹', mobility: '기동성', utility: '보호·회복', burst: '폭발력',
};

function openRoles(picks: (Pick | null)[]): Role[] {
  const taken = new Set(picks.filter(Boolean).map((p) => p!.role));
  return ROLES.filter((r) => !taken.has(r));
}

function vsEnemyNote(t: ChampionTraits, enemy: string[], role: Role, enemyByRole: Map<Role, string>): { bonus: number; note: string } {
  if (!enemy.length) return { bonus: 0, note: '아직 상대 픽이 없어 조합 보완 기준으로 추천했어요' };
  const e = teamMetrics(enemy);
  const notes: [number, string][] = [];
  if (e.mobility >= 6 && t.cc >= 6) notes.push([3, `CC(${t.evidence.hardCC.join(', ') || '둔화'})로 상대 돌진 챔피언을 받아칠 수 있어요`]);
  if (e.tank < 3.5 && t.burst >= 7) notes.push([3, '상대 앞라인이 얇아 폭발력을 살리기 좋아요']);
  if (e.poke >= 4.5 && t.engage >= 7) notes.push([3, '포킹 위주의 상대에게 빠르게 진입할 수 있어요']);
  if (e.engage >= 6.5 && t.utility >= 6) notes.push([2, '상대 진입을 보호·회복 스킬로 버텨 낼 수 있어요']);
  if (Math.max(e.ad, e.ap) >= 75 && t.tank >= 7) notes.push([2, `상대 피해가 ${e.ad >= e.ap ? 'AD' : 'AP'}에 몰려 있어 탱커가 버티기 좋아요`]);
  const laner = enemyByRole.get(role);
  if (laner) {
    const lt = getTraits(laner);
    if (!t.melee && lt.melee) notes.push([2, `${nameOf(laner)} 상대로 원거리 견제가 가능해요`]);
    else if (t.phase.early - lt.phase.early >= 2) notes.push([2, `${nameOf(laner)}보다 초반 힘이 강한 편이에요`]);
  }
  notes.sort((a, b) => b[0] - a[0]);
  if (!notes.length) return { bonus: 0, note: '상대 조합에 특별히 유리하거나 불리한 특성은 없어요' };
  return { bonus: notes.slice(0, 2).reduce((a, n) => a + n[0], 0), note: notes[0]![1] };
}

/** Top 3 champions for `team` at this point of the draft (pick or ban turn). */
export function recommend(state: DraftState, team: Team, limit = 3): Recommendation[] {
  const step = currentStep(state);
  const teams = teamsOf(state);
  const taken = unavailableIds(state);
  // On a ban turn, recommend banning what the enemy would most like to pick.
  const forTeam = step?.kind === 'ban' ? other(team) : team;
  const mine = teams[forTeam].picks.filter((p): p is Pick => !!p);
  const enemyPicks = teams[other(forTeam)].picks.filter((p): p is Pick => !!p);
  const mineIds = mine.map((p) => p.id);
  const enemyIds = enemyPicks.map((p) => p.id);
  const enemyByRole = new Map(enemyPicks.map((p) => [p.role, p.id] as [Role, string]));
  const open = openRoles(teams[forTeam].picks);
  if (!open.length) return [];
  const base = scoreTeam(mineIds).score;
  const baseM = teamMetrics(mineIds);

  const scored = CHAMPIONS.filter((c) => !taken.has(c.id))
    .map((c) => {
      const role = c.roles.find((r) => open.includes(r));
      if (!role) return null;
      const t = getTraits(c.id);
      const after = scoreTeam([...mineIds, c.id]).score;
      const impact = after - base;
      const afterM = teamMetrics([...mineIds, c.id]);
      const gains = (Object.keys(LABEL) as (keyof TeamMetrics)[])
        .filter((k) => k !== 'ad' && k !== 'ap')
        .map((k) => ({ k, d: afterM[k] - baseM[k] }))
        .filter((g) => g.d >= 0.8)
        .sort((a, b) => b.d - a.d);
      const reasons: string[] = [];
      const minorBefore = Math.min(baseM.ad, baseM.ap);
      const minorAfter = Math.min(afterM.ad, afterM.ap);
      if (mineIds.length && minorAfter - minorBefore >= 6) reasons.push(`부족한 ${baseM.ad >= baseM.ap ? 'AP' : 'AD'} 피해를 채워 AD/AP 균형을 맞춰요`);
      for (const g of gains.slice(0, 2)) reasons.push(`팀의 ${LABEL[g.k]}을 ${round1(baseM[g.k])} → ${round1(afterM[g.k])}로 끌어올려요`);
      if (!reasons.length) reasons.push(`${ROLE_LABEL_KO[role]} 자리를 채우면서 현재 조합의 색깔을 유지해요`);
      const vs = vsEnemyNote(t, enemyIds, role, enemyByRole);
      const roleFit = c.roles[0] === role ? 4 : 2;
      return { id: c.id, role, impact, reasons: reasons.slice(0, 3), vsEnemy: vs.note, rank: impact + roleFit + vs.bonus };
    })
    .filter((x): x is Recommendation & { rank: number } => !!x)
    .sort((a, b) => b.rank - a.rank || a.id.localeCompare(b.id));

  return scored.slice(0, limit).map(({ rank: _rank, ...r }) => {
    if (step?.kind !== 'ban') return r;
    return {
      ...r,
      reasons: [`상대 팀이 고르면 ${ROLE_LABEL_KO[r.role]} 자리에서 조합 완성도가 ${r.impact >= 0 ? '+' : ''}${r.impact}점 올라요`, ...r.reasons.slice(0, 1).map((x) => x.replace(/^팀의/, '상대 팀의'))],
      vsEnemy: `밴하면 상대의 ${ROLE_LABEL_KO[r.role]} 선택지를 줄일 수 있어요`,
    };
  });
}
