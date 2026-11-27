const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const Anim = require(path.join(__dirname, '..', 'ui', 'anim', 'motor.js'));
const modelo = require(path.join(__dirname, '..', 'ui', 'data', 'r85he.json'));

Anim.configurar(modelo);
const HEX = /^#[0-9a-f]{6}$/;
const indices = new Set(modelo.teclas.map(t => t.i));

function cuadroValido(c) {
  assert.equal(Array.isArray(c), true);
  assert.equal(c.length, 126);
  for (const h of c) assert.match(h, HEX);
}

const encendidas = c => c.filter(h => h !== '#000000').length;

test('cada efecto genera cuadros válidos de 126 colores', () => {
  for (const e of Anim.listaEfectos()) {
    const cuadros = Anim.generar(e.id, {}, 12, modelo);
    assert.equal(cuadros.length, 12, e.id);
    cuadros.forEach(cuadroValido);
    cuadros.forEach(c => c.forEach((h, i) => { if (!indices.has(i)) assert.equal(h, '#000000', e.id + ' índice ' + i); }));
  }
});

test('cada efecto se ve: algún cuadro tiene teclas encendidas', () => {
  for (const e of Anim.listaEfectos()) {
    const total = Anim.generar(e.id, {}, 24, modelo).reduce((s, c) => s + encendidas(c), 0);
    assert.ok(total > 0, e.id);
  }
});

test('los efectos son deterministas por fase', () => {
  for (const e of Anim.listaEfectos()) {
    for (const fase of [0, 0.13, 0.5, 0.97]) {
      assert.deepEqual(Anim.cuadro(e.id, {}, fase, modelo), Anim.cuadro(e.id, {}, fase, modelo), e.id + ' ' + fase);
      assert.deepEqual(Anim.cuadro(e.id, {}, fase, modelo), Anim.cuadro(e.id, {}, fase + 1, modelo), e.id + ' ciclo ' + fase);
    }
    assert.deepEqual(Anim.generar(e.id, {}, 8, modelo), Anim.generar(e.id, {}, 8, modelo));
  }
});

test('los parámetros se limitan y completan', () => {
  const p = Anim.parametros('arcoiris', { velocidad: 99, saturacion: -3 });
  assert.equal(p.velocidad, 8);
  assert.equal(p.saturacion, 0);
  assert.equal(p.direccion, 'horizontal');
});

test('efectos gamer nuevos existen y reaccionan a sus colores', () => {
  const ids = Anim.listaEfectos().map(e => e.id);
  for (const id of ['wasd', 'vida', 'reloj']) assert.ok(ids.includes(id), id);
  const w = Anim.cuadro('wasd', { resaltar: '#ff0000', color: '#000000' }, 0.1, modelo);
  for (const i of [14, 9, 15, 21]) assert.notEqual(w[i], '#000000');
  const a = Anim.cuadro('vida', { modo: 'llenar' }, 0.2, modelo);
  const b = Anim.cuadro('vida', { modo: 'llenar' }, 0.6, modelo);
  assert.ok(encendidas(b) > encendidas(a));
  const verde = Anim.cuadro('vida', { lleno: '#00ff00', bajo: '#ff0000', modo: 'vaciar' }, 0, modelo);
  const izq = verde[modelo.teclas.find(t => t.t === 'Esc').i];
  assert.ok(Anim.deHex(izq)[1] > Anim.deHex(izq)[0]);
  const arriba = Anim.cuadro('reloj', {}, 0.05, modelo), abajo = Anim.cuadro('reloj', {}, 0.8, modelo);
  assert.notDeepEqual(arriba, abajo);
});

test('texto renderiza columnas', () => {
  const col = Anim.textoAColumnas('HI');
  assert.equal(col.length, 12);
  assert.deepEqual(col.slice(0, 5), [0x7F, 0x08, 0x08, 0x08, 0x7F]);
  assert.equal(col[5], 0);
  assert.deepEqual(Anim.textoAColumnas('ñ').slice(0, 5), Anim.FUENTE['Ñ']);
  assert.deepEqual(Anim.textoAColumnas('á'), Anim.textoAColumnas('A'));
  const cuadros = Anim.generar('texto', { texto: 'HOLA' }, 32, modelo);
  assert.ok(cuadros.some(c => encendidas(c) > 4));
});

