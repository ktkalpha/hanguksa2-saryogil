// 개념 카드, 친구 대결 안내, 빈 화면
import { useEffect, useState } from 'react';
import { Icon } from '../components/Icons';
import { TopBar } from '../components/TopBar';
import { CardView } from '../components/CardView';
import { unitCards, type UnitInfo } from '../content';
import type { DuelFrom } from '../modes';

export function Concept({ u, thenPractice, onBack, onPractice }: { u: UnitInfo; thenPractice: boolean; onBack: () => void; onPractice: () => void }) {
  const [hide, setHide] = useState(true);
  const [round, setRound] = useState(0); // 가리기를 바꾸면 펼친 칸도 다시 닫힘
  useEffect(() => { window.scrollTo?.(0, 0); }, []);
  return (
    <div className="wrap">
      <div className="subhead">
        <button className="icon-btn" id="bk" aria-label="뒤로" onClick={onBack}><Icon.back /></button>
        <h2>{u.title}</h2>
        <button className="icon-btn" id="tg" aria-label="빈칸 가리기 켜고 끄기" aria-pressed={hide} onClick={() => { setHide((h) => !h); setRound((r) => r + 1); }}>
          <Icon.eye />
        </button>
      </div>
      <p className="tip">파란 칸을 누르면 답이 보여요. 눈 단추로 전부 가리고 외워 보기!</p>
      <div className={'cards' + (hide ? ' hideall' : '')} id="cds" key={round}>
        {unitCards(u).map((c, i) => <CardView key={i} card={c} />)}
      </div>
      <div style={{ marginTop: 18 }}>
        <button className="btn primary full" id="pr" onClick={onPractice}>{thenPractice ? '이제 연습하기' : '연습하기'}</button>
      </div>
    </div>
  );
}

export function DuelIntro({ fr, onHome, onStart }: { fr: DuelFrom | null; onHome: () => void; onStart: () => void }) {
  useEffect(() => { window.scrollTo?.(0, 0); }, []);
  return (
    <div className="wrap">
      <TopBar />
      <div className="end">
        <h2>{fr ? '대결 신청이 왔어요!' : '친구 대결'}</h2>
        <p className="hand">{fr ? `친구가 10문제 중 ${fr.score}개를 맞혔어요. 이길 수 있을까요?` : '같은 10문제를 친구에게 보내서 점수를 겨뤄요.'}</p>
        <div className="miss"><div>첫 시도에 맞힌 개수가 점수예요. 하트는 줄지 않고, 다시 풀기도 없어요.<br />끝나면 내 점수가 담긴 대결 링크가 나와요.</div></div>
        <div className="btns" style={{ width: '100%' }}>
          <button className="btn" id="bk" onClick={onHome}>홈으로</button>
          <button className="btn primary" id="st" onClick={onStart}>대결 시작</button>
        </div>
      </div>
    </div>
  );
}

export function Empty({ title, text, onHome }: { title: string; text: string; onHome: () => void }) {
  return (
    <div className="wrap">
      <TopBar />
      <div className="empty">
        <h2>{title}</h2>
        <p>{text}</p>
        <button className="btn primary" id="bk" onClick={onHome}>홈으로</button>
      </div>
    </div>
  );
}
