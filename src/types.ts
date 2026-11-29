// ===== 데이터 형식 (src/data/*.json) =====

/** 교과서 사료 원문. {{낱말}} 은 사료 탐정에서 가려지는 단서. */
export interface Source {
  title: string;
  text: string;
  from?: string;
}

/** 문제의 사료: sources.json 키(문자열) 또는 그 자리에서 쓴 사료 */
export type SrcRef = string | Source;

interface QBase {
  id: string;
  e?: string; // 해설
}

/** 객관식. a 정답, w 오답 후보(3개 이상이면 그중 3개를 뽑음) */
export interface MCQ extends QBase { t: 'mc'; q: string; a: string; w: string[]; src?: SrcRef | SrcRef[] }
/** O/X */
export interface OXQ extends QBase { t: 'ox'; s: string; a: boolean; src?: SrcRef }
/** 빈칸. s 안의 [정답/오답/오답] 한 곳. srcTitle 이 있으면 '사료 빈칸' */
export interface BlankQ extends QBase { t: 'bl'; s: string; srcTitle?: string; srcFrom?: string }
/** 짝 맞추기 */
export interface PairQ extends QBase { t: 'pr'; q?: string; pairs: [string, string][] }
/** 순서 맞추기. items 는 정답 순서 */
export interface OrderQ extends QBase { t: 'od'; q: string; items: string[] }
/** 사료 탐정: 출처를 숨긴 사료, {{ }} 단서를 하나씩 열 수 있음 */
export interface DetectiveQ extends QBase { t: 'dt'; src: SrcRef; q: string; a: string; w: string[] }

export type UnitQuestion = MCQ | OXQ | BlankQ | PairQ | OrderQ | DetectiveQ;

/** 가짜 사료 감별 (fake.json): 사료 한 곳의 orig 를 fake 로 바꿔 보여 줌 */
export interface FakeDef { id: string; src: string; orig: string; fake: string; e: string }
/** 역사 단톡방 (chat.json): m 의 '?' 가 맞힐 인물 */
export interface ChatDef { id: string; room: string; m: [string, string][]; a: string; w: string[]; e: string }

export interface FakeQ extends QBase { t: 'fk'; src: Source; orig: string; fake: string; pos: number }
export interface ChatQ extends QBase { t: 'ch'; room: string; m: [string, string][]; a: string; w: string[] }

export type Question = UnitQuestion | FakeQ | ChatQ;
export type QType = Question['t'];

export interface Card { title: string; body: string }

export interface Unit {
  id: string;
  title: string;
  /** cards.json 의 카드 id 목록 */
  cards: string[];
  questions: UnitQuestion[];
}
export interface Part { title: string; pages: string; units: Unit[] }

export interface NewsItem { year: string; headline: string; sub: string }
