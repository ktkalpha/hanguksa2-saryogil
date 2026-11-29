// 앱을 실제로 띄워 25단원을 모두 풀어 보는 테스트
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../src/App';
import { QBY, UNITS } from '../src/content';
import { getS } from '../src/store';
import { unitProgress } from '../src/game';
import { prepare } from '../src/lesson/prepare';

const $ = (sel: string) => document.querySelector(sel) as HTMLElement | null;
const click = (el: Element | null) => { if (!el) throw new Error('누를 것이 없음'); fireEvent.click(el); };

/** 지금 화면의 문제 */
function currentQ() {
  const id = $('[data-qid]')?.getAttribute('data-qid');
  if (!id) return null;
  return QBY[id];
}

/** 지금 문제를 맞히거나(right) 틀린다 */
function answer(right: boolean) {
  const q = currentQ()!;
  const stage = $('[data-qid]')!;
  const optBtn = (text: string) => within(stage).getAllByRole('button').find((b) => b.classList.contains('opt') && b.textContent?.endsWith(text));
  const wrongOpt = (good: string) => within(stage).getAllByRole('button').find((b) => b.classList.contains('opt') && !b.textContent?.endsWith(good));
  switch (q.t) {
    case 'mc': case 'dt': case 'ch':
      click(right ? optBtn(q.a)! : wrongOpt(q.a)!);
      break;
    case 'ox':
      click(stage.querySelector(`.ox .opt[data-v="${(q.a === right) ? 1 : 0}"]`));
      break;
    case 'bl': {
      const ans = q.s.match(/\[([^\]/]+)/)![1];
      click(right ? optBtn(ans)! : wrongOpt(ans)!);
      break;
    }
    case 'pr':
      if (!right) {
        click(stage.querySelector('[data-l="0"]'));
        click(stage.querySelector('[data-r="1"]'));
      }
      q.pairs.forEach((_, i) => { click(stage.querySelector(`[data-l="${i}"]`)); click(stage.querySelector(`[data-r="${i}"]`)); });
      return; // 짝은 다 맞추면 저절로 채점
    case 'od': {
      const order = q.items.map((_, i) => i);
      if (!right) [order[0], order[1]] = [order[1], order[0]];
      order.forEach((i) => click(stage.querySelector(`.chip[data-c="${i}"]`)));
      break;
    }
    case 'fk': {
      const k = prepare(q).fkIdx;
      click(stage.querySelector(`.tok[data-k="${right ? k : k === 0 ? 1 : 0}"]`));
      break;
    }
  }
  const chk = $('#chk') as HTMLButtonElement;
  expect(chk.disabled, q.id + ' 확인 단추가 안 켜짐').toBe(false);
  click(chk);
}

/** 레슨 끝까지 풀기. 맞힌/틀린 결과를 확인하고 계속 누름 */
function playLesson(right: (n: number) => boolean, max = 80) {
  let n = 0;
  while (currentQ()) {
    if (n++ > max) throw new Error('레슨이 끝나지 않음');
    const want = right(n);
    answer(want);
    const foot = $('#foot')!;
    expect(foot.className, currentQ()!.id).toContain(want ? 'ok' : 'bad');
    click($('#nx'));
  }
  return n;
}

const openUnit = (id: string) => {
  click(document.querySelector(`[data-u="${id}"]`));
  click($('#sc-p'));
  // 처음엔 개념 카드가 먼저 나옴
  if ($('#cds')) {
    expect(document.querySelectorAll('.ccard').length).toBeGreaterThan(0);
    click($('#pr'));
  }
};

const goHome = () => {
  const b = $('#nxu') || $('#bk') || $('#qx');
  click(b);
  if (!$('.head')) click($('#bk') || $('#nxu'));
};

