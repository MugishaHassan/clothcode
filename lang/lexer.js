// Turns program text into tokens. Also holds the error helpers the other files share.
(function () {
  'use strict';
  const ClothCode = (globalThis.ClothCode = globalThis.ClothCode || {});

  const MAX_CHARS = 20000;
  const SYMBOLS = '=+-*/()';

  function makeError(line, col, message, hint) {
    return { line: line, col: col, message: message, hint: hint };
  }

  // Keeps the first error of each line, and gives back the first 10 by line.
  function tidyErrors(errors) {
    const byLine = new Map();
    for (const error of errors) if (!byLine.has(error.line)) byLine.set(error.line, error);
    return Array.from(byLine.values()).sort((a, b) => a.line - b.line).slice(0, 10);
  }

  function shorten(word) {
    return word.length > 30 ? word.slice(0, 27) + '...' : word;
  }

  function editDistance(a, b) {
    let previous = [];
    for (let j = 0; j <= b.length; j++) previous.push(j);
    for (let i = 1; i <= a.length; i++) {
      const current = [i];
      for (let j = 1; j <= b.length; j++) {
        const change = a[i - 1] === b[j - 1] ? 0 : 1;
        current.push(Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + change));
      }
      previous = current;
    }
    return previous[b.length];
  }

  // 'Did you mean "x"?' for the closest choice at most 2 edits away, or the fallback text.
  function suggest(word, choices, fallback) {
    let best = null;
    let bestDistance = 3;
    for (const choice of choices) {
      if (choice === word || word.length > 40 || Math.abs(choice.length - word.length) > 2) continue;
      const distance = editDistance(word, choice);
      if (distance < bestDistance) { best = choice; bestDistance = distance; }
    }
    return best === null ? fallback : 'Did you mean "' + shorten(best) + '"?';
  }

  const isDigit = c => c >= '0' && c <= '9';
  const isWordStart = c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c === '_';
  const isWordPart = c => isWordStart(c) || isDigit(c);
  const isHex = c => isDigit(c) || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
  const isLetterOrDigit = c => /^[\p{L}\p{N}]$/u.test(c);

  // If a colour such as #fa0 or #ffaa00 starts at "start", returns it in long lower-case form.
  function readColour(text, start) {
    let end = start + 1;
    while (end < text.length && end - start <= 7 && isHex(text[end])) end++;
    const digits = end - start - 1;
    if (digits !== 3 && digits !== 6) return null;
    if (end < text.length && isLetterOrDigit(text[end])) return null;
    let hex = text.slice(start + 1, end).toLowerCase();
    if (digits === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    return { value: '#' + hex, end: end };
  }

  // Token types: word, number, colour, symbol, newline, end.
  function lex(text) {
    const tokens = [];
    const errors = [];
    let line = 1;
    let lineStart = 0;
    let i = 0;
    const add = (type, value, at) => tokens.push({ type: type, value: value, line: line, col: at - lineStart + 1 });

    if (text.length > MAX_CHARS) {
      errors.push(makeError(1, 1, 'The program is too long.', 'Keep it under 20,000 characters. Use blocks and repeat to say it in fewer words.'));
      add('end', '', 0);
      return { tokens: tokens, errors: errors };
    }

    while (i < text.length) {
      const c = text[i];
      const start = i;
      if (c === '\n') {
        add('newline', '\n', i);
        i++;
        line++;
        lineStart = i;
      } else if (c === ' ' || c === '\t' || c === '\r' || c === '\uFEFF' || c === '\u00A0') {
        i++;
      } else if (c === '#') {
        const colour = readColour(text, i);
        if (colour) {
          add('colour', colour.value, start);
          i = colour.end;
        } else {
          while (i < text.length && text[i] !== '\n') i++;
        }
      } else if (isWordStart(c)) {
        while (i < text.length && isWordPart(text[i])) i++;
        add('word', text.slice(start, i).toLowerCase(), start);
      } else if (isDigit(c)) {
        while (i < text.length && isDigit(text[i])) i++;
        if (text[i] === '.' && i + 1 < text.length && isDigit(text[i + 1])) {
          i++;
          while (i < text.length && isDigit(text[i])) i++;
        }
        add('number', Number(text.slice(start, i)), start);
      } else if (SYMBOLS.indexOf(c) >= 0) {
        add('symbol', c, i);
        i++;
      } else {
        const symbol = String.fromCodePoint(text.codePointAt(i));
        errors.push(makeError(line, i - lineStart + 1, 'I do not know the symbol "' + symbol + '".', 'Remove it, or put # and a space before a note to yourself.'));
        i += symbol.length;
      }
    }
    add('newline', '\n', i);
    add('end', '', i);
    return { tokens: tokens, errors: errors };
  }

  Object.assign(ClothCode, { lex: lex, makeError: makeError, tidyErrors: tidyErrors, suggest: suggest, shorten: shorten });
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { lex: lex, makeError: makeError, tidyErrors: tidyErrors, suggest: suggest, shorten: shorten };
  }
})();
