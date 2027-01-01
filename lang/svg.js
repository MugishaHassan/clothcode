// Draws a scene as SVG text: one symbol per block and one use per tile.
(function () {
  'use strict';
  const ClothCode = (globalThis.ClothCode = globalThis.ClothCode || {});

  // Only letters, digits, _ and - pass into an id. Anything else becomes its code.
  const idFor = name => 'block-' + String(name).replace(/[^a-z0-9_-]/g, c => '.' + c.charCodeAt(0).toString(16));

  const safeColour = colour => (/^#[0-9a-f]{6}$/.test(colour) ? colour : '#000000');

  function drawShape(shape) {
    const fill = ' fill="' + safeColour(shape.colour) + '"';
    if (shape.kind === 'rect') {
      return '<rect x="' + Number(shape.x) + '" y="' + Number(shape.y) + '" width="' + Number(shape.w) + '" height="' + Number(shape.h) + '" shape-rendering="crispEdges"' + fill + '/>';
    }
    if (shape.kind === 'circle') {
      return '<circle cx="' + Number(shape.cx) + '" cy="' + Number(shape.cy) + '" r="' + Number(shape.r) + '"' + fill + '/>';
    }
    return '<polygon points="' + shape.points.map(p => Number(p[0]) + ',' + Number(p[1])).join(' ') + '"' + fill + '/>';
  }

  function svg(scene, options) {
    const tile = (options && options.tile) || 100;
    const width = scene.columns * tile;
    const height = scene.rows * tile;
    const parts = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '">'];
    for (const name of Object.keys(scene.blocks)) {
      parts.push('<symbol id="' + idFor(name) + '" viewBox="0 0 100 100">' + scene.blocks[name].map(drawShape).join('') + '</symbol>');
    }
    parts.push('<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="' + safeColour(scene.ground) + '"/>');
    for (const placed of scene.tiles) {
      const x = (placed.column - 1) * tile;
      const y = (placed.row - 1) * tile;
      const turn = placed.turn ? ' transform="rotate(' + placed.turn * 90 + ' ' + (x + tile / 2) + ' ' + (y + tile / 2) + ')"' : '';
      parts.push('<use href="#' + idFor(placed.block) + '" x="' + x + '" y="' + y + '" width="' + tile + '" height="' + tile + '"' + turn + '/>');
    }
    parts.push('</svg>');
    return parts.join('\n');
  }

  ClothCode.svg = svg;
  if (typeof module !== 'undefined' && module.exports) module.exports = { svg: svg };
})();
