const test = require('node:test'), assert = require('node:assert');
const { compile } = require('../lang/index.js');
const cut = t => { const r = compile(t); assert.deepEqual(r.errors, []); return r.cut; };
const colour = (c, w) => c.colours.find(x => x.word === w);

test('default tile is 15 cm with a 1 cm seam', () => { const c = cut('cloth 4 by 2'); assert.equal(c.width, 60); assert.equal(c.height, 30); assert.deepEqual(c.ground, { shape: 'ground', w: 32, h: 62, count: 1 }); assert.equal(c.pieces, 1); assert.equal(c.colours[0].length, 32); });
test('counts and sizes by hand: 2 by 2 check of 50 percent circles', () => {
  const c = cut('cloth 2 by 2\ntile 20 cm\nseam 0.5 cm\nground white\nblock a\ncircle red 50\nend\nplace a where (row + column) is even');
  assert.deepEqual(colour(c, 'red').pieces, [{ shape: 'circle', w: 11, h: 11, count: 2 }]); assert.equal(colour(c, 'red').length, 11); });
test('same piece in two blocks is one line', () => assert.deepEqual(colour(cut('cloth 1 by 1\nblock a\nsquare red 40\nend\nblock b\nsquare red 40\nend\nplace a everywhere\nplace b everywhere'), 'red').pieces, [{ shape: 'square', w: 8, h: 8, count: 2 }]));
test('a turned strip is the same piece', () => assert.equal(colour(cut('cloth 2 by 1\nblock a\nstripe red 20 across\nend\nplace a turned column everywhere'), 'red').pieces.length, 1));
test('hidden pieces are not cut', () => {
  const c = cut('cloth 1 by 1\nblock a\ncircle red\nfill blue\nend\nplace a everywhere'); assert.equal(colour(c, 'red'), undefined); assert.equal(colour(c, 'blue').count, 1);
  const d = cut('cloth 2 by 1\nblock a\ncircle red\nend\nblock b\nfill blue\nend\nplace a everywhere\nplace b where column is 1'); assert.equal(colour(d, 'red').count, 1); });
test('rows on the roll: 15 pieces of 17 cm need 3 rows of 6', () => assert.equal(colour(cut('cloth 5 by 3\nblock a\nfill red\nend\nplace a everywhere'), 'red').length, 51));
test('wide ground is made from panels that cover it', () => { const c = cut('cloth 40 by 40\ntile 10 cm'); assert.equal(c.ground.count, 4); assert.ok(c.ground.w <= 110); assert.equal((c.ground.w - 2) * c.ground.count, 400); assert.ok(c.colours[0].length >= 4 * 402); });
test('own colour names are used', () => assert.ok(colour(cut('cloth 1 by 1\nname sun = #e0a526\nblock a\nfill sun\nend\nplace a everywhere'), 'sun')));
test('mistakes', () => { for (const t of ['tile 2 cm', 'tile', 'tile big', 'seam 9 cm', 'tile 15 inches']) { const r = compile('cloth 2 by 2\n' + t); assert.equal(r.ok, false, t); assert.equal(r.errors[0].line, 2); assert.equal(r.cut, null); } });
test('the roll always holds at least the area of the pieces', () => { const data = require('node:fs').readdirSync(__dirname + '/../samples'); for (const f of data) { const c = cut(require('node:fs').readFileSync(__dirname + '/../samples/' + f, 'utf8')); for (const x of c.colours) { const area = x.pieces.reduce((s, p) => s + p.w * p.h * p.count, 0); assert.ok(x.length * 110 >= area - 1e-6, f + x.word); assert.ok(x.pieces.every(p => Math.min(p.w, p.h) <= 110)); } } });
test('slanted edges get the full seam', () => {
  // Distance from the finished edge to the cut edge, worked out from the shapes themselves.
  const d = colour(cut('cloth 1 by 1\ntile 20\nseam 1\nblock a\ndiamond red\nend\nplace a everywhere'), 'red').pieces[0];
  assert.ok(Math.abs((d.w - 20) / 2 / Math.SQRT2 - 1) < 0.01);
  const t = colour(cut('cloth 1 by 1\ntile 20\nseam 1\nblock a\ntriangle red\nend\nplace a everywhere'), 'red').pieces[0];
  const inner = s => s / (1 + Math.sqrt(5)); // radius of the circle that fits inside
  assert.ok(Math.abs(inner(t.w) - inner(20) - 1) < 0.01); });
