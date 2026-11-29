// 테스트 공통 준비: 매 테스트마다 기록을 비운다
import { afterEach, beforeEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { resetProgress } from '../src/store';

beforeEach(() => { resetProgress(); window.scrollTo = () => {}; });
afterEach(() => cleanup());

// jsdom 에는 캔버스가 없어서 꽃가루는 건너뜀
HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext'];
