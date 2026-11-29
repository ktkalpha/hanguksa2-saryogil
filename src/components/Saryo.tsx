// 사료 한 장: 누런 기록지 + 붉은 낙관
import type { ReactNode } from 'react';
import { plain } from '../content';
import type { Source } from '../types';

export function SaryoPaper({ title, from, children, className }: { title: string; from?: string; children: ReactNode; className?: string }) {
  return (
    <figure className={'saryo' + (className ? ' ' + className : '')}>
      <span className="cap">{title}</span>
      <span className="seal" aria-hidden>사<br />료</span>
      {children}
      {from && <cite>- {from}</cite>}
    </figure>
  );
}

export function Saryo({ src }: { src: Source }) {
  return <SaryoPaper title={src.title} from={src.from}>{plain(src.text)}</SaryoPaper>;
}

/** 사료 탐정: {{ }} 낱말을 가린 사료. opened 개까지 열림. */
export function MaskedSaryo({ text, opened }: { text: string; opened: number }) {
  const out: ReactNode[] = [];
  let k = 0;
  let last = 0;
  for (const m of text.matchAll(/\{\{(.+?)\}\}/g)) {
    out.push(text.slice(last, m.index));
    const i = k++;
    out.push(
      <span key={i} className={'mask' + (i < opened ? ' open' : '')} aria-label={i < opened ? undefined : '가려진 낱말'}>
        {m[1]}
      </span>,
    );
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return <SaryoPaper title="출처를 숨긴 사료">{out}</SaryoPaper>;
}

export const clueCount = (text: string) => (text.match(/\{\{/g) || []).length;
