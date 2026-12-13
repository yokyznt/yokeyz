const test = require('node:test');
const assert = require('node:assert');
const B = require('../ui/anim/biblioteca.js');

const teclas = [];
for (let y = 0; y < 6; y++) for (let x = 0; x < 15; x++) teclas.push({ i: y * 15 + x, hid: 4 + y * 15 + x, x, y, w: 1, h: 1 });
const d = { ancho: 15, alto: 6, teclas };

test('plantillas tecla por tecla', () => {
  const p = B.plantillas(d);
  assert.ok(p.length >= 20);
  const distintas = p.filter(x => !B.uniforme(x.anim, d));
  assert.ok(distintas.length >= 18, 'pocas plantillas por tecla: ' + distintas.length);
  for (const x of p) for (const q of x.anim.cuadros) { assert.equal(q.c.length, 126); assert.ok(q.ms >= 30); }
});

test('pasos viejos se normalizan', () => {
  const a = { fundido: true, pasos: [{ c: '#ff0000', ms: 500 }, { c: '#0000ff', ms: 500 }] };
  assert.equal(B.normalizar(a).cuadros.length, 2);
  assert.ok(B.uniforme(a, d));
  assert.equal(B.cuadroEn(a, 250)[0], '#800080');
  assert.equal(B.total(a), 1000);
});

test('codigo ida y vuelta', async () => {
  const a = B.plantillas(d)[0].anim;
  const c = await B.codificar(a, 'Ola', d);
  assert.ok(c.startsWith('YKZ1.'));
  const r = await B.decodificar(c, d);
  assert.equal(r.n, 'Ola');
  assert.equal(r.anim.cuadros.length, a.cuadros.length);
  assert.deepEqual(r.anim.cuadros[3].c.slice(0, 90), a.cuadros[3].c.slice(0, 90));
});

test('codigo invalido', async () => {
  await assert.rejects(B.decodificar('hola', d));
  await assert.rejects(B.decodificar('YKZ1.AAAA', d));
});

test('secuencia limita cuadros', () => {
  const s = B.secuencia(B.plantillas(d)[0].anim);
  assert.ok(s.cuadros.length <= 170 && s.retrasoMs >= 50);
});
