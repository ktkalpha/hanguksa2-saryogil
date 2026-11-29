// 학습 기록 저장소 (브라우저 localStorage). 서버 없음.
import { useSyncExternalStore } from 'react';
import { dateKey } from './lib/util';

export interface DailyQuest { d: string; saryo: number; combo: number; lessons: number; got: string[] }

export interface Progress {
  xp: number;
  streak: number;
  last: string; // 마지막 학습일 (dateKey)
  done: Record<string, 1>; // 첫 시도에 맞힌 문제
  wrong: Record<string, number>; // 오답 노트 (남은 횟수)
  seen: Record<string, 1>; // 개념 카드를 본 단원
  snd: boolean;
  blitz: number; // 번개 O/X 최고 기록
  dq: DailyQuest | null;
  ghost: Record<string, number>; // 오답 유령: 문제 id → 틀린 날 번호
  caught: number;
  news: Record<string, 1>; // 호외 신문 도감
}

export const STORAGE_KEY = 'hs2-saryogil-v1';

export const defaults = (): Progress => ({
  xp: 0, streak: 0, last: '', done: {}, wrong: {}, seen: {}, snd: true, blitz: 0, dq: null, ghost: {}, caught: 0, news: {},
});

function load(): Progress {
  try {
    const r = localStorage.getItem(STORAGE_KEY);
    if (r) return Object.assign(defaults(), JSON.parse(r));
  } catch { /* 저장소를 못 쓰면 새로 시작 */ }
  return defaults();
}

let S: Progress = load();
const listeners = new Set<() => void>();

/** 지금 기록 (읽기용) */
export const getS = () => S;

/** 기록을 고치고 저장한다. fn 안에서 s 를 바로 고치면 된다. */
export function update(fn: (s: Progress) => void) {
  const next: Progress = structuredClone(S);
  fn(next);
  S = next;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch { /* 무시 */ }
  listeners.forEach((l) => l());
}

export function useProgress(): Progress {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => S, () => S);
}

/** 테스트용: 기록 초기화 */
export function resetProgress(p: Progress = defaults()) {
  S = p;
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* 무시 */ }
  listeners.forEach((l) => l());
}

// ----- 연속 학습일 -----
export function streakNow(s = S) {
  const t = dateKey(new Date());
  const y = new Date();
  y.setDate(y.getDate() - 1);
  return s.last === t || s.last === dateKey(y) ? s.streak : 0;
}

/** 오늘 학습했다고 표시 (s 를 직접 고침) */
export function bumpStreak(s: Progress) {
  const t = dateKey(new Date());
  if (s.last === t) return;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  s.streak = s.last === dateKey(y) ? s.streak + 1 : 1;
  s.last = t;
}
