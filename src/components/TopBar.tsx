import { Icon } from './Icons';
import { update, streakNow, useProgress } from '../store';
import { wrongIds } from '../game';
import { ddayText } from '../lib/util';
import { sfx } from '../lib/sfx';

export function TopBar() {
  const s = useProgress();
  const dd = ddayText();
  return (
    <div className="top">
      <span className="stat fire" title="연속 학습일"><Icon.fire />{streakNow(s)}일</span>
      <span className="stat xp" title="경험치"><Icon.xp />{s.xp} XP</span>
      <span className="stat bad" title="오답 노트"><Icon.note />{wrongIds(s).length}</span>
      {dd && <span className="dday">{dd}</span>}
      <button
        className="snd"
        aria-label={'효과음 ' + (s.snd ? '끄기' : '켜기')}
        onClick={() => { update((x) => { x.snd = !x.snd; }); if (!s.snd) sfx('ok'); }}
      >
        {s.snd ? <Icon.snd /> : <Icon.mute />}
      </button>
    </div>
  );
}

export function Ring({ p, color }: { p: number; color: string }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 84 84" aria-hidden>
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--line)" strokeWidth="6" />
      <circle cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(c * p).toFixed(1)} ${c.toFixed(1)}`} />
    </svg>
  );
}

export function Bar({ p, className }: { p: number; className?: string }) {
  return <div className={'bar' + (className ? ' ' + className : '')}><i style={{ width: (Math.max(0, Math.min(1, p)) * 100).toFixed(1) + '%' }} /></div>;
}
