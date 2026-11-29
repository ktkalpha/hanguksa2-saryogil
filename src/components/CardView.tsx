// 개념 카드 본문 그리기
// 형식: [[가릴 낱말]], **굵게**, ⭐ 시험 표시, '- ' 목록(들여쓰기 2칸 = 하위), '>> ' 인용(사료),
//       '***' 구분선, ```table {"rows":[[...]],"head":1,"side":0} ``` 표
import { useState, type ReactNode } from 'react';
import type { Card } from '../types';

function Blank({ children }: { children: string }) {
  const [on, setOn] = useState(false);
  return (
    <span
      className={'blank' + (on ? ' on' : '')}
      tabIndex={0}
      role="button"
      onClick={() => setOn((v) => !v)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOn((v) => !v); } }}
    >
      {children}
    </span>
  );
}

/** 한 줄 안의 꾸밈 */
export function Inline({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /\[\[(.+?)\]\]|\*\*(.+?)\*\*|⭐️?/g;
  let last = 0;
  let k = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    if (m[1] != null) out.push(<Blank key={k++}>{m[1]}</Blank>);
    else if (m[2] != null) out.push(<strong key={k++}><Inline text={m[2]} /></strong>);
    else out.push(<i key={k++} className="star">★</i>);
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

interface TableSpec { rows: string[][]; head?: number; side?: number }

function Table({ spec }: { spec: TableSpec }) {
  return (
    <div className="tbl">
      <table>
        <tbody>
          {spec.rows.map((r, ri) => (
            <tr key={ri}>
              {r.map((x, ci) => {
                const h = (spec.head && ri < spec.head) || (spec.side && ci < spec.side);
                const C = h ? 'th' : 'td';
                return <C key={ci}><Inline text={x} /></C>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CardView({ card }: { card: Card }) {
  const tables: TableSpec[] = [];
  const body = card.body.replace(/```table\n([\s\S]*?)\n```/g, (_m, j: string) => {
    try { tables.push(JSON.parse(j)); } catch { tables.push({ rows: [] }); }
    return '\u0000' + (tables.length - 1) + '\u0000';
  });
  const lines: ReactNode[] = [];
  body.split('\n').forEach((line, i) => {
    const t = line.trim();
    if (!t) return;
    const tm = t.match(/^\u0000(\d+)\u0000$/);
    if (tm) { lines.push(<Table key={i} spec={tables[+tm[1]]} />); return; }
    if (t === '***') { lines.push(<hr key={i} />); return; }
    if (t.startsWith('>>')) {
      const x = t.replace(/^>>\s?/, '').replace(/^-\s*/, '');
      if (x) lines.push(<div key={i} className="qt"><Inline text={x} /></div>);
      return;
    }
    const lead = line.match(/^\s*/)![0].length;
    if (/^-{1,2}\s/.test(t)) {
      lines.push(
        <div key={i} className={'ln li' + (lead >= 2 ? ' l2' : '')} style={{ marginLeft: Math.min(lead, 6) * 6 }}>
          <span><Inline text={t.replace(/^-+\s*/, '')} /></span>
        </div>,
      );
      return;
    }
    lines.push(<div key={i} className="ln"><Inline text={t} /></div>);
  });
  return (
    <article className="ccard">
      <h3><Inline text={card.title} /></h3>
      {lines}
    </article>
  );
}
