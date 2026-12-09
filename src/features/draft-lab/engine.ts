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
    out.push(`${names(engagers)}의 진입 → ${names(ccFollow)}의 CC 연계`);
  const pokers = t.filter((x) => x.poke >= 7).map((x) => x.id);
  if (pokers.length >= 2) out.push(`${names(pokers)}의 긴 사거리 스킬 · 한타 전 포킹`);
  const carries = t.filter((x) => x.phase.late >= 8).map((x) => x.id);
  const protectors = t.filter((x) => x.utility >= 6).map((x) => x.id);
  if (carries.length && protectors.length)
    out.push(`${names(protectors)}의 보호·회복으로 ${names(carries)}의 후반 화력 보호`);
  const divers = t.filter((x) => x.mobility >= 6).map((x) => x.id);
  if (divers.length >= 2) out.push(`${names(divers)}의 기동성 · 후방 동시 돌진`);
  const zoners = t.filter((x) => x.evidence.zone.length > 0).map((x) => x.id);
  if (zoners.length >= 2) out.push(`${names(zoners)}의 지역 스킬 · 좁은 지형 한타 장악`);
  if (!out.length && ids.length >= 3)
    out.push(m.cc >= 4.5 ? '뚜렷한 연계보다 CC 순차 활용이 핵심' : '뚜렷한 연계 축 없음 · 개인 기량 의존');
  return out;
}

function strengthsWeaknesses(score: { breakdown: ScorePart[] }, m: TeamMetrics) {
  const ratio = score.breakdown.map((b) => ({ ...b, r: b.value / b.max })).sort((a, b) => b.r - a.r);
  const strong = ratio.filter((b) => b.r >= 0.8).slice(0, 3);
  const weak = ratio.filter((b) => b.r < 0.6).reverse().slice(0, 3);
  const say: Record<ScorePart['key'], [string, string]> = {
    damage: [`AD ${m.ad}% · AP ${m.ap}% · 피해 유형 균형`, `${m.ad >= m.ap ? 'AD' : 'AP'} ${Math.max(m.ad, m.ap)}% 편중 · 상대 방어 아이템 대응 용이`],
    frontline: ['탄탄한 탱커 라인', '얇은 앞라인 · 한타 시 딜러 노출 위험'],
    cc: ['풍부한 군중 제어기 · 확실한 대상 고정', '확실한 군중 제어기 부족'],
    engage: ['확실한 이니시에이팅 수단', '한타 개시 수단 부족 · 상대 진입 대기'],
    threat: ['폭딜·포킹 화력 충분', '상대 압박 화력 부족'],
    utility: ['보호막·회복 중심의 아군 보호', '아군 보호·회복 수단 부족'],
    scaling: ['확실한 강세 구간 보유', '뚜렷한 강세 구간 없음'],
  };
  return { strengths: strong.map((b) => say[b.key][0]), weaknesses: weak.map((b) => say[b.key][1]) };
}

