// Turns a scene into a cutting list: which pieces to cut, and how much cloth to buy.
(function () {
  'use strict';
  const ClothCode = (globalThis.ClothCode = globalThis.ClothCode || {});

  const ROLL_WIDTH = 110;   // cm

  // How much the outer size grows for each cm of seam, so that slanted edges get the full seam too.
  // Diamond: the corner moves out by the square root of 2 on both sides.
  // Triangle (height = base): moving all three edges out by 1 makes it bigger by 1 + the square root of 5.
  const GROWTH = { square: 2, strip: 2, circle: 2, diamond: 2 * Math.SQRT2, triangle: 1 + Math.sqrt(5) };

  const tidy = number => Math.round(number * 100) / 100;
  const isFill = shape => shape.kind === 'rect' && shape.w >= 100 && shape.h >= 100;

  // Anything under a full-tile piece cannot be seen.
  function visibleShapes(shapes) {
    let start = 0;
    shapes.forEach((shape, i) => { if (isFill(shape)) start = i; });
    return shapes.slice(start);
  }

  function visibleTiles(scene) {
    const spots = new Map();
    for (const tile of scene.tiles) {
      const spot = tile.column + ',' + tile.row;
      if (scene.blocks[tile.block].some(isFill)) spots.set(spot, []);
      if (!spots.has(spot)) spots.set(spot, []);
      spots.get(spot).push(tile);
    }
    return Array.from(spots.values()).flat();
  }

  // The finished outer size of a shape, as a percent of the tile.
  function measure(shape) {
    if (shape.kind === 'rect') return { shape: shape.w === shape.h ? 'square' : 'strip', w: shape.w, h: shape.h };
    if (shape.kind === 'circle') return { shape: 'circle', w: shape.r * 2, h: shape.r * 2 };
    const xs = shape.points.map(p => p[0]);
    const ys = shape.points.map(p => p[1]);
    return {
      shape: shape.points.length === 3 ? 'triangle' : 'diamond',
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...ys) - Math.min(...ys)
    };
  }

  // Lays rectangles in rows across the roll, tallest first. Returns the length used.
  function lengthOnRoll(pieces) {
    const lying = pieces.map(p => ({ across: Math.max(p.w, p.h) <= ROLL_WIDTH ? Math.max(p.w, p.h) : Math.min(p.w, p.h), count: p.count }))
      .map((p, i) => ({ across: p.across, along: p.across === pieces[i].w ? pieces[i].h : pieces[i].w, count: p.count }))
      .sort((a, b) => b.along - a.along);
    let total = 0;
    let room = 0;
    for (const piece of lying) {
      for (let i = 0; i < piece.count; i++) {
        if (piece.across > room + 1e-9) { total += piece.along; room = ROLL_WIDTH; }
        room -= piece.across;
      }
    }
    return total;
  }

  // The ground may be wider than the roll. Then it is made from equal panels sewn together.
  function groundPieces(width, height, seam) {
    const short = Math.min(width, height);
    const long = Math.max(width, height);
    const panels = Math.ceil(short / (ROLL_WIDTH - 2 * seam) - 1e-9);
    return { shape: 'ground', w: tidy(short / panels + 2 * seam), h: tidy(long + 2 * seam), count: panels };
  }

  function cut(scene) {
    const seam = scene.seamCm;
    const scale = scene.tileCm / 100;
    const width = tidy(scene.columns * scene.tileCm);
    const height = tidy(scene.rows * scene.tileCm);
    const ground = groundPieces(width, height, seam);
    const byColour = new Map([[scene.ground, new Map([['ground', ground]])]]);

    const placed = new Map();
    for (const tile of visibleTiles(scene)) placed.set(tile.block, (placed.get(tile.block) || 0) + 1);
    for (const [name, times] of placed) {
      for (const shape of visibleShapes(scene.blocks[name])) {
        const size = measure(shape);
        const w = tidy(size.w * scale + GROWTH[size.shape] * seam);
        const h = tidy(size.h * scale + GROWTH[size.shape] * seam);
        const piece = { shape: size.shape, w: Math.max(w, h), h: Math.min(w, h), count: times };
        const key = piece.shape + piece.w + 'x' + piece.h;
        if (!byColour.has(shape.colour)) byColour.set(shape.colour, new Map());
        const pieces = byColour.get(shape.colour);
        if (pieces.has(key)) pieces.get(key).count += times;
        else pieces.set(key, piece);
      }
    }

    let total = 0;
    const colours = Array.from(byColour, ([colour, pieces]) => {
      const list = Array.from(pieces.values());
      const count = list.reduce((sum, piece) => sum + piece.count, 0);
      total += count;
      return {
        colour: colour,
        word: (scene.colourNames && scene.colourNames[colour]) || colour,
        pieces: list,
        count: count,
        length: Math.ceil(lengthOnRoll(list) - 1e-9)
      };
    });
    return { width: width, height: height, ground: ground, colours: colours, pieces: total };
  }

  ClothCode.cut = cut;
  if (typeof module !== 'undefined' && module.exports) module.exports = { cut: cut };
})();
