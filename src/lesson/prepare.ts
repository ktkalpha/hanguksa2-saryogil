// 문제를 화면에 낼 때마다 보기 순서 등을 새로 섞는다
import { shuffle } from '../lib/util';
import { clueCount } from '../components/Saryo';
import { resolveSrc } from '../content';
import type { Question } from '../types';

export interface Prep {
  opts: string[]; // 보기 (mc, bl, dt, ch)
  ans?: string; // 빈칸 정답
  before?: string; // 빈칸 앞 문장
  after?: string; // 빈칸 뒤 문장
  left: number[]; // 짝 왼쪽 순서
  right: number[]; // 짝 오른쪽 순서
  order: number[]; // 순서 문제 칩 순서
  tokens: { w: string; sp?: boolean }[]; // 가짜 사료 낱말
  fkIdx: number; // 가짜 낱말 위치 (tokens 중 낱말만 센 번호)
  clues: number; // 사료 탐정 단서 개수
}

const fourOpts = (a: string, w: string[]) => shuffle([a, ...shuffle(w).slice(0, 3)]);

export function prepare(q: Question): Prep {
  const p: Prep = { opts: [], left: [], right: [], order: [], tokens: [], fkIdx: -1, clues: 0 };
  switch (q.t) {
    case 'mc':
    case 'ch':
      p.opts = fourOpts(q.a, q.w);
      break;
    case 'dt':
      p.opts = fourOpts(q.a, q.w);
      p.clues = clueCount(resolveSrc(q.src).text);
      break;
    case 'bl': {
      const m = q.s.match(/\[([^\]]+)\]/);
      if (!m) throw new Error('빈칸 [ ] 없음: ' + q.id);
      const opts = m[1].split('/');
      p.ans = opts[0];
      p.opts = shuffle(opts);
      p.before = q.s.slice(0, m.index);
      p.after = q.s.slice(m.index! + m[0].length);
      break;
    }
    case 'pr':
      p.left = shuffle(q.pairs.map((_, i) => i));
      p.right = shuffle(q.pairs.map((_, i) => i));
      break;
    case 'od': {
      let o: number[];
      do o = shuffle(q.items.map((_, i) => i));
      while (q.items.length > 1 && o.every((v, i) => v === i));
      p.order = o;
      break;
    }
    case 'fk': {
      const raw = q.src.text;
      const push = (s: string) => s.split(/(\s+)/).forEach((x) => { if (x) p.tokens.push(/^\s+$/.test(x) ? { w: ' ', sp: true } : { w: x }); });
      push(raw.slice(0, q.pos));
      p.fkIdx = p.tokens.filter((t) => !t.sp).length;
      p.tokens.push({ w: q.fake });
      push(raw.slice(q.pos + q.orig.length));
      break;
    }
  }
  return p;
}

/** 사료 탐정 XP: 단서를 덜 열수록 큼 */
export const detectiveXP = (opened: number) => Math.max(6, 15 - 3 * opened);
