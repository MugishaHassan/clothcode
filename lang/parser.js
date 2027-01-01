// Recursive-descent parser. The language has one statement per line.
(function () {
  'use strict';
  const ClothCode = (globalThis.ClothCode = globalThis.ClothCode || {});
  const inNode = typeof module !== 'undefined' && module.exports;
  const { lex, makeError, tidyErrors, suggest, shorten } = inNode ? require('./lexer.js') : ClothCode;

  const MAX_BRACKETS = 50;
  const MAX_EXPRESSION_DEPTH = 100;
  const MAX_REPEAT_DEPTH = 20;
  const MAX_BLOCKS = 200;

  const TOP_WORDS = ['cloth', 'ground', 'name', 'block', 'place', 'tile', 'seam'];
  const SHAPE_WORDS = ['fill', 'diamond', 'circle', 'square', 'triangle', 'stripe', 'use'];
  const BODY_WORDS = SHAPE_WORDS.concat(['repeat', 'end']);
  const VARIABLES = ['row', 'column', 'rows', 'columns', 'step'];
  const DIRECTIONS = { triangle: ['up', 'right', 'down', 'left'], stripe: ['across', 'down'] };

  class LineError extends Error {
    constructor(token, message, hint) {
      super(message);
      this.error = makeError(token.line, token.col, message, hint);
    }
  }

  // Walks the tokens of one line. The last token is always the newline.
  class Line {
    constructor(tokens) {
      this.tokens = tokens;
      this.position = 0;
    }
    peek() { return this.tokens[this.position]; }
    next() {
      const token = this.tokens[this.position];
      if (this.position < this.tokens.length - 1) this.position++;
      return token;
    }
    atEnd() { return this.peek().type === 'newline'; }
    is(value) {
      const token = this.peek();
      return (token.type === 'word' || token.type === 'symbol') && token.value === value;
    }
    take(value) {
      if (!this.is(value)) return false;
      this.position++;
      return true;
    }
    fail(message, hint) { throw new LineError(this.peek(), message, hint); }
    expect(value, message, hint) {
      if (this.take(value)) return;
      const token = this.peek();
      this.fail(message, token.type === 'word' ? suggest(token.value, [value], hint) : hint);
    }
    word(message, hint) {
      if (this.peek().type !== 'word') this.fail(message, hint);
      return this.next();
    }
    finish() {
      if (!this.atEnd()) {
        this.fail('There is something extra at the end of this line: "' + shorten(String(this.peek().value)) + '".',
          'Remove it, or move it to a new line.');
      }
    }
  }

  // ---- expressions and conditions ----
  // Every node has a type, "num" or "bool", and a depth so that no tree grows too deep to walk.

  function node(line, type, op, args) {
    let depth = 1;
    for (const arg of args) depth = Math.max(depth, arg.depth + 1);
    if (depth > MAX_EXPRESSION_DEPTH) line.fail('This sum or condition is too long.', 'Make it shorter.');
    return { type: type, op: op, args: args, depth: depth };
  }

  function needNumber(line, value) {
    if (value.type !== 'num') line.fail('I need a number here, not a condition.', 'Use a number, row, column or a sum.');
    return value;
  }

  function needCondition(line, value) {
    if (value.type !== 'bool') line.fail('This is a number, but I need a condition.', 'Add "is", as in: row is 1');
    return value;
  }

  // context: { inPlace, inRepeat, brackets }
  function parseOr(line, context) {
    let left = parseAnd(line, context);
    while (line.is('or')) {
      needCondition(line, left);
      line.next();
      left = node(line, 'bool', 'or', [left, needCondition(line, parseAnd(line, context))]);
    }
    return left;
  }

  function parseAnd(line, context) {
    let left = parseNot(line, context);
    while (line.is('and')) {
      needCondition(line, left);
      line.next();
      left = node(line, 'bool', 'and', [left, needCondition(line, parseNot(line, context))]);
    }
    return left;
  }

  function parseNot(line, context) {
    if (!line.is('not')) return parseCompare(line, context);
    line.next();
    enter(line, context);
    const inner = needCondition(line, parseNot(line, context));
    context.brackets--;
    return node(line, 'bool', 'not', [inner]);
  }

  function enter(line, context) {
    context.brackets++;
    if (context.brackets > MAX_BRACKETS) line.fail('There are too many brackets or "not" words inside each other.', 'Make this line simpler.');
  }

  function parseCompare(line, context) {
    const left = parseSum(line, context);
    if (!line.is('is')) return left;
    needNumber(line, left);
    line.next();
    if (line.take('even')) return node(line, 'bool', 'even', [left]);
    if (line.take('odd')) return node(line, 'bool', 'odd', [left]);
    let op = 'equal';
    if (line.take('not')) {
      op = 'unequal';
      if (line.take('even')) return node(line, 'bool', 'not', [node(line, 'bool', 'even', [left])]);
      if (line.take('odd')) return node(line, 'bool', 'not', [node(line, 'bool', 'odd', [left])]);
    } else if (line.take('more')) {
      line.expect('than', 'After "more" I need "than".', 'Write: is more than 2');
      op = 'more';
    } else if (line.take('less')) {
      line.expect('than', 'After "less" I need "than".', 'Write: is less than 2');
      op = 'less';
    }
    return node(line, 'bool', op, [left, needNumber(line, parseSum(line, context))]);
  }

  function parseSum(line, context) {
    let left = parseTerm(line, context);
    while (line.is('+') || line.is('-')) {
      needNumber(line, left);
      const op = line.next().value;
      left = node(line, 'num', op, [left, needNumber(line, parseTerm(line, context))]);
    }
    return left;
  }

  function parseTerm(line, context) {
    let left = parseUnary(line, context);
    while (line.is('*') || line.is('/') || line.is('mod')) {
      needNumber(line, left);
      const op = line.next().value;
      left = node(line, 'num', op, [left, needNumber(line, parseUnary(line, context))]);
    }
    return left;
  }

  function parseUnary(line, context) {
    if (!line.take('-')) return parseAtom(line, context);
    return node(line, 'num', 'negate', [needNumber(line, parseAtom(line, context))]);
  }

  function parseAtom(line, context) {
    const token = line.peek();
    if (token.type === 'number') {
      line.next();
      return { type: 'num', op: 'number', value: token.value, args: [], depth: 1 };
    }
    if (line.is('(')) {
      line.next();
      enter(line, context);
      const inner = parseOr(line, context);
      line.expect(')', 'A bracket is not closed.', 'Add ) where the bracket should end.');
      context.brackets--;
      return inner;
    }
    if (token.type === 'word' && VARIABLES.indexOf(token.value) >= 0) {
      if ((token.value === 'row' || token.value === 'column') && !context.inPlace) {
        line.fail('"' + token.value + '" only works on a "place" line.', 'Use a number here, or move this choice to "place".');
      }
      if (token.value === 'step' && !context.inRepeat) {
        line.fail('"step" only works inside repeat.', 'Put this line between "repeat ... times" and "end".');
      }
      line.next();
      return { type: 'num', op: token.value, args: [], depth: 1 };
    }
    if (token.type === 'word') {
      line.fail('I do not know the word "' + shorten(token.value) + '" here.', suggest(token.value, VARIABLES, 'Use a number, row or column.'));
    }
    return line.fail('A number is missing here.', 'Add a number, row or column.');
  }

  function startsExpression(token) {
    if (token.type === 'number') return true;
    if (token.type === 'symbol') return token.value === '(' || token.value === '-';
    return token.type === 'word' && VARIABLES.indexOf(token.value) >= 0;
  }

  function parseNumber(line, inPlace, inRepeat) {
    return needNumber(line, parseSum(line, { inPlace: inPlace, inRepeat: inRepeat, brackets: 0 }));
  }

  // ---- statements ----

  function parseColour(line) {
    const token = line.peek();
    if (token.type === 'colour') {
      line.next();
      return { type: 'hex', value: token.value, line: token.line, col: token.col };
    }
    if (token.type === 'word') {
      line.next();
      return { type: 'name', value: token.value, line: token.line, col: token.col };
    }
    return line.fail('A colour is missing here.', 'Add a colour such as red, or #f80.');
  }

  function parseShape(line, inRepeat) {
    const keyword = line.next();
    const shape = { kind: keyword.value, line: keyword.line, col: keyword.col, size: null };
    if (keyword.value === 'use') {
      const target = line.word('"use" needs the name of a block.', 'Write: use star');
      shape.target = target.value;
    } else {
      shape.colour = parseColour(line);
    }
    if (keyword.value !== 'fill' && startsExpression(line.peek())) shape.size = parseNumber(line, false, inRepeat);
    const directions = DIRECTIONS[keyword.value];
    if (directions) {
      shape.direction = directions[0];
      const token = line.peek();
      if (token.type === 'word') {
        if (directions.indexOf(token.value) < 0) {
          line.fail('I do not know the direction "' + shorten(token.value) + '".', suggest(token.value, directions, 'Use one of: ' + directions.join(', ') + '.'));
        }
        shape.direction = token.value;
        line.next();
      }
    }
    line.finish();
    return shape;
  }

  function parseCloth(line) {
    line.next();
    const size = what => {
      const token = line.peek();
      if (token.type !== 'number' || !Number.isInteger(token.value)) line.fail('"cloth" needs a whole number of ' + what + '.', 'Write: cloth 8 by 6');
      if (token.value < 1 || token.value > 40) line.fail('The cloth can have 1 to 40 ' + what + '.', 'Pick a number from 1 to 40.');
      line.next();
      return token.value;
    };
    const columns = size('columns');
    line.expect('by', '"cloth" needs the word "by" between the two numbers.', 'Write: cloth 8 by 6');
    const rows = size('rows');
    line.finish();
    return { columns: columns, rows: rows };
  }

  function parsePlace(line) {
    const keyword = line.next();
    const target = line.word('"place" needs the name of a block.', 'Write: place star everywhere');
    const place = { block: target.value, line: keyword.line, col: target.col, turn: null, cond: null };
    if (line.take('turned')) place.turn = parseNumber(line, true, false);
    if (line.take('where')) {
      place.cond = needCondition(line, parseOr(line, { inPlace: true, inRepeat: false, brackets: 0 }));
    } else if (!line.take('everywhere')) {
      const token = line.peek();
      const hint = 'End the line with "everywhere", or "where" and a condition.';
      line.fail('I do not know where to put this block.', token.type === 'word' ? suggest(token.value, ['everywhere', 'where', 'turned'], hint) : hint);
    }
    line.finish();
    return place;
  }

  class Parser {
    constructor(lines, errors) {
      this.lines = lines;
      this.index = 0;
      this.errors = errors;
      this.blockNames = new Set();
      this.ast = { cloth: null, grounds: [], names: [], blocks: [], places: [], tile: null, seam: null };
    }

    attempt(action) {
      try {
        return action();
      } catch (problem) {
        if (!(problem instanceof LineError)) throw problem;
        this.errors.push(problem.error);
        return null;
      }
    }

    report(token, message, hint) {
      this.errors.push(makeError(token.line, token.col, message, hint));
    }

    // The statement word of a line. A close misspelling of "block" or "repeat" is read as that
    // word, so that its lines and "end" do not cause more errors.
    keywordOf(line, known) {
      const token = line.peek();
      if (token.type !== 'word') {
        this.report(token, 'A line cannot start with "' + shorten(String(token.value)) + '".', 'Start the line with a word such as ' + known[0] + '.');
        return null;
      }
      if (known.indexOf(token.value) >= 0 || TOP_WORDS.indexOf(token.value) >= 0 || BODY_WORDS.indexOf(token.value) >= 0) return token.value;
      const hint = suggest(token.value, known, 'You can start a line here with: ' + known.join(', ') + '.');
      this.report(token, 'I do not know the word "' + shorten(token.value) + '".', hint);
      if (hint === 'Did you mean "block"?' && known.indexOf('block') >= 0) return 'block';
      if (hint === 'Did you mean "repeat"?' && known.indexOf('repeat') >= 0) return 'repeat';
      return null;
    }

    program() {
      let first = true;
      while (this.index < this.lines.length) {
        const line = this.lines[this.index++];
        if (line.atEnd()) continue;
        const start = line.peek();
        if (first && !(start.type === 'word' && start.value === 'cloth')) {
          this.report(start, 'The program must start with "cloth".', 'Make the first line something like: cloth 8 by 6');
        }
        const isFirst = first;
        first = false;
        const keyword = this.keywordOf(line, TOP_WORDS);
        if (keyword === 'cloth') {
          if (!isFirst) this.report(start, '"cloth" can only be the first line.', 'Keep one "cloth" line, at the top.');
          else this.ast.cloth = this.attempt(() => parseCloth(line));
        } else if (keyword === 'ground') {
          this.attempt(() => {
            line.next();
            const colour = parseColour(line);
            line.finish();
            this.ast.grounds.push(colour);
          });
        } else if (keyword === 'tile' || keyword === 'seam') {
          this.attempt(() => {
            line.next();
            const limits = keyword === 'tile' ? [5, 100] : [0, 3];
            const token = line.peek();
            const example = keyword === 'tile' ? 'tile 15 cm' : 'seam 1 cm';
            if (token.type !== 'number' || token.value < limits[0] || token.value > limits[1]) {
              line.fail('"' + keyword + '" needs a number from ' + limits[0] + ' to ' + limits[1] + '.', 'Write: ' + example);
            }
            line.next();
            line.take('cm');
            line.finish();
            this.ast[keyword] = token.value;
          });
        } else if (keyword === 'name') {
          this.attempt(() => {
            line.next();
            const word = line.word('"name" needs a word for your colour.', 'Write: name sun = #fa0');
            line.expect('=', 'The = sign is missing.', 'Write: name sun = #fa0');
            const colour = parseColour(line);
            line.finish();
            this.ast.names.push({ name: word.value, colour: colour, line: word.line, col: word.col });
          });
        } else if (keyword === 'block') {
          this.block(line);
        } else if (keyword === 'place') {
          const place = this.attempt(() => parsePlace(line));
          if (place) this.ast.places.push(place);
        } else if (keyword === 'end') {
          this.report(start, 'This "end" has no block or repeat to close.', 'Remove this "end".');
        } else if (keyword !== null) {
          this.report(start, '"' + keyword + '" only works inside a block.', 'Put it between "block" and "end".');
        }
      }
      if (first) this.errors.push(makeError(1, 1, 'There is no "cloth" line yet.', 'Start with something like: cloth 8 by 6'));
      return this.ast;
    }

    block(line) {
      const keyword = line.next();
      const name = this.attempt(() => {
        const word = line.word('"block" needs a name.', 'Write: block star');
        line.finish();
        return word.value;
      });
      const body = this.body(keyword, 0, false).statements;
      if (name === null) return;
      if (this.blockNames.has(name)) {
        this.report(keyword, 'There is already a block called "' + shorten(name) + '".', 'Give this block a different name.');
      } else if (this.ast.blocks.length >= MAX_BLOCKS) {
        this.report(keyword, 'There are too many blocks.', 'Use 200 blocks or fewer.');
      } else {
        this.blockNames.add(name);
        this.ast.blocks.push({ name: name, body: body, line: keyword.line, col: keyword.col });
      }
    }

    // Reads lines up to the matching "end". "broken" means the "end" was found to be missing.
    body(opener, repeatDepth, inRepeat) {
      const statements = [];
      while (this.index < this.lines.length) {
        const line = this.lines[this.index];
        if (line.atEnd()) { this.index++; continue; }
        const start = line.peek();
        if (start.type === 'word' && TOP_WORDS.indexOf(start.value) >= 0) {
          this.report(start, '"' + start.value + '" cannot go inside a block.', 'Add "end" on the line before this one.');
          return { statements: statements, broken: true };
        }
        this.index++;
        const keyword = this.keywordOf(line, BODY_WORDS);
        if (keyword === 'end') {
          line.next();
          this.attempt(() => line.finish());
          return { statements: statements, broken: false };
        }
        if (keyword === 'repeat') {
          const repeatWord = line.next();
          const count = this.attempt(() => {
            const value = parseNumber(line, false, inRepeat);
            line.expect('times', '"repeat" needs the word "times".', 'Write: repeat 3 times');
            line.finish();
            return value;
          });
          if (repeatDepth >= MAX_REPEAT_DEPTH) {
            this.report(repeatWord, 'There are too many repeats inside each other.', 'Use 20 or fewer.');
            this.skipRepeat();
            continue;
          }
          const inner = this.body(repeatWord, repeatDepth + 1, true);
          if (count !== null) statements.push({ kind: 'repeat', count: count, body: inner.statements, line: repeatWord.line, col: repeatWord.col });
          if (inner.broken) return { statements: statements, broken: true };
        } else if (keyword !== null) {
          const shape = this.attempt(() => parseShape(line, inRepeat));
          if (shape) statements.push(shape);
        }
      }
      this.report(opener, 'This "' + (repeatDepth ? 'repeat' : 'block') + '" has no "end".', 'Add a line with "end" after its last shape.');
      return { statements: statements, broken: true };
    }

    // Passes over a repeat without recursion.
    skipRepeat() {
      let open = 1;
      while (this.index < this.lines.length && open > 0) {
        const start = this.lines[this.index++].peek();
        if (start.value === 'repeat') open++;
        else if (start.value === 'end') open--;
      }
    }
  }

  function parse(text) {
    const lexed = lex(String(text));
    const errors = lexed.errors.slice();
    const lines = [];
    let current = [];
    for (const token of lexed.tokens) {
      if (token.type === 'end') break;
      current.push(token);
      if (token.type === 'newline') {
        lines.push(new Line(current));
        current = [];
      }
    }
    // No lines at all means the text was refused as too long.
    const parser = new Parser(lines, errors);
    const ast = lines.length ? parser.program() : parser.ast;
    return { ast: ast, errors: tidyErrors(errors) };
  }

  ClothCode.parse = parse;
  if (inNode) module.exports = { parse: parse };
})();
