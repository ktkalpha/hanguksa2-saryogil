// 효과음: 파일 없이 Web Audio 로 바로 만든다
import { getS } from '../store';

type Sfx = 'ok' | 'bad' | 'win' | 'hit' | 'tick';
const SEQ: Record<Sfx, [number, number][]> = {
  ok: [[660, 0.08], [880, 0.12]],
  bad: [[220, 0.18]],
  win: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.2]],
  hit: [[330, 0.06], [196, 0.12]],
  tick: [[1200, 0.03]],
};

let ac: AudioContext | null = null;

export function sfx(k: Sfx) {
  if (!getS().snd) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    ac = ac || new Ctx();
    if (ac.state === 'suspended') void ac.resume();
    let t = ac.currentTime;
    for (const [f, d] of SEQ[k]) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = k === 'bad' ? 'sawtooth' : k === 'hit' ? 'square' : 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(k === 'bad' ? 0.08 : 0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + d + 0.02);
      t += d * 0.9;
    }
  } catch { /* 소리를 못 내도 앱은 그대로 */ }
}

/** 폰 진동 (지원하는 기기만) */
export function buzz(ms: number | number[]) {
  if (!getS().snd) return;
  try { navigator.vibrate?.(ms); } catch { /* 무시 */ }
}
