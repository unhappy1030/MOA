// 이 파일이 하는 일: 기록 달력 — 벽에 걸린 종이 달력에 글 쓴 날을 점으로 보여 주고, 날짜를 누르면 그날 글 목록이 열린다. 지난 해 오늘 쓴 글이 있으면 '이 날의 기억' 액자를 맨 위에 건다.
import { listFeed } from '../api/entries.js';
import { el, groupColor } from '../ui.js';
import { pageHead } from '../components/pageHead.js';
import { entryRow } from '../components/entryRow.js';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n) => String(n).padStart(2, '0');
// 기기 현지 날짜 'YYYY-MM-DD'
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };

export async function render(container, params) {
  container.className = 'archive-page';
  const entries = await listFeed();

  // 날짜별 글 모으기 (listFeed 는 최신순)
  const byDay = new Map();
  for (const entry of entries) {
    const key = keyOf(new Date(entry.created_at));
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(entry);
  }

  const now = new Date();
  const todayKey = keyOf(now);
  let month = new Date(now.getFullYear(), now.getMonth(), 1); // 보고 있는 달
  let selected = todayKey; // 눌러 둔 날
  let focusKey = todayKey; // 키보드로 옮겨 다니는 날(roving tabindex)

  const monthTitle = el('h2', { class: 'cal-title' });
  const grid = el('div', { class: 'cal-grid', role: 'grid', 'aria-label': '날짜 선택' });
  const panel = el('section', { class: 'cal-panel', 'aria-live': 'polite' });

  // 한 칸: 날짜 숫자(모노) + 글이 있으면 그룹색 점(편수가 많을수록 진하게)
  function dayCell(date) {
    const key = keyOf(date);
    const list = byDay.get(key) || [];
    const n = Math.min(list.length, 3);
    const first = list[0]?.groups?.[0];
    const label = `${date.getMonth() + 1}월 ${date.getDate()}일${list.length ? `, 글 ${list.length}편` : ''}`;
    const cell = el('button', {
      type: 'button',
      class: `cal-day${key === todayKey ? ' is-today' : ''}${key === selected ? ' is-selected' : ''}`,
      'data-key': key, role: 'gridcell', 'aria-label': label, 'aria-pressed': String(key === selected),
      tabindex: key === focusKey ? '0' : '-1',
      onclick: () => { selected = key; focusKey = key; drawGrid(); drawPanel(); },
    },
    el('span', { class: 'cal-day__num' }, date.getDate()),
    n ? el('span', { class: 'cal-day__dot', 'data-n': String(n), style: `--dot:${first ? groupColor(first.id) : 'var(--dim)'}` }) : null);
    return cell;
  }

  function drawGrid(refocus = false) {
    monthTitle.textContent = `${month.getFullYear()}년 ${month.getMonth() + 1}월`;
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    // 보이는 달에 roving 대상이 없으면 그 달의 1일(또는 오늘)로
    const inMonth = (k) => { const d = fromKey(k); return d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth(); };
    if (!inMonth(focusKey)) focusKey = inMonth(todayKey) ? todayKey : keyOf(first);
    const cells = [
      ...WEEK.map((w) => el('div', { class: 'cal-week', role: 'columnheader' }, w)),
      ...Array.from({ length: first.getDay() }, () => el('div', { class: 'cal-blank', 'aria-hidden': 'true' })),
      ...Array.from({ length: days }, (_, i) => dayCell(new Date(month.getFullYear(), month.getMonth(), i + 1))),
    ];
    grid.replaceChildren(...cells);
    if (refocus) grid.querySelector(`[data-key="${focusKey}"]`)?.focus();
  }

  function drawPanel() {
    const date = fromKey(selected);
    const list = byDay.get(selected) || [];
    panel.replaceChildren(...[
      el('h2', { class: 'cal-panel__title' }, date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })),
      el('p', { class: 'cal-panel__count' }, list.length ? el('span', {}, '글 ', el('b', {}, list.length), '편') : '쓴 글이 없는 날이에요.'),
      list.length ? el('div', { class: 'cal-panel__list' }, list.map((entry) => entryRow(entry, { showGroup: true }))) : null,
    ].filter(Boolean)); // replaceChildren 은 null 을 'null' 글자로 넣으므로 걸러 낸다
  }

  // 달 넘기기
  const move = (delta) => { month = new Date(month.getFullYear(), month.getMonth() + delta, 1); drawGrid(); };
  const nav = (label, text, onclick) => el('button', { type: 'button', class: 'button-secondary cal-nav', 'aria-label': label, onclick }, text);

  // 키보드: 화살표로 날짜 이동(달 경계를 넘으면 달도 넘어간다), PageUp/PageDown 으로 달 이동
  grid.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step) {
      e.preventDefault();
      const next = fromKey(focusKey);
      next.setDate(next.getDate() + step);
      focusKey = keyOf(next);
      month = new Date(next.getFullYear(), next.getMonth(), 1);
      drawGrid(true);
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const next = fromKey(focusKey);
      next.setMonth(next.getMonth() + (e.key === 'PageUp' ? -1 : 1));
      focusKey = keyOf(next);
      month = new Date(next.getFullYear(), next.getMonth(), 1);
      drawGrid(true);
    }
  });

  // 이 날의 기억: 오늘과 같은 월·일에 쓴 지난 해 글 중 가장 가까운 해의 한 편
  const md = `${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const memory = entries
    .map((entry) => ({ entry, date: new Date(entry.created_at) }))
    .filter(({ date }) => date.getFullYear() < now.getFullYear() && keyOf(date).slice(5) === md)
    .sort((a, b) => b.date - a.date)[0];
  const memoryFrame = memory
    ? el('a', { class: 'archive-memory', href: `#/entry/${encodeURIComponent(memory.entry.id)}`, 'data-reveal': '' },
        el('span', { class: 'archive-memory__mat' },
          el('span', { class: 'archive-memory__label' }, `${now.getFullYear() - memory.date.getFullYear()}년 전 오늘`),
          el('strong', { class: 'archive-memory__title' }, memory.entry.title),
          el('span', { class: 'archive-memory__body' }, memory.entry.body),
          el('span', { class: 'archive-memory__meta' }, `${keyOf(memory.date).replaceAll('-', '.')} · ${memory.entry.author?.display_name || '알 수 없음'}`)))
    : null;

  drawGrid();
  drawPanel();

  container.append(
    pageHead({ title: '기록 달력', lead: '언제 썼는지 한눈에 보고, 그날의 글을 다시 꺼내 봐요.' }),
    ...(memoryFrame ? [memoryFrame] : []),
    el('div', { class: 'archive-layout' },
      el('section', { class: 'cal-paper', 'data-reveal': '', 'aria-label': '월 달력' },
        el('span', { class: 'cal-pin', 'aria-hidden': 'true' }),
        el('div', { class: 'cal-head' },
          monthTitle,
          el('div', { class: 'cal-head__nav' },
            nav('이전 달', '‹', () => move(-1)),
            el('button', { type: 'button', class: 'button-secondary cal-today', onclick: () => { month = new Date(now.getFullYear(), now.getMonth(), 1); selected = todayKey; focusKey = todayKey; drawGrid(); drawPanel(); } }, '오늘'),
            nav('다음 달', '›', () => move(1)))),
        grid),
      panel));
}
