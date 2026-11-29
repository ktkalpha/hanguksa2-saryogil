import { useToast } from '../lib/toast';

export function Toaster() {
  const t = useToast();
  if (!t) return null;
  return <div key={t.key} className="toast" role="status">{t.text}</div>;
}
