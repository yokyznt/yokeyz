(function (raiz) {
  const N = 126;
  const NEGRO = '#000000';
  const TAU = Math.PI * 2;
  const COMUNIDAD = 'https://raw.githubusercontent.com/yokyznt/yokeyz-comunidad/main/indice.json';
  const REPO = 'https://github.com/yokyznt/yokeyz-comunidad';

  const aRgb = x => { const n = parseInt(String(x || NEGRO).slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const aHex = a => '#' + a.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
  const frac = x => x - Math.floor(x);
  const sat = x => Math.max(0, Math.min(1, x));
  const hsv = (hh, s, v) => {
    hh = frac(hh) * 6;
    const i = Math.floor(hh), f = hh - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6].map(x => x * 255);
  };
  const mezclar = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
  const por = (c, v) => c.map(x => x * v);
  const azar = semilla => () => { semilla |= 0; semilla = semilla + 0x6D2B79F5 | 0; let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const cache = new WeakMap();
  function normalizar(anim) {
    if (!anim) return { fundido: false, cuadros: [{ ms: 1000, c: new Array(N).fill(NEGRO) }] };
    if (cache.has(anim)) return cache.get(anim);
    let r;
    if (Array.isArray(anim.cuadros)) r = anim;
    else r = { fundido: !!anim.fundido, cuadros: (anim.pasos || []).map(p => ({ ms: p.ms, c: new Array(N).fill(p.c) })) };
    if (!r.cuadros.length) r.cuadros.push({ ms: 1000, c: new Array(N).fill(NEGRO) });
    cache.set(anim, r);
    return r;
  }
  const aEditable = anim => { const n = normalizar(anim); return { fundido: !!n.fundido, cuadros: n.cuadros.map(q => ({ ms: q.ms, c: q.c.slice() })) }; };
  const total = anim => normalizar(anim).cuadros.reduce((s, q) => s + q.ms, 0);

  function indiceEn(anim, t) {
    const q = normalizar(anim).cuadros, tt = q.reduce((s, x) => s + x.ms, 0);
    let ms = ((t % tt) + tt) % tt, k = 0;
    while (k < q.length - 1 && ms >= q[k].ms) { ms -= q[k].ms; k++; }
    return { k, u: q[k].ms ? ms / q[k].ms : 0 };
  }
  function cuadroEn(anim, t) {
    const n = normalizar(anim), { k, u } = indiceEn(n, t);
    const a = n.cuadros[k].c;
    if (!n.fundido || n.cuadros.length < 2) return a;
    const b = n.cuadros[(k + 1) % n.cuadros.length].c;
    return a.map((x, i) => x === b[i] ? x : aHex(mezclar(aRgb(x), aRgb(b[i]), u)));
  }
  function uniforme(anim, d) {
    const n = normalizar(anim), ids = d ? d.teclas.map(t => t.i) : null;
    return n.cuadros.every(q => { const ref = q.c[ids ? ids[0] : 0]; return (ids || q.c.map((_, i) => i)).every(i => q.c[i] === ref); });
  }

  function posiciones(d) {
    const cx = d.ancho, cy = d.alto;
    return d.teclas.map(t => ({ i: t.i, x: (t.x + t.w / 2) / cx, y: (t.y + t.h / 2) / cy, col: Math.round((t.x + t.w / 2) / cx * 18) }));
  }
  function generar(d, F, ms, fundido, fn, semilla) {
    const P = posiciones(d), rnd = azar(semilla || 7), datos = {};
    const cuadros = [];
    for (let k = 0; k < F; k++) {
      const c = new Array(N).fill(NEGRO), u = k / F;
      P.forEach((p, j) => { const v = fn(p, u, k, j, rnd, datos); c[p.i] = typeof v === 'string' ? v : aHex(v); });
      cuadros.push({ ms, c });
    }
    return { fundido, cuadros };
  }
  const porTecla = (datos, nombre, j, rnd, crear) => { const m = datos[nombre] || (datos[nombre] = []); if (m[j] == null) m[j] = crear(rnd); return m[j]; };
  const porColumna = (datos, nombre, col, rnd, crear) => porTecla(datos, nombre, 100 + col, rnd, crear);
  const caida = (p, u, datos, rnd, nombre, largo) => {
    const c = porColumna(datos, nombre, p.col, rnd, r => ({ ph: r(), v: 1 + Math.floor(r() * 2) }));
    const cabeza = frac(u * c.v + c.ph) * 1.5 - 0.2, dy = cabeza - p.y;
    return dy >= 0 && dy < largo ? { v: 1 - dy / largo, cabeza: dy < 0.09 } : null;
  };
  const calor = h => h < 0.35 ? [h / 0.35 * 255, 0, 0] : h < 0.7 ? [255, (h - 0.35) / 0.35 * 150, 0] : [255, 150 + (h - 0.7) / 0.3 * 105, (h - 0.7) / 0.3 * 120];

  const RECETAS = [
    ['Ola arcoíris', d => generar(d, 30, 70, true, (p, u) => hsv(p.x - u, 1, 1))],
    ['Remolino', d => generar(d, 30, 70, true, (p, u) => hsv(Math.atan2(p.y - 0.5, (p.x - 0.5) * 2.2) / TAU + u, 1, 1))],
    ['Ondas', d => generar(d, 30, 70, true, (p, u) => { const r = Math.hypot((p.x - 0.5) * 2.4, p.y - 0.5); return por(hsv(0.5 + r * 0.35, 0.9, 1), Math.pow(Math.max(0, Math.cos((r * 3 - u) * TAU)), 3)); })],
    ['Escáner', d => generar(d, 36, 45, false, (p, u) => { const x = u < 0.5 ? u * 2 : 2 - u * 2; return por([255, 10, 30], Math.max(0, 1 - Math.abs(p.x - x) * 7)); })],
    ['Lluvia', d => generar(d, 32, 60, true, (p, u, k, j, r, m) => { const g = caida(p, u, m, r, 'll', 0.35); return g ? (g.cabeza ? [190, 220, 255] : por([30, 110, 255], g.v)) : [0, 4, 18]; }, 11)],
    ['Matrix', d => generar(d, 40, 75, true, (p, u, k, j, r, m) => { const g = caida(p, u, m, r, 'mx', 0.5); return g ? (g.cabeza ? [200, 255, 210] : por([0, 255, 65], g.v * 0.9)) : [0, 0, 0]; }, 23)],
    ['Fuego', d => generar(d, 24, 80, true, (p, u, k, j, r, m) => { const f = porTecla(m, 'fu', j, r, rr => [rr(), rr(), 1 + Math.floor(rr() * 3)]); const ruido = 0.5 + 0.25 * Math.sin(TAU * (u * f[2] + f[0])) + 0.25 * Math.sin(TAU * (u * 2 + f[1])); return calor(sat(Math.pow(p.y, 1.4) * (0.45 + 0.75 * ruido))); }, 5)],
    ['Estrellas', d => generar(d, 40, 80, true, (p, u, k, j, r, m) => { const f = porTecla(m, 'es', j, r, rr => [rr(), 1 + Math.floor(rr() * 2), rr()]); const v = Math.pow(Math.max(0, Math.sin(TAU * (u * f[1] + f[0]))), 10); return mezclar([2, 4, 14], f[2] > 0.7 ? [150, 190, 255] : [255, 255, 255], v); }, 3)],
    ['Confeti', d => generar(d, 16, 140, false, (p, u, k, j, r) => r() < 0.28 ? hsv(r(), 1, 1) : [0, 0, 0], 9)],
    ['Aurora', d => generar(d, 40, 90, true, (p, u) => { const v = 0.5 + 0.5 * Math.sin(TAU * (p.x * 1.4 + u) + Math.sin(TAU * (u + p.x))); return por(mezclar([0, 255, 140], [140, 40, 255], sat(p.y + 0.35 * Math.sin(TAU * (p.x - u)))), 0.25 + 0.75 * v); })],
    ['Latido', d => generar(d, 20, 60, true, (p, u) => { const e = Math.max(Math.exp(-Math.pow((u - 0.1) * 14, 2)), 0.7 * Math.exp(-Math.pow((u - 0.3) * 14, 2))); const r = Math.hypot((p.x - 0.5) * 2, p.y - 0.5); return por([255, 0, 40], sat(e * 1.4 - r * (1.4 - e))); })],
    ['Policía', d => generar(d, 8, 110, false, (p, u, k) => { const izq = p.x < 0.5; return [0, 2].includes(k) && izq ? [255, 0, 0] : [4, 6].includes(k) && !izq ? [0, 60, 255] : [0, 0, 0]; })],
    ['Neón diagonal', d => generar(d, 30, 60, true, (p, u) => frac((p.x + p.y * 0.6) * 2.5 - u) < 0.5 ? [255, 0, 200] : [0, 230, 255])],
    ['Océano', d => generar(d, 36, 80, true, (p, u) => mezclar([0, 30, 110], [0, 224, 192], 0.5 + 0.5 * Math.sin(TAU * (p.x * 2 - u) + p.y * 3)))],
    ['Tormenta', d => generar(d, 40, 70, false, (p, u, k) => (k === 10 || k === 12) && p.x < 0.45 ? [255, 255, 255] : k === 27 ? [200, 216, 255] : (k === 28 && p.x > 0.5) ? [255, 255, 255] : [5, 10, 32])],
    ['Serpiente', d => { const orden = posiciones(d).sort((a, b) => Math.round(a.y * 6) - Math.round(b.y * 6) || (Math.round(a.y * 6) % 2 ? b.x - a.x : a.x - b.x)); const pos = new Map(orden.map((p, n) => [p.i, n])); const K = orden.length; return generar(d, 48, 55, false, (p, u) => { const dd = ((u * K - pos.get(p.i)) % K + K) % K; return dd < 10 ? hsv(0.33 - dd * 0.02, 1, 1 - dd / 10) : [0, 0, 0]; }); }],
    ['Ecualizador', d => generar(d, 24, 80, true, (p, u, k, j, r, m) => { const c = porColumna(m, 'eq', p.col, r, rr => [rr(), 1 + Math.floor(rr() * 3)]); const alto = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(TAU * (u * c[1] + c[0]))); const y = 1 - p.y; return y <= alto ? hsv(0.33 - y * 0.33, 1, 1) : [0, 0, 0]; }, 17)],
    ['Atardecer', d => generar(d, 40, 100, true, (p, u) => hsv(0.98 + 0.1 * Math.sin(TAU * u) - p.y * 0.12 + p.x * 0.05, 0.9, 1))],
    ['Cascada', d => generar(d, 30, 70, true, (p, u) => hsv(p.y * 0.8 - u, 1, 1))],
    ['México', d => generar(d, 30, 80, true, (p, u) => [[0, 168, 79], [255, 255, 255], [224, 0, 26]][Math.floor(frac(p.x - u) * 3)])],
    ['Hielo', d => generar(d, 40, 80, true, (p, u, k, j, r, m) => { const f = porTecla(m, 'hi', j, r, rr => [rr(), 1 + Math.floor(rr() * 2)]); return mezclar([10, 60, 100], [230, 250, 255], Math.pow(Math.max(0, Math.sin(TAU * (u * f[1] + f[0]))), 6)); }, 31)],
    ['Lava', d => generar(d, 40, 90, true, (p, u) => calor(sat(0.45 + 0.3 * Math.sin(p.x * 6 + TAU * u) * Math.sin(p.y * 5 - TAU * u) + 0.2 * Math.sin((p.x + p.y) * 4 + TAU * u))))]
  ];

  const memo = new WeakMap();
  function plantillas(d) {
    if (memo.has(d)) return memo.get(d);
    const r = RECETAS.map(([n, f]) => ({ n, cat: 'Por tecla', porTecla: true, anim: f(d) }));
    memo.set(d, r);
    return r;
  }
  function sorpresa(d) {
    const [n, f] = RECETAS[Math.floor(Math.random() * RECETAS.length)];
    return { n, anim: aEditable(f(d)) };
  }

  function desdeEfecto(modo, l, d, F) {
    F = F || 36;
    const periodo = 5200 - (l.velocidad || 0) * 900;
    const cuadros = [];
    for (let k = 0; k < F; k++) cuadros.push({ ms: Math.round(periodo / F), c: raiz.Firmware.cuadro(modo, l, k / F, d).slice() });
    return { fundido: true, cuadros };
  }
  const desdePintura = colores => ({ fundido: false, cuadros: [{ ms: 1000, c: colores.slice(0, N).concat(new Array(Math.max(0, N - colores.length)).fill(NEGRO)) }] });

  async function comprimir(txt, modo) {
    const s = new Blob([txt]).stream().pipeThrough(modo === 'c' ? new CompressionStream('deflate-raw') : new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  const aB64 = b => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const deB64 = s => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };

  function teclasHid(d) {
    const vistos = new Set(), r = [];
    d.teclas.forEach(t => { const h = t.hid | 0; if (!vistos.has(h)) { vistos.add(h); r.push(t); } });
    return r;
  }
  async function codificar(anim, nombre, d) {
    const n = normalizar(anim), ts = teclasHid(d);
    const obj = { v: 1, n: String(nombre || '').slice(0, 32), tipo: n.cuadros.length === 1 ? 'pintura' : 'animacion', f: n.fundido ? 1 : 0, k: ts.map(t => t.hid | 0), q: n.cuadros.slice(0, 120).map(q => [Math.max(30, Math.min(10000, Math.round(q.ms))), ts.map(t => (q.c[t.i] || NEGRO).slice(1).toLowerCase()).join('')]) };
    return 'YKZ1.' + aB64(await comprimir(JSON.stringify(obj), 'c'));
  }
  async function decodificar(codigo, d) {
    const c = String(codigo || '').replace(/\s+/g, '');
    if (!c.startsWith('YKZ1.')) throw new Error('El código debe empezar con YKZ1.');
    const o = JSON.parse(new TextDecoder().decode(await comprimir(deB64(c.slice(5)), 'd')));
    if (o.v !== 1 || !Array.isArray(o.k) || !Array.isArray(o.q) || !o.q.length) throw new Error('Código no válido');
    const destino = new Map();
    d.teclas.forEach(t => { const h = t.hid | 0; if (!destino.has(h)) destino.set(h, []); destino.get(h).push(t.i); });
    const cuadros = o.q.slice(0, 120).map(([ms, hex]) => {
      const col = new Array(N).fill(NEGRO);
      o.k.forEach((h, j) => { const v = String(hex).slice(j * 6, j * 6 + 6); if (/^[0-9a-f]{6}$/i.test(v)) (destino.get(h) || []).forEach(i => { col[i] = '#' + v.toLowerCase(); }); });
      return { ms: Math.max(30, Math.min(10000, ms | 0)), c: col };
    });
    return { n: String(o.n || 'Sin nombre').slice(0, 32), tipo: o.tipo === 'pintura' ? 'pintura' : 'animacion', anim: { fundido: !!o.f, cuadros } };
  }

  async function comunidad() {
    const r = await fetch(COMUNIDAD + '?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' });
    if (!r.ok) throw new Error('No se pudo cargar la comunidad');
    const j = await r.json();
    return Array.isArray(j.items) ? j.items.slice(0, 300) : [];
  }
  function enlacePublicar(nombre, codigo) {
    const base = REPO + '/issues/new?template=publicar.yml&labels=publicar&title=' + encodeURIComponent('Publicar: ' + nombre) + '&nombre=' + encodeURIComponent(nombre);
    const conCodigo = base + '&codigo=' + encodeURIComponent(codigo);
    return conCodigo.length < 7800 ? { url: conCodigo, pegar: false } : { url: base, pegar: true };
  }

  function secuencia(anim, f) {
    const n = normalizar(anim), tt = total(n) / (f || 1);
    const paso = Math.max(50, Math.ceil(tt / 160));
    const k = Math.max(1, Math.round(tt / paso));
    return { retrasoMs: paso, cuadros: Array.from({ length: k }, (_, i) => cuadroEn(n, i * paso * (f || 1)).slice()) };
  }
  const porTeclaReal = m => !!m && !!m.familia && m.familia !== 'rongyuan';
  async function subir(anim, nombre, f) {
    const App = raiz.App, m = App.modelo(), n = normalizar(anim);
    f = f || 1;
    if (uniforme(n, m)) {
      const i0 = m.teclas[0].i;
      return App.llamar('vivo.colores', { nombre, fundido: n.fundido, pasos: n.cuadros.map(q => ({ c: q.c[i0], ms: Math.max(30, Math.round(q.ms / f)) })) }, { guardar: true });
    }
    if (n.cuadros.length === 1) {
      const capa = App.caps().lucesFirmware !== false ? Math.max(0, ((await App.llamar('luces.leer').catch(() => ({}))).capa) || 0) : 0;
      await App.llamar('vivo.parar', { restaurar: false }).catch(() => { });
      return App.llamar('pintar.poner', { colores: n.cuadros[0].c, capa }, { guardar: true }).then(() => ({ canal: 'pintura' }));
    }
    const s = secuencia(n, f);
    return App.llamar('vivo.animacion', { activo: true, cuadros: s.cuadros, retrasoMs: s.retrasoMs, nombre, canal: porTeclaReal(m) ? 'auto' : 'color', fundido: n.fundido }, { guardar: true });
  }

  function miniatura(canvas, d) {
    const g = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, m = Math.max(4, Math.round(W / 28));
    const s = Math.min((W - m * 2) / d.ancho, (H - m * 2) / d.alto);
    const ox = (W - d.ancho * s) / 2, oy = (H - d.alto * s) / 2, radio = Math.max(1.4, s * 0.3);
    return colores => {
      g.clearRect(0, 0, W, H);
      for (const t of d.teclas) {
        const c = colores[t.i] || NEGRO;
        g.fillStyle = Math.max(...aRgb(c)) > 18 ? c : 'rgba(128,128,128,.2)';
        g.beginPath(); g.arc(ox + (t.x + t.w / 2) * s, oy + (t.y + t.h / 2) * s, radio, 0, Math.PI * 2); g.fill();
      }
    };
  }

  const Biblioteca = { N, normalizar, aEditable, total, indiceEn, cuadroEn, uniforme, plantillas, sorpresa, desdeEfecto, desdePintura, codificar, decodificar, comunidad, enlacePublicar, secuencia, subir, porTeclaReal, miniatura, aHex, aRgb, REPO };
  if (typeof module !== 'undefined' && module.exports) module.exports = Biblioteca;
  else raiz.Biblioteca = Biblioteca;
})(typeof window !== 'undefined' ? window : globalThis);
