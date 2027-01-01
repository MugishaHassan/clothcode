// The one call the app needs: program text in, picture or errors out.
(function () {
  'use strict';
  const ClothCode = (globalThis.ClothCode = globalThis.ClothCode || {});
  const inNode = typeof module !== 'undefined' && module.exports;
  const { makeError, tidyErrors } = inNode ? require('./lexer.js') : ClothCode;
  const { parse } = inNode ? require('./parser.js') : ClothCode;
  const { run } = inNode ? require('./run.js') : ClothCode;
  const { svg } = inNode ? require('./svg.js') : ClothCode;

  const { cut } = inNode ? require('./cut.js') : ClothCode;

  const failed = errors => ({ ok: false, scene: null, svg: null, cut: null, errors: errors });

  function compile(text) {
    try {
      const parsed = parse(text);
      const ran = run(parsed.ast);
      const errors = tidyErrors(parsed.errors.concat(ran.errors));
      if (errors.length) return failed(errors);
      return { ok: true, scene: ran.scene, svg: svg(ran.scene), cut: cut(ran.scene), errors: [] };
    } catch (problem) {
      return failed([makeError(1, 1, 'Something went wrong while reading this program.', 'Undo your last change and try again.')]);
    }
  }

  ClothCode.compile = compile;
  if (inNode) module.exports = { compile: compile };
})();
