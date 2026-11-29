// 호외 신문 도감: 단원을 다 익히면 그 시대 신문 1면이 열린다
import { useEffect } from 'react';
import { Icon } from '../components/Icons';
import { NEWS, UNITS, type UnitInfo } from '../content';
import { useProgress } from '../store';

export function NewsCard({ u, open, big }: { u: UnitInfo; open: boolean; big?: boolean }) {
  const n = NEWS[u.id];
  if (!open || !n) {
    return (
      <div className="paper locked">
        <span className="mast">사료길 신문<i>호외</i></span>
        <span className="yr">{u.no}단원</span>
        <b>? ? ?</b>
        <small>{u.title} 단원을 다 익히면 1면이 열려요</small>
      </div>
    );
  }
  return (
    <div className={'paper' + (big ? ' big' : '')}>
      <span className="mast">사료길 신문<i>호외</i></span>
      <span className="yr">{n.year} · {u.no}단원</span>
      <b>{n.headline}</b>
      <small>{n.sub}</small>
    </div>
  );
}

export function NewsBook({ onBack }: { onBack: () => void }) {
  const s = useProgress();
  const n = UNITS.filter((u) => s.news[u.id]).length;
  useEffect(() => { window.scrollTo?.(0, 0); }, []);
  return (
    <div className="wrap">
      <div className="subhead">
        <button className="icon-btn" id="bk" aria-label="뒤로" onClick={onBack}><Icon.back /></button>
        <h2>호외 신문 도감 {n} / {UNITS.length}</h2>
      </div>
      <p className="tip">단원 하나를 다 익힐 때마다 그 시대의 신문 1면이 실려요.</p>
      <div className="news-grid">{UNITS.map((u) => <NewsCard key={u.id} u={u} open={!!s.news[u.id]} />)}</div>
    </div>
  );
}
