(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function icon(id) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
    s.setAttribute('class', 'ic'); u.setAttribute('href', '#' + id); s.appendChild(u); return s;
  }
  var CFG = window.FCL_CONFIG;
  var TARGET_IDS = ['selected', 'position', 'scale', 'rotation', 'opacity', 'anchor', 'sourceText'];
  var CTRL_TYPES = ['slider', 'checkbox', 'color', 'angle', 'point'];
  var COLORS = [ /* accent, light accent, button gradient */
    ['0,98,255', '61,134,255', '#4a92ff', '#0a66ff', '#0050d4'],
    ['124,77,255', '157,122,255', '#9b7bff', '#7440f5', '#5626c9'],
    ['0,150,136', '38,198,178', '#20b9a6', '#008f81', '#006d63'],
    ['232,100,20', '255,146,64', '#ff9143', '#e8640f', '#bd4c00'],
    ['224,49,100', '255,94,140', '#ff5e8e', '#de2f66', '#b41c4c']
  ];

  /* ---------- preferences & language ---------- */
  var prefs = Bridge.read('prefs') || {};
  var P = {
    lang: prefs.lang === 'fa' ? 'fa' : 'en', color: COLORS[prefs.color] ? prefs.color : 0, size: [12, 13, 15].indexOf(prefs.size) >= 0 ? prefs.size : 13,
    motion: prefs.motion !== false, cursor: !!prefs.cursor, 
    logo: /^data:image\//.test(prefs.logo) ? prefs.logo : '', favs: Array.isArray(prefs.favs) ? prefs.favs : [],
    closed: prefs.closed && typeof prefs.closed === 'object' ? prefs.closed : {},
    drafts: prefs.drafts && typeof prefs.drafts === 'object' ? prefs.drafts : {},
    open: typeof prefs.open === 'string' ? prefs.open : ''
  };
  function t(k, v) { var s = window.FCL_TEXT[P.lang][k] || window.FCL_TEXT.en[k] || k; return v === undefined ? s : s.replace(/\{[nx]\}/, v); }
  var rtl = function (s) { return /[\u0600-\u06FF]/.test(s); };
  var dirOf = function (s) { return rtl(s) ? 'rtl' : 'ltr'; };
  var tr = function (s, f) { return (P.lang === 'fa' && s[f + '_fa']) || s[f]; };

  function split(node, text) {
    node.textContent = text;
    node.dir = dirOf(text);
  }

  /* ---------- data ---------- */
  /* everything from a file or the server is normalised before it is shown or run */
  function clean(s, source) {
    if (!s || typeof s.code !== 'string' || typeof s.title !== 'string' || !s.id) return null;
    var str = function (v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; };
    return {
      id: String(s.id).slice(0, 80), source: source, title: s.title.slice(0, 80), title_fa: str(s.title_fa, 80), category: str(s.category, 40) || 'Other',
      description: str(s.description, 240), description_fa: str(s.description_fa, 240), code: s.code.slice(0, 50000),
      type: s.type === 'script' ? 'script' : 'expression', author: str(s.author, 40),
      target: TARGET_IDS.indexOf(s.target) >= 0 ? s.target : 'selected',
      controls: (Array.isArray(s.controls) ? s.controls : []).filter(function (c) {
        return c && CTRL_TYPES.indexOf(c.type) >= 0 && typeof c.name === 'string' && c.name;
      }).slice(0, 20).map(function (c) { return { type: c.type, name: c.name.slice(0, 60), value: c.value }; })
    };
  }
  function cleanList(data, source) {
    var a = data && Array.isArray(data.snippets) ? data.snippets : [];
    return a.map(function (s) { return clean(s, source); }).filter(Boolean);
  }
  function cleanGroups(data) {
    return (data && Array.isArray(data.groups) ? data.groups : []).filter(function (g) { return g && typeof g.name === 'string'; });
  }

  /* offline first: last synced copy, or the copy shipped with the extension */
  var lib = Bridge.read('server') || window.FCL_SEED || { version: 2, groups: [], snippets: [] };
  var oldIds = Array.isArray(window.FCL_OLD_IDS) ? window.FCL_OLD_IDS : [];
  var fresh = function (l, v) { return v >= 3 ? l : l.filter(function (s) { return oldIds.indexOf(s.id) < 0; }); };
  /* once the admin takes over Essentials, they come from the server */
  function part(data, ess) { return { snippets: (data.snippets || []).filter(function (s) { return (s.section === 'essentials') === ess; }) }; }
  function serverList(data) { return fresh(cleanList(part(data, false), 'server'), data.version); }
  function defaultList(data) {
    var built = cleanList(window.FCL_DEFAULT, 'default');
    if (!data.essentials) return built;
    var note = /\/\/\s*@(slider|layer|loop)\b.*$/gm;
    var bare = function (c) { return c.replace(note, '').replace(/\bvar /g, '').replace(/\s+/g, ''); };
    return cleanList(part(data, true), 'default').map(function (x) {   /* a server copy that lost its // @ marks keeps its controls */
      var b = built.filter(function (d) { return d.id === x.id; })[0];
      if (b && x.code.search(/\/\/\s*@(slider|layer|loop)\b/) < 0 && bare(b.code) === bare(x.code)) x.code = b.code;
      return x;
    });
  }
  var server = serverList(lib), groups = cleanGroups(lib);
  var local = Bridge.read('local'), mine = cleanList(local, 'local');
  var folders = (local && Array.isArray(local.folders) ? local.folders : []).filter(function (f) { return typeof f === 'string' && f.trim(); });
  var defaults = defaultList(lib);
  var SRC = { get 'default'() { return t('essentials'); }, get server() { return t('explore'); }, get local() { return t('mine'); } };
  function allSnips() { return mine.concat(defaults, server); }

  var key = function (s) { return s.source + ':' + s.id; };
  var find = function (k) { return allSnips().filter(function (s) { return key(s) === k; })[0]; };
  function draftSnip(id, title, code, target) {
    return { id: id, source: 'draft', title: title, title_fa: '', category: '', description: '', description_fa: '', code: code, type: 'expression', target: target || 'selected', controls: [] };
  }

  function persist() {
    if (current) keepDraft();
    var o = {}; for (var k in P) o[k] = P[k];
    Bridge.write('prefs', o);
  }
  var persistT;
  function persistSoon() { clearTimeout(persistT); persistT = setTimeout(persist, 400); }
  function saveMine() { if (!Bridge.write('local', { version: 1, snippets: mine, folders: folders })) say(t('diskFail'), 'bad'); }

  /* ---------- messages ---------- */
  var toastT;
  function say(text, kind) {
    var m = $('#toast'); m.hidden = true; void m.offsetWidth; m.hidden = false;
    m.textContent = text; m.dir = dirOf(text); m.className = 'toast ' + (kind || '');
    clearTimeout(toastT); toastT = setTimeout(function () { m.hidden = true; }, kind === 'bad' ? 7000 : 2800);
  }
  $('#toast').onclick = function () { this.hidden = true; };
  function report(e) { say(t(e && e.message ? e.message : String(e)), 'bad'); }
  function ask(text) {
    return new Promise(function (res) {
      var d = $('#ask'); $('#askText').textContent = text; $('#askText').dir = dirOf(text);
      function done(v) { d.close(); res(v); }
      $('#askYes').onclick = function () { done(true); };
      $('#askNo').onclick = function () { done(false); };
      d.oncancel = function () { res(false); };
      d.showModal();
    });
  }

  /* ---------- editor ---------- */
  var cm = CodeMirror($('#code'), {
    mode: 'javascript', lineNumbers: true, tabSize: 2, indentUnit: 2, matchBrackets: true,
    autoCloseBrackets: true, styleActiveLine: true,
    extraKeys: {
      'Ctrl-Space': function () { complete(); },
      'Ctrl-Enter': function () { apply(); }, 'Cmd-Enter': function () { apply(); },
      'Ctrl-S': function () { save(); }, 'Cmd-S': function () { save(); },
      'Ctrl-/': comment, 'Cmd-/': comment,
      Tab: function (c) { c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection('  '); }
    }
  });
  function complete() { cm.showHint({ hint: Hints.hint, completeSingle: false }); }
  function comment() {
    var a = cm.getCursor('from').line, b = cm.getCursor('to').line, all = true, i;
    for (i = a; i <= b; i++) if (!/^\s*\/\//.test(cm.getLine(i))) all = false;
    cm.operation(function () {
      for (i = a; i <= b; i++) {
        var l = cm.getLine(i);
        cm.replaceRange(all ? l.replace(/\/\/ ?/, '') : '// ' + l, { line: i, ch: 0 }, { line: i, ch: l.length });
      }
    });
  }
  var ctxT = 0;
  function refreshContext() {
    if (!Bridge.inAE || Date.now() - ctxT < 2500) return Promise.resolve();
    ctxT = Date.now();
    return Bridge.call('context').then(Hints.setLive, function () {});
  }
  cm.on('focus', refreshContext);
  cm.on('inputRead', function (c, ch) {
    var cur = c.getCursor(), line = c.getLine(cur.line).slice(0, cur.ch);
    if (ch.origin !== '+input' || c.state.completionActive) return;
    if (/[A-Za-z_.]$/.test(ch.text[0]) && !/\/\//.test(line)) { refreshContext(); complete(); }
  });
  cm.on('keyup', function (c, ev) {   /* quotes are auto-closed, so layer("… is caught here */
    if (ev.key !== '"' && ev.key !== "'") return;
    var cur = c.getCursor();
    if (!/\b(layer|effect)\(\s*["']$/.test(c.getLine(cur.line).slice(0, cur.ch))) return;
    ctxT = 0; refreshContext().then(complete);
  });
  var lintT;
  cm.on('change', function () {
    clearTimeout(lintT); lintT = setTimeout(lint, 500);
    if (current) { updateSave(); persistSoon(); }
  });
  function lint() {
    var l = $('#lint');
    try { new Function(cm.getValue()); l.hidden = true; }   /* parses only, never runs */
    catch (e) { l.hidden = false; l.textContent = '✕ ' + e.message; }
    cm.refresh();
  }

  /* ---------- the open code ---------- */
  var current = null, docs = {};
  function savedCode() { return current.code; }
  function isDirty() { return current && cm.getValue() !== savedCode(); }
  function keepDraft() {                                  /* unsaved edits survive switching and restarting */
    if (!current) return;
    var k = key(current);
    if (isDirty()) P.drafts[k] = { text: cm.getValue(), base: current.code }; else delete P.drafts[k];
  }
  function updateSave() { $('#save').hidden = !current || !(current.source === 'draft' || isDirty()); }
  function open(s, show) {
    if (current) keepDraft();
    current = s;
    var k = key(s), d = P.drafts[k];
    if (d && d.base !== s.code) { delete P.drafts[k]; d = null; }
    var text = d ? d.text : s.code;
    if (!docs[k] || (!d && docs[k].getValue() !== s.code)) docs[k] = CodeMirror.Doc(text, 'javascript');
    cm.swapDoc(docs[k]);
    if (s.source !== 'draft') P.open = k;
    if (show !== false) document.body.classList.add('editing');
    renderHead(); lint(); renderList(false); persistSoon();
    setTimeout(function () { cm.refresh(); mark_(); typewriter(); }, 0);
  }
  function renderHead() {
    if (!current) return;
    var title = tr(current, 'title'), desc = tr(current, 'description');
    if (current.controls.length) desc += (desc ? '  •  ' : '') + current.controls.map(function (c) { return c.name; }).join(', ');
    split($('#etitle'), title);
    $('#edesc').textContent = desc; $('#edesc').dir = dirOf(desc);
    $('#apply span').textContent = t(current.type === 'script' ? 'run' : 'apply');
    $('#mEdit').hidden = $('#mDelete').hidden = current.source !== 'local';
    $('#mSave').hidden = current.source === 'local';
    $('#mRead').hidden = $('#mToggle').hidden = $('#mRemove').hidden = current.type === 'script';
    updateSave();
  }
  function newCode() {
    delete P.drafts['draft:new']; delete docs['draft:new'];
    open(draftSnip('new', t('untitled'), ''));
    cm.focus();
  }

  /* ---------- search helpers ---------- */
  var FA = 'ضصثقفغعهخحجچشسیبلاتنمکگظطزرذدپو', EN = 'qwertyuiop[]asdfghjkl;\'zxcvbnm,';
  var MORE = { 'ي': 'd', 'ك': ';', 'ئ': 'm', 'ژ': 'c', 'آ': 'h', 'أ': 'n', 'إ': 'b', '\u200c': ' ' };
  function toEn(s) {
    return s.replace(/[\u0600-\u06FF\u200c]/g, function (c) {
      var i = FA.indexOf(c), n = '۰۱۲۳۴۵۶۷۸۹'.indexOf(c);
      return i >= 0 ? EN[i] : n >= 0 ? String(n) : (MORE[c] || '');
    });
  }
  function matchesQuery(hay, q) {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    if (words.every(function (w) { return hay.indexOf(w) >= 0; })) return true;
    var enWords = toEn(q).toLowerCase().split(/\s+/).filter(Boolean);
    return enWords.length > 0 && enWords.every(function (w) { return hay.indexOf(w) >= 0; });
  }

  /* ---------- library ---------- */
  var view = { src: 'all', q: '' };
  function groupLabel(name) {
    var g = groups.filter(function (x) { return x.name === name; })[0];
    return (P.lang === 'fa' && g && g.fa) || name;
  }
  function visible() {
    var all = view.src === 'local' ? mine : view.src === 'server' ? server : view.src === 'default' ? defaults : allSnips();
    if (view.src === 'fav') all = all.filter(function (s) { return P.favs.indexOf(key(s)) >= 0; });
    return all.filter(function (s) {                     /* match in either language or Persian-layout English */
      var hay = [s.title, s.title_fa, s.category, groupLabel(s.category), s.description, s.description_fa, s.code].join(' ').toLowerCase();
      return matchesQuery(hay, view.q);
    });
  }
  function mark(node, text) {
    var q = view.q.trim().toLowerCase(), low = text.toLowerCase(), at = q ? low.indexOf(q) : -1;
    if (at < 0 && q) { q = toEn(q).trim().toLowerCase(); at = q ? low.indexOf(q) : -1; }
    if (at < 0) { node.textContent = text; return; }
    node.appendChild(document.createTextNode(text.slice(0, at)));
    node.appendChild(el('mark', '', text.slice(at, at + q.length)));
    node.appendChild(document.createTextNode(text.slice(at + q.length)));
  }
  function row(s, k) {
    var n = el('div', 'item' + (current && key(current) === key(s) ? ' on' : '')); n.tabIndex = 0; n.dataset.key = key(s);
    if (k !== null) { n.classList.add('rv'); n.style.setProperty('--k', Math.min(k, 12)); }
    var title = tr(s, 'title'), desc = tr(s, 'description');
    var txt = el('div', 'txt'), h = el('h4'), p = el('p');
    mark(h, title); mark(p, desc); h.dir = dirOf(title); p.dir = dirOf(desc);
    txt.appendChild(h); if (desc) txt.appendChild(p); n.appendChild(txt);
    if (s.type === 'script') n.appendChild(el('span', 'tag', 'jsx'));
    if (s.source === 'server' && s.author) n.appendChild(el('span', 'tag', s.author));
    var on = P.favs.indexOf(key(s)) >= 0;
    var fav = el('button', 'act fav' + (on ? ' on' : '')); fav.appendChild(icon('i-star')); fav.title = t('favs');
    fav.onclick = function (e) {
      e.stopPropagation();
      var idx = P.favs.indexOf(key(s));
      if (idx >= 0) P.favs.splice(idx, 1); else P.favs.push(key(s));
      persist(); renderList(false);
    };
    var run = el('button', 'act run'); run.appendChild(icon('i-play')); run.title = t(s.type === 'script' ? 'run' : 'apply');
    run.onclick = function (e) { e.stopPropagation(); open(s, false); apply(); };
    n.appendChild(fav);
    if (s.source !== 'local') {
      var cp = el('button', 'act add', '+'); cp.title = t('addToFolder');
      cp.onclick = function (e) { e.stopPropagation(); addToMine(s); }; n.appendChild(cp);
    }
    n.appendChild(run);
    n.onclick = function () { open(s); };
    n.onkeydown = function (e) { if (e.key === 'Enter' && e.target === n) open(s); };
    return n;
  }
  function renderList(animate) {
    var box = $('#list'), top = box.scrollTop, list = visible(), by = {}, order = [], k = 0;
    box.textContent = '';
    if (view.src === 'all') {
      if (!list.length) box.appendChild(el('div', 'empty', t('noResult')));
      else list.forEach(function (s) { var r = row(s, null); r.appendChild(el('span', 'tag', SRC[s.source])); box.appendChild(r); });
      box.scrollTop = top; return;
    }
    var gid = function (src, cat) { return src + '/' + cat; };
    if (view.src === 'local' && !view.q) folders.forEach(function (f) { by[gid('local', f)] = []; order.push(gid('local', f)); });
    list.forEach(function (s) { var n = gid(s.source, s.category); if (!by[n]) { by[n] = []; order.push(n); } by[n].push(s); });
    if (view.src === 'local') { var add = el('button', 'btn-g newf', t('newFolderBtn')); add.onclick = newFolder; box.appendChild(add); }
    var shown = order.filter(function (n) { return by[n].length || (view.src === 'local' && !view.q); });
    shown.forEach(function (name) {
      var forced = !!view.q.trim();
      var isOpen = forced || !P.closed[name];
      var g = el('div', 'group' + (isOpen ? ' open' : '')), head = el('button', 'ghead'), body = el('div', 'gbody');
      var src = name.split('/')[0], cat = name.slice(src.length + 1);
      var label = (view.src === 'all' || view.src === 'fav' ? SRC[src] + ' · ' : '') + (src === 'server' ? groupLabel(cat) : cat), b = el('b', '', label); b.dir = dirOf(label);
      head.appendChild(icon('i-next')); head.appendChild(b); head.appendChild(el('small', '', by[name].length));
      head.setAttribute('aria-expanded', isOpen);
      function fill(anim) { if (!body.childNodes.length) by[name].forEach(function (s, i) { body.appendChild(row(s, anim ? i : null)); }); }
      if (isOpen) fill(animate);
      head.onclick = function () {
        var o = g.classList.toggle('open'); P.closed[name] = !o; head.setAttribute('aria-expanded', o);
        if (o) { body.textContent = ''; fill(true); }
        persistSoon();
      };
      if (animate) { g.classList.add('rv'); g.style.setProperty('--k', k++); }
      g.appendChild(head);
      if (view.src === 'local') {
        var tools = el('div', 'ftools'), rn = el('button', '', t('renameFolderBtn')), rm = el('button', '', t('deleteFolderBtn'));
        rn.onclick = function () { renameFolder(cat); }; rm.onclick = function () { dropFolder(cat); };
        tools.appendChild(rn); tools.appendChild(rm); g.appendChild(tools);
      }
      g.appendChild(body); box.appendChild(g);
    });
    if (!shown.length) box.appendChild(el('div', 'empty', t(view.q ? 'noResult' : view.src === 'local' ? 'noMine' : view.src === 'fav' ? 'noFav' : 'noResult')));
    box.scrollTop = top;
  }

  /* ---------- search ---------- */
  var cursorAt = -1;
  function setQuery(v) {
    view.q = v; cursorAt = -1;
    $('#clear').hidden = !v; $('#slash').hidden = !!v;
    if (v) document.body.classList.remove('editing');
    renderList(false);
  }
  $('#search').oninput = function () { setQuery(this.value); };
  $('#clear').onclick = function () { $('#search').value = ''; setQuery(''); $('#search').focus(); };
  $('#search').onkeydown = function (e) {
    var rows = $$('#list .group.open .item, #list > .item');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!rows.length) return;
      cursorAt = (cursorAt + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
      rows.forEach(function (r, i) { r.classList.toggle('cursor', i === cursorAt); });
      rows[cursorAt].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && rows.length) {
      var s = find(rows[Math.max(cursorAt, 0)].dataset.key);
      if (s) { if (e.ctrlKey || e.metaKey) { open(s, false); apply(); } else open(s); }
    } else if (e.key === 'Escape') { this.value = ''; setQuery(''); }
  };

  /* ---------- save ---------- */
  var editing = null;
  function save() {
    if (!current) return;
    if (current.source === 'local') {
      var m = find(key(current));
      if (m) {
        m.code = cm.getValue(); current = m; delete P.drafts[key(m)];
        saveMine(); renderHead(); persist(); return say(t('saved'), 'good');
      }
    }
    editDialog(null);
  }
  function editDialog(existing) {
    if (!existing && !current) return;
    editing = existing;
    var s = existing || current, f = $('#form').elements;
    $('#dlgTitle').textContent = t(existing ? 'editTitle' : 'saveTitle');
    f.title.value = s.source === 'draft' ? '' : tr(s, 'title');
    f.category.value = s.category; f.description.value = tr(s, 'description');
    f.type.value = s.type; f.target.value = s.target;
    f.controls.value = s.controls.map(function (c) { return c.type + ' | ' + c.name + ' | ' + (c.value === undefined ? '' : JSON.stringify(c.value)); }).join('\n');
    var dl = $('#catList'), seen = {}; dl.textContent = '';
    folders.concat(mine.map(function (x) { return x.category; })).forEach(function (n) {
      if (n && !seen[n]) { seen[n] = 1; var o = el('option'); o.value = n; dl.appendChild(o); }
    });
    $('#dlg').querySelector('details').open = false;
    $('#dlg').showModal();
  }
  function parseControls(text) {
    return text.split('\n').map(function (l) {
      var p = l.split('|').map(function (x) { return x.trim(); });
      if (!p[1]) return null;
      var v; try { v = p[2] ? JSON.parse(p[2]) : undefined; } catch (e) { v = undefined; }
      return { type: p[0].toLowerCase(), name: p[1], value: v };
    }).filter(Boolean);
  }
  $('#form').addEventListener('submit', function (e) {
    var f = this.elements;
    var titleVal = f.title.value.trim(), catVal = f.category.value.trim();
    if (!titleVal) { e.preventDefault(); f.title.focus(); return; }
    if (!catVal) { e.preventDefault(); f.category.focus(); return; }
    var s = clean({
      id: editing ? editing.id : 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: titleVal, category: catVal, description: f.description.value.trim(),
      type: f.type.value, target: f.target.value, controls: parseControls(f.controls.value), code: cm.getValue()
    }, 'local');
    if (!s) { e.preventDefault(); return; }
    var i = mine.map(function (x) { return x.id; }).indexOf(s.id);
    if (i >= 0) mine[i] = s; else mine.unshift(s);
    addFolder(s.category);
    saveMine();
    if (current) { delete P.drafts[key(current)]; delete docs[key(current)]; }
    delete docs[key(s)];
    current = null; P.closed['local/' + s.category] = false;
    open(s); say(t('saved'), 'good');
  });
  $('#cancel').onclick = function () { $('#dlg').close(); };

  /* ---------- After Effects actions ---------- */
  function apply(fb) {
    if (!current) return;
    var s = current, code = cm.getValue();
    if (!code.trim()) return say(t('empty'), 'bad');
    if (s.type === 'script') {
      return ask(t('runAsk', tr(s, 'title'))).then(function (ok) {
        if (ok) Bridge.call('script', { code: code }).then(function () { pulse(); say(t('ran'), 'good'); }, report);
      });
    }
    if (typeof fb !== 'string' && s.target !== 'sourceText') {       /* nothing selected: ask with the wheel */
      return Bridge.call('context').then(function (c) { c.props.length ? apply('') : openHex(); }, report);
    }
    Bridge.call('apply', { code: code, fallback: typeof fb === 'string' ? fb : s.target, controls: s.controls }).then(function (r) {
      if (r.errors.length) say(t('exprErr', r.errors.join(' | ')), 'bad');
      else { pulse(); say(t('applied', r.names.filter(function (n, i) { return r.names.indexOf(n) === i; }).join(', ')), 'good'); }
      ctxT = 0; refreshContext();
    }, report);
  }
  function pulse() { var w = $('#applyW'); w.classList.remove('pulse'); void w.offsetWidth; w.classList.add('pulse'); }
  $('#apply').onclick = function () { apply(); };
  $('#save').onclick = save;
  $('#new').onclick = newCode;
  $('#back').onclick = function () { keepDraft(); document.body.classList.remove('editing'); renderList(true); };

  /* more menu */
  $('#more').onclick = function (e) { e.stopPropagation(); $('#menu').hidden = !$('#menu').hidden; };
  document.addEventListener('click', function (e) { if (!e.target.closest('#more')) $('#menu').hidden = true; });
  $('#mSave').onclick = function () { editDialog(null); };
  $('#mEdit').onclick = function () { editDialog(current); };
  $('#mRead').onclick = function () {
    Bridge.call('pull').then(function (r) {
      delete P.drafts['draft:pull']; delete docs['draft:pull'];
      open(draftSnip('pull', r.layer + ' · ' + r.name, r.code)); say(t('readOk'), 'good');
    }, report);
  };
  $('#mToggle').onclick = function () { Bridge.call('toggle').then(function () { say(t('toggled'), 'good'); }, report); };
  $('#mRemove').onclick = function () { Bridge.call('remove').then(function () { say(t('removed'), 'good'); }, report); };
  $('#mDelete').onclick = function () {
    if (!current) return;
    var s = current;
    ask(t('delAsk', tr(s, 'title'))).then(function (ok) {
      if (!ok) return;
      mine = mine.filter(function (x) { return x.id !== s.id; }); saveMine();
      var k = key(s), fIdx = P.favs.indexOf(k);
      if (fIdx >= 0) P.favs.splice(fIdx, 1);
      delete P.drafts[k]; delete docs[k];
      current = null; document.body.classList.remove('editing');
      open(mine[0] || defaults[0] || server[0] || draftSnip('new', t('untitled'), 'value;'), false);
    });
  };

  /* ---------- settings ---------- */
  function slideInd(seg, value) {
    var on = null;
    [].forEach.call(seg.querySelectorAll('button'), function (b) { var is = b.dataset.v === String(value); b.classList.toggle('on', is); if (is) on = b; });
    var ind = seg.querySelector('.ind');
    if (on && on.offsetWidth) { ind.style.width = on.offsetWidth + 'px'; ind.style.transform = 'translateX(' + on.offsetLeft + 'px)'; }
  }
  function slideAll() { slideInd($('#source'), view.src); slideInd($('#langSeg'), P.lang); slideInd($('#sizeSeg'), P.size); }
  function brand() {
    var src = P.logo || 'img/xgraph.svg';
    $('#logo').src = src; $('#logoPrev').src = src;
    $('#brandName').hidden = !P.logo;             /* the built-in logo already contains the name */
  }
  function updateWheelColors(c) {
    var wOn = $('#wOn'), wRim = $('#wRim');
    if (wOn && wOn.children.length >= 3) {
      wOn.children[0].setAttribute('stop-color', c[2]);
      wOn.children[1].setAttribute('stop-color', c[3]);
      wOn.children[2].setAttribute('stop-color', c[4]);
    }
    if (wRim && wRim.children.length >= 3) {
      wRim.children[2].setAttribute('stop-color', 'rgb(' + c[1] + ')');
    }
  }
  function look() {
    var c = COLORS[P.color], r = document.documentElement.style;
    r.setProperty('--a', c[0]); r.setProperty('--a2', c[1]); r.setProperty('--lit-1', c[2]); r.setProperty('--lit-2', c[3]); r.setProperty('--lit-3', c[4]);
    r.fontSize = P.size + 'px';
    updateWheelColors(c);
    document.body.classList.toggle('still', !P.motion);
    setCursor(P.cursor);
    brand();
    $('#swMotion').setAttribute('aria-checked', P.motion); $('#swCursor').setAttribute('aria-checked', P.cursor);
    $$('#colors button').forEach(function (b, i) { b.classList.toggle('on', i === P.color); });
    slideAll(); cm.refresh();
  }
  function language() {
    var root = document.documentElement;
    root.lang = P.lang; root.dir = P.lang === 'fa' ? 'rtl' : 'ltr';
    Hints.setLang(P.lang);
    $$('[data-t]').forEach(function (n) { n.textContent = t(n.dataset.t); });
    $$('[data-t-title]').forEach(function (n) { n.title = t(n.dataset.tTitle); n.setAttribute('aria-label', n.title); });
    $$('[data-t-ph]').forEach(function (n) { n.placeholder = t(n.dataset.tPh); });
    $('#setTitle').textContent = t('settings');
    status(); renderList(true); if (current) renderHead(); slideAll();
  }
  function openSettings() { $('#settings').showModal(); split($('#setTitle'), t('settings')); slideAll(); }
  $('#gear').onclick = openSettings;
  $('#site').onclick = function () { Bridge.open('https://ahmadfakheri.ir'); };
  $('#setClose').onclick = function () { $('#settings').close(); };
  $('#settings').addEventListener('close', function () { persist(); });
  COLORS.forEach(function (c, i) {
    var b = el('button'); b.style.setProperty('--c', c[0]); b.setAttribute('aria-label', 'Color ' + (i + 1));
    b.onclick = function () { P.color = i; look(); persist(); };
    $('#colors').appendChild(b);
  });
  $('#langSeg').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; P.lang = b.dataset.v; language(); persist(); };
  $('#sizeSeg').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; P.size = +b.dataset.v; look(); persist(); };
  $('#swMotion').onclick = function () { P.motion = !P.motion; look(); persist(); };
  $('#swCursor').onclick = function () { P.cursor = !P.cursor; look(); persist(); };
  $('#logoPrev').onclick = $('#photoBtn').onclick = function () { $('#photoFile').click(); };
  $('#photoReset').onclick = function () { P.logo = ''; brand(); persist(); };
  $('#photoFile').onchange = function () {
    var file = this.files[0], input = this; if (!file) return;
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {                       /* keep the shape and transparency, just shrink */
        var w = img.width || 472, h = img.height || 100, k = Math.min(1, 640 / w, 160 / h), c = el('canvas');
        c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        P.logo = c.toDataURL('image/png'); brand(); persist();
      };
      img.onerror = function () { say(t('badFile'), 'bad'); };
      img.src = rd.result; input.value = '';
    };
    rd.readAsDataURL(file);
  };

  /* ---------- import / export ---------- */
  function close(msg, kind) { $('#settings').close(); say(msg, kind); }
  $('#export').onclick = function () {
    if (!mine.length) return close(t('nothing'), 'bad');
    var data = JSON.stringify({ version: 1, snippets: mine, folders: folders }, null, 1);
    if (Bridge.inAE && window.cep && window.cep.fs) {
      var r = window.cep.fs.showSaveDialogEx('Export', '', ['json'], 'my-expressions.json');
      if (r.err === 0 && r.data) window.cep.fs.writeFile(r.data, data).err === 0 ? close(t('exported'), 'good') : close(t('diskFail'), 'bad');
    } else {
      var url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      var a = el('a'); a.href = url; a.download = 'my-expressions.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      close(t('exported'), 'good');
    }
  };
  $('#import').onclick = function () { $('#file').click(); };
  $('#file').onchange = function () {
    var file = this.files[0], input = this; if (!file) return;
    var rd = new FileReader();
    rd.onload = function () {
      var list = [];
      try { list = cleanList(JSON.parse(rd.result), 'local'); } catch (e) {}
      list.forEach(function (s) {
        s.id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        addFolder(s.category);
        mine.push(s);
      });
      if (list.length) { saveMine(); renderList(true); close(t('imported', list.length), 'good'); } else close(t('badFile'), 'bad');
      input.value = '';
    };
    rd.readAsText(file);
  };

  /* ---------- server sync (read only, no login) ---------- */
  var syncing = false, online = false;
  function status() {
    $('#reload').classList.toggle('spin', syncing);
    var s = $('#status'); s.className = syncing ? 'busy' : online ? 'ok' : '';
    s.lastChild.textContent = syncing ? t('syncing') : t(online ? 'synced' : 'offline', server.length);
  }
  function notify(data) {             /* tell the sender once their suggestion is published */
    var got = [], rest = [];
    (Bridge.read('sent') || []).forEach(function (id) {
      var s = data.snippets.filter(function (x) { return x.id === 's-' + id.slice(2); })[0];
      if (s) got.push(s.title); else rest.push(id);
    });
    if (!got.length || $('#ask').open) return;
    Bridge.write('sent', rest);
    $('#askNo').hidden = true;
    ask((P.lang === 'fa' ? 'پیشنهادت تأیید و منتشر شد 🎉 ' : 'Your suggestion was approved and published 🎉 ') + got.join('، ')).then(function () { $('#askNo').hidden = false; });
  }
  function sync(manual) {
    if (syncing) return; syncing = true; status();
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 10000) : null;
    fetch(CFG.libraryUrl + '?v=3&t=' + Date.now(), ctl ? { cache: 'no-store', signal: ctl.signal } : { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      if (!data || !Array.isArray(data.snippets)) throw new Error('bad data');
      var changed = JSON.stringify(data) !== JSON.stringify(lib);
      online = true;
      if (changed) {
        lib = data; server = serverList(data); defaults = defaultList(data); groups = cleanGroups(data); Bridge.write('server', data);
        if (current && (current.source === 'server' || current.source === 'default')) {
          var s = find(key(current)), edited = isDirty();
          if (s) { current = s; if (!edited && cm.getValue() !== s.code) cm.setValue(s.code); renderHead(); }
        }
        renderList(false);
      }
      if (manual) close(t('updated'), 'good');
      notify(data);
    }).catch(function () {
      online = false;
      if (manual) close(t('syncFail'), 'bad');
    }).then(function () { if (timer) clearTimeout(timer); syncing = false; status(); });
  }
  $('#reload').onclick = function () { sync(true); };
  $('#syncBtn').onclick = function () { sync(true); };
  window.addEventListener('online', function () { sync(false); });
  window.addEventListener('offline', function () { online = false; status(); });

  /* ---------- layout ---------- */
  $('#source').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    view.src = b.dataset.v; slideInd(this, view.src); renderList(true);
  };
  $('#split').addEventListener('pointerdown', function (e) {
    var split = this, main = document.querySelector('main');
    split.setPointerCapture(e.pointerId);
    function move(ev) {
      var z = window.FCL_ZOOM || 1, w = main.offsetWidth, x = P.lang === 'fa' ? main.offsetLeft + w - ev.clientX / z : ev.clientX / z - main.offsetLeft;
      $('#lib').style.setProperty('--libw', Math.max(220, Math.min(w - 300, x)) + 'px');
      slideAll(); cm.refresh();
    }
    split.addEventListener('pointermove', move);
    split.addEventListener('pointerup', function () { split.removeEventListener('pointermove', move); }, { once: true });
  });
  document.addEventListener('keydown', function (e) {
    if (document.querySelector('dialog[open]')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !cm.hasFocus()) { e.preventDefault(); save(); }
  });
  window.addEventListener('resize', function () { slideAll(); cm.refresh(); });
  window.addEventListener('beforeunload', persist);

  /* ---------- the website's cursor ---------- */
  var gc = null;
  function moveCursor(e) {
    gc.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
    gc.classList.toggle('hov', !!e.target.closest('button,a,input,select,.item,summary'));
    var host = e.target.closest('dialog') || document.body;      /* stay above open dialogs */
    if (gc.parentNode !== host) host.appendChild(gc);
    gc.hidden = false;
  }
  function hideCursor() { if (gc) gc.hidden = true; }
  function setCursor(on) {
    document.body.classList.toggle('cursor-on', on);
    if (on && !gc) {
      gc = el('div', 'gc'); gc.hidden = true;
      gc.innerHTML = '<svg width="32" height="34" viewBox="0 0 32 34"><path d="M6 6L26 13L16.2 16.2L13 26Z"/></svg>';
      document.body.appendChild(gc);
      document.addEventListener('mousemove', moveCursor);
      document.documentElement.addEventListener('mouseleave', hideCursor);
    } else if (!on && gc) {
      gc.remove(); gc = null;
      document.removeEventListener('mousemove', moveCursor);
      document.documentElement.removeEventListener('mouseleave', hideCursor);
    }
  }

  /* ---------- my folders ---------- */
  function askName(title, value) {
    return new Promise(function (res) {
      var d = $('#pick'), i = $('#nameIn'), dl = $('#folderList');
      $('#nameText').textContent = title; $('#nameText').dir = dirOf(title);
      i.value = value || ''; dl.textContent = '';
      folders.forEach(function (f) { var o = el('option'); o.value = f; dl.appendChild(o); });
      function done(v) { d.close(); res(v); }
      $('#nameYes').onclick = function () { done(i.value.trim()); };
      $('#nameNo').onclick = function () { done(''); };
      i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); done(i.value.trim()); } };
      d.oncancel = function () { res(''); };
      d.showModal(); i.focus(); i.select();
    });
  }
  function addFolder(f) { if (f && folders.indexOf(f) < 0) folders.push(f); }
  mine.forEach(function (s) { addFolder(s.category); });
  function changed() { saveMine(); renderList(false); }
  function newFolder() { askName(t('newFolderAsk'), '').then(function (f) { if (f) { addFolder(f.slice(0, 40)); changed(); } }); }
  function renameFolder(old) {
    askName(t('renameFolderAsk'), old).then(function (f) {
      f = f.slice(0, 40);
      if (!f || f === old) return;
      mine.forEach(function (s) { if (s.category === old) s.category = f; });
      var idx = folders.indexOf(old);
      if (idx >= 0) folders.splice(idx, 1);
      addFolder(f);
      if ('local/' + old in P.closed) { P.closed['local/' + f] = P.closed['local/' + old]; delete P.closed['local/' + old]; }
      persist(); changed();
    });
  }
  function dropFolder(f) {
    ask(t('dropFolderAsk', f)).then(function (ok) {
      if (!ok) return;
      mine.forEach(function (s) {
        if (s.category === f) {
          var k = key(s), fIdx = P.favs.indexOf(k);
          if (fIdx >= 0) P.favs.splice(fIdx, 1);
          delete P.drafts[k]; delete docs[k];
        }
      });
      mine = mine.filter(function (s) { return s.category !== f; });
      folders = folders.filter(function (x) { return x !== f; });
      delete P.closed['local/' + f];
      if (current && current.source === 'local' && current.category === f) {
        current = null;
        open(mine[0] || defaults[0] || server[0] || draftSnip('new', t('untitled'), 'value;'), false);
      }
      persist(); changed();
    });
  }
  function addToMine(s) {
    askName(t('addToFolderAsk'), folders[0] || 'My Folder').then(function (f) {
      if (!f) return;
      var c = clean(s, 'local');
      if (!c) return;
      c.category = f.slice(0, 40); c.id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      addFolder(c.category); mine.unshift(c); changed(); say(t('addedToFolder', c.category), 'good');
    });
  }

  /* ---------- "/" palette ---------- */
  var found = [], at = 0;
  function palRender() {
    var q = $('#palQ').value, box = $('#palList');
    found = allSnips().filter(function (s) {
      var hay = [s.title, s.title_fa, s.category, groupLabel(s.category), s.description, s.description_fa].join(' ').toLowerCase();
      return matchesQuery(hay, q);
    }).slice(0, 40);
    at = 0; box.textContent = '';
    found.forEach(function (s, i) {
      var r = el('div', 'prow'); r.appendChild(el('span', '', tr(s, 'title'))); r.appendChild(el('small', '', SRC[s.source] + ' · ' + s.category));
      r.onmousemove = function () { at = i; palMark(); };
      r.onclick = function () { choose(s); };
      box.appendChild(r);
    });
    palMark();
  }
  function palMark() {
    [].forEach.call($('#palList').children, function (r, i) { r.classList.toggle('on', i === at); });
  }
  function openPalette() { $('#palQ').value = ''; palRender(); $('#pal').showModal(); $('#palQ').focus(); }
  $('#palQ').oninput = palRender;
  $('#palQ').onkeydown = function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!found.length) return;
      at = (at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; palMark();
      $('#palList').children[at].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); if (found[at]) choose(found[at]); }
  };
  $('#pal').onclick = function (e) { if (e.target === this) this.close(); };
  function choose(s) {
    $('#pal').close(); open(s, false);
    apply();
  }

  /* ---------- weapon-wheel property picker ---------- */
  var waitT = null, sel = -1;
  var FACES = [['anchor', 'Anchor'], ['position', 'Position'], ['scale', 'Scale'], ['', 'Others'], ['rotation', 'Rotation'], ['opacity', 'Opacity']];
  function stopWait() { clearTimeout(waitT); waitT = null; }
  function closeHex() { stopWait(); if ($('#hex').open) $('#hex').close(); }
  function svg(tag, attrs, parent, text) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text) n.textContent = text;
    parent.appendChild(n); return n;
  }
  function pt(deg, r) { var a = deg * Math.PI / 180; return (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1); }
  var R = 76, ang = -90, hs = $('#hexSvg'), defs = svg('defs', {}, hs);
  function grad(id, stops) { var g = svg('linearGradient', { id: id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs); stops.forEach(function (c) { svg('stop', { offset: c[0], 'stop-color': c[1], 'stop-opacity': c[2] === undefined ? 1 : c[2] }, g); }); }
  grad('wOff', [[0, '#3b404b'], [.52, '#242830'], [1, '#171a20']]);
  grad('wOn', [[0, '#4a92ff'], [.5, '#0a66ff'], [1, '#0050d4']]);
  grad('wRim', [[0, '#ffffff', .2], [.55, '#ffffff', .05], [1, '#3d86ff', .7]]);
  svg('circle', { r: R, 'class': 'orbit' }, hs);
  var lit = svg('circle', { r: R, 'class': 'lit', 'stroke-dasharray': (R * Math.PI / 2).toFixed(1) + ' 999' }, hs);
  var segs = FACES.map(function (f, i) {
    var p = pt(i * 60 - 90, R).split(' '), g = svg('g', { transform: 'translate(' + p[0] + ' ' + p[1] + ')', 'class': 'node' }, hs);
    var inn = svg('g', { 'class': 'in' }, g), body = svg('g', { 'class': 'b' }, inn);
    inn.style.animationDelay = i * 35 + 'ms';
    svg('circle', { r: 33, 'class': 'halo' }, body); svg('circle', { r: 30, 'class': 'off' }, body); svg('circle', { r: 30, 'class': 'onf' }, body);
    svg('text', {}, body, f[1]);
    g.onmousemove = function () { pick(i); };
    g.onmouseleave = function () { pick(-1); };
    g.onclick = function () { run(i); };
    return g;
  });
  var hub = svg('g', { 'class': 'hub' }, hs);
  svg('circle', { r: 23 }, hub); svg('path', { d: 'M-6-6 6 6M6-6-6 6' }, hub); hub.onclick = closeHex;
  function pick(i) {
    sel = i; segs.forEach(function (g, n) { g.classList.toggle('on', n === i); });
    lit.style.opacity = i < 0 ? 0 : 1;
    if (i >= 0) { ang += ((i * 60 - 90 - ang) % 360 + 540) % 360 - 180; lit.style.transform = 'rotate(' + (ang - 45) + 'deg)'; }
  }
  function run(i) { if (FACES[i][0]) { closeHex(); apply(FACES[i][0]); } else waitForProperty(); }
  function openHex() {
    stopWait(); $('#hexText').textContent = ''; segs[3].querySelector('text').textContent = t('others'); pick(-1); $('#hex').showModal();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  document.addEventListener('keydown', function (e) {
    if (!$('#hex').open || e.ctrlKey || e.metaKey) return;
    var i = ['KeyA', 'KeyP', 'KeyS', 'KeyO', 'KeyR', 'KeyT'].indexOf(e.code);
    if (e.key === 'ArrowRight') i = (sel + 1) % 6;
    if (e.key === 'ArrowLeft') i = (sel + 5 + (sel < 0 ? 1 : 0)) % 6;
    if (i >= 0) { e.preventDefault(); pick(i); if (e.code.indexOf('Key') === 0 && !e.repeat) run(i); }
    else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); run(sel); }
  }, true);
  function waitForProperty() {
    stopWait(); $('#hexText').textContent = t('waitProp');
    (function poll() {
      waitT = setTimeout(function () {
        var id = waitT;
        Bridge.call('context').then(function (c) {
          if (waitT !== id) return;
          if (c.props.length) { closeHex(); apply(''); } else poll();
        }, function (e) { closeHex(); report(e); });
      }, 500);
    })();
  }
  $('#hex').addEventListener('cancel', stopWait);
  $('#hex').addEventListener('close', stopWait);

  /* ---------- editable values: // @slider min max · // @layer · // @loop ---------- */
  var marks = [], popReq = 0;
  function tokens() {
    var out = [];
    cm.eachLine(function (h) {
      var m = /\/\/\s*@(slider|layer|loop)\b(.*)$/.exec(h.text);
      if (!m) {                          /* loopIn / loopOut always get the mode picker */
        if (!/loop(In|Out)(Duration)?\(\s*["']/.test(h.text.split('//')[0])) return;
        m = { 1: 'loop', 2: '', index: h.text.length };
      }
      var code = h.text.slice(0, m.index), tk = { type: m[1], line: cm.getLineNumber(h) }, x, last;
      if (tk.type === 'slider') {
        var re = /-?(\d+\.?\d*|\.\d+)/g; while ((x = re.exec(code))) last = x;
        if (!last) return;
        var r = m[2].trim().split(/\s+/).map(parseFloat), v = +last[0];
        tk.ch = last.index; tk.text = last[0];
        tk.min = isNaN(r[0]) ? Math.min(0, v * 2) : r[0]; tk.max = isNaN(r[1]) ? Math.max(100, v * 2) : r[1];
      } else if (tk.type === 'layer') {
        x = /layer\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/.exec(code); if (!x) return;
        var q = x[1] !== undefined ? '"' : "'";
        tk.quote = q; tk.ch = x.index + x[0].indexOf(q) + 1; tk.text = x[1] !== undefined ? x[1] : x[2];
      } else {
        x = /loop(In|Out)(Duration)?\(\s*["'](\w+)["']/.exec(code); if (!x) return;
        tk.ch = x.index; tk.text = x[0]; tk.dir = x[1]; tk.dur = x[2] || ''; tk.mode = x[3];
      }
      out.push(tk);
    });
    return out;
  }
  function mark_() {
    marks.forEach(function (m) { m.clear(); });
    marks = tokens().filter(function (k) { return k.text; }).map(function (k) {
      return cm.markText({ line: k.line, ch: k.ch }, { line: k.line, ch: k.ch + k.text.length }, { className: 'tok' });
    });
  }
  cm.on('change', mark_);
  function put(tk, text) { cm.replaceRange(text, { line: tk.line, ch: tk.ch }, { line: tk.line, ch: tk.ch + tk.text.length }); tk.text = text; }
  function choice(box, list, value, on) {
    var s = el('select');
    list.forEach(function (v) { s.add(new Option(v, v)); });
    s.value = value; s.onchange = function () { on(s.value); }; box.appendChild(s); return s;
  }
  function paint() {                 /* fills the slider track up to the thumb */
    var r = $('#pop input[type=range]'); if (r) r.style.setProperty('--p', 100 * (r.value - r.min) / (r.max - r.min || 1) + '%');
  }
  $('#pop').addEventListener('input', paint);
  function openPop(tk, x, y) {
    var p = $('#pop'), reqId = ++popReq;
    p.textContent = ''; p.hidden = false;
    if (tk.type === 'slider') {
      var range = el('input'), num = el('input'); range.type = 'range'; num.type = 'number';
      range.min = tk.min; range.max = tk.max; range.step = num.step = (tk.max - tk.min) <= 2 ? 0.01 : (tk.max - tk.min) <= 20 ? 0.1 : 1;
      range.value = num.value = tk.text;
      range.oninput = function () { num.value = this.value; put(tk, this.value); };
      num.oninput = function () { if (this.value !== '' && isFinite(this.value)) { range.value = this.value; put(tk, String(+this.value)); } };
      p.appendChild(range); p.appendChild(num); paint();
    } else if (tk.type === 'loop') {
      var build = function () { put(tk, 'loop' + tk.dir + tk.dur + '("' + tk.mode + '"'); };
      choice(p, ['In', 'Out'], tk.dir, function (v) { tk.dir = v; build(); });
      choice(p, ['cycle', 'pingpong', 'offset', 'continue'], tk.mode, function (v) { tk.mode = v; build(); });
    } else {
      var set = function (name) {
        if (!name) return;
        var q = tk.quote || '"';
        put(tk, name.replace(/\\/g, '\\\\').split(q).join('\\' + q));
      };
      Bridge.call('context').then(function (c) {
        if (popReq !== reqId || p.hidden) return;
        var ph = t('layerPlaceholder');
        var s = choice(p, [ph].concat(c.layers), ph, function (v) { if (v !== ph) set(v); });
        var b = el('button', 'btn-g', t('selectedLayerBtn'));
        b.onclick = function () {
          Bridge.call('context').then(function (n) {
            n.selected.length ? (set(n.selected[0]), s.value = n.selected[0]) : say(t('selectLayerFirst'), 'bad');
          }, report);
        };
        p.appendChild(b);
      }, function (e) { if (popReq === reqId) { p.hidden = true; report(e); } });
    }
    var z = window.FCL_ZOOM || 1;
    p.style.left = Math.max(8, Math.min(x / z - 20, window.innerWidth / z - 248)) + 'px';
    p.style.top = Math.max(8, Math.min(y / z + 14, window.innerHeight / z - 110)) + 'px';
  }
  cm.getWrapperElement().addEventListener('click', function (e) {
    var c = cm.coordsChar({ left: e.clientX, top: e.clientY });
    var tk = tokens().filter(function (k) { return k.line === c.line && c.ch >= k.ch && c.ch <= k.ch + k.text.length; })[0];
    if (tk && e.target.closest('.tok')) openPop(tk, e.clientX, e.clientY);
  });
  document.addEventListener('mousedown', function (e) { if (!e.target.closest('#pop,.tok')) $('#pop').hidden = true; });
  cm.on('swapDoc', function () { $('#pop').hidden = true; });

  /* typewriter reveal: visual only, the code itself is untouched */
  var typeT;
  function typewriter() {
    var box = cm.getWrapperElement(); clearTimeout(typeT); box.classList.remove('typing'); void box.offsetWidth;
    [].forEach.call(box.querySelectorAll('.CodeMirror-line'), function (n, i) { n.style.animationDelay = Math.min(i, 14) * 18 + 'ms'; });
    box.classList.add('typing'); typeT = setTimeout(function () { box.classList.remove('typing'); }, 520);
  }

  /* ---------- suggest to the admin ---------- */
  $('#mSuggest').onclick = function () {
    if (!cm.getValue().trim()) return say(t('empty'), 'bad');
    var box = $('#sErr'); if (box) box.textContent = '';
    $('#sT').value = current && current.source !== 'draft' ? tr(current, 'title') : '';
    $('#sD').value = '';
    $('#sug').showModal();
  };
  $('#sNo').onclick = function () { $('#sug').close(); };
  $('#sYes').onclick = function () {
    var body = { title: $('#sT').value.trim(), description: $('#sD').value.trim(), author: $('#sA').value.trim(), code: cm.getValue() };
    if (!body.title) return $('#sT').focus();
    if (!body.description) return $('#sD').focus();
    var btn = this, box = $('#sErr');
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : null;
    if (!box) { box = el('p', ''); box.id = 'sErr'; box.style.color = '#ff8b95'; $('#sug').appendChild(box); }
    box.dir = dirOf(t('sugFail', ''));
    btn.disabled = true; box.textContent = '';
    fetch(CFG.libraryUrl.replace('library.php', 'suggest.php'), ctl ? { method: 'POST', body: JSON.stringify({ b64: btoa(unescape(encodeURIComponent(JSON.stringify(body)))) }), signal: ctl.signal } : { method: 'POST', body: JSON.stringify({ b64: btoa(unescape(encodeURIComponent(JSON.stringify(body)))) }) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || d.message !== 'ok') throw new Error(d.message || 'HTTP ' + r.status); if (d.id) Bridge.write('sent', (Bridge.read('sent') || []).concat(d.id)); });
      })
      .then(function () { $('#sug').close(); say(t('sugSent'), 'good'); })
      .catch(function (e) { box.textContent = t('sugFail', e.message); })   /* dialog stays open, nothing is lost */
      .then(function () { if (timer) clearTimeout(timer); btn.disabled = false; });
  };

  document.addEventListener('keydown', function (e) {
    var find_ = (e.ctrlKey || e.metaKey) && e.code === 'KeyF';
    if (!find_ && ((e.key !== '/' && e.code !== 'Slash') || e.ctrlKey || e.metaKey)) return;
    if (document.querySelector('dialog[open]') || (!find_ && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
    e.preventDefault(); e.stopImmediatePropagation(); openPalette();
  }, true);

  /* ---------- start ---------- */
  Bridge.claimKeys();
  open(find(P.open) || defaults[0] || server[0] || mine[0] || draftSnip('new', t('untitled'), 'value;'), false);
  look(); language();
  if (document.fonts) document.fonts.ready.then(slideAll);
  sync(false);
  setInterval(function () { sync(false); }, Math.max(1, CFG.refreshMinutes) * 60000);
})();
