// 레슨 한 판: 문제 → 확인 → 피드백 → 다음, 틀린 문제는 끝에 한 번 더
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icons';
import { Bar } from '../components/TopBar';
import { DetectiveView, BlankView, ChatView, FakeView, OXButtons, Options, OrderView, PairsView, SourcesOf, type Sel } from './Questions';
import { detectiveXP, prepare } from './prepare';
import { isSaryo, resolveSrc } from '../content';
import { bumpStreak, getS, update } from '../store';
import { checkQuests, dailyOf, isGhost, rankOf } from '../game';
import { dayNumber, pick } from '../lib/util';
import { toast } from '../lib/toast';
import { buzz, sfx } from '../lib/sfx';
import type { LessonMeta } from '../modes';
import type { Question } from '../types';

export interface LessonResult {
  meta: LessonMeta;
  xp: number;
  first: number;
  firstOK: number;
  best: number;
  outOfHearts: boolean;
  hp: number;
  total: number;
  rank0: number;
}

const LABEL: Record<Question['t'], string> = {
  mc: '객관식', ox: 'O / X', bl: '빈칸 채우기', pr: '짝 맞추기', od: '순서 맞추기', dt: '사료 탐정', fk: '가짜 사료 감별', ch: '역사 단톡방',
};
const PRAISE = ['좋아요!', '정확해요!', '바로 그거!', '실록에 기록!', '사관도 감탄!', '붓끝이 날카로워요!'];

function labelOf(q: Question) {
  if (q.t === 'bl' && q.srcTitle) return '사료 빈칸';
  if (q.t === 'mc' && q.src) return Array.isArray(q.src) ? '사료 비교' : '사료 읽기';
  return LABEL[q.t];
}

interface Run {
  i: number;
  phase: 'main' | 'retry';
  hearts: number;
  combo: number;
  best: number;
  xp: number;
  first: number;
  firstOK: number;
  retry: Question[];
  hp: number;
}


