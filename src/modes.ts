// 레슨마다 어떤 문제를 낼지 정한다
import { ALLQ, EXQ, QBY, isSaryo, type UnitInfo } from './content';
import { getS } from './store';
import { ghostsActive, wrongIds } from './game';
import { seededRandom, shuffle } from './lib/util';
import type { Question } from './types';

export type LessonKind = 'unit' | 'mix' | 'boss' | 'wrong' | 'ghost' | 'fake' | 'chat' | 'duel';
export interface DuelFrom { seed: string; score: number }
export interface LessonMeta { kind: LessonKind; title?: string; unitId?: string; seed?: string; fr?: DuelFrom | null }

export type SpecialKind = 'mix' | 'boss' | 'wrong' | 'ghost' | 'fake' | 'chat';

/** 단원 레슨: 16문제 이하면 전부, 많으면 아직 못 익힌 문제부터 14개 */
export function unitLesson(u: UnitInfo): Question[] {
  const s = getS();
  const qs = u.questions;
  if (qs.length <= 16) return shuffle(qs);
  const un = shuffle(qs.filter((q) => !s.done[q.id]));
  const dn = shuffle(qs.filter((q) => s.done[q.id]));
  const list = un.concat(dn).slice(0, 14);
  return un.length < 14 ? shuffle(list) : list;
}

export const SPECIAL_TITLE: Record<SpecialKind, string> = {
  mix: '종합 복습', boss: '사료 보스', wrong: '오답 노트', ghost: '오답 유령 퇴치', fake: '가짜 사료 감별', chat: '역사 단톡방',
};

/** 특별 모드 문제. 낼 문제가 없으면 빈 배열 */
export function specialLesson(k: SpecialKind): Question[] {
  switch (k) {
    case 'fake': return shuffle(EXQ.filter((q) => q.t === 'fk')).slice(0, 10);
    case 'chat': return shuffle(EXQ.filter((q) => q.t === 'ch')).slice(0, 8);
    case 'mix': return shuffle(ALLQ).slice(0, 15);
    case 'boss': return shuffle(ALLQ.filter(isSaryo)).slice(0, 12);
    case 'ghost': return shuffle(ghostsActive()).slice(0, 12).map((id) => QBY[id]);
    case 'wrong': return shuffle(wrongIds()).slice(0, 14).map((id) => QBY[id]);
  }
}

/** 친구 대결: 같은 시드면 누구에게나 같은 10문제 (짝·순서 문제 제외) */
export function duelSet(seed: string): Question[] {
  const r = seededRandom(seed);
  const pool = [...ALLQ, ...EXQ]
    .filter((q) => q.t !== 'pr' && q.t !== 'od')
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return shuffle(pool, r).slice(0, 10);
}

/** 번개 O/X 문제: 사료 없는 O/X 문장 */
export const blitzPool = () => shuffle(ALLQ.filter((q) => q.t === 'ox' && !q.src));

/** 주소의 #duel-시드-점수 읽기 */
export function hashDuel(hash = location.hash): DuelFrom | null {
  const m = (hash || '').match(/^#duel-([a-z0-9]{3,12})-(\d{1,2})$/);
  return m ? { seed: m[1], score: Math.min(10, +m[2]) } : null;
}

/** 친구에게 보낼 대결 링크 */
export function duelLink(seed: string, score: number) {
  return location.origin + import.meta.env.BASE_URL + '#duel-' + seed + '-' + score;
}
