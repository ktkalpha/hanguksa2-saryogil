// 홈: 계급·퀘스트·유령, 그리고 단원 경로
import { useEffect, useRef } from 'react';
import { Bar, Ring, TopBar } from '../components/TopBar';
import { Icon } from '../components/Icons';
import { ALLQ, PARTS, SARYO_COUNT, UNITS, isSaryo, type UnitInfo } from '../content';
import { useProgress } from '../store';
import { QUESTS, QUEST_REWARD, dailyView, ghostsActive, ghostsWaiting, nextUnit, rankOf, unitProgress, wrongIds } from '../game';

export type SpecialNode = 'fake' | 'chat' | 'blitz' | 'boss' | 'duel' | 'news' | 'mix' | 'wrong';

const OFF = [0, 56, 84, 56, 0, -56, -84, -56];

export function Home({ sheet, onOpenUnit, onCloseSheet, onConcept, onPractice, onSpecial, onHunt }: {
  sheet: UnitInfo | null;
  onOpenUnit: (u: UnitInfo) => void;
  onCloseSheet: () => void;
  onConcept: (u: UnitInfo) => void;
  onPractice: (u: UnitInfo) => void;
  onSpecial: (k: SpecialNode) => void;
  onHunt: () => void;
}) {
  const s = useProgress();
  const tot = ALLQ.length;
  const dn = ALLQ.filter((q) => s.done[q.id]).length;
  const nu = nextUnit(s);
  const r = rankOf(s.xp);
  const d = dailyView(s);
  const allQuests = d.got.length === QUESTS.length;
  const ga = ghostsActive(s).length;
  const gw = ghostsWaiting(s).length;
  const nowRef = useRef<HTMLButtonElement>(null);

  let k = 0;
  const specials: { k: SpecialNode; disc: React.ReactNode; lbl: string; x: number }[] = [
    { k: 'fake', disc: <>가짜<br />사료</>, lbl: '조작된 낱말 찾기', x: -56 },
    { k: 'chat', disc: '단톡방', lbl: '누가 한 말일까?', x: 0 },
    { k: 'blitz', disc: <>번개<br />O/X</>, lbl: '60초 타임어택' + (s.blitz ? ` · 최고 ${s.blitz}개` : ''), x: 56 },
    { k: 'boss', disc: <>사료<br />보스</>, lbl: '보스 체력 깎기 · 사료 12문제', x: 84 },
    { k: 'duel', disc: <>친구<br />대결</>, lbl: '같은 10문제로 겨루기', x: 56 },
    { k: 'news', disc: <>신문<br />도감</>, lbl: `호외 ${UNITS.filter((u) => s.news[u.id]).length} / ${UNITS.length}`, x: 0 },
    { k: 'mix', disc: '종합', lbl: '전 범위 15문제', x: -56 },
    { k: 'wrong', disc: '오답', lbl: `오답 노트 (${wrongIds(s).length})`, x: -84 },
  ];

  return (
    <div className="wrap">
      <TopBar />
      <section className="head">
        <h1>사료로 걷는 <em>한국사2</em></h1>
        <p>64~133쪽 · 선생님 강조 카드 + 교과서 사료 {SARYO_COUNT}문제</p>
        <Bar p={dn / tot} />
        <div className="prog-row"><span>익힌 문제 {dn} / {tot}</span><span>{Math.round((dn / tot) * 100)}%</span></div>
        <div className="rank">
          <span className="seal2">{r.seal}</span>
          <div className="rk">
            <b>{r.name}</b>
            <Bar p={r.p} />
            <small>{r.next ? `다음 계급 「${r.next}」까지 ${r.need} XP` : '가장 높은 계급이에요!'}</small>
          </div>
        </div>
        <div className="quest">
          <h3>오늘의 퀘스트<small>{allQuests ? '오늘 퀘스트를 다 깼어요!' : '하나에 +' + QUEST_REWARD + ' XP'}</small></h3>
          {QUESTS.map((q) => {
            const v = Math.min(d[q.k], q.g);
            const ok = d.got.includes(q.id);
            return (
              <div key={q.id} className={'qrow' + (ok ? ' ok' : '')}>
                <span>{q.t}</span><em>{ok ? '완료' : v + ' / ' + q.g}</em><Bar p={v / q.g} />
              </div>
            );
          })}
        </div>
        {ga > 0 ? (
          <div className="ghost">
            <span className="gh"><Icon.ghost /></span>
            <div>
              <b>오답 유령 {ga}마리 출몰!</b>
              <small>전에 틀린 문제가 유령이 됐어요. 잡으면 하나에 +5 XP{s.caught ? ` · 지금까지 ${s.caught}마리 퇴치` : ''}</small>
            </div>
            <button className="btn" id="hunt" onClick={onHunt}>퇴치하기</button>
          </div>
        ) : gw > 0 ? <p className="ghost-note">오늘 틀린 문제 {gw}개는 내일 오답 유령으로 나타나요.</p> : null}
        <div className="btns">
          <button className="btn primary" id="go" onClick={() => onOpenUnit(nu || UNITS[0])}>{nu ? '이어서 학습' : '다시 복습'}</button>
          <button className="btn" id="mix" onClick={() => onSpecial('mix')}>종합 복습</button>
        </div>
      </section>

      {PARTS.map((p, pi) => (
        <div key={pi}>
          <div className="part"><b>{pi + 1}부</b><h2>{p.title}</h2><span>{p.pages}</span></div>
          <div className="path">
            {p.units.map((pu) => {
              const u = UNITS.find((x) => x.id === pu.id)!;
              const g = unitProgress(u, s);
              const cls = g.p >= 1 ? 'done' : nu && nu.id === u.id ? 'now' : '';
              return (
                <button
                  key={u.id}
                  ref={cls === 'now' ? nowRef : undefined}
                  className={'node ' + cls}
                  style={{ transform: `translateX(${OFF[k++ % 8]}px)` }}
                  data-u={u.id}
                  aria-label={`${u.no}단원 ${u.title}, ${g.n}/${g.t}`}
                  onClick={() => onOpenUnit(u)}
                >
                  {cls === 'now' && <span className="now-tag">지금!</span>}
                  <span className="ring"><Ring p={g.p} color={g.p >= 1 ? 'var(--ok)' : 'var(--gold)'} /><span className="disc">{u.no}</span></span>
                  <span className="lbl">{u.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="part"><b>끝</b><h2>마무리 도장 깨기</h2></div>
      <div className="path">
        {specials.map((x) => (
          <button key={x.k} className="node special" data-sp={x.k} style={{ transform: `translateX(${x.x}px)` }} onClick={() => onSpecial(x.k)}>
            <span className="ring"><span className="disc">{x.disc}</span></span>
            <span className="lbl">{x.lbl}</span>
          </button>
        ))}
      </div>
      <p className="legend">사료 탐정 문제는 가려진 낱말을 하나씩 열어 볼 수 있어요.<br />덜 열고 맞힐수록 XP가 커져요. 황금 문제는 XP 2배!</p>

      {sheet && <UnitSheet u={sheet} onClose={onCloseSheet} onConcept={onConcept} onPractice={onPractice} />}
    </div>
  );
}

function UnitSheet({ u, onClose, onConcept, onPractice }: { u: UnitInfo; onClose: () => void; onConcept: (u: UnitInfo) => void; onPractice: (u: UnitInfo) => void }) {
  const s = useProgress();
  const g = unitProgress(u, s);
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    primary.current?.focus();
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="scrim" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={u.title}>
        <p className="meta">{PARTS[u.part].title} · {u.no}단원</p>
        <h3>{u.title}</h3>
        <Bar p={g.p} />
        <p className="meta">익힌 문제 {g.n} / {g.t} · 사료 문제 {u.questions.filter(isSaryo).length}개</p>
        <div className="btns">
          <button className="btn" id="sc-c" onClick={() => onConcept(u)}>개념 카드</button>
          <button className="btn primary" id="sc-p" ref={primary} onClick={() => onPractice(u)}>연습하기</button>
        </div>
      </div>
    </div>
  );
}
