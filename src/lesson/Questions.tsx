// 문제 유형별 화면
import { useState } from 'react';
import { MaskedSaryo, Saryo, SaryoPaper } from '../components/Saryo';
import { resolveSrc } from '../content';
import type { BlankQ, ChatQ, FakeQ, OrderQ, PairQ, Question } from '../types';
import type { Prep } from './prepare';

export type Sel = string | boolean | number | number[] | null;

interface OptsProps {
  opts: string[];
  sel: Sel;
  checked: boolean;
  right: string;
  onPick: (v: string) => void;
}

export function Options({ opts, sel, checked, right, onPick }: OptsProps) {
  return (
    <div className="opts">
      {opts.map((o, i) => {
        let cls = 'opt';
        if (sel === o) cls += ' sel';
        if (checked) {
          if (o === right) cls += ' right';
          else if (sel === o) cls += ' wrong';
        }
        return (
          <button key={o + i} className={cls} data-i={i} onClick={() => !checked && onPick(o)}>
            <span className="k">{i + 1}</span>
            <span>{o}</span>
          </button>
        );
      })}
    </div>
  );
}

export function OXButtons({ sel, checked, answer, onPick }: { sel: Sel; checked: boolean; answer?: boolean; onPick: (v: boolean) => void }) {
  return (
    <div className="ox">
      {[true, false].map((v) => {
        let cls = 'opt';
        if (sel === v) cls += ' sel';
        if (checked && answer != null) {
          if (v === answer) cls += ' right';
          else if (sel === v) cls += ' wrong';
        }
        return (
          <button key={String(v)} className={cls} data-v={v ? 1 : 0} aria-label={v ? '맞다' : '틀리다'} onClick={() => !checked && onPick(v)}>
            {v ? 'O' : 'X'}
          </button>
        );
      })}
    </div>
  );
}

/** mc 의 사료(하나 또는 여럿) */
export function SourcesOf({ q }: { q: Question }) {
  if (!('src' in q) || !q.src || q.t === 'dt' || q.t === 'fk') return null;
  const list = Array.isArray(q.src) ? q.src : [q.src];
  return <>{list.map((r, i) => <Saryo key={i} src={resolveSrc(r)} />)}</>;
}

export function BlankView({ q, prep, sel, checked }: { q: BlankQ; prep: Prep; sel: Sel; checked: boolean }) {
  const gap = <span className="gap" id="gap">{checked ? prep.ans : typeof sel === 'string' ? sel : '?'}</span>;
  const sent = <>{prep.before}{gap}{prep.after}</>;
  return q.srcTitle ? (
    <>
      <p className="qtext">사료의 빈칸에 들어갈 말은?</p>
      <SaryoPaper title={q.srcTitle} from={q.srcFrom}>{sent}</SaryoPaper>
    </>
  ) : (
    <>
      <p className="qtext">빈칸에 알맞은 말은?</p>
      <p className="blk-sent">{sent}</p>
    </>
  );
}

export function DetectiveView({ text, opened }: { text: string; opened: number }) {
  return <MaskedSaryo text={text} opened={opened} />;
}

/** 짝 맞추기: 다 맞추면 onDone(한 번도 안 틀렸는지) */
export function PairsView({ q, prep, checked, onDone }: { q: PairQ; prep: Prep; checked: boolean; onDone: (perfect: boolean) => void }) {
  const [selL, setSelL] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [miss, setMiss] = useState(0);
  const [shake, setShake] = useState<{ l: number; r: number; n: number } | null>(null);

  const tapRight = (r: number) => {
    if (checked || selL == null || done.includes(r)) return;
    if (r === selL) {
      const nd = [...done, r];
      setDone(nd);
      setSelL(null);
      if (nd.length === q.pairs.length) onDone(miss === 0);
    } else {
      setMiss((m) => m + 1);
      setShake({ l: selL, r, n: Date.now() });
      setTimeout(() => setShake(null), 400);
    }
  };
  const cls = (side: 'l' | 'r', i: number) => {
    let c = 'opt';
    if (done.includes(i)) c += ' done';
    if (side === 'l' && selL === i) c += ' sel';
    if (shake && shake[side] === i) c += ' shake wrong';
    return c;
  };
  return (
    <>
      <p className="qtext">{q.q || '짝을 맞추세요.'}</p>
      <div className="pairs">
        <div className="col">
          {prep.left.map((i) => (
            <button key={'l' + i + (shake?.n ?? '')} className={cls('l', i)} data-l={i} onClick={() => !checked && !done.includes(i) && setSelL(i)}>
              {q.pairs[i][0]}
            </button>
          ))}
        </div>
        <div className="col">
          {prep.right.map((i) => (
            <button key={'r' + i + (shake?.n ?? '')} className={cls('r', i)} data-r={i} onClick={() => tapRight(i)}>
              {q.pairs[i][1]}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export function OrderView({ q, prep, pick, setPick, checked }: { q: OrderQ; prep: Prep; pick: number[]; setPick: (p: number[]) => void; checked: boolean }) {
  return (
    <>
      <p className="qtext">{q.q}</p>
      <div className="slots" id="slots">
        {q.items.map((_, i) => {
          const v = pick[i];
          let c = 'slot';
          if (v != null) c += ' fill';
          if (checked) c += v === i ? ' right' : ' wrong';
          return (
            <button key={i} className={c} disabled={v == null || checked} onClick={() => setPick(pick.filter((_, k) => k !== i))}>
              {v == null ? '' : q.items[v]}
            </button>
          );
        })}
      </div>
      <div className="chips" id="chips">
        {prep.order.map((i) => (
          <button key={i} className={'chip' + (pick.includes(i) ? ' used' : '')} data-c={i} onClick={() => !checked && !pick.includes(i) && setPick([...pick, i])}>
            {q.items[i]}
          </button>
        ))}
      </div>
    </>
  );
}

export function FakeView({ q, prep, sel, checked, ok, onPick }: { q: FakeQ; prep: Prep; sel: Sel; checked: boolean; ok: boolean; onPick: (k: number) => void }) {
  let k = 0;
  return (
    <>
      <p className="qtext">이 사료에서 딱 한 곳이 조작됐어요. 가짜 낱말을 찾아 누르세요.</p>
      <SaryoPaper title={q.src.title} from={q.src.from} className="fk">
        {prep.tokens.map((t, ti) => {
          if (t.sp) return ' ';
          const i = k++;
          let c = 'tok';
          const isFake = i === prep.fkIdx;
          if (checked && isFake) c += ' caught';
          else if (sel === i) c += checked && !ok ? ' wrong' : ' sel';
          return (
            <span
              key={ti}
              className={c}
              role="button"
              tabIndex={0}
              data-k={i}
              onClick={() => !checked && onPick(i)}
              onKeyDown={(e) => { if (!checked && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick(i); } }}
            >
              {t.w}
              {checked && isFake && <span className="orig">{q.orig}</span>}
            </span>
          );
        })}
      </SaryoPaper>
    </>
  );
}

export function ChatView({ q, checked }: { q: ChatQ; checked: boolean }) {
  return (
    <>
      <p className="qtext">단톡방의 ‘???’는 누구일까요?</p>
      <div className="chat">
        <span className="room">{q.room}</span>
        {q.m.map(([who, t], i) => (
          <div key={i} className={'msg' + (who === '?' ? ' me' : '')}>
            <b className="who">{who === '?' ? (checked ? q.a : '???') : who}</b>
            <span className="bub">{t}</span>
          </div>
        ))}
        <small className="chat-note">사료와 교과서 내용으로 꾸민 대화예요</small>
      </div>
    </>
  );
}
