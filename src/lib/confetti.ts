// 꽃가루: 캔버스 하나를 잠깐 띄웠다 지운다
export function confetti() {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas');
    const x = c.getContext?.('2d');
    if (!x) return;
    c.id = 'fx';
    document.body.appendChild(c);
    const W = (c.width = innerWidth);
    const H = (c.height = innerHeight);
    const cs = getComputedStyle(document.documentElement);
    const cols = ['--seal', '--gold', '--accent', '--ok'].map((v) => cs.getPropertyValue(v).trim() || '#c98a0a');
    const P = Array.from({ length: 110 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35,
      vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 9 - 3,
      r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3,
      c: cols[(Math.random() * cols.length) | 0],
    }));
    const t0 = performance.now();
    const f = (now: number) => {
      const e = now - t0;
      x.clearRect(0, 0, W, H);
      for (const p of P) {
        p.vy += 0.28; p.x += p.vx; p.y += p.vy; p.a += p.va;
        x.save(); x.translate(p.x, p.y); x.rotate(p.a);
        x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - e / 1800);
        x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        x.restore();
      }
      if (e < 1800) requestAnimationFrame(f); else c.remove();
    };
    requestAnimationFrame(f);
  } catch { /* 무시 */ }
}
