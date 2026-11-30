/* MadhvaNidhi knowledge hub mockup: Wiki and Notifications (Achievements moved to Madhva Dvija).
 * Mockup only. Data lives in prototypes/knowledge/*.json. Viewer-local state uses localStorage in try/catch.
 * Content marked "pending" is structure, not verified fact. */
(function () {
  const KEY_BOOKMARKS = 'mn.wiki.bookmarks';
  const KEY_NOTIFY = 'mn.notify';
  const ACCENT = '#FF4F18';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ } }
  };
  const fmt = n => Number(n).toLocaleString('en-IN');

  /* ---------- Wiki ---------- */
  const wikiRoot = document.querySelector('[data-wiki-root]');
  let wiki = null;
  let wikiState = { category: 'all', query: '', article: null, view: 'list', lineageNode: 'madhva' };
  let lineage = null;

  async function loadWiki() {
    if (wiki) return wiki;
    const [w, l] = await Promise.all([
      fetch('../knowledge/wiki.json').then(r => r.json()),
      fetch('../knowledge/lineage.json').then(r => r.json()).catch(() => null)
    ]);
    wiki = w;
    lineage = l;
    return wiki;
  }

  function openArticle(id) {
    wikiState.article = id;
    wikiState.view = 'list';
    renderWiki();
  }

  const LIN = { x0: 70, dx: 96, y0: 60, dy: 110 };
  function linPos(n) { return { x: LIN.x0 + n.col * LIN.dx, y: LIN.y0 + n.row * LIN.dy }; }
  const EDGE_STYLE = {
    disciple: 'stroke-width:1.5;stroke:var(--cds-border-strong-01,#8d8d8d)',
    first_sannyasi: 'stroke-width:1;stroke:var(--cds-border-subtle-01,#525252)',
    appointed: 'stroke-width:1.5;stroke-dasharray:4 3;stroke:var(--cds-border-strong-01,#8d8d8d)',
    successor: 'stroke-width:1.5;stroke-dasharray:2 3;stroke:var(--cds-border-strong-01,#8d8d8d)',
    succeeded: 'stroke-width:2;stroke:var(--cds-interactive,#ff4f18)',
    descends: 'stroke-width:2;stroke:var(--cds-interactive,#ff4f18)'
  };

  function renderLineage() {
    if (!lineage) return '<p class="cds--body-01">Lineage data could not be loaded.</p>';
    const nodes = Object.fromEntries(lineage.nodes.map(n => [n.id, n]));
    const width = 60 + 9 * LIN.dx, height = 60 + 9 * LIN.dy;
    const edges = lineage.edges.map(e => {
      const a = linPos(nodes[e.from]), b = linPos(nodes[e.to]);
      const my = (a.y + b.y) / 2;
      return `<path d="M${a.x},${a.y + 22} C${a.x},${my} ${b.x},${my} ${b.x},${b.y - 22}" fill="none" style="${EDGE_STYLE[e.type] || ''}"/>`;
    }).join('');
    const selected = nodes[wikiState.lineageNode] || nodes.madhva;
    const circles = lineage.nodes.map(n => {
      const p = linPos(n);
      const r = n.kind === 'founder' ? 28 : 22;
      const dashed = n.status === 'disputed' ? 'stroke-dasharray:4 3;' : '';
      const isSel = n.id === selected.id;
      const fill = n.kind === 'founder' ? 'var(--cds-interactive,#ff4f18)' : n.kind === 'matha' ? 'var(--cds-layer-02,#262626)' : 'var(--cds-layer-01,#262626)';
      const stroke = isSel ? 'var(--cds-focus,#ffffff)' : 'var(--cds-border-interactive,#ff4f18)';
      return `<g class="lin-node" role="button" tabindex="0" data-lin-node="${esc(n.id)}" aria-label="${esc(n.label)}" aria-pressed="${isSel}">
        <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isSel ? 3 : 2}" style="${dashed}"/>
        <text x="${p.x}" y="${p.y + r + 16}" text-anchor="middle" style="font-size:13px;fill:var(--cds-text-primary,#f4f4f4)">${esc(n.label)}</text>
      </g>`;
    }).join('');
    const src = lineage.sources[selected.source];
    const open = selected.article ? `<button type="button" class="cds--btn cds--btn--primary" data-lin-open="${esc(selected.article)}">Open article</button>` : '';
    return `
      <div class="lineage-legend" aria-label="Legend">
        <span>Solid: sourced</span><span>Dashed circle: dates disputed</span>
        <span>Dotted line: named successor</span><span>Orange line: succession or descent</span>
      </div>
      <div class="lineage-scroll">
        <svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Guru parampara graph">
          ${edges}${circles}
        </svg>
      </div>
      <section class="cds--tile lineage-detail" aria-live="polite">
        <h3 class="cds--heading-03">${esc(selected.label)}</h3>
        <p class="cds--label-01">${esc(selected.kind)}${selected.dates ? ' · ' + esc(selected.dates) : ''}</p>
        <p class="cds--body-01">${esc(selected.note || '')}</p>
        ${src ? `<p class="cds--label-01">Source: <a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.title)}</a> · accessed ${esc(src.accessed)}</p>` : ''}
        ${open}
      </section>`;
  }

  function viewToggle() {
    const btn = (id, label) => `<button type="button" class="cds--btn cds--btn--ghost" aria-pressed="${wikiState.view === id}" data-wiki-view="${id}">${label}</button>`;
    return `<div class="wiki-chips" role="group" aria-label="View">${btn('list', 'List')}${btn('lineage', 'Lineage · ಗುರು ಪರಂಪರೆ')}</div>`;
  }

  function articleById(id) { return wiki.articles.find(a => a.id === id); }

  function renderWiki() {
    if (!wikiRoot || !wiki) return;
    const bookmarks = store.get(KEY_BOOKMARKS, []);
    if (wikiState.article) { wikiRoot.innerHTML = renderArticle(articleById(wikiState.article), bookmarks); return; }
    if (wikiState.view === 'lineage') { wikiRoot.innerHTML = viewToggle() + renderLineage(); return; }
    const q = wikiState.query.trim().toLowerCase();
    const items = wiki.articles.filter(a =>
      (wikiState.category === 'all' || a.category === wikiState.category) &&
      (!q || [a.title_en, a.title_kn, a.summary].join(' ').toLowerCase().includes(q)));
    const chips = [{ id: 'all', title_en: 'All', title_kn: 'ಎಲ್ಲ' }, ...wiki.categories].map(c =>
      `<button type="button" class="cds--btn cds--btn--ghost wiki-chip" aria-pressed="${wikiState.category === c.id}" data-wiki-cat="${esc(c.id)}">${esc(c.title_en)}</button>`).join('');
    wikiRoot.innerHTML = `
      ${viewToggle()}
      <div class="cds--form-item">
        <label class="cds--label" for="wiki-search">Search · ಹುಡುಕಿ</label>
        <input class="cds--text-input" id="wiki-search" type="search" value="${esc(wikiState.query)}" placeholder="Matha, Peethadhipati, concept">
      </div>
      <div class="wiki-chips" role="group" aria-label="Categories">${chips}</div>
      <p class="cds--label-01">${items.length} articles · offline bundled</p>
      <ul class="wiki-list">${items.map(a => `
        <li><button type="button" class="cds--tile wiki-item" data-wiki-open="${esc(a.id)}">
          <span class="cds--body-compact-01">${esc(a.title_en)} · ${esc(a.title_kn)}</span>
          <span class="cds--label-01">${esc(a.summary)}</span>
          <span class="cds--tag cds--tag--${a.status === 'sourced' ? 'green' : 'gray'}">${({ sourced: 'Sourced', partial: 'Partly sourced', pending: 'Pending source' })[a.status] || esc(a.status)}</span>
          ${bookmarks.includes(a.id) ? '<span class="cds--label-01">Bookmarked</span>' : ''}
        </button></li>`).join('') || '<li class="cds--body-01">No matching article.</li>'}</ul>`;
  }

  function renderArticle(a, bookmarks) {
    if (!a) return '<p class="cds--body-01">Article not found.</p>';
    const saved = bookmarks.includes(a.id);
    const sections = a.sections.map(s => `
      <section class="cds--tile wiki-section">
        <h3 class="cds--heading-03">${esc(s.heading)}</h3>
        <p class="cds--body-01">${s.body ? esc(s.body) : '<span class="cds--tag cds--tag--gray">Pending source</span> Content not yet verified.'}</p>
      </section>`).join('');
    const related = (a.related || []).map(id => articleById(id)).filter(Boolean).map(r =>
      `<button type="button" class="cds--btn cds--btn--tertiary" data-wiki-open="${esc(r.id)}">${esc(r.title_en)}</button>`).join('');
    const sources = a.sources.length ? a.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> · accessed ${esc(s.accessed || 'not recorded')}${s.note ? '<br><span class="cds--label-01">' + esc(s.note) + '</span>' : ''}</li>`).join('')
      : '<li class="cds--label-01">No citation yet. Add one before this article is marked sourced.</li>';
    const loc = a.location ? `<p class="cds--label-01">Location: ${esc(a.location.place)} · map coordinates ${a.location.status === 'pending' ? 'pending' : esc(a.location.lat + ', ' + a.location.lng)}</p>` : '';
    return `
      <div class="wiki-toolbar">
        <button type="button" class="cds--btn cds--btn--ghost" data-wiki-back>Back to list</button>
        <button type="button" class="cds--btn cds--btn--ghost" aria-pressed="${saved}" data-wiki-bookmark="${esc(a.id)}">${saved ? 'Bookmarked' : 'Bookmark'}</button>
      </div>
      <h2 class="cds--heading-04">${esc(a.title_en)} · ${esc(a.title_kn)}</h2>
      <p class="cds--body-01">${esc(a.summary)}</p>
      ${loc}
      ${sections}
      <h3 class="cds--heading-03">Sources</h3>
      <ul class="wiki-sources">${sources}</ul>
      <h3 class="cds--heading-03">Related</h3>
      <div class="wiki-chips">${related || '<span class="cds--label-01">None</span>'}</div>`;
  }

  /* ---------- Notifications ---------- */
  const notifyRoot = document.querySelector('[data-notify-root]');
  const NOTIFY_DEFAULTS = {
    master: true, quietStart: '22:00', quietEnd: '05:30', triviaFrequency: 'weekly', sharingPrompts: true,
    categories: { pratah: true, madhyahnika: true, sayam: true, gayatri: true, japa: false, stotra: false, observances: true, trivia: false }
  };
  const NOTIFY_ROWS = [
    ['pratah', 'Pratah Sandhyavandana', '06:00'], ['madhyahnika', 'Madhyahnika Sandhyavandana', '12:00'],
    ['sayam', 'Sayam Sandhyavandana', '18:00'], ['gayatri', 'Daily Gayatri Japa', '06:30'],
    ['japa', 'Other Japa activities', '20:00'], ['stotra', 'Daily stotra or devotional reading', '07:00'],
    ['observances', 'Important rituals and observances', '—'], ['trivia', 'Knowledge and trivia (linked to wiki)', '—']
  ];
  const NOTIFY_HISTORY_DEMO = [
    'Demo · Pratah Sandhyavandana reminder · 06:00',
    'Demo · Trivia: Guru Parampara fact (linked to wiki) · last week'
  ];

  function loadNotify() { return { ...NOTIFY_DEFAULTS, ...store.get(KEY_NOTIFY, {}), categories: { ...NOTIFY_DEFAULTS.categories, ...(store.get(KEY_NOTIFY, {}).categories || {}) } }; }

  function renderNotify() {
    if (!notifyRoot) return;
    const s = loadNotify();
    const toggle = (id, label, on, disabled) => `
      <label class="cds--toggle"><input type="checkbox" class="cds--toggle__input" data-notify="${id}" ${on ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
      <span class="cds--toggle__label">${esc(label)}</span></label>`;
    notifyRoot.innerHTML = `
      <div class="cds--tile">
        ${toggle('master', 'Notifications on', s.master)}
        <p class="cds--label-01">Android notification permission is requested only when you turn this on. Reminders use local scheduling.</p>
      </div>
      <div class="cds--tile">
        <h3 class="cds--heading-03">Daily ritual reminders</h3>
        ${NOTIFY_ROWS.slice(0, 8).map(([id, label, time]) => `
          <div class="notify-row">${toggle(id, label, s.categories[id], !s.master)}
            <span class="cds--label-01">${esc(time)}</span></div>`).join('')}
      </div>
      <div class="cds--tile">
        <h3 class="cds--heading-03">Preferences</h3>
        <div class="cds--form-item"><label class="cds--label" for="notify-trivia">Trivia frequency</label>
          <select class="cds--select-input" id="notify-trivia" data-notify-select="triviaFrequency" ${!s.master ? 'disabled' : ''}>
            ${['off', 'daily', 'weekly'].map(v => `<option value="${v}" ${s.triviaFrequency === v ? 'selected' : ''}>${v}</option>`).join('')}
          </select></div>
        <div class="cds--form-item"><label class="cds--label" for="notify-qs">Quiet hours start</label>
          <input class="cds--text-input" type="time" id="notify-qs" data-notify-select="quietStart" value="${esc(s.quietStart)}" ${!s.master ? 'disabled' : ''}></div>
        <div class="cds--form-item"><label class="cds--label" for="notify-qe">Quiet hours end</label>
          <input class="cds--text-input" type="time" id="notify-qe" data-notify-select="quietEnd" value="${esc(s.quietEnd)}" ${!s.master ? 'disabled' : ''}></div>
        ${toggle('sharingPrompts', 'Sharing prompts', s.sharingPrompts, !s.master)}
      </div>
      <div class="cds--tile">
        <h3 class="cds--heading-03">Notification history</h3>
        <ul class="wiki-sources">${NOTIFY_HISTORY_DEMO.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
      </div>`;
  }

  function saveNotifyFromDom() {
    const next = loadNotify();
    notifyRoot.querySelectorAll('[data-notify]').forEach(el => {
      const id = el.dataset.notify;
      if (id === 'master' || id === 'sharingPrompts') next[id] = el.checked;
      else next.categories[id] = el.checked;
    });
    notifyRoot.querySelectorAll('[data-notify-select]').forEach(el => { next[el.dataset.notifySelect] = el.value; });
    store.set(KEY_NOTIFY, next);
    renderNotify();
  }

  /* ---------- Event wiring ---------- */
  wikiRoot?.addEventListener('keydown', e => {
    const node = e.target.closest?.('[data-lin-node]');
    if (node && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); node.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  wikiRoot?.addEventListener('click', e => {
    const lin = e.target.closest?.('[data-lin-node]');
    if (lin) { wikiState.lineageNode = lin.dataset.linNode; renderWiki(); return; }
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.linOpen) { openArticle(t.dataset.linOpen); return; }
    if (t.dataset.wikiView) { wikiState.view = t.dataset.wikiView; renderWiki(); return; }
    if (t.dataset.wikiCat) { wikiState.category = t.dataset.wikiCat; wikiState.article = null; renderWiki(); }
    else if (t.dataset.wikiOpen) { wikiState.article = t.dataset.wikiOpen; renderWiki(); }
    else if (t.hasAttribute('data-wiki-back')) { wikiState.article = null; renderWiki(); }
    else if (t.dataset.wikiBookmark) {
      const list = store.get(KEY_BOOKMARKS, []);
      const id = t.dataset.wikiBookmark;
      store.set(KEY_BOOKMARKS, list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
      renderWiki();
    }
  });
  wikiRoot?.addEventListener('input', e => {
    if (e.target.id === 'wiki-search') { wikiState.query = e.target.value; const pos = e.target.selectionStart; renderWiki(); const el = document.getElementById('wiki-search'); el?.focus(); el?.setSelectionRange(pos, pos); }
  });
  notifyRoot?.addEventListener('change', saveNotifyFromDom);

  window.madhvaKnowledge = {
    refreshWiki: () => loadWiki().then(renderWiki),
    refreshNotify: renderNotify
  };

  // Initial render: wiki loads on first use (tab click or initial render); others on demand.
  document.getElementById('grantha-tab-wiki')?.addEventListener('click', () => window.madhvaKnowledge.refreshWiki());
  if (wikiRoot) window.madhvaKnowledge.refreshWiki().catch(() => { wikiRoot.textContent = 'Wiki data could not be loaded.'; });
  document.getElementById('settings-tab-notifications')?.addEventListener('click', renderNotify);
  renderNotify();
})();
