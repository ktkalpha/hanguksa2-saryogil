// 앱에서 쓰는 작은 그림들 (SVG)
import type { JSX } from 'react';

const P = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const Icon = {
  fire: () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M13 2s1 3-1 6-4 4-4 8a5 5 0 0 0 10 0c0-3-2-5-2-5s0 2-2 3c1-4-1-8-1-12z" /></svg>,
  xp: () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z" /></svg>,
  note: () => <svg viewBox="0 0 24 24" {...P} strokeWidth={2.4} aria-hidden><path d="M5 4h11l3 3v13H5z" /><path d="M9 11l6 6M15 11l-6 6" /></svg>,
  heart: () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z" /></svg>,
  x: () => <svg viewBox="0 0 24 24" {...P} strokeWidth={2.6} aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>,
  back: () => <svg viewBox="0 0 24 24" {...P} strokeWidth={2.6} aria-hidden><path d="M15 5l-7 7 7 7" /></svg>,
  snd: () => <svg viewBox="0 0 24 24" {...P} strokeWidth={2.2} aria-hidden><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /></svg>,
  mute: () => <svg viewBox="0 0 24 24" {...P} strokeWidth={2.2} aria-hidden><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M17 10l4 4M21 10l-4 4" /></svg>,
  ghost: () => (
    <svg viewBox="0 0 44 48" fill="currentColor" aria-hidden>
      <path d="M22 2C11 2 4 10 4 21v25l6-5 6 5 6-5 6 5 6-5 6 5V21C40 10 33 2 22 2z" opacity=".25" />
      <path d="M22 4C12 4 6 11 6 21v21l4-3 6 5 6-5 6 5 6-5 4 3V21C38 11 32 4 22 4z" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="16" cy="20" r="3" /><circle cx="28" cy="20" r="3" />
    </svg>
  ),
  bolt: () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M13 2L4 14h6l-1 8 9-12h-6z" /></svg>,
  eye: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>,
  share: () => <svg viewBox="0 0 24 24" {...P} strokeWidth={2.2} aria-hidden><path d="M12 3v12M7 8l5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>,
} satisfies Record<string, () => JSX.Element>;
