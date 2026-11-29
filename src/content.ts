// 문제 데이터를 불러와 앱에서 쓰기 좋게 펼친다.
import unitsJson from './data/units.json';
import sourcesJson from './data/sources.json';
import cardsJson from './data/cards.json';
import fakeJson from './data/fake.json';
import chatJson from './data/chat.json';
import newsJson from './data/news.json';
import type {
  Card, ChatDef, ChatQ, FakeDef, FakeQ, NewsItem, Part, Question, Source, SrcRef, Unit, UnitQuestion,
} from './types';

export const PARTS = unitsJson as unknown as Part[];
export const SOURCES = sourcesJson as Record<string, Source>;
export const CARDS = cardsJson as Record<string, Card>;
export const NEWS = newsJson as Record<string, NewsItem>;

export interface UnitInfo extends Unit { part: number; no: number }

export const UNITS: UnitInfo[] = [];
PARTS.forEach((p, pi) => p.units.forEach((u) => UNITS.push({ ...u, part: pi, no: UNITS.length + 1 })));
export const UNIT_BY_ID: Record<string, UnitInfo> = Object.fromEntries(UNITS.map((u) => [u.id, u]));

/** 사료 참조를 실제 사료로 바꾼다 */
export function resolveSrc(r: SrcRef): Source {
  if (typeof r !== 'string') return r;
  const s = SOURCES[r];
  if (!s) throw new Error('사료 키 없음: ' + r);
  return s;
}

/** {{ }} 표시를 지운 사료 본문 */
export const plain = (t: string) => t.replace(/\{\{(.+?)\}\}/g, '$1');

export const Q_UNIT: Record<string, string> = {};
export const QBY: Record<string, Question> = {};
export const ALLQ: UnitQuestion[] = [];
UNITS.forEach((u) => u.questions.forEach((q) => { QBY[q.id] = q; Q_UNIT[q.id] = u.id; ALLQ.push(q); }));

/** 재미 모드 문제: 가짜 사료 감별 + 역사 단톡방 */
export const EXQ: (FakeQ | ChatQ)[] = [];
(fakeJson as FakeDef[]).forEach((f) => {
  const sr = resolveSrc(f.src);
  const raw = plain(sr.text);
  EXQ.push({ id: f.id, t: 'fk', src: { title: sr.title, text: raw, from: sr.from }, orig: f.orig, fake: f.fake, pos: raw.indexOf(f.orig), e: f.e });
});
(chatJson as ChatDef[]).forEach((c) => EXQ.push({ id: c.id, t: 'ch', room: c.room, m: c.m, a: c.a, w: c.w, e: c.e }));
EXQ.forEach((q) => { QBY[q.id] = q; });

/** 사료가 들어간 문제인가 (사료 탐정·사료 읽기·사료 빈칸·가짜 사료) */
export const isSaryo = (q: Question) =>
  q.t === 'dt' || ('src' in q && !!q.src) || (q.t === 'bl' && !!q.srcTitle);

export const unitCards = (u: Unit): Card[] => u.cards.map((id) => {
  const c = CARDS[id];
  if (!c) throw new Error('카드 없음: ' + id);
  return c;
});

export const SARYO_COUNT = ALLQ.filter(isSaryo).length;