describe('25단원 전부 풀기', () => {
  it('모든 단원을 다 맞히면 진도 100%, 호외 25장', () => {
    render(<App />);
    for (const u of UNITS) {
      let rounds = 0;
      while (unitProgress(u, getS()).p < 1) {
        if (rounds++ > 4) throw new Error(u.id + ' 단원을 다 못 익힘');
        openUnit(u.id);
        playLesson(() => true);
        expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('완료');
        // 다음 단원 단추를 누르면 시트가 열려 있으니 닫고 홈으로
        click($('#nxu'));
        const scrim = $('.scrim');
        if (scrim) fireEvent.click(scrim);
      }
    }
    const s = getS();
    expect(Object.keys(s.done).length).toBe(218);
    expect(Object.keys(s.news).length).toBe(25);
    expect(Object.keys(s.wrong).length).toBe(0);
    expect(s.xp).toBeGreaterThan(2000);
    expect(s.dq?.got.length).toBe(3); // 오늘의 퀘스트 3개 모두
    expect($('.rank b')?.textContent).toBeTruthy();
  }, 60_000);
});

describe('틀렸을 때', () => {
  it('다 틀리면 하트가 바닥나고 오답 노트·오답 유령이 생긴다', () => {
    render(<App />);
    openUnit('u2');
    playLesson(() => false);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('하트 소진');
    const wrong = Object.keys(getS().wrong);
    expect(wrong.length).toBe(5);
    expect(Object.keys(getS().ghost).length).toBe(5);
    click($('#nxu'));
    if ($('.scrim')) fireEvent.click($('.scrim')!);
    expect($('.ghost-note')?.textContent).toContain('5개');
    // 오답 노트로 다시 풀기: 맞히면 줄어든다
    click(document.querySelector('[data-sp="wrong"]'));
    playLesson(() => true);
    expect(Object.keys(getS().wrong).length).toBeLessThan(5);
  });

  it('틀린 문제는 레슨 끝에 다시 나온다', () => {
    render(<App />);
    openUnit('u1');
    const seen: string[] = [];
    let n = 0;
    while (currentQ()) {
      seen.push(currentQ()!.id);
      answer(n++ !== 0); // 첫 문제만 틀림
      click($('#nx'));
    }
    expect(seen.length).toBe(UNITS[0].questions.length + 1);
    expect(seen[seen.length - 1]).toBe(seen[0]);
  });
});

describe('재미 모드', () => {
  const modes = ['fake', 'chat', 'boss', 'mix'] as const;
  for (const k of modes) {
    it(k + ' 모드를 끝까지 풀 수 있다', () => {
      render(<App />);
      click(document.querySelector(`[data-sp="${k}"]`));
      const n = playLesson(() => true);
      expect(n).toBeGreaterThan(5);
      const h = screen.getByRole('heading', { level: 2 }).textContent;
      expect(h).toMatch(k === 'boss' ? /격파/ : /완료/);
    });
  }

  it('친구 대결: 링크로 열면 같은 문제로 대결하고 점수 링크가 나온다', () => {
    history.replaceState(null, '', '#duel-abc123-7'); // 친구가 보낸 링크로 연 것처럼
    render(<App />);
    expect(screen.getByText('대결 신청이 왔어요!')).toBeTruthy();
    click($('#st'));
    playLesson(() => true);
    expect(screen.getByText('내가 이겼다!')).toBeTruthy();
    expect(($('#lnk') as HTMLInputElement).value).toMatch(/#duel-abc123-10$/);
    history.replaceState(null, '', location.pathname); // 이벤트 없이 주소 정리
  });

  it('호외 신문 도감과 빈 오답 노트', () => {
    render(<App />);
    click(document.querySelector('[data-sp="news"]'));
    expect(document.querySelectorAll('.paper.locked').length).toBe(25);
    goHome();
    click(document.querySelector('[data-sp="wrong"]'));
    expect(screen.getByText('오답 노트가 비어 있어요')).toBeTruthy();
  });

  it('번개 O/X: 60초가 지나면 기록이 남는다', async () => {
    vi.useFakeTimers();
    render(<App />);
    click(document.querySelector('[data-sp="blitz"]'));
    for (let i = 0; i < 5; i++) {
      const st = $('#st')!.textContent!;
      const q = Object.values(QBY).find((x) => x.t === 'ox' && x.s === st);
      expect(q).toBeTruthy();
      click(document.querySelector(`.blz .opt[data-v="${q!.t === 'ox' && q!.a ? 1 : 0}"]`));
      await act(async () => { vi.advanceTimersByTime(200); });
    }
    await act(async () => { vi.advanceTimersByTime(61_000); });
    expect(screen.getByText('새 기록!')).toBeTruthy();
    expect(getS().blitz).toBe(5);
    vi.useRealTimers();
  });
});
