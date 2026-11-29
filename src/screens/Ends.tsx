// 레슨이 끝난 뒤 화면들
import { useEffect } from 'react';
import { NewsCard } from './NewsBook';
import { UNIT_BY_ID, type UnitInfo } from '../content';
import { getS, streakNow } from '../store';
import { rankOf } from '../game';
import { confetti } from '../lib/confetti';
import { sfx } from '../lib/sfx';
import { toast } from '../lib/toast';
import { duelLink, type LessonMeta } from '../modes';
import { Icon } from '../components/Icons';

export interface EndSummary {
  meta: LessonMeta;
  xp: number;
  acc: number;
  best: number;
  outOfHearts: boolean;
  slain: boolean;
  promoted: boolean;
  fresh: UnitInfo | null; // 새로 실린 호외
  next: UnitInfo | null; // 다음에 할 단원
}

export function LessonEnd({ r, onAgain, onNext }: { r: EndSummary; onAgain: () => void; onNext: () => void }) {
  const boss = r.meta.kind === 'boss';
  const u = r.meta.unitId ? UNIT_BY_ID[r.meta.unitId] : null;
  const celebrate = !r.outOfHearts && (r.acc >= 80 || r.slain || r.promoted || !!r.fresh);
  useEffect(() => {
    window.scrollTo?.(0, 0);
    if (celebrate) { confetti(); sfx('win'); }
  }, [celebrate]);
  const cheer = boss && !r.outOfHearts
    ? (r.slain ? '사료 보스를 쓰러뜨렸어요! 이제 어떤 사료가 나와도 겁나지 않겠죠.' : '보스가 살아 도망갔어요. 다음엔 꼭!')
    : r.outOfHearts ? '하트를 다 썼어요. 틀린 문제는 오답 노트에 모아 뒀어요.'
      : r.acc === 100 ? '첫 시도에 전부 맞혔어요. 사료가 눈에 익었네요!'
        : r.acc >= 70 ? '거의 다 왔어요. 틀린 건 오답 노트에서 한 번 더!'
          : '괜찮아요. 개념 카드를 한 번 보고 다시 풀어 봐요.';
  const title = r.outOfHearts ? '하트 소진' : r.slain ? '사료 보스 격파!' : (r.meta.title || u?.title) + ' 완료';
  const goNext = !!(r.next && u && r.next.id !== u.id);
  return (
    <div className="wrap">
      <div className="end">
        <h2>{title}</h2>
        {r.promoted && <span className="promo">승진! 「{rankOf(getS().xp).name}」</span>}
        <div className="big">
          <div className="tile x"><b>+{r.xp}</b><span>XP</span></div>
          <div className="tile a"><b>{r.acc}%</b><span>첫 시도 정확도</span></div>
          <div className="tile s"><b>{streakNow()}일</b><span>연속 학습</span></div>
        </div>
        {r.fresh && <><p className="vs">호외요, 호외! 신문 도감에 새 1면이 실렸어요</p><NewsCard u={r.fresh} open big /></>}
        {r.best >= 3 && <p>최고 {r.best}연속 정답</p>}
        <p className="hand">{cheer}</p>
        <div className="btns" style={{ width: '100%' }}>
          <button className="btn" id="again" onClick={onAgain}>{u ? '다시 풀기' : '한 번 더'}</button>
          <button className="btn primary" id="nxu" onClick={onNext}>{goNext ? '다음 단원' : '홈으로'}</button>
        </div>
      </div>
    </div>
  );
}

export function DuelEnd({ meta, score, total, xp, onNew, onHome }: { meta: LessonMeta; score: number; total: number; xp: number; onNew: () => void; onHome: () => void }) {
  const fr = meta.fr;
  const win = !!fr && score > fr.score;
  const tie = !!fr && score === fr.score;
  const link = duelLink(meta.seed!, score);
  useEffect(() => {
    window.scrollTo?.(0, 0);
    if (win || (!fr && score >= 8)) { confetti(); sfx('win'); }
  }, [win, fr, score]);
  const copy = () => {
    const fb = () => {
      const i = document.getElementById('lnk') as HTMLInputElement | null;
      try { i?.focus(); i?.select(); } catch { /* 무시 */ }
      toast('링크를 길게 눌러 복사하세요');
    };
    try { navigator.clipboard.writeText(link).then(() => toast('대결 링크를 복사했어요'), fb); } catch { fb(); }
  };
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  const share = () => {
    navigator.share({ title: '한국사2 사료길 친구 대결', text: `한국사2 사료 대결! 나는 10문제 중 ${score}개 맞혔어. 이길 수 있어?`, url: link }).catch(() => {});
  };
  return (
    <div className="wrap">
      <div className="end">
        <h2>{fr ? (win ? '내가 이겼다!' : tie ? '무승부!' : '아깝게 졌어요') : '대결 점수 ' + score + ' / ' + total}</h2>
        <div className="big">
          <div className="tile x"><b>{score}</b><span>내 점수</span></div>
          <div className="tile a"><b>{fr ? fr.score : '?'}</b><span>친구 점수</span></div>
          <div className="tile s"><b>+{xp}</b><span>XP</span></div>
        </div>
        <p className="hand">
          {fr ? (win ? '친구를 이겼어요! 링크를 다시 보내서 약 올려 볼까요?' : tie ? '막상막하! 한 판 더?' : '이 링크로 복수전을 신청해요.')
            : '이 링크를 친구에게 보내면 같은 10문제로 대결해요.'}
        </p>
        <div className="share">
          <input id="lnk" readOnly value={link} aria-label="대결 링크" onFocus={(e) => e.target.select()} />
          <button className="btn" id="cp" onClick={copy}>복사</button>
          {canShare && <button className="btn primary" aria-label="공유" onClick={share}><Icon.share /></button>}
        </div>
        <div className="btns" style={{ width: '100%' }}>
          <button className="btn" id="nd" onClick={onNew}>새 대결</button>
          <button className="btn primary" id="nxu" onClick={onHome}>홈으로</button>
        </div>
      </div>
    </div>
  );
}
