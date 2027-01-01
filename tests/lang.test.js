const test = require('node:test'), assert = require('node:assert');
const { compile } = require('../lang/index.js');
const ok = t => { const r = compile(t); assert.deepEqual(r.errors, []); assert.equal(r.ok, true); return r; };
const bad = (t, line, re) => { const r = compile(t); assert.equal(r.ok, false); assert.equal(r.svg, null); assert.equal(r.scene, null);
  assert.equal(r.errors[0].line, line, JSON.stringify(r.errors)); if (re) assert.match(r.errors[0].message + ' ' + r.errors[0].hint, re); return r; };
const B = 'block a\n fill red\nend\n';
const cells = r => r.scene.tiles.map(t => `${t.column},${t.row}`);

test('smallest cloth and defaults', () => { const s = ok('cloth 3 by 2').scene; assert.equal(s.columns, 3); assert.equal(s.rows, 2); assert.equal(s.ground, '#f6ead2'); assert.deepEqual(s.tiles, []); });
test('place everywhere covers each tile once', () => { const c = cells(ok(`cloth 4 by 3\n${B}place a everywhere`)); assert.equal(c.length, 12); assert.equal(new Set(c).size, 12); });
test('row and column start at 1', () => assert.deepEqual(cells(ok(`cloth 3 by 3\n${B}place a where row is 1 and column is 3`)), ['3,1']));
test('checkerboard', () => assert.deepEqual(cells(ok(`cloth 2 by 2\n${B}place a where (row + column) is even`)), ['1,1', '2,2']));
test('and binds tighter than or, not works', () => {
  assert.deepEqual(cells(ok(`cloth 2 by 2\n${B}place a where row is 1 or row is 2 and column is 2`)).sort(), ['1,1', '2,1', '2,2']);
  assert.deepEqual(cells(ok(`cloth 2 by 1\n${B}place a where not column is 1`)), ['2,1']);
  assert.deepEqual(cells(ok(`cloth 2 by 2\n${B}place a where (row is 1 or row is 2) and column is 2`)).sort(), ['2,1', '2,2']); });
test('comparisons', () => {
  assert.deepEqual(cells(ok(`cloth 3 by 1\n${B}place a where column is more than 1`)), ['2,1', '3,1']);
  assert.deepEqual(cells(ok(`cloth 3 by 1\n${B}place a where column is less than columns`)), ['1,1', '2,1']);
  assert.deepEqual(cells(ok(`cloth 3 by 1\n${B}place a where column is not 2`)), ['1,1', '3,1']); });
test('multiplying comes first, mod is never negative', () => {
  assert.deepEqual(cells(ok(`cloth 7 by 1\n${B}place a where column is 1 + 2 * 3`)), ['7,1']);
  assert.deepEqual(cells(ok(`cloth 3 by 1\n${B}place a where (column - 3) mod 3 is 1`)), ['1,1']); });
test('half is neither even nor odd', () => { assert.deepEqual(cells(ok(`cloth 1 by 1\n${B}place a where row / 2 is even`)), []); assert.deepEqual(cells(ok(`cloth 1 by 1\n${B}place a where row / 2 is odd`)), []); });
test('turns wrap', () => { assert.deepEqual(ok(`cloth 5 by 1\n${B}place a turned column everywhere`).scene.tiles.map(t => t.turn), [1, 2, 3, 0, 1]); assert.equal(ok(`cloth 1 by 1\n${B}place a turned -1 everywhere`).scene.tiles[0].turn, 3); });
test('later places are drawn later', () => assert.deepEqual(ok(`cloth 1 by 1\n${B}block b\nfill blue\nend\nplace b everywhere\nplace a everywhere`).scene.tiles.map(t => t.block), ['b', 'a']));
test('repeat and step', () => { const s = ok('cloth 1 by 1\nblock a\nrepeat 3 times\ncircle gold 90 - step * 30\nend\nend').scene.blocks.a; assert.deepEqual(s.map(x => x.r), [45, 30, 15]); });
test('inner step hides outer', () => { const s = ok('cloth 1 by 1\nblock a\nrepeat 2 times\nrepeat 2 times\ncircle gold 50 + step * 10\nend\nend\nend').scene.blocks.a; assert.deepEqual(s.map(x => x.r), [25, 30, 25, 30]); });
test('shape geometry', () => { const s = ok('cloth 1 by 1\nblock a\nsquare red 40\nstripe red 20 down\ndiamond red 60\ntriangle red 100 right\nend').scene.blocks.a;
  assert.deepEqual(s[0], { kind: 'rect', x: 30, y: 30, w: 40, h: 40, colour: '#c8202f' });
  assert.deepEqual(s[1], { kind: 'rect', x: 40, y: 0, w: 20, h: 100, colour: '#c8202f' });
  assert.deepEqual(s[2].points.map(String).sort(), ['20,50', '50,20', '50,80', '80,50']);
  assert.deepEqual(s[3].points.map(String).sort(), ['0,0', '0,100', '100,50']); });
