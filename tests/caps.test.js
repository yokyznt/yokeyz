const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const Caps = require(path.join(__dirname, '..', 'ui', 'caps.js'));

const GRUPOS = [
  { id: 'luces', subs: [['escenas', 'Efectos'], ['animar', 'Animar'], ['pintar', 'Pintar']] },
  { id: 'teclas', subs: [['teclas', 'Reasignar'], ['magnetico', 'Magnético']] },
  { id: 'ajustes', subs: [['ajustes', 'Ajustes']] }
];
const PAGINAS = { escenas: {}, animar: {}, pintar: {}, teclas: {}, magnetico: {}, ajustes: {} };
const todo = Caps.desdeModelo({ magnetico: true, barra: true, capas: 4, efectos: [0, 1] });
const ids = (g, c) => Caps.subsVisibles(g, c, PAGINAS).map(s => s[0]);

test('rongyuan derivado del catálogo tiene todo', () => {
  assert.equal(todo.magnetico, true);
  assert.equal(todo.lucesPorTecla, true);
  assert.deepEqual(ids(GRUPOS[0], todo), ['escenas', 'animar', 'pintar']);
  assert.deepEqual(ids(GRUPOS[1], todo), ['teclas', 'magnetico']);
});

test('sin magnético no aparece magnetico', () => {
  assert.equal(ids(GRUPOS[1], Object.assign({}, todo, { magnetico: false })).includes('magnetico'), false);
  assert.equal(Caps.desdeModelo({ magnetico: false }).magnetico, false);
});

test('sin luces por tecla no aparece pintar', () => {
  assert.equal(ids(GRUPOS[0], Object.assign({}, todo, { lucesPorTecla: false })).includes('pintar'), false);
});

test('modelo con caps explícitas las usa tal cual', () => {
  const c = { lucesFirmware: false, lucesPorTecla: false, lucesStream: false, reasignar: true, macros: true, magnetico: false, ajustes: false, capas: 1, efectos: [], teclas: [] };
  const m = { familia: 'generico', caps: c };
  assert.equal(Caps.desdeModelo(m), c);
  assert.deepEqual(ids(GRUPOS[0], c), []);
  assert.deepEqual(ids(GRUPOS[1], c), ['teclas']);
  assert.equal(Caps.primera(GRUPOS, c, PAGINAS), 'teclas');
});

test('lamparray solo luces por tecla y stream', () => {
  const c = Caps.simulada('lamparray');
  assert.deepEqual(ids(GRUPOS[0], c), ['escenas', 'animar', 'pintar']);
  assert.deepEqual(ids(GRUPOS[1], c), []);
  assert.equal(Caps.visible('ajustes', c), true);
});

test('animar solo con luces en vivo', () => {
  assert.equal(Caps.visible('animar', Caps.simulada('via')), false);
  assert.equal(Caps.visible('animar', Caps.simulada('generico')), false);
  assert.equal(Caps.visible('animar', Caps.simulada('openrgb')), true);
});
