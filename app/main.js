// DoorBuster — the finder itself: routing, search and filters.
//
//   #/                       the board: hero deal, filter bar, grid
//   #/?cat=TVs&store=Amazon  the board with filters already set (chips, selects and sort
//                            all live in the address, so any view can be linked or shot)
//   #/deal/<id>              one deal, its checked price and why we rate it
//
// The site loads nothing from the network: the deals are in data.js and every filter runs
// here, in the page. window.__shotReady flips false while a view renders and true once it
// is on screen, so a screenshot script knows when to capture.

import { deals } from './data.js';
import { detail, esc, grid, hero, notFound, pctOff, saved, usd, verdict } from './views.js';

const app = document.getElementById('app');
const stamp = document.getElementById('head-stamp');

const categories = [...new Set(deals.map((d) => d.category))];
const stores = [...new Set(deals.map((d) => d.store))].sort();
const heroDeal = [...deals].sort((a, b) => saved(b) - saved(a) || pctOff(b) - pctOff(a))[0];
const freshest = deals.reduce((a, b) => (a.checked > b.checked ? a : b));

stamp.textContent =
  `${deals.length} deals · ${stores.length} stores · last price checked ${new Date(freshest.checked)
    .toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })} UTC, 27 Nov 2026`;

const SORTS = {
  discount: ['Biggest % off', (a, b) => pctOff(b) - pctOff(a) || saved(b) - saved(a)],
  savings: ['Most money saved', (a, b) => saved(b) - saved(a)],
  low: ['Lowest price', (a, b) => a.price - b.price],
  high: ['Highest price', (a, b) => b.price - a.price],
};

function readState() {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  return {
    text: q.get('q') ?? '',
    cat: q.get('cat') ?? 'All',
    store: q.get('store') ?? 'All',
    min: Number(q.get('min') ?? 0),
    real: q.get('verdict') === 'real',
    sort: SORTS[q.get('sort')] ? q.get('sort') : 'discount',
  };
}

function writeState(state, replace = false) {
  const q = new URLSearchParams();
  if (state.text) q.set('q', state.text);
  if (state.cat !== 'All') q.set('cat', state.cat);
  if (state.store !== 'All') q.set('store', state.store);
  if (state.min > 0) q.set('min', String(state.min));
  if (state.real) q.set('verdict', 'real');
  if (state.sort !== 'discount') q.set('sort', state.sort);
  const hash = `#/${q.toString() ? `?${q}` : ''}`;
  if (replace) history.replaceState(null, '', hash);
  else location.hash = hash;
}

function applyFilters(state) {
  const text = state.text.trim().toLowerCase();
  const list = deals.filter((d) => {
    if (state.cat !== 'All' && d.category !== state.cat) return false;
    if (state.store !== 'All' && d.store !== state.store) return false;
    if (pctOff(d) < state.min) return false;
    if (state.real && verdict(d).key !== 'real') return false;
    if (text && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(text)) return false;
    return true;
  });
  return list.sort(SORTS[state.sort][1]);
}

function toolbar(state, shown) {
  const chip = (label, active, attrs) =>
    `<button type="button" class="chip${active ? ' on' : ''}" ${attrs}>${esc(label)}</button>`;
  return `<section class="toolbar" aria-label="Find a deal">
    <div class="search-row">
      <label class="search-box"><span aria-hidden="true">⌕</span>
        <input id="q" type="search" placeholder="Search deals — try “headphones”, “TV”, “Dyson”…" value="${esc(state.text)}">
      </label>
      <label class="sort-box">Sort
        <select id="sort">${Object.entries(SORTS).map(([key, [label]]) =>
          `<option value="${key}"${state.sort === key ? ' selected' : ''}>${label}</option>`).join('')}
        </select>
      </label>
    </div>
    <div class="chip-row" role="group" aria-label="Category">
      ${chip('All categories', state.cat === 'All', 'data-cat="All"')}
      ${categories.map((c) => chip(c, state.cat === c, `data-cat="${esc(c)}"`)).join('')}
    </div>
    <div class="chip-row" role="group" aria-label="Store and discount">
      <span class="row-label">Store</span>
      ${chip('All stores', state.store === 'All', 'data-store="All"')}
      ${stores.map((s) => chip(s, state.store === s, `data-store="${esc(s)}"`)).join('')}
      <span class="row-label">At least</span>
      ${[0, 30, 40, 50].map((m) => chip(m === 0 ? 'any cut' : `${m}% off`, state.min === m, `data-min="${m}"`)).join('')}
      <span class="row-label">Verdict</span>
      ${chip('★ Real deals only', state.real, 'data-verdict="1"')}
    </div>
    <p class="count" id="count">${shown} of ${deals.length} deals shown</p>
  </section>`;
}

function wireToolbar(state) {
  const rerender = (patch, replace = true) => {
    writeState({ ...state, ...patch }, replace);
    if (replace) render();
  };
  app.querySelector('#q').addEventListener('input', (e) => {
    const state2 = { ...state, text: e.target.value };
    const list = applyFilters(state2);
    app.querySelector('#board').innerHTML = grid(list);
    app.querySelector('#count').textContent = `${list.length} of ${deals.length} deals shown`;
    writeState(state2, true);
  });
  app.querySelector('#sort').addEventListener('change', (e) => rerender({ sort: e.target.value }, false));
  app.querySelectorAll('[data-cat]').forEach((b) =>
    b.addEventListener('click', () => rerender({ cat: b.dataset.cat }, false)));
  app.querySelectorAll('[data-store]').forEach((b) =>
    b.addEventListener('click', () => rerender({ store: b.dataset.store }, false)));
  app.querySelectorAll('[data-min]').forEach((b) =>
    b.addEventListener('click', () => rerender({ min: Number(b.dataset.min) }, false)));
  app.querySelectorAll('[data-verdict]').forEach((b) =>
    b.addEventListener('click', () => rerender({ real: !state.real }, false)));
}

function render() {
  window.__shotReady = false;
  const dealMatch = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (dealMatch) {
    const found = deals.find((d) => d.id === decodeURIComponent(dealMatch[1]));
    document.title = found ? `${found.title} — ${usd(found.price)} | DoorBuster` : 'Not found | DoorBuster';
    app.innerHTML = found ? detail(found, deals) : notFound();
  } else {
    const state = readState();
    const list = applyFilters(state);
    document.title = 'DoorBuster — Real Black Friday Deals, Checked by Hand';
    app.innerHTML = `${hero(heroDeal)}${toolbar(state, list.length)}<section id="board">${grid(list)}</section>`;
    wireToolbar(state);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
