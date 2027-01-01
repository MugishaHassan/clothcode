// Runs a parsed program: works out colours, flattens blocks into shapes and places tiles.
(function () {
  'use strict';
  const ClothCode = (globalThis.ClothCode = globalThis.ClothCode || {});
  const inNode = typeof module !== 'undefined' && module.exports;
  const { makeError, tidyErrors, suggest, shorten } = inNode ? require('./lexer.js') : ClothCode;

  const MAX_SHAPES = 2000;
  const MAX_USE_DEPTH = 20;
  const MAX_REPEAT_TIMES = 50;
  const MAX_TILES = 20000;
  const COUNTING_BUDGET = 300000;

  const BUILT_IN = new Map(Object.entries({
    black: '#1b1714', white: '#ffffff', cream: '#f6ead2', gold: '#e0a526', brick: '#b5442a', red: '#c8202f',
    orange: '#e8742c', green: '#2f7d4f', teal: '#1f7a80', indigo: '#27346b', blue: '#2b62b8', purple: '#6b3480',
    pink: '#e2728f', brown: '#6e4327', grey: '#8d8a86'
  }));

  class RunError extends Error {
    constructor(at, message, hint) {
      super(message);
      this.error = makeError(at.line, at.col, message, hint);
    }
  }

  // values: { row, column, rows, columns, step }. "at" is the statement, for error lines.
  function evaluate(expr, values, at) {
    const value = i => evaluate(expr.args[i], values, at);
    let result;
    switch (expr.op) {
      case 'number': result = expr.value; break;
      case 'row': case 'column': case 'rows': case 'columns': case 'step': return values[expr.op];
      case 'negate': return -value(0);
      case '+': result = value(0) + value(1); break;
      case '-': result = value(0) - value(1); break;
      case '*': result = value(0) * value(1); break;
      case '/': case 'mod': {
        const left = value(0);
        const right = value(1);
        if (right === 0) throw new RunError(at, 'This line divides by 0.', 'Change the number after "' + expr.op + '" so that it is never zero.');
        result = expr.op === '/' ? left / right : ((left % right) + Math.abs(right)) % Math.abs(right);
        break;
      }
      case 'even': case 'odd': {
        const number = value(0);
        return Number.isInteger(number) && (number % 2 === 0) === (expr.op === 'even');
      }
      case 'equal': return value(0) === value(1);
      case 'unequal': return value(0) !== value(1);
      case 'more': return value(0) > value(1);
      case 'less': return value(0) < value(1);
      case 'not': return !value(0);
      case 'and': return value(0) && value(1);
      case 'or': return value(0) || value(1);
    }
    if (!Number.isFinite(result)) throw new RunError(at, 'A number on this line is too big.', 'Use smaller numbers.');
    return result;
  }

  const usesStep = expr => expr.op === 'step' || expr.args.some(usesStep);

  const tidy = number => Math.round(number * 10000) / 10000 || 0;

  // Size is a percent of the tile.
  function buildShape(shape, size, colour) {
    const h = size / 2;
    const low = tidy(50 - h);
    const high = tidy(50 + h);
    const poly = points => ({ kind: 'poly', points: points, colour: colour });
    const rect = (x, y, w, height) => ({ kind: 'rect', x: x, y: y, w: w, h: height, colour: colour });
    switch (shape.kind) {
      case 'fill': return rect(0, 0, 100, 100);
      case 'square': return rect(low, low, tidy(size), tidy(size));
      case 'circle': return { kind: 'circle', cx: 50, cy: 50, r: tidy(h), colour: colour };
      case 'diamond': return poly([[50, low], [high, 50], [50, high], [low, 50]]);
      case 'stripe': return shape.direction === 'down' ? rect(low, 0, tidy(size), 100) : rect(0, low, 100, tidy(size));
      default:
        switch (shape.direction) {
          case 'right': return poly([[high, 50], [low, high], [low, low]]);
          case 'down': return poly([[50, high], [low, low], [high, low]]);
          case 'left': return poly([[low, 50], [high, low], [high, high]]);
          default: return poly([[50, low], [high, high], [low, high]]);
        }
    }
  }

  function scaleShape(shape, scale) {
    const move = v => tidy(50 + (v - 50) * scale);
    const length = v => tidy(v * scale);
    if (shape.kind === 'rect') return { kind: 'rect', x: move(shape.x), y: move(shape.y), w: length(shape.w), h: length(shape.h), colour: shape.colour };
    if (shape.kind === 'circle') return { kind: 'circle', cx: move(shape.cx), cy: move(shape.cy), r: length(shape.r), colour: shape.colour };
    return { kind: 'poly', points: shape.points.map(p => [move(p[0]), move(p[1])]), colour: shape.colour };
  }

  class Runner {
    constructor(ast) {
      this.ast = ast;
      this.errors = [];
      this.names = new Map();
      this.blocks = new Map(ast.blocks.map(block => [block.name, block]));
      this.useDepths = new Map();   // name -> longest chain of "use" below it, null if broken
      this.counts = new Map();      // name -> number of shapes after flattening
      this.flat = new Map();        // name -> flat shapes
      this.budget = COUNTING_BUDGET;
      this.size = ast.cloth || { columns: 1, rows: 1 };
    }

    report(at, message, hint) {
      this.errors.push(makeError(at.line, at.col, message, hint));
    }

    attempt(action) {
      try {
        action();
        return true;
      } catch (problem) {
        if (!(problem instanceof RunError)) throw problem;
        this.errors.push(problem.error);
        return false;
      }
    }

    values(extra) {
      return Object.assign({ columns: this.size.columns, rows: this.size.rows }, extra);
    }

    colour(ref) {
      if (ref.type === 'hex') return ref.value;
      const found = this.names.get(ref.value) || BUILT_IN.get(ref.value);
      if (found) return found;
      const choices = Array.from(BUILT_IN.keys()).concat(Array.from(this.names.keys()));
      this.report(ref, 'I do not know the colour "' + shorten(ref.value) + '".',
        suggest(ref.value, choices, 'Use a colour such as red or #f80, or make it with "name".'));
      return null;
    }

    readNames() {
      const defined = new Set();
      for (const entry of this.ast.names) {
        if (defined.has(entry.name)) {
          this.report(entry, 'There is already a colour name "' + shorten(entry.name) + '".', 'Use a different word.');
          continue;
        }
        defined.add(entry.name);
        const colour = this.colour(entry.colour);
        this.names.set(entry.name, colour || '#000000');
      }
    }

    unknownBlock(at, name) {
      this.report(at, 'There is no block called "' + shorten(name) + '".',
        suggest(name, this.blocks.keys(), 'Make it with "block", or check the spelling.'));
    }

    // Checks the colours and "use" names in a body, and lists the "use" lines.
    check(body, uses) {
      for (const statement of body) {
        if (statement.kind === 'repeat') this.check(statement.body, uses);
        else if (statement.kind !== 'use') this.colour(statement.colour);
        else if (this.blocks.has(statement.target)) uses.push(statement);
        else this.unknownBlock(statement, statement.target);
      }
    }

    // Follows "use" lines to find loops and chains that are too long.
    useDepth(name, visiting) {
      if (this.useDepths.has(name)) return this.useDepths.get(name);
      const block = this.blocks.get(name);
      visiting.add(name);
      let depth = 0;
      for (const use of this.usesOf.get(name)) {
        if (visiting.has(use.target)) {
          this.report(use, 'The block "' + shorten(use.target) + '" uses itself.', 'Remove this "use", so that the blocks do not go round in a circle.');
          depth = null;
          break;
        }
        const below = this.useDepth(use.target, visiting);
        if (below === null) { depth = null; break; }
        depth = Math.max(depth, below + 1);
      }
      visiting.delete(name);
      if (depth !== null && depth > MAX_USE_DEPTH) {
        this.report(block, 'Too many blocks use each other in a row.', 'Keep the chain of "use" to 20 or fewer.');
        depth = null;
      }
      this.useDepths.set(name, depth);
      return depth;
    }

    // Colour value -> the word the program uses for it. The program's own names win.
    colourNames() {
      const words = Object.create(null);
      for (const [word, value] of BUILT_IN) if (!this.names.has(word)) words[value] = word;
      for (const [word, value] of this.names) words[value] = word;
      return words;
    }

    times(statement, step) {
      const times = evaluate(statement.count, this.values({ step: step }), statement);
      if (!Number.isInteger(times) || times < 0 || times > MAX_REPEAT_TIMES) {
        throw new RunError(statement, 'A repeat needs a whole number from 0 to 50.', 'Change the number before "times".');
      }
      return times;
    }

    // How many shapes a body makes, without making them. Stops once over the limit.
    count(body, step) {
      this.budget -= body.length + 1;
      if (this.budget < 0) {
        throw new RunError(body[0] || { line: 1, col: 1 }, 'There is too much repeating.', 'Use fewer repeats, or smaller numbers of times.');
      }
      let total = 0;
      for (const statement of body) {
        if (statement.kind === 'repeat') total += this.countRepeat(statement, step);
        else if (statement.kind === 'use') total += this.counts.get(statement.target) || 0;
        else total += 1;
        if (total > MAX_SHAPES) break;
      }
      return total;
    }

    countRepeat(statement, step) {
      const times = this.times(statement, step);
      if (times === 0) return 0;
      // If no repeat inside counts with "step", every round makes the same number of shapes.
      const changes = statement.body.some(inner => inner.kind === 'repeat' && usesStep(inner.count));
      if (!changes) return times * this.count(statement.body, 0);
      let total = 0;
      for (let i = 0; i < times && total <= MAX_SHAPES; i++) total += this.count(statement.body, i);
      return total;
    }

    expand(body, step, shapes) {
      for (const statement of body) {
        if (statement.kind === 'repeat') {
          if (this.countRepeat(statement, step) === 0) continue;
          const times = this.times(statement, step);
          for (let i = 0; i < times; i++) this.expand(statement.body, i, shapes);
          continue;
        }
        if (statement.kind === 'use' && this.flat.get(statement.target).length === 0) continue;
        const asked = statement.size ? evaluate(statement.size, this.values({ step: step }), statement) : 100;
        const size = Math.min(100, Math.max(0, asked));
        if (size === 0) continue;
        if (statement.kind === 'use') {
          for (const shape of this.flat.get(statement.target)) shapes.push(scaleShape(shape, size / 100));
        } else {
          shapes.push(buildShape(statement, size, this.colour(statement.colour)));
        }
      }
    }

    // Blocks that are used are flattened first. Depth is at most 20 here.
    flatten(name) {
      if (this.flat.has(name)) return true;
      if (this.useDepths.get(name) === null) return false;
      const block = this.blocks.get(name);
      for (const use of this.usesOf.get(name)) {
        if (!this.flatten(use.target)) { this.useDepths.set(name, null); return false; }
      }
      const done = this.attempt(() => {
        const count = this.count(block.body, 0);
        if (count > MAX_SHAPES) {
          throw new RunError(block, 'The block "' + shorten(name) + '" has more than 2,000 shapes.', 'Use fewer repeats or "use" lines.');
        }
        const shapes = [];
        const left = this.budget;
        this.budget = COUNTING_BUDGET;
        this.expand(block.body, 0, shapes);
        this.budget = left;
        this.counts.set(name, count);
        this.flat.set(name, shapes);
      });
      if (!done) this.useDepths.set(name, null);
      return done;
    }

    place(place, tiles) {
      if (!this.blocks.has(place.block)) return this.unknownBlock(place, place.block);
      this.attempt(() => {
        for (let row = 1; row <= this.size.rows; row++) {
          for (let column = 1; column <= this.size.columns; column++) {
            const values = this.values({ row: row, column: column });
            if (place.cond && !evaluate(place.cond, values, place)) continue;
            const turned = place.turn ? Math.round(evaluate(place.turn, values, place)) : 0;
            if (tiles.length >= MAX_TILES) {
              throw new RunError(place, 'Too many tiles are placed on top of each other.', 'Remove some "place" lines.');
            }
            tiles.push({ column: column, row: row, block: place.block, turn: ((turned % 4) + 4) % 4 || 0 });
          }
        }
      });
    }

    run() {
      this.readNames();
      let ground = BUILT_IN.get('cream');
      for (const ref of this.ast.grounds) ground = this.colour(ref) || ground;

      this.usesOf = new Map();
      for (const block of this.ast.blocks) {
        const uses = [];
        this.check(block.body, uses);
        this.usesOf.set(block.name, uses);
      }
      for (const block of this.ast.blocks) this.useDepth(block.name, new Set());
      // Bad colours would give unusable shapes, but the scene is dropped when there are errors.
      const blocks = Object.create(null);
      for (const block of this.ast.blocks) {
        if (this.flatten(block.name)) blocks[block.name] = this.flat.get(block.name);
      }

      const tiles = [];
      if (this.ast.cloth) {
        for (const place of this.ast.places) this.place(place, tiles);
      } else {
        for (const place of this.ast.places) if (!this.blocks.has(place.block)) this.unknownBlock(place, place.block);
      }

      const errors = tidyErrors(this.errors);
      if (errors.length || !this.ast.cloth) return { scene: null, errors: errors };
      return { scene: { columns: this.size.columns, rows: this.size.rows, ground: ground, blocks: blocks, tiles: tiles, tileCm: this.ast.tile === null ? 15 : this.ast.tile, seamCm: this.ast.seam === null ? 1 : this.ast.seam, colourNames: this.colourNames() }, errors: errors };
    }
  }

  function run(ast) {
    return new Runner(ast).run();
  }

  ClothCode.run = run;
  if (inNode) module.exports = { run: run };
})();
