(function () {
  'use strict';

  var data = window.ClothCodePage;
  var STORE = 'clothcode.v1';
  var MAX = 20000;
  var TRY_WORD = 'gold';

  function $(id) { return document.getElementById(id); }
  var code = $('code'), gutter = $('gutter'), cloth = $('cloth'), status = $('status');

  /* ---------- saved work ---------- */

  // texts holds one draft for each thing that was opened: 'own', 'lesson:x', 'sample:x', 'shared'.
  var state = { texts: {}, key: 'own', sharedFrom: '' };
  var canSave = true;

  function load() {
    try {
      var raw = window.localStorage.getItem(STORE);
      var saved = raw ? JSON.parse(raw) : null;
      if (saved && typeof saved === 'object' && saved.texts) {
        Object.keys(saved.texts).forEach(function (k) {
          if (typeof saved.texts[k] === 'string') state.texts[k] = saved.texts[k];
        });
        if (typeof saved.key === 'string') state.key = saved.key;
        if (typeof saved.sharedFrom === 'string') state.sharedFrom = saved.sharedFrom;
      }
    } catch (e) {
      canSave = false;
    }
  }

  function save() {
    state.texts[state.key] = code.value;
    try {
      window.localStorage.setItem(STORE, JSON.stringify(state));
      canSave = true;
    } catch (e) {
      if (canSave) say('This browser is not saving your work. Use Share link to keep a copy.');
      canSave = false;
    }
  }

  /* ---------- what is open ---------- */

  function findById(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }

  function describe(key) {
    var parts = key.split(':');
    var list = parts[0] === 'lesson' ? data.lessons : parts[0] === 'sample' ? data.samples : null;
    if (!list) return null;
    var i = findById(list, parts[1]);
    return i < 0 ? null : { type: parts[0], index: i, item: list[i] };
  }

  function originalText(key) {
    var d = describe(key);
    if (d) return d.item.text;
    return data.starter;
  }

  var undoAction = null;

  function open(key) {
    state.texts[state.key] = code.value;
    state.key = key;
    if (typeof state.texts[key] !== 'string') state.texts[key] = originalText(key);
    undoAction = null;
    show(state.texts[key]);
  }

  function show(text) {
    code.value = text;
    code.scrollTop = 0;
    code.scrollLeft = 0;
    $('share-box').hidden = true;
    say('');
    redraw();
    updateNote();
    save();
  }

  function updateNote() {
    var key = state.key, d = describe(key);
    var title = $('note-title'), text = $('note-text');
    var pick = false;

    if (d && d.type === 'lesson') {
      title.textContent = 'Lesson ' + d.item.title;
      text.textContent = d.item.goal;
      $('lesson').value = d.item.id;
    } else if (d) {
      title.textContent = d.item.title;
      text.textContent = 'An example. Change anything you like.';
      $('sample').value = d.item.id;
    } else if (key === 'shared') {
      title.textContent = 'A shared cloth';
      text.textContent = 'This came from a link. Your own cloth is still kept.';
    } else if (code.value === data.starter) {
      title.textContent = 'Change one word';
      text.textContent = 'In the program, change ' + TRY_WORD + ' to pink and watch the cloth.';
      pick = true;
    } else {
      title.textContent = 'Your cloth';
      text.textContent = 'Keep changing it, or open a lesson to learn a new word.';
    }

    $('pick-word').hidden = !pick;
    $('next-lesson').hidden = !(d && d.type === 'lesson' && d.index < data.lessons.length - 1);
    $('reset').hidden = code.value === originalText(key) || key === 'shared';
    $('undo').hidden = !undoAction;
    $('back').hidden = key === 'own';
    $('keep').hidden = key === 'own';
  }

  /* ---------- drawing ---------- */

  var drawn = null;      // last good result
  var errorLines = {};
  var lastAnnounced = '';

  function compile(text) {
    try {
      return window.ClothCode.compile(text);
    } catch (e) {
      return { ok: false, errors: [{ line: 1, col: 1, message: 'The cloth could not be drawn.', hint: 'Reload the page and try again.' }] };
    }
  }

  // Only ever given the SVG that compile made.
  function putSvg(result) {
    putList(result.cut);
    cloth.innerHTML = result.svg;
    var svg = cloth.querySelector('svg');
    var scene = result.scene;
    if (svg) {
      var w = scene.columns * 100, h = scene.rows * 100;
      if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      // A stated size lets the style sheet fit the cloth to the table without stretching it.
      svg.setAttribute('width', w);
      svg.setAttribute('height', h);
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
    }
    var names = Object.keys(scene.blocks);
    cloth.setAttribute('aria-label', 'Cloth of ' + scene.columns + ' columns by ' + scene.rows + ' rows, ground colour ' +
      scene.ground + (names.length ? ', made with blocks ' + names.join(', ') : '') + '.');
  }

  var plural = { ground: 'ground pieces', square: 'squares', strip: 'strips', circle: 'circles', diamond: 'diamonds', triangle: 'triangles' };

  function putList(list) {
    $('make-size').textContent = 'Finished size: ' + list.width + ' by ' + list.height + ' cm. ' +
      list.pieces + (list.pieces === 1 ? ' piece' : ' pieces') + ' to cut.';
    var rows = $('make-rows');
    rows.textContent = '';
    list.colours.forEach(function (entry) {
      var tr = document.createElement('tr');
      var name = document.createElement('th'), cuts = document.createElement('td'), buy = document.createElement('td');
      var swatch = document.createElement('span');
      name.scope = 'row';
      swatch.className = 'swatch';
      swatch.style.background = entry.colour;
      name.append(swatch, entry.word);
      entry.pieces.forEach(function (piece) {
        var p = document.createElement('p');
        p.textContent = piece.count + ' ' + (piece.count === 1 ? piece.shape : plural[piece.shape]) + ', ' + piece.w + ' by ' + piece.h;
        cuts.append(p);
      });
      buy.textContent = entry.length + ' cm';
      tr.append(name, cuts, buy);
      rows.append(tr);
    });
  }

  function redraw() {
    clearTimeout(timer);
    var result = compile(code.value);
    var note = $('cloth-note'), box = $('errors'), list = $('error-list');
    list.textContent = '';
    errorLines = {};

    if (result.ok) {
      drawn = result;
      putSvg(result);
      note.textContent = '';
      box.hidden = true;
      announce(lastAnnounced ? 'The program works again.' : '');
      lastAnnounced = '';
    } else {
      if (!drawn) {
        var example = compile(data.starter);
        if (example.ok) { drawn = example; putSvg(example); }
      }
      note.textContent = drawn ? 'Showing the last cloth that worked.' : '';
      result.errors.forEach(function (error) {
        errorLines[error.line] = true;
        var li = document.createElement('li');
        var message = document.createElement('p');
        message.textContent = 'Line ' + error.line + ': ' + error.message;
        li.appendChild(message);
        if (error.hint) {
          var hint = document.createElement('p');
          hint.textContent = error.hint;
          li.appendChild(hint);
        }
        var jump = document.createElement('button');
        jump.type = 'button';
        jump.textContent = 'Go to line ' + error.line;
        jump.addEventListener('click', function () { goTo(error.line); });
        li.appendChild(jump);
        list.appendChild(li);
      });
      box.hidden = false;
      var first = result.errors[0];
      var spoken = first ? 'Line ' + first.line + ': ' + first.message + ' ' + (first.hint || '') : 'There is something to fix.';
      if (spoken !== lastAnnounced) announce(spoken);
      lastAnnounced = spoken;
    }
    document.querySelector('.desk').classList.toggle('has-errors', !result.ok);
    drawGutter();
    $('save-svg').disabled = $('save-png').disabled = !drawn;
  }

  function announce(text) { $('announce').textContent = text; }
  function say(text) { status.textContent = text; }

  /* ---------- editor ---------- */

  function drawGutter() {
    var count = code.value.split('\n').length;
    var frag = document.createDocumentFragment();
    // One extra row keeps the numbers level when a sideways scroll bar is showing.
    for (var i = 1; i <= count + 1; i++) {
      var row = document.createElement('div');
      if (i <= count) row.textContent = i;
      if (errorLines[i]) row.className = 'bad';
      frag.appendChild(row);
    }
    gutter.textContent = '';
    gutter.appendChild(frag);
    gutter.scrollTop = code.scrollTop;
  }

  function selectRange(start, end, line) {
    code.focus();
    code.setSelectionRange(start, end);
    code.scrollTop = Math.max(0, (line - 4) * 22);
    code.scrollLeft = 0;
    gutter.scrollTop = code.scrollTop;
    code.scrollIntoView({ block: 'nearest' });
  }

  function goTo(line) {
    var lines = code.value.split('\n');
    var at = Math.min(Math.max(line, 1), lines.length);
    var start = 0;
    for (var i = 0; i < at - 1; i++) start += lines[i].length + 1;
    selectRange(start, start + lines[at - 1].length, at);
  }

  var timer = 0;
  code.addEventListener('input', function () {
    clearTimeout(timer);
    undoAction = null;
    $('share-box').hidden = true;
    say('');
    drawGutter();
    timer = setTimeout(function () {
      redraw();
      updateNote();
      save();
    }, 150);
  });
  code.addEventListener('scroll', function () { gutter.scrollTop = code.scrollTop; });
  window.addEventListener('pagehide', save);

  /* ---------- lessons, examples, drafts ---------- */

  function fillSelect(select, list) {
    list.forEach(function (item) {
      var option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.title;
      select.appendChild(option);
    });
  }
  fillSelect($('lesson'), data.lessons);
  fillSelect($('sample'), data.samples);

  function focusNote() {
    var title = $('note-title');
    title.tabIndex = -1;
    title.focus();
  }

  $('open-lesson').addEventListener('click', function () { open('lesson:' + $('lesson').value); focusNote(); });
  $('open-sample').addEventListener('click', function () { open('sample:' + $('sample').value); focusNote(); });
  $('next-lesson').addEventListener('click', function () {
    var d = describe(state.key);
    if (d) { open('lesson:' + data.lessons[d.index + 1].id); focusNote(); }
  });
  $('back').addEventListener('click', function () { open('own'); focusNote(); });

  function replaceWithUndo(key, text, message) {
    var before = typeof state.texts[key] === 'string' ? state.texts[key] : originalText(key);
    state.key = key;
    show(text);
    undoAction = { key: key, text: before };
    say(message);
    updateNote();
    $('undo').focus();
  }

  $('keep').addEventListener('click', function () {
    var text = code.value;
    state.texts[state.key] = text;
    replaceWithUndo('own', text, 'This is now your own cloth. Undo brings the old one back.');
  });
  $('reset').addEventListener('click', function () {
    replaceWithUndo(state.key, originalText(state.key), 'Back to the start. Undo brings your changes back.');
  });
  $('undo').addEventListener('click', function () {
    if (!undoAction) return;
    var action = undoAction;
    undoAction = null;
    state.key = action.key;
    show(action.text);
    code.focus();
  });
  $('pick-word').addEventListener('click', function () {
    var at = code.value.indexOf(TRY_WORD);
    if (at >= 0) selectRange(at, at + TRY_WORD.length, code.value.slice(0, at).split('\n').length);
  });

  /* ---------- share links ---------- */

  function encode(text) {
    var bytes = new TextEncoder().encode(text), binary = '';
    for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decode(value) {
    var binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }

  function readHash() {
    var match = /^#c=(.*)$/.exec(window.location.hash);
    if (!match) {
      return /^#c\b/.test(window.location.hash) ? { broken: true } : null;
    }
    try {
      var text = decode(match[1]);
      if (!text.trim() || text.length > MAX) return { broken: true };
      return { text: text.replace(/\r\n?/g, '\n'), id: match[1] };
    } catch (e) {
      return { broken: true };
    }
  }

  // Returns the message to show, if any.
  function takeLink() {
    var link = readHash();
    if (!link) return '';
    if (link.broken) return 'That link is broken or cut short, so your own cloth is shown.';
    var own = state.texts.own;
    if (link.text === own) state.key = 'own';
    else openShared(link);
    return '';
  }

  var replacedShared = null;   // changes made to an earlier link, so they can be brought back

  function textOfLink(id) {
    try { return decode(id).replace(/\r\n?/g, '\n'); } catch (e) { return ''; }
  }

  function offerReplaced() {
    if (replacedShared === null) return;
    undoAction = { key: 'shared', text: replacedShared };
    replacedShared = null;
    say('You changed an earlier shared cloth. Undo brings it back.');
    updateNote();
  }

  function openShared(link) {
    // Opening the same link again keeps the changes made to it.
    if (state.sharedFrom !== link.id || typeof state.texts.shared !== 'string') {
      var old = state.texts.shared;
      if (typeof old === 'string' && old !== textOfLink(state.sharedFrom)) replacedShared = old;
      state.texts.shared = link.text;
      state.sharedFrom = link.id;
    }
    state.key = 'shared';
  }

  $('share').addEventListener('click', function () {
    var url = window.location.href.split('#')[0] + '#c=' + encode(code.value);
    var input = $('share-url');
    input.value = url;
    $('share-box').hidden = false;
    input.focus();
    input.select();
    var manual = function () { say('Copy the link from the box.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { say('Link copied.'); }, manual);
    } else {
      manual();
    }
  });

  window.addEventListener('hashchange', function () {
    if (!window.location.hash || window.location.hash === '#code') return;
    state.texts[state.key] = code.value;
    var message = takeLink();
    if (message) { say(message); return; }
    if (typeof state.texts[state.key] !== 'string') state.texts[state.key] = originalText(state.key);
    undoAction = null;
    show(state.texts[state.key]);
    offerReplaced();
  });

  // The skip link moves focus without touching the address, which may hold a shared cloth.
  document.querySelector('.skip').addEventListener('click', function (event) {
    event.preventDefault();
    code.focus();
  });

  /* ---------- downloads ---------- */

  function svgFile(longest) {
    var svg = new DOMParser().parseFromString(drawn.svg, 'image/svg+xml').documentElement;
    var w = drawn.scene.columns * 100, h = drawn.scene.rows * 100;
    var scale = longest ? longest / Math.max(w, h) : 1;
    if (!svg.getAttribute('xmlns')) svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('width', Math.round(w * scale));
    svg.setAttribute('height', Math.round(h * scale));
    return {
      text: new XMLSerializer().serializeToString(svg),
      width: Math.round(w * scale),
      height: Math.round(h * scale)
    };
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  $('save-svg').addEventListener('click', function () {
    if (!drawn) return;
    download(new Blob([svgFile(0).text], { type: 'image/svg+xml' }), 'cloth.svg');
    say('SVG file made.');
  });

  $('save-png').addEventListener('click', function () {
    if (!drawn) return;
    var file = svgFile(2400);
    var image = new Image();
    var failed = function () { say('The PNG could not be made. Try Download SVG.'); };
    image.onload = function () {
      try {
        var canvas = document.createElement('canvas');
        canvas.width = file.width;
        canvas.height = file.height;
        canvas.getContext('2d').drawImage(image, 0, 0, file.width, file.height);
        canvas.toBlob(function (blob) {
          if (!blob) return failed();
          download(blob, 'cloth.png');
          say('PNG file made.');
        }, 'image/png');
      } catch (e) {
        failed();
      }
    };
    image.onerror = failed;
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(file.text);
  });

  /* ---------- word list ---------- */

  data.words.forEach(function (pair) {
    var dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = pair[0];
    dd.textContent = pair[1];
    $('word-list').append(dt, dd);
  });
  $('colour-list').textContent = data.colours;

  function showWords(open) {
    $('words').hidden = !open;
    $('words-toggle').setAttribute('aria-expanded', String(open));
    document.querySelector('main').classList.toggle('with-words', open);
    if (open) $('words-heading').focus();
    else $('words-toggle').focus();
  }
  $('words-toggle').addEventListener('click', function () { showWords($('words').hidden); });
  $('words-close').addEventListener('click', function () { showWords(false); });
  $('words').addEventListener('keydown', function (event) {
    if (event.key === 'Escape') showWords(false);
  });

  $('print').addEventListener('click', function () { window.print(); });
  window.addEventListener('beforeprint', function () { $('make-more').open = true; });

  /* ---------- start ---------- */

  load();
  var linkMessage = takeLink();
  if (linkMessage || (state.key !== 'own' && state.key !== 'shared' && !describe(state.key))) state.key = 'own';
  if (typeof state.texts[state.key] !== 'string') state.texts[state.key] = originalText(state.key);
  show(state.texts[state.key]);
  offerReplaced();
  if (linkMessage) say(linkMessage);
  else if (!canSave) say('This browser is not saving your work. Use Share link to keep a copy.');
})();
