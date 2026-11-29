// 번개 O/X: 60초 동안 O/X 를 최대한 많이 맞히기
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icons';
import { Bar } from '../components/TopBar';
import { OXButtons } from '../lesson/Questions';
import { blitzPool } from '../modes';
import { bumpStreak, getS, update } from '../store';
import { checkQuests, dailyOf, rankOf } from '../game';
import { dayNumber, shuffle } from '../lib/util';
import { buzz, sfx } from '../lib/sfx';
import { confetti } from '../lib/confetti';
import type { OXQ } from '../types';

export const BLITZ_SECONDS = 60;

interface Result { score: number; gain: number; best: boolean; promoted: boolean; miss: OXQ[] }

export function Blitz({ onQuit, onHome }: { onQuit: () => void; onHome: () => void }) {
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  if (result) {
    return <BlitzEnd r={result} onAgain={() => { setResult(null); setRound((x) => x + 1); }} onHome={onHome} />;
  }
  return <BlitzRun key={round} onQuit={onQuit} onEnd={setResult} />;
}

function BlitzRun({ onQuit, onEnd }: { onQuit: () => void; onEnd: (r: Result) => void }) {
  const g = useRef({ pool: blitzPool() as OXQ[], i: 0, score: 0, miss: [] as OXQ[], left: BLITZ_SECONDS, run: true, lock: false, rank0: rankOf(getS().xp).i });
  const [, tick] = useState(0);
  const [flash, setFlash] = useState<'' | 'fl-ok' | 'fl-bad'>('');
  const rerender = () => tick((x) => x + 1);

  const end = () => {
    const b = g.current;
    if (!b.run) return;
    b.run = false;
    const gain = b.score * 2;
    const best = b.score > (getS().blitz || 0);
    update((s) => {
      if (best) s.blitz = b.score;
      s.xp += gain;
      bumpStreak(s);
      dailyOf(s).lessons++;
    });
    checkQuests();
    const miss = b.miss.filter((q, i, a) => a.indexOf(q) === i);
    onEnd({ score: b.score, gain, best, promoted: rankOf(getS().xp).i > b.rank0, miss });
  };
  const endRef = useRef(end);
  endRef.current = end;

  useEffect(() => {
    window.scrollTo?.(0, 0);
    const tm = setInterval(() => {
      const b = g.current;
      if (!b.run) return;
      b.left--;
      if (b.left <= 5 && b.left > 0) sfx('tick');
      rerender();
      if (b.left <= 0) endRef.current();
    }, 1000);
    return () => { clearInterval(tm); g.current.run = false; };
  }, []);

  const answer = (v: boolean) => {
    const b = g.current;
    if (!b.run || b.lock) return;
    const q = b.pool[b.i];
    const ok = v === q.a;
    if (ok) { b.score++; sfx('ok'); setFlash('fl-ok'); }
    else {
      b.left = Math.max(0, b.left - 3);
      sfx('bad'); buzz(120); setFlash('fl-bad');
      b.miss.push(q);
      update((s) => {
        s.wrong[q.id] = (s.wrong[q.id] || 0) + 1;
        if (s.ghost[q.id] == null) s.ghost[q.id] = dayNumber();
      });
    }
    b.lock = true;
    rerender();
    setTimeout(() => {
      if (!b.run) return;
      b.lock = false;
      b.i++;
      if (b.i >= b.pool.length) { b.pool = shuffle(b.pool); b.i = 0; }
      setFlash('');
      if (b.left <= 0) return endRef.current();
      rerender();
    }, ok ? 180 : 450);
  };

  // 키보드 O/X
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'o' || k === '1') answer(true);
      else if (k === 'x' || k === '2') answer(false);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const b = g.current;
  return (
    <div className="wrap">
      <div className="lhead">
        <button className="icon-btn" id="qx" aria-label="그만하기" onClick={onQuit}><Icon.x /></button>
        <span className="qtype dt" style={{ flex: 1 }}>번개 O/X · {BLITZ_SECONDS}초</span>
        <span className="hearts" style={{ color: 'var(--gold)' }}><Icon.bolt /><span id="bsc">{b.score}</span></span>
      </div>
      <div className="blz">
        <div className="clock"><Bar p={b.left / BLITZ_SECONDS} /><b id="bs">{Math.max(0, b.left)}</b></div>
        <div className="sc"><span>맞히면 +1, 틀리면 3초 깎여요</span><span>최고 <b>{getS().blitz || 0}</b></span></div>
        <div className={'stmt ' + flash} id="st">{b.pool[b.i].s}</div>
        <OXButtons sel={null} checked={false} onPick={answer} />
      </div>
    </div>
  );
}

function BlitzEnd({ r, onAgain, onHome }: { r: Result; onAgain: () => void; onHome: () => void }) {
  useEffect(() => {
    window.scrollTo?.(0, 0);
    if (r.best || r.promoted) { confetti(); sfx('win'); }
  }, [r]);
  return (
    <div className="wrap">
      <div className="end">
        <h2>{r.best ? '새 기록!' : '시간 끝!'}</h2>
        {r.promoted && <span className="promo">승진! 「{rankOf(getS().xp).name}」</span>}
        <div className="big">
          <div className="tile x"><b>{r.score}</b><span>맞힌 문제</span></div>
          <div className="tile a"><b>+{r.gain}</b><span>XP</span></div>
          <div className="tile s"><b>{getS().blitz}</b><span>최고 기록</span></div>
        </div>
        <p className="hand">{r.best ? '최고 기록을 갈아치웠어요!' : r.score >= 15 ? '손이 빨라요. 기록까지 얼마 안 남았어요!' : '한 판 더 하면 더 빨라질 거예요.'}</p>
        {r.miss.length > 0 && (
          <div className="miss">
            <p style={{ margin: 0, fontWeight: 700, color: 'var(--ink)' }}>틀린 문장 {r.miss.length}개 (오답 노트에 넣었어요)</p>
            {r.miss.map((q) => <div key={q.id}><b>{q.a ? 'O' : 'X'}</b> {q.s}<br /><small>{q.e || ''}</small></div>)}
          </div>
        )}
        <div className="btns" style={{ width: '100%' }}>
          <button className="btn" id="again" onClick={onAgain}>한 판 더</button>
          <button className="btn primary" id="nxu" onClick={onHome}>홈으로</button>
        </div>
      </div>
    </div>
  );
}