test('remuestrear respeta el máximo y conserva la duración', () => {
  const anim = { nombre: 'x', retrasoMs: 20, cuadros: Anim.generar('arcoiris', {}, 100, modelo) };
  const r = Anim.remuestrear(anim, 25);
  assert.equal(r.cuadros.length, 25);
  assert.equal(r.retrasoMs, 80);
  assert.equal(Anim.remuestrear(anim, 200).cuadros.length, 100);
});

test('ajustarALimites deja la animación dentro de los límites', () => {
  const limites = { cuadrosMax: 255, retrasoMinMs: 10, retrasoMaxMs: 5000 };
  const casos = [
    { nombre: 'muchos', retrasoMs: 5, cuadros: Anim.generar('plasma', {}, 400, modelo) },
    { nombre: 'lento', retrasoMs: 99999, cuadros: Anim.generar('plasma', {}, 3, modelo) },
    { nombre: 'normal', retrasoMs: 60, cuadros: Anim.generar('plasma', {}, 40, modelo) }
  ];
  for (const c of casos) {
    const a = Anim.ajustarALimites(c, limites);
    assert.ok(a.cuadros.length >= 1 && a.cuadros.length <= 255, c.nombre);
    assert.ok(a.retrasoMs >= 10 && a.retrasoMs <= 5000, c.nombre);
    assert.equal(Anim.validar(a, limites).ok, true, c.nombre);
  }
  assert.equal(Anim.ajustarALimites(casos[2], limites).cuadros.length, 40);
});

test('validar detecta errores', () => {
  assert.equal(Anim.validar({ nombre: '', retrasoMs: 0, cuadros: [['#zzz']] }).ok, false);
  assert.equal(Anim.validar(Anim.normalizar({ nombre: 'a', retrasoMs: 50, cuadros: [['#FFF']] })).ok, true);
});

test('imagenATeclas convierte un RGBA sintético', () => {
  const W = 65, H = 25, data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 4;
    const izquierda = x < W / 2;
    data[p] = izquierda ? 255 : 0; data[p + 1] = 0; data[p + 2] = izquierda ? 0 : 255; data[p + 3] = 255;
  }
  const c = Anim.imagenATeclas({ width: W, height: H, data }, modelo, { ajuste: 'estirar' });
  cuadroValido(c);
  const esc = modelo.teclas.find(t => t.t === 'Esc').i;
  const ultima = modelo.teclas.reduce((a, b) => (b.x > a.x ? b : a));
  assert.equal(c[esc], '#ff0000');
  assert.equal(c[ultima.i], '#0000ff');
  const transparente = Anim.imagenATeclas({ width: 2, height: 2, data: new Uint8ClampedArray(16) }, modelo, { fondo: '#102030' });
  assert.equal(transparente[esc], '#102030');
});

test('rellenar pinta la región conectada del mismo color', () => {
  const base = Anim.vacio();
  const w = modelo.teclas.find(t => t.t === 'W').i;
  const esc = modelo.teclas.find(t => t.t === 'Esc').i;
  modelo.teclas.filter(t => t.y === 0).forEach(t => { base[t.i] = '#ffffff'; });
  const r = Anim.rellenar(base, w, '#ff0000', modelo);
  assert.equal(r[w], '#ff0000');
  assert.equal(r[esc], '#ffffff');
  assert.ok(r.filter(h => h === '#ff0000').length > 40);
  const r2 = Anim.rellenar(base, esc, '#00ff00', modelo);
  assert.equal(r2[w], '#000000');
  assert.equal(r2.filter(h => h === '#00ff00').length, modelo.teclas.filter(t => t.y === 0).length);
  assert.deepEqual(Anim.rellenar(base, 200, '#00ff00', modelo), base);
});

test('cebolla atenúa el cuadro anterior solo en teclas apagadas', () => {
  const a = Anim.vacio(), b = Anim.vacio();
  a[0] = '#ffffff'; b[0] = '#000000'; b[1] = '#ff0000'; a[1] = '#00ff00';
  const c = Anim.cebolla(b, a, 0.5);
  assert.equal(c[0], '#808080');
  assert.equal(c[1], '#ff0000');
});
