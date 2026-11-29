// 화면 위에 잠깐 뜨는 알림
import { useSyncExternalStore } from 'react';

let msg: { text: string; key: number } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const ls = new Set<() => void>();
const emit = () => ls.forEach((l) => l());

export function toast(text: string) {
  msg = { text, key: Date.now() + Math.random() };
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => { msg = null; emit(); }, 2200);
}

export const useToast = () =>
  useSyncExternalStore((l) => { ls.add(l); return () => ls.delete(l); }, () => msg, () => msg);
