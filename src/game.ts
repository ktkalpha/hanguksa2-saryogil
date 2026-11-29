// 게임 규칙: 계급, 퀘스트, 오답 유령, 단원 진도
import { QBY, UNITS, type UnitInfo } from './content';
import { getS, update, type DailyQuest, type Progress } from './store';
import { dateKey, dayNumber } from './lib/util';
import { toast } from './lib/toast';
import { sfx } from './lib/sfx';

// ----- 역사 계급 -----
export const RANKS: [number, string, string][] = [
  [0, '서당 학동', '학동'],
  [150, '사관 견습', '견습'],
  [400, '춘추관 사관', '사관'],
  [800, '실록 편찬관', '편찬'],
  [1400, '국사 편찬 위원', '위원'],
  [2200, '역사의 대가', '대가'],
];

export function rankOf(xp: number) {
  let i = 0;
  RANKS.forEach((r, k) => { if (xp >= r[0]) i = k; });
  const nx = RANKS[i + 1];
  return {
    i,
    name: RANKS[i][1],
    seal: RANKS[i][2],
    next: nx ? nx[1] : null,
    need: nx ? nx[0] - xp : 0,
    p: nx ? (xp - RANKS[i][0]) / (nx[0] - RANKS[i][0]) : 1,
  };
}

// ----- 오늘의 퀘스트 -----
export const QUESTS = [
  { id: 's', t: '사료 문제 5개 맞히기', g: 5, k: 'saryo' },
  { id: 'c', t: '5연속 정답 해내기', g: 5, k: 'combo' },
  { id: 'l', t: '레슨 2번 끝내기', g: 2, k: 'lessons' },
] as const;
export const QUEST_REWARD = 20;

/** 오늘 퀘스트 기록 (s 를 직접 고침: 날이 바뀌면 새로 만듦) */
export function dailyOf(s: Progress): DailyQuest {
  const t = dateKey(new Date());
  if (!s.dq || s.dq.d !== t) s.dq = { d: t, saryo: 0, combo: 0, lessons: 0, got: [] };
  return s.dq;
}

/** 읽기용: 오늘 퀘스트 (저장소는 안 고침) */
export function dailyView(s: Progress): DailyQuest {
  const t = dateKey(new Date());
  return s.dq && s.dq.d === t ? s.dq : { d: t, saryo: 0, combo: 0, lessons: 0, got: [] };
}

/** 끝난 퀘스트에 보상. 얻은 XP 를 돌려준다. */
export function checkQuests(): number {
  let gained = 0;
  const done: string[] = [];
  update((s) => {
    const d = dailyOf(s);
    QUESTS.forEach((q) => {
      if (!d.got.includes(q.id) && d[q.k] >= q.g) {
        d.got.push(q.id);
        s.xp += QUEST_REWARD;
        gained += QUEST_REWARD;
        done.push(q.t);
      }
    });
  });
  done.forEach((t) => { toast('오늘의 퀘스트 완료! ' + t + ' +' + QUEST_REWARD + ' XP'); sfx('win'); });
  return gained;
}

// ----- 오답 유령 -----
export const ghostsActive = (s = getS()) => {
  const t = dayNumber();
  return Object.keys(s.ghost).filter((k) => QBY[k] && s.ghost[k] < t);
};
export const ghostsWaiting = (s = getS()) => {
  const t = dayNumber();
  return Object.keys(s.ghost).filter((k) => QBY[k] && s.ghost[k] >= t);
};
export const isGhost = (s: Progress, id: string) => s.ghost[id] != null && s.ghost[id] < dayNumber();

// ----- 진도 -----
export const unitProgress = (u: UnitInfo, s = getS()) => {
  const n = u.questions.filter((q) => s.done[q.id]).length;
  return { n, t: u.questions.length, p: n / u.questions.length };
};
export const wrongIds = (s = getS()) => Object.keys(s.wrong).filter((k) => QBY[k]);
export const nextUnit = (s = getS()) => UNITS.find((u) => unitProgress(u, s).p < 1) ?? null;
