// 문제 데이터 검사: 형식이 깨진 문제가 없는지
import { describe, expect, it } from 'vitest';
import { ALLQ, CARDS, EXQ, NEWS, PARTS, SOURCES, UNITS, isSaryo, resolveSrc } from '../src/content';
import { duelSet } from '../src/modes';
import { prepare } from '../src/lesson/prepare';
import type { Question } from '../src/types';

const uniq = (a: string[]) => new Set(a).size === a.length;

describe('문제 데이터', () => {
  it('5부 25단원 218문제', () => {
    expect(PARTS.length).toBe(5);
    expect(UNITS.length).toBe(25);
    expect(ALLQ.length).toBe(218);
  });

  it('사료 문제가 58개 이상 (사료가 핵심)', () => {
    expect(ALLQ.filter(isSaryo).length).toBeGreaterThanOrEqual(58);
  });

  it('문제 id 가 겹치지 않는다', () => {
    const ids = [...ALLQ, ...EXQ].map((q) => q.id);
    expect(uniq(ids)).toBe(true);
  });

  it('단원마다 개념 카드와 호외가 있다', () => {
    for (const u of UNITS) {
      expect(u.cards.length, u.id).toBeGreaterThan(0);
      for (const c of u.cards) expect(CARDS[c], c).toBeTruthy();
      expect(NEWS[u.id], u.id).toBeTruthy();
      expect(u.questions.length, u.id).toBeGreaterThan(0);
    }
  });

  it('사료 키가 모두 있다', () => {
    for (const q of ALLQ) {
      if ('src' in q && q.src) {
        const list = Array.isArray(q.src) ? q.src : [q.src];
        for (const r of list) expect(() => resolveSrc(r), q.id).not.toThrow();
      }
    }
    for (const s of Object.values(SOURCES)) expect(s.title && s.text).toBeTruthy();
  });

  const checkOne = (q: Question) => {
    switch (q.t) {
      case 'mc': case 'dt': case 'ch':
        expect(q.w.length, q.id).toBeGreaterThanOrEqual(3);
        expect(q.w, q.id).not.toContain(q.a);
        expect(uniq(q.w), q.id).toBe(true);
        break;
      case 'ox':
        expect(typeof q.a, q.id).toBe('boolean');
        break;
      case 'bl': {
        const m = q.s.match(/\[([^\]]+)\]/g);
        expect(m?.length, q.id).toBe(1);
        const opts = m![0].slice(1, -1).split('/');
        expect(opts.length, q.id).toBeGreaterThanOrEqual(2);
        expect(uniq(opts), q.id).toBe(true);
        break;
      }
      case 'pr':
        expect(q.pairs.length, q.id).toBeGreaterThanOrEqual(2);
        expect(uniq(q.pairs.map((p) => p[0])), q.id).toBe(true);
        expect(uniq(q.pairs.map((p) => p[1])), q.id).toBe(true);
        break;
      case 'od':
        expect(q.items.length, q.id).toBeGreaterThanOrEqual(2);
        expect(uniq(q.items), q.id).toBe(true);
        break;
      case 'fk':
        expect(q.pos, q.id + ' 원래 말이 사료에 없음').toBeGreaterThanOrEqual(0);
        expect(q.fake, q.id).not.toBe(q.orig);
        break;
    }
    if (q.t === 'dt') expect(resolveSrc(q.src).text, q.id).toMatch(/\{\{.+?\}\}/);
    // 화면에 낼 준비가 깨지지 않는다
    const p = prepare(q);
    if (q.t === 'fk') expect(p.tokens.filter((t) => !t.sp)[p.fkIdx].w).toBe(q.fake);
  };

  it('모든 단원 문제의 형식이 맞다', () => { ALLQ.forEach(checkOne); });
  it('가짜 사료·단톡방 문제의 형식이 맞다', () => {
    expect(EXQ.filter((q) => q.t === 'fk').length).toBe(20);
    expect(EXQ.filter((q) => q.t === 'ch').length).toBe(13);
    EXQ.forEach(checkOne);
  });

  it('친구 대결: 같은 시드면 같은 10문제', () => {
    const a = duelSet('abc123').map((q) => q.id);
    const b = duelSet('abc123').map((q) => q.id);
    expect(a).toHaveLength(10);
    expect(a).toEqual(b);
    expect(duelSet('zzz999').map((q) => q.id)).not.toEqual(a);
    expect(duelSet('abc123').every((q) => q.t !== 'pr' && q.t !== 'od')).toBe(true);
  });
});