export function Lesson({ list, meta, onQuit, onFinish }: {
  list: Question[];
  meta: LessonMeta;
  onQuit: () => void;
  onFinish: (r: LessonResult) => void;
}) {
  const fixed = useRef({
    rank0: rankOf(getS().xp).i,
    gold: meta.kind !== 'boss' && meta.kind !== 'duel' && list.length >= 6 ? (Math.random() * list.length) | 0 : -1,
  }).current;
  const [run, setRun] = useState<Run>({ i: 0, phase: 'main', hearts: 5, combo: 0, best: 0, xp: 0, first: 0, firstOK: 0, retry: [], hp: list.length });
  const [bossHit, setBossHit] = useState(0);
  const runRef = useRef(run);
  runRef.current = run;

  const q = run.phase === 'main' ? list[run.i] : run.retry[run.i];
  const qkey = run.phase + ':' + run.i;
  const total = list.length + (run.phase === 'retry' ? run.retry.length : 0);
  const pos = run.phase === 'main' ? run.i : list.length + run.i;
  const firstTry = run.phase === 'main';
  const isGold = firstTry && run.i === fixed.gold;

  /** 답을 채점에 반영하고 얻은 XP 를 돌려준다 */
  const answer = (ok: boolean, opened: number): number => {
    const r = { ...runRef.current, retry: runRef.current.retry.slice() };
    let gain = 0;
    let ghostCaught = false;
    if (ok) {
      r.combo++;
      r.best = Math.max(r.best, r.combo);
      gain = firstTry ? (q.t === 'dt' ? detectiveXP(opened) : 10) : 5;
      if (r.combo >= 3) gain += 2;
      if (isGold) gain *= 2;
      if (meta.kind === 'boss' && r.hp > 0) { r.hp--; setBossHit((h) => h + 1); }
      if (isGhost(getS(), q.id)) { gain += 5; ghostCaught = true; }
      if (firstTry) r.firstOK++;
    } else {
      r.combo = 0;
      if (meta.kind !== 'duel') {
        if (firstTry) r.hearts--;
        r.retry.push(q);
      }
    }
    if (firstTry) r.first++;
    r.xp += gain;
    update((s) => {
      const d = dailyOf(s);
      if (ok) {
        if (ghostCaught) { delete s.ghost[q.id]; s.caught = (s.caught || 0) + 1; }
        if (isSaryo(q)) d.saryo++;
        d.combo = Math.max(d.combo, r.combo);
        if (firstTry) s.done[q.id] = 1;
        if ((meta.kind === 'wrong' || !firstTry) && s.wrong[q.id]) {
          s.wrong[q.id]--;
          if (s.wrong[q.id] <= 0) delete s.wrong[q.id];
        }
      } else {
        s.wrong[q.id] = meta.kind === 'wrong' ? 2 : (s.wrong[q.id] || 0) + 1;
        if (s.ghost[q.id] == null) s.ghost[q.id] = dayNumber();
      }
      s.xp += gain;
      bumpStreak(s);
    });
    if (ghostCaught) setTimeout(() => toast('오답 유령 퇴치! +5 XP'), 10);
    if (ok && (r.combo === 5 || r.combo === 10)) toast(r.combo + '연속 정답! 이대로 쭉!');
    sfx(ok ? (meta.kind === 'boss' ? 'hit' : 'ok') : 'bad');
    if (!ok) buzz(120);
    r.xp += checkQuests();
    setRun(r);
    return gain;
  };

  const next = () => {
    const r = runRef.current;
    const finish = (outOfHearts: boolean) =>
      onFinish({ meta, xp: r.xp, first: r.first, firstOK: r.firstOK, best: r.best, outOfHearts, hp: r.hp, total: list.length, rank0: fixed.rank0 });
    if (r.hearts <= 0 && r.phase === 'main') return finish(true);
    const i = r.i + 1;
    if (r.phase === 'main' && i >= list.length) {
      if (r.retry.length) return setRun({ ...r, phase: 'retry', i: 0 });
      return finish(false);
    }
    if (r.phase === 'retry' && i >= r.retry.length) return finish(false);
    setRun({ ...r, i });
  };

  return (
    <>
      <div className="wrap">
        <div className="lhead">
          <button className="icon-btn" id="qx" aria-label="그만하기" onClick={onQuit}><Icon.x /></button>
          <Bar p={pos / total} />
          {meta.kind === 'duel'
            ? <span className="vs">{run.firstOK}점</span>
            : <span className="hearts" aria-label={'하트 ' + run.hearts}><Icon.heart />{run.hearts}</span>}
        </div>
        <div className="qbox qhead">
          {meta.kind === 'boss' && (
            <div className={'boss' + (bossHit ? ' hit' : '')} key={'boss' + bossHit}>
              <div className="bh">사료 보스<span>체력 {run.hp} / {list.length}</span></div>
              <Bar p={run.hp / list.length} />
            </div>
          )}
          <span className={'qtype' + (q.t === 'dt' ? ' dt' : '')}>{labelOf(q)}</span>
          {run.phase === 'retry' && <span className="retry-tag">다시 한 번!</span>}
          {isGold && <span className="gold-tag">황금 문제 · XP 2배</span>}
          {isGhost(getS(), q.id) && <span className="ghost-tag">오답 유령이 나타났다! 잡으면 +5 XP</span>}
          {run.combo >= 3 && <span className="combo">{run.combo}연속 정답{run.combo >= 10 ? ' · 불붙었다!' : ''}</span>}
        </div>
      </div>
      <Stage key={qkey} q={q} onAnswer={answer} onNext={next} />
    </>
  );
}

interface Checked { ok: boolean; gain: number; praise: string }