test('size is limited and 0 draws nothing', () => { const s = ok('cloth 1 by 1\nblock a\nsquare red 500\nsquare red 0\nsquare red -5\nend').scene.blocks.a; assert.equal(s.length, 1); assert.equal(s[0].w, 100); });
test('use scales about the centre, before it is written', () => { const s = ok('cloth 1 by 1\nblock a\nuse b 50\nend\nblock b\nfill red\nend').scene.blocks.a; assert.deepEqual(s, [{ kind: 'rect', x: 25, y: 25, w: 50, h: 50, colour: '#c8202f' }]); });
test('colours, comments and capitals', () => { const s = ok('CLOTH 1 BY 1 # size\nground #ABC\nname Sun = #F2B134 # mine\nblock A\nfill sun\nend').scene; assert.equal(s.ground, '#aabbcc'); assert.equal(Object.values(s.blocks)[0][0].colour, '#f2b134'); });
test('windows line ends and blank lines', () => ok('\r\n\r\ncloth 2 by 2\r\n\r\nground red\r\n'));
test('svg is complete, repeatable and safe', () => { const t = `cloth 3 by 2\n${B}place a turned 1 everywhere`; const a = ok(t).svg; assert.equal(a, ok(t).svg); assert.match(a, /^<svg[^>]*viewBox="0 0 300 200"/); assert.equal((a.match(/<use/g) || []).length, 6); assert.equal((a.match(/<symbol/g) || []).length, 1); assert.doesNotMatch(a, /NaN|undefined|script/); });
test('errors name the right line', () => {
  bad('ground red', 1, /cloth/); bad('', 1, /cloth/); bad('cloth 50 by 2', 1, /40/); bad('cloth 2 by 2\nblok a\nend', 2, /block/);
  bad('cloth 2 by 2\nblock a\ndimond red\nend', 3, /diamond/); bad('cloth 2 by 2\nground purpel', 2, /purple/);
  bad('cloth 2 by 2\nblock star\nfill red\nend\nplace stra everywhere', 5, /star/); bad('cloth 2 by 2\nblock a\nfill red', 2, /end/);
  bad(`cloth 2 by 2\n${B}place a`, 5, /everywhere|where/); bad(`cloth 2 by 2\n${B}${B}`, 5, /already/i); });
test('words in the wrong place', () => { bad('cloth 2 by 2\nblock a\ncircle red row\nend', 3, /row/); bad('cloth 2 by 2\nblock a\ncircle red step\nend', 3, /repeat/); });
test('a block cannot use itself', () => { bad('cloth 1 by 1\nblock a\nuse a\nend', 3, /itself/); assert.equal(compile('cloth 1 by 1\nblock a\nuse b\nend\nblock b\nuse a\nend').ok, false); });
test('dividing by zero', () => { bad(`cloth 2 by 2\n${B}place a where row / 0 is 1`, 5, /0|zero/); bad(`cloth 2 by 2\n${B}place a where row mod (column - 1) is 0`, 5, /0|zero/); });
test('several mistakes are all reported', () => assert.deepEqual(compile('cloth 2 by 2\nground nope\nblock a\nfoo red\nend\nplace zzz everywhere').errors.map(e => e.line), [2, 4, 6]));
test('huge programs stop fast', () => { const t0 = Date.now(); const deep = n => 'repeat 50 times\n'.repeat(n) + 'circle red\n' + 'end\n'.repeat(n);
  assert.equal(compile(`cloth 1 by 1\nblock a\n${deep(8)}end`).ok, false); let t = 'cloth 1 by 1\nblock b0\nfill red\nend\n'; for (let i = 1; i < 19; i++) t += `block b${i}\n${`use b${i - 1}\n`.repeat(20)}end\n`; assert.equal(compile(t).ok, false);
  assert.equal(compile('('.repeat(19000)).ok, false); assert.equal(compile(`cloth 1 by 1\n${B}place a where ${'('.repeat(15000)}1`).ok, false); assert.ok(Date.now() - t0 < 1500); });
test('tricky names are safe', () => { for (const n of ['constructor', '__proto__', 'tostring']) { const r = ok(`cloth 1 by 1\nblock ${n}\nfill red\nend\nplace ${n} everywhere`); assert.equal(r.scene.tiles.length, 1); } assert.equal(compile('cloth 1 by 1\nground constructor').ok, false); });
test('random rubbish never throws', () => { let x = 7; const rnd = n => (x = (x * 48271) % 2147483647) % n; const w = ['cloth', 'by', '3', 'block', 'a', 'end', '\n', '(', ')', 'where', 'row', 'is', 'mod', '0', '#', '#fff', '<', '"', 'repeat', 'times', 'use', 'place', '-', '=', 'é'];
  for (let i = 0; i < 3000; i++) { let t = rnd(2) ? 'cloth 2 by 2\n' : ''; for (let j = rnd(40); j > 0; j--) t += w[rnd(w.length)] + ' '; const r = compile(t); assert.equal(r.ok, r.errors.length === 0); } });
test('is not even', () => { assert.deepEqual(cells(ok(`cloth 3 by 1\n${B}place a where column is not even`)), ['1,1', '3,1']); assert.deepEqual(cells(ok(`cloth 3 by 1\n${B}place a where column is not odd`)), ['2,1']); });
