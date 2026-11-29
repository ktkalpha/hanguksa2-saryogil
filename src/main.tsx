import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/black-han-sans/400.css';
import '@fontsource/ibm-plex-sans-kr/400.css';
import '@fontsource/ibm-plex-sans-kr/500.css';
import '@fontsource/ibm-plex-sans-kr/700.css';
import '@fontsource/nanum-myeongjo/400.css';
import '@fontsource/nanum-myeongjo/700.css';
import '@fontsource/nanum-pen-script/400.css';
import './styles.css';
import { App } from './App';
import { UNITS } from './content';
import { update } from './store';
import { unitProgress } from './game';

// 다 익힌 단원의 호외는 처음 열 때 채워 둠
update((s) => { UNITS.forEach((u) => { if (unitProgress(u, s).p >= 1) s.news[u.id] = 1; }); });

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