/** 문제 한 개. 문제가 바뀌면 key 가 바뀌어 새로 그려진다. */
function Stage({ q, onAnswer, onNext }: { q: Question; onAnswer: (ok: boolean, opened: number) => number; onNext: () => void }) {
  const [prep] = useState(() => prepare(q));
  const [sel, setSel] = useState<Sel>(null);
  const [opened, setOpened] = useState(0);
  const [checked, setChecked] = useState<Checked | null>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => { window.scrollTo?.(0, 0); }, []);
  useEffect(() => { if (checked) nextBtn.current?.focus(); }, [checked]);

  const check = (value: Sel) => {
    if (checked) return;
    let ok = false;
    switch (q.t) {
      case 'mc': case 'dt': case 'ch': case 'ox': ok = value === q.a; break;
      case 'bl': ok = value === prep.ans; break;
      case 'fk': ok = value === prep.fkIdx; break;
      case 'pr': ok = value === true; break;
      case 'od': ok = Array.isArray(value) && value.every((v, i) => v === i); break;
    }
    const gain = onAnswer(ok, opened);
    setSel(value);
    setChecked({ ok, gain, praise: pick(PRAISE) });
  };

  const canCheck = sel != null && (q.t !== 'od' || (Array.isArray(sel) && sel.length === q.items.length));

  // 키보드: 1~4 보기 고르기, O/X, Enter 확인·계속
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter') {
      if ((e.target as HTMLElement | null)?.tagName === 'BUTTON') return; // 버튼이 Enter 를 직접 받음
      if (checked) onNext();
      else if (canCheck) check(sel);
      return;
    }
    if (checked) return;
    if (q.t === 'ox') {
      const k = e.key.toLowerCase();
      if (k === 'o' || k === '1') setSel(true);
      else if (k === 'x' || k === '2') setSel(false);
    } else if (q.t === 'mc' || q.t === 'bl' || q.t === 'dt' || q.t === 'ch') {
      const n = +e.key;
      if (n >= 1 && n <= prep.opts.length) setSel(prep.opts[n - 1]);
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  let body: React.ReactNode = null;
  const optsProps = { sel, checked: !!checked, onPick: (v: string) => setSel(v) };
  switch (q.t) {
    case 'mc':
      body = <><SourcesOf q={q} /><p className="qtext">{q.q}</p><Options {...optsProps} opts={prep.opts} right={q.a} /></>;
      break;
    case 'ox':
      body = <><SourcesOf q={q} /><p className="qtext">{q.s}</p><OXButtons sel={sel} checked={!!checked} answer={q.a} onPick={setSel} /></>;
      break;
    case 'bl':
      body = <><BlankView q={q} prep={prep} sel={sel} checked={!!checked} /><Options {...optsProps} opts={prep.opts} right={prep.ans!} /></>;
      break;
    case 'pr':
      body = <PairsView q={q} prep={prep} checked={!!checked} onDone={(perfect) => check(perfect)} />;
      break;
    case 'od':
      body = <OrderView q={q} prep={prep} pick={Array.isArray(sel) ? sel : []} setPick={(p) => setSel(p)} checked={!!checked} />;
      break;
    case 'fk':
      body = <FakeView q={q} prep={prep} sel={sel} checked={!!checked} ok={!!checked?.ok} onPick={(k) => setSel(k)} />;
      break;
    case 'ch':
      body = <><ChatView q={q} checked={!!checked} /><Options {...optsProps} opts={prep.opts} right={q.a} /></>;
      break;
    case 'dt': {
      const left = prep.clues - opened;
      body = (
        <>
          <DetectiveView text={resolveSrc(q.src).text} opened={checked ? prep.clues : opened} />
          <div className="clue">
            <button className="btn" id="clue" disabled={!left || !!checked} onClick={() => setOpened((o) => Math.min(prep.clues, o + 1))}>
              {left ? `단서 열기 (${left})` : '단서를 다 열었어요'}
            </button>
            <small id="clue-x">지금 맞히면 {detectiveXP(opened)} XP</small>
          </div>
          <p className="qtext">{q.q}</p>
          <Options {...optsProps} opts={prep.opts} right={q.a} />
        </>
      );
      break;
    }
  }

  const answerText = (() => {
    switch (q.t) {
      case 'mc': case 'dt': case 'ch': return q.a;
      case 'fk': return '「' + q.fake + '」 → 원래는 「' + q.orig + '」';
      case 'ox': return q.a ? 'O (맞는 말)' : 'X (틀린 말)';
      case 'bl': return prep.ans;
      case 'pr': return q.pairs.map((p) => p[0] + ' – ' + p[1]).join(' / ');
      case 'od': return q.items.join(' → ');
    }
  })();
  const dtSrc = q.t === 'dt' ? resolveSrc(q.src) : null;

  return (
    <>
      <div className="wrap stage" data-qid={q.id}>
        <div className="qbox qbody">{body}</div>
      </div>
      <div className={'foot' + (checked ? (checked.ok ? ' ok' : ' bad') : '')} id="foot" role="region" aria-label="채점" aria-live="polite">
        <div className="in">
          {!checked ? (
            <button className="btn primary full" id="chk" disabled={q.t === 'pr' || !canCheck} onClick={() => check(sel)}>
              {q.t === 'pr' ? '짝을 모두 맞추면 넘어가요' : '확인'}
            </button>
          ) : (
            <>
              <div className="fb-h">{checked.ok ? checked.praise + (checked.gain ? ` +${checked.gain} XP` : '') : '아쉬워요'}</div>
              {(!checked.ok || q.t === 'dt' || q.t === 'fk' || q.t === 'ch') && <p className="fb-a">정답: {answerText}</p>}
              {dtSrc && <p className="fb-src">이 사료는 「{dtSrc.title.replace(/^\([가-힣]\)\s*/, '')}」{dtSrc.from ? ' · ' + dtSrc.from : ''}</p>}
              <p className="fb-e">{q.e || ''}</p>
              <button ref={nextBtn} className={'btn full ' + (checked.ok ? 'ok' : 'bad')} id="nx" onClick={onNext}>계속</button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
