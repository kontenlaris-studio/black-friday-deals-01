// DoorBuster — page fragments, built from the deal data in data.js.
// Every value that came from the data file is escaped before it reaches the page.

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const usd = (n) =>
  `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

export const pctOff = (d) => Math.round((1 - d.price / d.was) * 100);
export const saved = (d) => Math.round((d.was - d.price) * 100) / 100;

export const when = (iso) =>
  new Date(iso).toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZone: 'UTC',
  }) + ' UTC';

// The verdict is the board's own signal, computed from the numbers on the card — never typed in
// by hand. A reported all-time low (flagged in the data from the source that reported it) or a
// cut of half or more earns "Real deal"; a cut of 30% or more is a "Good deal"; anything smaller
// is called what it is.
export function verdict(d) {
  const pct = pctOff(d);
  if (d.low || pct >= 50) return { key: 'real', label: 'REAL DEAL' };
  if (pct >= 30) return { key: 'good', label: 'GOOD DEAL' };
  return { key: 'thin', label: 'THIN CUT' };
}

// One small stroke drawing per category, drawn in code — the site ships no image files at all.
const ICONS = {
  TVs: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M9 21h6M12 17v4"/>',
  Computing: '<rect x="4" y="5" width="16" height="10" rx="1"/><path d="M2 19h20l-1.5-3h-17z"/>',
  Audio: '<path d="M4 15v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/>',
  Gaming: '<rect x="2" y="8" width="20" height="9" rx="4.5"/><path d="M7 11v4M5 13h4"/><circle cx="16.5" cy="11.5" r="0.6" fill="currentColor"/><circle cx="18.5" cy="14" r="0.6" fill="currentColor"/>',
  Phones: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.5 18.5h3"/>',
  Kitchen: '<path d="M4 10h16l-1.5 10h-13z"/><path d="M2.5 10h19M9 6.5h6M12 6.5V5"/>',
  Home: '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  'Smart Home': '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M9.5 13.5a3.6 3.6 0 0 1 5 0M11 16a1.8 1.8 0 0 1 2 0"/><circle cx="12" cy="17.8" r="0.7" fill="currentColor"/>',
};
export const icon = (category) =>
  `<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[category] ?? ICONS.Home}</svg>`;

// The price-drop bar: the green segment is what you pay, the red segment is what the store cut.
// Its widths are the real proportions of this deal's two prices.
export function dropBar(d) {
  const pay = Math.max(4, Math.round((d.price / d.was) * 100));
  return `<div class="dropbar" role="img" aria-label="You pay ${pay} percent of the usual price">
    <span class="pay" style="width:${pay}%"></span><span class="cut" style="width:${100 - pay}%"></span>
  </div>
  <div class="dropbar-key"><span>You pay ${usd(d.price)}</span><span>Store cut ${usd(saved(d))}</span></div>`;
}

export function card(d) {
  const v = verdict(d);
  return `<article class="card">
    <a class="card-top" href="#/deal/${encodeURIComponent(d.id)}">
      <span class="tile tile-${v.key}">${icon(d.category)}<span class="tile-cat">${esc(d.category)}</span></span>
      <span class="badge">-${pctOff(d)}%</span>
    </a>
    <div class="card-body">
      <p class="card-store">${esc(d.store)}</p>
      <h3 class="card-title"><a href="#/deal/${encodeURIComponent(d.id)}">${esc(d.title)}</a></h3>
      <p class="price-row"><span class="now">${usd(d.price)}</span> <s class="was">${usd(d.was)}</s></p>
      ${dropBar(d)}
      <p class="card-meta"><span class="verdict v-${v.key}">${v.label}</span><span class="save">Save ${usd(saved(d))}</span></p>
      <p class="checked">Checked ${esc(when(d.checked))}</p>
      <p class="card-actions">
        <a class="btn-store" href="${esc(d.url)}" rel="noopener">See it at ${esc(d.store)} →</a>
        <a class="btn-detail" href="#/deal/${encodeURIComponent(d.id)}">Why this price</a>
      </p>
    </div>
  </article>`;
}

export function hero(d) {
  const v = verdict(d);
  return `<section class="hero">
    <div class="hero-copy">
      <p class="hero-kicker">★ Deal of the day — biggest verified cut on the board</p>
      <h1>${esc(d.title)}</h1>
      <p class="hero-sub">${esc(d.note)}</p>
      <p class="hero-meta"><span class="verdict v-${v.key}">${v.label}</span>
      <span>at <b>${esc(d.store)}</b> · checked ${esc(when(d.checked))} · read in ${esc(d.source)}</span></p>
      <p class="hero-actions">
        <a class="btn-store big" href="${esc(d.url)}" rel="noopener">Get it at ${esc(d.store)} →</a>
        <a class="btn-detail big" href="#/deal/${encodeURIComponent(d.id)}">See the breakdown</a>
      </p>
    </div>
    <div class="hero-price">
      <span class="hero-badge">-${pctOff(d)}%</span>
      <p class="hero-now">${usd(d.price)}</p>
      <p class="hero-was">usually <s>${usd(d.was)}</s></p>
      <p class="hero-save">You keep ${usd(saved(d))}</p>
      ${dropBar(d)}
    </div>
  </section>`;
}

export function grid(list) {
  if (list.length === 0) {
    return `<p class="empty">No deal on the board matches that. Loosen a filter — or clear the search — and the board fills back up.</p>`;
  }
  return `<div class="grid">${list.map(card).join('')}</div>`;
}

export function detail(d, all) {
  const v = verdict(d);
  const others = all
    .filter((o) => o.id !== d.id && o.category === d.category)
    .sort((a, b) => pctOff(b) - pctOff(a))
    .slice(0, 3);
  const rank = [...all].sort((a, b) => pctOff(b) - pctOff(a)).findIndex((o) => o.id === d.id) + 1;
  return `<p class="crumb"><a href="#/">← All deals</a></p>
  <article class="detail">
    <div class="detail-head">
      <span class="tile tile-${v.key} big-tile">${icon(d.category)}<span class="tile-cat">${esc(d.category)}</span></span>
      <div>
        <p class="card-store">${esc(d.store)} · ${esc(d.category)}</p>
        <h1>${esc(d.title)}</h1>
        <p class="detail-note">${esc(d.note)}</p>
      </div>
      <span class="badge big-badge">-${pctOff(d)}%</span>
    </div>
    <div class="detail-cols">
      <section class="panel price-panel">
        <h2>The price, checked</h2>
        <p class="price-row huge"><span class="now">${usd(d.price)}</span> <s class="was">${usd(d.was)}</s></p>
        ${dropBar(d)}
        <dl class="facts">
          <dt>You save</dt><dd>${usd(saved(d))} (${pctOff(d)}% off)</dd>
          <dt>Verdict</dt><dd><span class="verdict v-${v.key}">${v.label}</span></dd>
          <dt>Board rank</dt><dd>#${rank} of ${all.length} by discount</dd>
          <dt>Price checked</dt><dd>${esc(when(d.checked))}</dd>
          <dt>Read in</dt><dd>${esc(d.source)}</dd>
        </dl>
        <p><a class="btn-store big" href="${esc(d.url)}" rel="noopener">See it at ${esc(d.store)} →</a></p>
        <p class="fineprint">Prices are the ones showing when we checked. Black Friday stock and prices
        change by the hour — the store page is the final word.</p>
      </section>
      <section class="panel">
        <h2>Why we call it ${v.label.toLowerCase()}</h2>
        <p>${esc(d.why)}</p>
        <h2>Same shelf, other cuts</h2>
        ${others.length ? `<ul class="mini-list">${others.map((o) => `<li><a href="#/deal/${encodeURIComponent(o.id)}">${esc(o.title)}</a><span>${usd(o.price)} <s>${usd(o.was)}</s> · -${pctOff(o)}% at ${esc(o.store)}</span></li>`).join('')}</ul>` : '<p>No other deal in this category on the board.</p>'}
      </section>
    </div>
  </article>`;
}

export function notFound() {
  return `<section class="panel"><h1>That deal is not on the board</h1>
  <p>It may have sold out — Black Friday deals do. <a href="#/">Back to every deal →</a></p></section>`;
}
