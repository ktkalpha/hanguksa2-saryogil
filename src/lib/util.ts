export function shuffle<T>(a: readonly T[], rand: () => number = Math.random): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = (rand() * (i + 1)) | 0;
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** 시드 문자열로 늘 같은 순서의 난수를 만든다 (친구 대결용) */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newSeed = () => {
  let x = '';
  while (x.length < 6) x += Math.random().toString(36).slice(2).replace(/[^a-z0-9]/g, '');
  return x.slice(0, 6);
};

/** 오늘 날짜를 '날 번호'로 (현지 시간 기준) */
export const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5);

export const dateKey = (d: Date) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();

export const pick = <T,>(a: readonly T[]): T => a[(Math.random() * a.length) | 0];

/** 2차고사 날짜 (월은 0부터: 11 = 12월) */
export const EXAM_DATE = new Date(2026, 11, 7);

export function ddayText(now = new Date()) {
  const t = new Date(now);
  t.setHours(0, 0, 0, 0);
  const d = Math.round((EXAM_DATE.getTime() - t.getTime()) / 864e5);
  if (d > 0) return '2차고사 D-' + d;
  if (d === 0) return '2차고사 D-DAY';
  if (d >= -3) return '시험 기간';
  return '';
}