function counterNotes(mine: string[], theirs: string[], m: TeamMetrics, e: TeamMetrics): string[] {
  const out: string[] = [];
  if (!mine.length || !theirs.length) return out;
  if (m.engage >= 4.5 && e.poke >= 4.5 && e.mobility < 3.5) out.push('기동성 낮은 상대 포킹 조합 · 빠른 진입으로 거리 차단');
  if (e.mobility >= 6 && m.cc >= 5) out.push('상대 돌진 챔피언을 풍부한 CC로 역이용');
  if (e.mobility >= 6 && m.cc < 3.5) out.push('상대 돌진 대비 CC 부족 · 후방 딜러 위험');
  if (e.tank < 3.5 && m.burst >= 5.5) out.push('얇은 상대 앞라인 · 폭딜로 핵심 딜러 우선 제거');
  if (Math.max(e.ad, e.ap) >= 80) out.push(`상대 피해 ${e.ad >= e.ap ? 'AD' : 'AP'} 편중 · ${e.ad >= e.ap ? '방어력' : '마법 저항력'} 아이템 효율 높음`);
  if (e.engage >= 6.5 && m.poke >= 5.5) out.push('진입형 상대 조합 · 포킹으로 진입 각 차단');
  if (e.engage < 3 && m.poke >= 4.5) out.push('상대 진입 수단 부족 · 포킹으로 일방적 압박');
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
    parts.push(`${nameOf(ranged)} 원거리 견제 우위`);
  } else if (Math.abs(tb.range - tr.range) >= 100) {
    parts.push(`${nameOf(tb.range > tr.range ? b : r)} 사거리 우위`);
  }
  const de = tb.phase.early - tr.phase.early;
  if (Math.abs(de) >= 2) parts.push(`초반 ${nameOf(de > 0 ? b : r)} 강세`);
  else parts.push('초반 힘 비슷');
  const dl = tb.phase.late - tr.phase.late;
  if (Math.abs(dl) >= 2) parts.push(`후반 ${nameOf(dl > 0 ? b : r)} 우세`);
  return { role, blue: b, red: r, note: parts.join(' · ') };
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
        ? `${PHASE_KO[phase]} 양 팀 비슷`
        : `${PHASE_KO[phase]} ${favored === 'blue' ? '블루팀' : '레드팀'} 우세`;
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
    ? `조합 완성도 ${lead} ${Math.abs(d)}점 우세 · ${lead === '블루팀' ? '레드팀' : '블루팀'}은 ${gap?.label ?? '약점'} 보완이 과제`
    : '두 조합 완성도 비슷 · 강세 구간 활용이 승부처';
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
  if (!enemy.length) return { bonus: 0, note: '상대 픽 없음 · 조합 보완 기준 추천' };
  const e = teamMetrics(enemy);
  const notes: [number, string][] = [];
  if (e.mobility >= 6 && t.cc >= 6) notes.push([3, `CC(${t.evidence.hardCC.join(', ') || '둔화'})로 상대 돌진 챔피언 대응`]);
  if (e.tank < 3.5 && t.burst >= 7) notes.push([3, '얇은 상대 앞라인 · 폭발력 극대화']);
  if (e.poke >= 4.5 && t.engage >= 7) notes.push([3, '포킹 위주 상대에게 빠른 진입']);
  if (e.engage >= 6.5 && t.utility >= 6) notes.push([2, '보호·회복 스킬로 상대 진입 대응']);
  if (Math.max(e.ad, e.ap) >= 75 && t.tank >= 7) notes.push([2, `상대 피해 ${e.ad >= e.ap ? 'AD' : 'AP'} 편중 · 탱커 생존 유리`]);
  const laner = enemyByRole.get(role);
  if (laner) {
    const lt = getTraits(laner);
    if (!t.melee && lt.melee) notes.push([2, `${nameOf(laner)} 상대 원거리 견제 가능`]);
    else if (t.phase.early - lt.phase.early >= 2) notes.push([2, `${nameOf(laner)} 대비 초반 강세`]);
  }
  notes.sort((a, b) => b[0] - a[0]);
  if (!notes.length) return { bonus: 0, note: '상대 조합 대비 특별한 상성 없음' };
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
      if (mineIds.length && minorAfter - minorBefore >= 6) reasons.push(`부족한 ${baseM.ad >= baseM.ap ? 'AP' : 'AD'} 피해 보충 · AD/AP 균형`);
      for (const g of gains.slice(0, 2)) reasons.push(`팀 ${LABEL[g.k]} ${round1(baseM[g.k])} → ${round1(afterM[g.k])}`);
      if (!reasons.length) reasons.push(`${ROLE_LABEL_KO[role]} 자리 보강 · 조합 색깔 유지`);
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
      reasons: [`상대 픽 시 ${ROLE_LABEL_KO[r.role]} 자리 조합 완성도 ${r.impact >= 0 ? '+' : ''}${r.impact}`, ...r.reasons.slice(0, 1).map((x) => x.replace(/^팀 /, '상대 팀 '))],
      vsEnemy: `밴 시 상대 ${ROLE_LABEL_KO[r.role]} 선택지 축소`,
    };
  });
}
