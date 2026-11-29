// 화면 전환을 맡는 뿌리 컴포넌트
import { useCallback, useEffect, useRef, useState } from 'react';
import { Home, type SpecialNode } from './screens/Home';
import { Concept, DuelIntro, Empty } from './screens/Misc';
import { NewsBook } from './screens/NewsBook';
import { Blitz } from './screens/Blitz';
import { DuelEnd, LessonEnd, type EndSummary } from './screens/Ends';
import { Lesson, type LessonResult } from './lesson/Lesson';
import { Toaster } from './components/Toaster';
import { UNIT_BY_ID, type UnitInfo } from './content';
import { getS, update } from './store';
import { checkQuests, dailyOf, nextUnit, rankOf, unitProgress } from './game';
import {
  SPECIAL_TITLE, duelSet, hashDuel, specialLesson, unitLesson,
  type DuelFrom, type LessonMeta, type SpecialKind,
} from './modes';
import { newSeed } from './lib/util';
import type { Question } from './types';

type View =
  | { v: 'home'; sheet: string | null }
  | { v: 'concept'; unitId: string; thenPractice: boolean }
  | { v: 'lesson'; list: Question[]; meta: LessonMeta; n: number }
  | { v: 'end'; r: EndSummary }
  | { v: 'duelEnd'; meta: LessonMeta; score: number; total: number; xp: number }
  | { v: 'blitz' }
  | { v: 'news' }
  | { v: 'duel'; fr: DuelFrom | null; seed: string }
  | { v: 'empty'; title: string; text: string };

const HOME: View = { v: 'home', sheet: null };

export function App() {
  const [view, setView] = useState<View>(() => {
    const fr = hashDuel();
    return fr ? { v: 'duel', fr, seed: fr.seed } : HOME;
  });
  const lessonN = useRef(0);
  const viewRef = useRef(view);
  viewRef.current = view;

  // 폰의 뒤로 가기: 홈이 아닌 화면에서는 앱을 닫지 않고 홈으로 돌아온다.
  // 홈을 떠날 때 기록을 하나만 쌓아 두고, 뒤로 가기가 오면 홈으로 간다.
  const go = useCallback((next: View) => {
    if (next.v !== 'home' && !history.state?.saryogil) history.pushState({ saryogil: 1 }, '');
    setView(next);
  }, []);
  useEffect(() => {
    const onPop = () => { if (viewRef.current.v !== 'home') setView(HOME); };
    const onHash = () => {
      const fr = hashDuel();
      const cur = viewRef.current.v;
      if (fr && cur !== 'lesson' && cur !== 'blitz') go({ v: 'duel', fr, seed: fr.seed });
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onHash);
    return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('hashchange', onHash); };
  }, [go]);

  const home = useCallback(() => go(HOME), [go]);
  const startLesson = (list: Question[], meta: LessonMeta) => go({ v: 'lesson', list, meta, n: ++lessonN.current });
  const practice = (u: UnitInfo) => {
    if (!getS().seen[u.id]) return openConcept(u, true);
    startLesson(unitLesson(u), { kind: 'unit', unitId: u.id });
  };
  const openConcept = (u: UnitInfo, thenPractice: boolean) => {
    update((s) => { s.seen[u.id] = 1; });
    go({ v: 'concept', unitId: u.id, thenPractice });
  };
  const special = (k: SpecialKind) => {
    const list = specialLesson(k);
    if (!list.length) {
      if (k === 'ghost') return go({ v: 'empty', title: '유령이 없어요', text: '오늘 틀린 문제는 내일 유령이 되어 나타나요.' });
      return go({ v: 'empty', title: '오답 노트가 비어 있어요', text: '틀린 문제가 생기면 여기에 모여요.' });
    }
    startLesson(list, { kind: k, title: SPECIAL_TITLE[k] });
  };
  const onSpecial = (k: SpecialNode) => {
    if (k === 'blitz') return go({ v: 'blitz' });
    if (k === 'news') return go({ v: 'news' });
    if (k === 'duel') return go({ v: 'duel', fr: null, seed: newSeed() });
    special(k);
  };

  const finish = (r: LessonResult) => {
    if (r.meta.kind === 'duel') {
      update((s) => { dailyOf(s).lessons++; });
      checkQuests();
      return setView({ v: 'duelEnd', meta: r.meta, score: r.firstOK, total: r.total, xp: r.xp });
    }
    if (!r.outOfHearts) {
      update((s) => { dailyOf(s).lessons++; });
      checkQuests();
    }
    const u = r.meta.unitId ? UNIT_BY_ID[r.meta.unitId] : null;
    let fresh: UnitInfo | null = null;
    if (u && unitProgress(u).p >= 1 && !getS().news[u.id]) {
      update((s) => { s.news[u.id] = 1; });
      fresh = u;
    }
    setView({
      v: 'end',
      r: {
        meta: r.meta,
        xp: r.xp,
        acc: r.first ? Math.round((r.firstOK / r.first) * 100) : 0,
        best: r.best,
        outOfHearts: r.outOfHearts,
        slain: r.meta.kind === 'boss' && r.hp <= 0,
        promoted: rankOf(getS().xp).i > r.rank0,
        fresh,
        next: nextUnit(),
      },
    });
  };

  let screen: React.ReactNode;
  switch (view.v) {
    case 'home':
      screen = (
        <Home
          sheet={view.sheet ? UNIT_BY_ID[view.sheet] : null}
          onOpenUnit={(u) => setView({ v: 'home', sheet: u.id })}
          onCloseSheet={() => setView(HOME)}
          onConcept={(u) => openConcept(u, false)}
          onPractice={practice}
          onSpecial={onSpecial}
          onHunt={() => special('ghost')}
        />
      );
      break;
    case 'concept': {
      const u = UNIT_BY_ID[view.unitId];
      screen = <Concept u={u} thenPractice={view.thenPractice} onBack={home} onPractice={() => startLesson(unitLesson(u), { kind: 'unit', unitId: u.id })} />;
      break;
    }
    case 'lesson':
      screen = <Lesson key={view.n} list={view.list} meta={view.meta} onQuit={home} onFinish={finish} />;
      break;
    case 'end': {
      const m = view.r.meta;
      const u = m.unitId ? UNIT_BY_ID[m.unitId] : null;
      screen = (
        <LessonEnd
          r={view.r}
          onAgain={() => (u ? startLesson(unitLesson(u), m) : special(m.kind as SpecialKind))}
          onNext={() => {
            const nu = view.r.next;
            if (nu && u && nu.id !== u.id) go({ v: 'home', sheet: nu.id });
            else home();
          }}
        />
      );
      break;
    }
    case 'duelEnd':
      screen = <DuelEnd meta={view.meta} score={view.score} total={view.total} xp={view.xp} onNew={() => go({ v: 'duel', fr: null, seed: newSeed() })} onHome={home} />;
      break;
    case 'blitz':
      screen = <Blitz onQuit={home} onHome={home} />;
      break;
    case 'news':
      screen = <NewsBook onBack={home} />;
      break;
    case 'duel':
      screen = (
        <DuelIntro
          fr={view.fr}
          onHome={() => { if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); home(); }}
          onStart={() => startLesson(duelSet(view.seed), { kind: 'duel', title: '친구 대결', seed: view.seed, fr: view.fr })}
        />
      );
      break;
    case 'empty':
      screen = <Empty title={view.title} text={view.text} onHome={home} />;
      break;
  }
  return <>{screen}<Toaster /></>;
}
