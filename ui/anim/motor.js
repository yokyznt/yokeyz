(function (raiz) {
  'use strict';

  const N = 126;
  const NEGRO = '#000000';
  const DOS_PI = Math.PI * 2;
  const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
  const fr = v => v - Math.floor(v);
  const suave = v => (1 - Math.cos(DOS_PI * v)) / 2;
  const HEX = /^#[0-9a-f]{6}$/;

  function deHex(h) {
    if (Array.isArray(h)) return [h[0] | 0, h[1] | 0, h[2] | 0];
    if (typeof h !== 'string') return [0, 0, 0];
    let s = h.trim().replace(/^#/, '');
    if (s.length === 3) s = s.split('').map(c => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return [0, 0, 0];
    const n = parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function aHex(r, g, b) {
    if (Array.isArray(r)) { b = r[2]; g = r[1]; r = r[0]; }
    const c = v => limitar(Math.round(v) || 0, 0, 255).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }

  function hsv(h, s, v) {
    h = fr(h) * 6;
    const i = Math.floor(h), f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    const m = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
    return [m[0] * 255, m[1] * 255, m[2] * 255];
  }

  const mezclarRgb = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const escalarRgb = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

  function paleta(colores, u, ciclica) {
    const lista = (Array.isArray(colores) && colores.length ? colores : ['#ffffff']).map(deHex);
    if (lista.length === 1) return lista[0];
    if (ciclica === false) {
      const p = limitar(u, 0, 1) * (lista.length - 1);
      const i = Math.min(Math.floor(p), lista.length - 2);
      return mezclarRgb(lista[i], lista[i + 1], p - i);
    }
    const p = fr(u) * lista.length;
    const i = Math.floor(p) % lista.length;
    return mezclarRgb(lista[i], lista[(i + 1) % lista.length], p - Math.floor(p));
  }

  function azar(a, b) {
    let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(((b | 0) + 0x632be5ab) | 0, 0xc2b2ae35);
    h ^= h >>> 16; h = Math.imul(h, 0x7feb352d);
    h ^= h >>> 15; h = Math.imul(h, 0x846ca68b);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  const cacheCtx = new WeakMap();
  let ctxPredeterminado = null;

  function contexto(datos) {
    if (!datos) {
      if (!ctxPredeterminado) throw new Error('Sin datos del teclado');
      return ctxPredeterminado;
    }
    if (datos._ctxAnim) return datos;
    if (typeof datos === 'object' && cacheCtx.has(datos)) return cacheCtx.get(datos);
    const fuente = Array.isArray(datos) ? datos : datos.teclas || [];
    const teclas = fuente.filter(t => t && t.i >= 0 && t.i < N).map(t => {
      const w = t.w || 1, h = t.h || 1;
      return { i: t.i, n: t.n || '', x: t.x, y: t.y, w, h, cx: t.x + w / 2, cy: t.y + h / 2 };
    });
    const ancho = (!Array.isArray(datos) && datos.ancho) || Math.max(1, ...teclas.map(t => t.x + t.w));
    const alto = (!Array.isArray(datos) && datos.alto) || Math.max(1, ...teclas.map(t => t.y + t.h));
    const ys = [...new Set(teclas.map(t => t.y))].sort((a, b) => a - b);
    teclas.forEach(t => { t.fila = ys.indexOf(t.y); t.col = Math.floor(t.cx); });
    const porIndice = new Array(N).fill(null);
    teclas.forEach(t => { porIndice[t.i] = t; });
    const vecinos = new Array(N).fill(null).map(() => []);
    const holgura = 0.3;
    for (const a of teclas) for (const b of teclas) {
      if (a === b) continue;
      const sx = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w);
      const sy = Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h);
      if (sx <= holgura && sy <= holgura && !(sx > 0 && sy > 0)) vecinos[a.i].push(b.i);
    }
    const ctx = { _ctxAnim: true, teclas, ancho, alto, filas: ys.length, porIndice, vecinos };
    if (typeof datos === 'object' && !Array.isArray(datos)) cacheCtx.set(datos, ctx);
    return ctx;
  }

  function configurar(datos) { ctxPredeterminado = datos ? contexto(datos) : null; return ctxPredeterminado; }

  const vacio = () => new Array(N).fill(NEGRO);

  function proyeccion(t, dir, ctx) {
    if (dir === 'vertical') return t.cy / ctx.alto;
    if (dir === 'diagonal') return (t.cx + t.cy) / (ctx.ancho + ctx.alto);
    if (dir === 'radial') {
      return Math.hypot(t.cx - ctx.ancho / 2, t.cy - ctx.alto / 2) / Math.hypot(ctx.ancho / 2, ctx.alto / 2);
    }
    return t.cx / ctx.ancho;
  }

  const FUENTE = {};
  (function () {
    const tabla = [
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x5F, 0x00, 0x00, 0x00, 0x07, 0x00, 0x07, 0x00, 0x14, 0x7F, 0x14, 0x7F, 0x14,
      0x24, 0x2A, 0x7F, 0x2A, 0x12, 0x23, 0x13, 0x08, 0x64, 0x62, 0x36, 0x49, 0x55, 0x22, 0x50, 0x00, 0x05, 0x03, 0x00, 0x00,
      0x00, 0x1C, 0x22, 0x41, 0x00, 0x00, 0x41, 0x22, 0x1C, 0x00, 0x08, 0x2A, 0x1C, 0x2A, 0x08, 0x08, 0x08, 0x3E, 0x08, 0x08,
      0x00, 0x50, 0x30, 0x00, 0x00, 0x08, 0x08, 0x08, 0x08, 0x08, 0x00, 0x60, 0x60, 0x00, 0x00, 0x20, 0x10, 0x08, 0x04, 0x02,
      0x3E, 0x51, 0x49, 0x45, 0x3E, 0x00, 0x42, 0x7F, 0x40, 0x00, 0x42, 0x61, 0x51, 0x49, 0x46, 0x21, 0x41, 0x45, 0x4B, 0x31,
      0x18, 0x14, 0x12, 0x7F, 0x10, 0x27, 0x45, 0x45, 0x45, 0x39, 0x3C, 0x4A, 0x49, 0x49, 0x30, 0x01, 0x71, 0x09, 0x05, 0x03,
      0x36, 0x49, 0x49, 0x49, 0x36, 0x06, 0x49, 0x49, 0x29, 0x1E, 0x00, 0x36, 0x36, 0x00, 0x00, 0x00, 0x56, 0x36, 0x00, 0x00,
      0x08, 0x14, 0x22, 0x41, 0x00, 0x14, 0x14, 0x14, 0x14, 0x14, 0x00, 0x41, 0x22, 0x14, 0x08, 0x02, 0x01, 0x51, 0x09, 0x06,
      0x32, 0x49, 0x79, 0x41, 0x3E, 0x7E, 0x11, 0x11, 0x11, 0x7E, 0x7F, 0x49, 0x49, 0x49, 0x36, 0x3E, 0x41, 0x41, 0x41, 0x22,
      0x7F, 0x41, 0x41, 0x22, 0x1C, 0x7F, 0x49, 0x49, 0x49, 0x41, 0x7F, 0x09, 0x09, 0x01, 0x01, 0x3E, 0x41, 0x41, 0x51, 0x32,
      0x7F, 0x08, 0x08, 0x08, 0x7F, 0x00, 0x41, 0x7F, 0x41, 0x00, 0x20, 0x40, 0x41, 0x3F, 0x01, 0x7F, 0x08, 0x14, 0x22, 0x41,
      0x7F, 0x40, 0x40, 0x40, 0x40, 0x7F, 0x02, 0x04, 0x02, 0x7F, 0x7F, 0x04, 0x08, 0x10, 0x7F, 0x3E, 0x41, 0x41, 0x41, 0x3E,
      0x7F, 0x09, 0x09, 0x09, 0x06, 0x3E, 0x41, 0x51, 0x21, 0x5E, 0x7F, 0x09, 0x19, 0x29, 0x46, 0x46, 0x49, 0x49, 0x49, 0x31,
      0x01, 0x01, 0x7F, 0x01, 0x01, 0x3F, 0x40, 0x40, 0x40, 0x3F, 0x1F, 0x20, 0x40, 0x20, 0x1F, 0x7F, 0x20, 0x18, 0x20, 0x7F,
      0x63, 0x14, 0x08, 0x14, 0x63, 0x03, 0x04, 0x78, 0x04, 0x03, 0x61, 0x51, 0x49, 0x45, 0x43, 0x00, 0x7F, 0x41, 0x41, 0x00,
      0x02, 0x04, 0x08, 0x10, 0x20, 0x00, 0x41, 0x41, 0x7F, 0x00, 0x04, 0x02, 0x01, 0x02, 0x04, 0x40, 0x40, 0x40, 0x40, 0x40
    ];
    for (let c = 0; c < tabla.length / 5; c++) FUENTE[String.fromCharCode(32 + c)] = tabla.slice(c * 5, c * 5 + 5);
    FUENTE['Ñ'] = [0x7E, 0x09, 0x11, 0x21, 0x7F];
    FUENTE['♥'] = [0x0C, 0x1E, 0x3C, 0x1E, 0x0C];
  })();

  function textoAColumnas(texto) {
    const limpio = String(texto == null ? '' : texto).replace(/[ñÑ]/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\u0001/g, 'Ñ');
    const columnas = [];
    for (const ch of limpio) {
      const g = FUENTE[ch] || FUENTE[' '];
      for (const c of g) columnas.push(c);
      columnas.push(0);
    }
    return columnas;
  }

  const cacheTexto = new Map();
  function columnasCacheadas(texto) {
    if (!cacheTexto.has(texto)) {
      if (cacheTexto.size > 32) cacheTexto.clear();
      cacheTexto.set(texto, textoAColumnas(texto));
    }
    return cacheTexto.get(texto);
  }

  const FILAS_FUENTE = [0, 1, 2, 3, 4, 6];

  function cobertura(columnas, x0, x1, filaFuente) {
    const pasos = Math.max(2, Math.ceil((x1 - x0) * 3));
    let s = 0;
    for (let k = 0; k < pasos; k++) {
      const c = Math.floor(x0 + (x1 - x0) * (k + 0.5) / pasos);
      if (c >= 0 && c < columnas.length && (columnas[c] >> filaFuente) & 1) s++;
    }
    return s / pasos;
  }

  const P = {
    velocidad: { id: 'velocidad', nombre: 'Velocidad', tipo: 'numero', min: 1, max: 8, paso: 1, def: 1 },
    invertir: { id: 'invertir', nombre: 'Invertir', tipo: 'bool', def: false },
    direccion: { id: 'direccion', nombre: 'Dirección', tipo: 'opcion', def: 'horizontal', opciones: [['horizontal', 'Horizontal'], ['vertical', 'Vertical'], ['diagonal', 'Diagonal'], ['radial', 'Radial']] },
    ancho: (def, min, max) => ({ id: 'ancho', nombre: 'Ancho', tipo: 'numero', min: min || 0.25, max: max || 4, paso: 0.25, def }),
    color: (def, id, nombre) => ({ id: id || 'color', nombre: nombre || 'Color', tipo: 'color', def }),
    colores: def => ({ id: 'colores', nombre: 'Colores', tipo: 'colores', def })
  };

  const vueltas = p => Math.max(1, Math.round(Number(p.velocidad) || 1)) * (p.invertir ? -1 : 1);

  const EFECTOS = {
    solido: {
      nombre: 'Color sólido',
      params: [P.color('#ffffff')],
      color: (t, u, p) => deHex(p.color)
    },
    arcoiris: {
      nombre: 'Arcoíris',
      params: [P.direccion, P.ancho(1), { id: 'saturacion', nombre: 'Saturación', tipo: 'numero', min: 0, max: 1, paso: 0.05, def: 1 }, P.velocidad, P.invertir],
      color: (t, u, p, ctx) => hsv(proyeccion(t, p.direccion, ctx) / Math.max(0.05, p.ancho) - u, limitar(p.saturacion, 0, 1), 1)
    },
    respiracion: {
      nombre: 'Respiración',
      params: [P.colores(['#ffffff', '#ff2d55', '#2d7dff']), P.velocidad],
      color: (t, u, p) => {
        const lista = p.colores && p.colores.length ? p.colores : ['#ffffff'];
        const k = Math.floor(Math.abs(u) + 1e-9);
        const base = deHex(lista[((k % lista.length) + lista.length) % lista.length]);
        return escalarRgb(base, Math.pow(suave(fr(u + 1e-9)), 1.4));
      },
      fase: (u) => u
    },
    ola: {
      nombre: 'Ola de color',
      params: [P.colores(['#ff0055', '#ffaa00', '#00e5ff']), P.direccion, P.ancho(1), P.velocidad, P.invertir],
      color: (t, u, p, ctx) => paleta(p.colores, proyeccion(t, p.direccion, ctx) / Math.max(0.05, p.ancho) - u)
    },
    onda: {
      nombre: 'Onda expansiva',
      params: [{ id: 'origen', nombre: 'Tecla de origen', tipo: 'tecla', def: -1 }, P.color('#ffffff'), P.color('#000000', 'fondo', 'Fondo'), P.ancho(1.5, 0.5, 5), P.velocidad],
      color: (t, u, p, ctx) => {
        const o = ctx.porIndice[p.origen] || { cx: ctx.ancho / 2, cy: ctx.alto / 2 };
        const maxD = Math.max(...ctx.teclas.map(k => Math.hypot(k.cx - o.cx, k.cy - o.cy)));
        const a = Math.max(0.2, p.ancho);
        const r = fr(u) * (maxD + a * 2) - a;
        const v = Math.max(0, 1 - Math.abs(Math.hypot(t.cx - o.cx, t.cy - o.cy) - r) / a);
        return mezclarRgb(deHex(p.fondo), deHex(p.color), v * v * (3 - 2 * v));
      }
    },
    lluvia: {
      nombre: 'Lluvia',
      params: [P.color('#3d9bff'), P.color('#000000', 'fondo', 'Fondo'), { id: 'densidad', nombre: 'Densidad', tipo: 'numero', min: 1, max: 4, paso: 1, def: 1 }, { id: 'estela', nombre: 'Estela', tipo: 'numero', min: 1, max: 6, paso: 0.5, def: 2.5 }, P.velocidad],
      color: (t, u, p, ctx) => caida(t, u, p, ctx, false)
    },
    matrix: {
      nombre: 'Matrix',
      params: [P.color('#00ff41'), P.color('#000000', 'fondo', 'Fondo'), { id: 'densidad', nombre: 'Densidad', tipo: 'numero', min: 1, max: 4, paso: 1, def: 2 }, { id: 'estela', nombre: 'Estela', tipo: 'numero', min: 1, max: 6, paso: 0.5, def: 4 }, P.velocidad],
      color: (t, u, p, ctx) => caida(t, u, p, ctx, true)
    },
    fuego: {
      nombre: 'Fuego',
      params: [P.colores(['#000000', '#6b0000', '#ff2a00', '#ff9a00', '#fff1b0']), { id: 'intensidad', nombre: 'Intensidad', tipo: 'numero', min: 0.4, max: 2, paso: 0.1, def: 1 }, P.velocidad],
      color: (t, u, p, ctx) => {
        const base = t.cy / ctx.alto;
        const a1 = azar(t.col, 11), a2 = azar(t.col, 23);
        const n = 0.5 * Math.sin(DOS_PI * (u * 2 + a1) + t.cy * 1.3) + 0.5 * Math.sin(DOS_PI * (u * 3 + a2) - t.cx * 0.7);
        const chispa = 0.12 * Math.sin(DOS_PI * (u * 5 + azar(t.i, 5)));
        const calor = limitar(base * 1.3 * p.intensidad - 0.3 + n * 0.32 + chispa, 0, 1);
        return paleta(p.colores, calor, false);
      }
    },
    estrellas: {
      nombre: 'Estrellas',
      params: [P.color('#ffffff'), P.color('#050510', 'fondo', 'Fondo'), { id: 'densidad', nombre: 'Densidad', tipo: 'numero', min: 0.05, max: 1, paso: 0.05, def: 0.45 }, { id: 'aleatorio', nombre: 'Colores al azar', tipo: 'bool', def: false }, P.velocidad],
      color: (t, u, p) => {
        const fondo = deHex(p.fondo);
        if (azar(t.i, 1) > p.densidad) return fondo;
        const periodo = 1 + Math.floor(azar(t.i, 2) * 3);
        const v = Math.pow(Math.max(0, Math.sin(DOS_PI * (u * periodo + azar(t.i, 3)))), 6);
        const c = p.aleatorio ? hsv(azar(t.i, 4), 0.7, 1) : deHex(p.color);
        return mezclarRgb(fondo, c, v);
      }
    },
    escaner: {
      nombre: 'Escáner',
      params: [P.color('#ff0000'), P.color('#100000', 'fondo', 'Fondo'), P.ancho(2, 0.5, 6), { id: 'direccion', nombre: 'Dirección', tipo: 'opcion', def: 'horizontal', opciones: [['horizontal', 'Horizontal'], ['vertical', 'Vertical']] }, P.velocidad],
      color: (t, u, p, ctx) => {
        const vertical = p.direccion === 'vertical';
        const largo = vertical ? ctx.alto : ctx.ancho;
        const f = fr(u);
        const pos = (f < 0.5 ? f * 2 : 2 - f * 2) * largo;
        const d = Math.abs((vertical ? t.cy : t.cx) - pos);
        const v = Math.pow(Math.max(0, 1 - d / Math.max(0.2, p.ancho)), 2);
        return mezclarRgb(deHex(p.fondo), deHex(p.color), v);
      }
    },
    giro: {
      nombre: 'Degradado que gira',
      params: [P.colores(['#ff0080', '#7928ca', '#00d4ff']), { id: 'repeticiones', nombre: 'Repeticiones', tipo: 'numero', min: 1, max: 4, paso: 1, def: 1 }, P.velocidad, P.invertir],
      color: (t, u, p, ctx) => {
        const a = Math.atan2(t.cy - ctx.alto / 2, (t.cx - ctx.ancho / 2) * 0.5) / DOS_PI;
        return paleta(p.colores, a * Math.round(p.repeticiones || 1) - u);
      }
    },
    ajedrez: {
      nombre: 'Ajedrez',
      params: [P.color('#ffffff', 'colorA', 'Color A'), P.color('#000000', 'colorB', 'Color B'), { id: 'tamano', nombre: 'Tamaño', tipo: 'numero', min: 1, max: 4, paso: 1, def: 1 }, { id: 'suave', nombre: 'Transición suave', tipo: 'bool', def: true }, P.velocidad],
      color: (t, u, p) => {
        const tam = Math.max(1, Math.round(p.tamano || 1));
        const par = (Math.floor(t.cx / tam) + Math.floor(t.fila / tam)) % 2 === 0;
        const w = p.suave ? suave(fr(u) / 2) : (fr(u) < 0.5 ? 0 : 1);
        const a = deHex(p.colorA), b = deHex(p.colorB);
        return par ? mezclarRgb(a, b, w) : mezclarRgb(b, a, w);
      }
    },
    latido: {
      nombre: 'Latido',
      params: [P.color('#ff0030'), P.color('#000000', 'fondo', 'Fondo'), { id: 'radial', nombre: 'Desde el centro', tipo: 'bool', def: true }, P.velocidad],
      color: (t, u, p, ctx) => {
        const d = p.radial ? Math.hypot(t.cx - ctx.ancho / 2, t.cy - ctx.alto / 2) / Math.hypot(ctx.ancho / 2, ctx.alto / 2) : 0;
        const x = fr(u - d * 0.18);
        const v = Math.exp(-Math.pow((x - 0.1) / 0.05, 2)) + 0.65 * Math.exp(-Math.pow((x - 0.3) / 0.065, 2));
        return mezclarRgb(deHex(p.fondo), deHex(p.color), limitar(v, 0, 1));
      }
    },
    aurora: {
      nombre: 'Aurora',
      params: [P.colores(['#00ff9c', '#00b3ff', '#8a2bff']), { id: 'intensidad', nombre: 'Intensidad', tipo: 'numero', min: 0.3, max: 1.5, paso: 0.05, def: 1 }, P.velocidad],
      color: (t, u, p, ctx) => {
        const nx = t.cx / ctx.ancho;
        const centro = ctx.alto * (0.45 + 0.25 * Math.sin(DOS_PI * (nx * 1.3 + u)) + 0.1 * Math.sin(DOS_PI * (nx * 2.7 - 2 * u)));
        const v = Math.exp(-Math.pow((t.cy - centro) / 1.7, 2));
        const brillo = 0.75 + 0.25 * Math.sin(DOS_PI * (3 * u + t.cx * 0.15));
        const c = paleta(p.colores, nx * 0.8 + 0.25 * Math.sin(DOS_PI * (u + t.cy / ctx.alto)));
        return escalarRgb(c, limitar(v * brillo * p.intensidad, 0, 1));
      }
    },
    plasma: {
      nombre: 'Plasma',
      params: [{ id: 'escala', nombre: 'Escala', tipo: 'numero', min: 0.2, max: 2, paso: 0.05, def: 0.6 }, { id: 'saturacion', nombre: 'Saturación', tipo: 'numero', min: 0, max: 1, paso: 0.05, def: 1 }, P.velocidad],
      color: (t, u, p, ctx) => {
        const e = p.escala, x = t.cx * e, y = t.cy * e, a = DOS_PI * u;
        const v = Math.sin(x + a) + Math.sin(y * 1.3 - a) + Math.sin((x + y) * 0.7 + a) +
          Math.sin(Math.hypot(t.cx - ctx.ancho / 2, t.cy - ctx.alto / 2) * e * 1.5 - a);
        return hsv(v / 8 + u, limitar(p.saturacion, 0, 1), 1);
      }
    },
    texto: {
      nombre: 'Texto',
      params: [{ id: 'texto', nombre: 'Texto', tipo: 'texto', def: 'YOKIS' }, P.color('#ffffff'), P.color('#000000', 'fondo', 'Fondo'), { id: 'escala', nombre: 'Ancho de letra', tipo: 'numero', min: 0.5, max: 2, paso: 0.25, def: 1 }, { id: 'direccion', nombre: 'Dirección', tipo: 'opcion', def: 'izquierda', opciones: [['izquierda', 'Hacia la izquierda'], ['derecha', 'Hacia la derecha']] }, P.velocidad],
      color: (t, u, p, ctx) => {
        const columnas = columnasCacheadas(String(p.texto || ''));
        const esc = Math.max(0.25, p.escala || 1);
        const visibles = ctx.ancho / esc;
        const total = columnas.length + visibles;
        let avance = fr(u) * total;
        if (p.direccion === 'derecha') avance = total - avance;
        const desplazamiento = avance - visibles;
        const fila = FILAS_FUENTE[limitar(t.fila, 0, FILAS_FUENTE.length - 1)];
        const v = cobertura(columnas, t.x / esc + desplazamiento, (t.x + t.w) / esc + desplazamiento, fila);
        return mezclarRgb(deHex(p.fondo), deHex(p.color), v);
      }
    },
    wasd: {
      nombre: 'Pulso desde WASD',
      params: [P.color('#00e5ff', 'color', 'Ondas'), P.color('#ffffff', 'resaltar', 'Teclas WASD'), P.color('#000000', 'fondo', 'Fondo'), P.ancho(1, 0.5, 3), P.velocidad],
      color: (t, u, p, ctx) => {
        const fuentes = teclasWasd(ctx);
        const a = Math.max(0.3, p.ancho);
        const alcance = ctx.ancho * 0.75;
        let v = 0;
        fuentes.forEach((o, k) => {
          const f = fr(u + k / fuentes.length);
          const r = f * alcance;
          const d = Math.hypot(t.cx - o.cx, t.cy - o.cy);
          const w = Math.max(0, 1 - Math.abs(d - r) / a) * Math.pow(1 - f, 1.3);
          if (w > v) v = w;
        });
        let c = mezclarRgb(deHex(p.fondo), deHex(p.color), v * v * (3 - 2 * v));
        const propia = fuentes.indexOf(ctx.porIndice[t.i]);
        if (propia >= 0) c = mezclarRgb(c, deHex(p.resaltar), 0.55 + 0.45 * Math.pow(1 - fr(u + propia / fuentes.length), 3));
        return c;
      }
    },
    vida: {
      nombre: 'Barra de vida',
      params: [P.color('#2fe06a', 'lleno', 'Vida llena'), P.color('#ff2020', 'bajo', 'Vida baja'), P.color('#000000', 'fondo', 'Fondo'), { id: 'modo', nombre: 'Modo', tipo: 'opcion', def: 'llenar', opciones: [['llenar', 'Se llena'], ['vaciar', 'Se vacía']] }, P.velocidad],
      color: (t, u, p, ctx) => {
        const f = fr(u);
        const a = deHex(p.lleno), b = deHex(p.bajo);
        const pico = c => Math.max(1, c[0], c[1], c[2]);
        const tono = k => { const m = mezclarRgb(a, b, k); return escalarRgb(m, (pico(a) + (pico(b) - pico(a)) * k) / pico(m)); };
        let nivel, c, encendido = true;
        if (p.modo === 'vaciar') {
          nivel = 1 - f;
          c = tono(1 - nivel);
          if (nivel < 0.25) encendido = Math.floor(f * 32) % 2 === 0;
        } else {
          nivel = f < 0.72 ? suave(f / 0.72 / 2) : 1;
          c = tono(limitar(t.cx / ctx.ancho, 0, 1));
          if (f >= 0.72) encendido = Math.floor((f - 0.72) / 0.056) % 2 === 0;
        }
        const borde = nivel * ctx.ancho;
        const v = limitar((borde - t.x) / t.w, 0, 1);
        return mezclarRgb(deHex(p.fondo), c, encendido ? v : v * 0.12);
      }
    },
    reloj: {
      nombre: 'Reloj de arena',
      params: [P.color('#ffb020', 'color', 'Arena'), P.color('#1c2a3a', 'cristal', 'Cristal'), P.color('#ff2020', 'alerta', 'Alerta final'), P.color('#000000', 'fondo', 'Fondo')],
      color: (t, u, p, ctx) => {
        const f = fr(u);
        const fila = limitar(Math.floor(t.cy / ctx.alto * 6), 0, 5);
        const dx = Math.abs(t.cx - ctx.ancho / 2);
        const fondo = deHex(p.fondo);
        let arena = deHex(p.color);
        if (f > 0.88 && Math.floor((f - 0.88) / 0.03) % 2 === 0) arena = deHex(p.alerta);
        if (fila === 0) {
          const v = limitar((ctx.ancho / 2 * (1 - f) - dx) / t.w + 0.5, 0, 1);
          return mezclarRgb(fondo, arena, v);
        }
        const mitad = [0, 7.2, 4.4, 0.9, 4.4, 7.2][fila];
        if (dx > mitad + 0.5) return dx < mitad + 1.6 ? mezclarRgb(fondo, deHex(p.cristal), 1) : fondo;
        let nivel;
        if (fila === 1) nivel = limitar((1 - f) * 2 - 1, 0, 1);
        else if (fila === 2) nivel = limitar((1 - f) * 2, 0, 1);
        else if (fila === 5) nivel = limitar(f * 2, 0, 1);
        else if (fila === 4) nivel = limitar(f * 2 - 1, 0, 1);
        else return f < 0.985 ? mezclarRgb(fondo, arena, 0.55 + 0.45 * azar(Math.floor(u * 24), t.i)) : fondo;
        const v = limitar((mitad * nivel - dx) / t.w + 0.5, 0, 1);
        return mezclarRgb(fondo, arena, v);
      }
    }
  };

  const cacheWasd = new WeakMap();
  function teclasWasd(ctx) {
    if (cacheWasd.has(ctx)) return cacheWasd.get(ctx);
    const lista = ['W', 'A', 'S', 'D'].map((n, k) => ctx.teclas.find(t => t.n.toUpperCase() === n) || ctx.porIndice[[14, 9, 15, 21][k]]).filter(Boolean);
    const salida = lista.length ? lista : [{ cx: ctx.ancho * 0.18, cy: ctx.alto * 0.6 }];
    cacheWasd.set(ctx, salida);
    return salida;
  }

  function caida(t, u, p, ctx, cabezaClara) {
    const estela = Math.max(0.5, p.estela);
    const recorrido = ctx.alto + estela;
    let v = 0, cabeza = 0;
    const n = Math.max(1, Math.round(p.densidad || 1));
    for (let k = 0; k < n; k++) {
      const mult = 1 + Math.floor(azar(t.col, 40 + k) * 2);
      const pos = fr(u * mult + azar(t.col, k) + k / n) * recorrido;
      const d = pos - t.cy;
      if (d >= -0.5 && d < estela) {
        const w = d < 0 ? 1 + d * 2 : 1 - d / estela;
        if (w > v) { v = w; cabeza = d < 0.6 ? 1 : 0; }
      }
    }
    let c = mezclarRgb(deHex(p.fondo), deHex(p.color), Math.pow(v, 1.5));
    if (cabezaClara && cabeza) c = mezclarRgb(c, [255, 255, 255], 0.6 * v);
    return c;
  }

  function efectoDe(efecto) {
    if (efecto && typeof efecto === 'object') return efecto;
    const e = EFECTOS[efecto];
    if (!e) throw new Error('Efecto desconocido: ' + efecto);
    return e;
  }

  function parametros(efecto, params) {
    const e = efectoDe(efecto);
    const salida = {};
    for (const d of e.params) {
      let v = params && params[d.id] !== undefined ? params[d.id] : d.def;
      if (d.tipo === 'numero') { v = Number(v); if (!isFinite(v)) v = d.def; v = limitar(v, d.min, d.max); }
      if (d.tipo === 'bool') v = !!v;
      if (d.tipo === 'colores' && (!Array.isArray(v) || !v.length)) v = d.def.slice();
      if (d.tipo === 'tecla') v = Number.isInteger(Number(v)) ? Number(v) : -1;
      salida[d.id] = v;
    }
    return salida;
  }

  function cuadro(efecto, params, fase, datos, opciones) {
    const e = efectoDe(efecto);
    const ctx = contexto(datos);
    const p = parametros(e, params);
    const u = fr(Number(fase) || 0) * vueltas(p);
    const brilloGlobal = opciones && opciones.brillo !== undefined ? limitar(opciones.brillo, 0, 1) : 1;
    const salida = vacio();
    for (const t of ctx.teclas) salida[t.i] = aHex(escalarRgb(e.color(t, u, p, ctx), brilloGlobal));
    return salida;
  }

  function generar(efecto, params, nCuadros, datos, opciones) {
    const n = Math.max(1, Math.round(nCuadros) || 1);
    const cuadros = [];
    for (let k = 0; k < n; k++) cuadros.push(cuadro(efecto, params, k / n, datos, opciones));
    return cuadros;
  }

  const MODOS = ['sobre', 'suma', 'multiplicar'];

  function mezclarCuadro(base, capa, modo, opacidad) {
    const op = opacidad === undefined ? 1 : limitar(opacidad, 0, 1);
    const salida = vacio();
    for (let i = 0; i < N; i++) {
      const a = deHex(base[i] || NEGRO), b = deHex(capa[i] || NEGRO);
      let r;
      if (modo === 'suma') r = [a[0] + b[0], a[1] + b[1], a[2] + b[2]].map(v => Math.min(255, v));
      else if (modo === 'multiplicar') r = [a[0] * b[0] / 255, a[1] * b[1] / 255, a[2] * b[2] / 255];
      else r = (b[0] | b[1] | b[2]) ? b : a;
      salida[i] = aHex(mezclarRgb(a, r, op));
    }
    return salida;
  }

  function mezclarCapas(capas) {
    const lista = (capas || []).filter(c => c && c.cuadros && c.cuadros.length);
    if (!lista.length) return [];
    const n = Math.max(...lista.map(c => c.cuadros.length));
    const salida = [];
    for (let k = 0; k < n; k++) {
      let actual = lista[0].cuadros[k % lista[0].cuadros.length].slice();
      for (let j = 1; j < lista.length; j++) {
        const c = lista[j];
        actual = mezclarCuadro(actual, c.cuadros[k % c.cuadros.length], c.modo || 'sobre', c.opacidad);
      }
      salida.push(actual);
    }
    return salida;
  }

  function brillo(cuadros, factor) {
    const f = Math.max(0, Number(factor));
    const uno = c => c.map(h => aHex(escalarRgb(deHex(h), f)));
    if (cuadros.length && Array.isArray(cuadros[0])) return cuadros.map(uno);
    return uno(cuadros);
  }

  function normalizarCuadro(c) {
    const salida = vacio();
    if (!Array.isArray(c)) return salida;
    for (let i = 0; i < N; i++) {
      const h = typeof c[i] === 'string' ? c[i].toLowerCase() : '';
      salida[i] = HEX.test(h) ? h : (c[i] ? aHex(deHex(c[i])) : NEGRO);
    }
    return salida;
  }

  function normalizar(anim) {
    const a = anim || {};
    const cuadros = Array.isArray(a.cuadros) && a.cuadros.length ? a.cuadros.map(normalizarCuadro) : [vacio()];
    return { nombre: String(a.nombre || 'Sin nombre'), retrasoMs: Math.max(1, Math.round(Number(a.retrasoMs) || 100)), cuadros };
  }

  function validar(anim, limites) {
    const errores = [];
    if (!anim || typeof anim !== 'object') return { ok: false, errores: ['No es un objeto'] };
    if (typeof anim.nombre !== 'string' || !anim.nombre.trim()) errores.push('Falta el nombre');
    if (!Number.isFinite(anim.retrasoMs) || anim.retrasoMs <= 0) errores.push('Retraso inválido');
    if (!Array.isArray(anim.cuadros) || !anim.cuadros.length) errores.push('Sin cuadros');
    else anim.cuadros.forEach((c, k) => {
      if (!Array.isArray(c) || c.length !== N) errores.push('Cuadro ' + (k + 1) + ': se esperaban ' + N + ' colores');
      else if (c.some(h => typeof h !== 'string' || !HEX.test(h))) errores.push('Cuadro ' + (k + 1) + ': color inválido');
    });
    if (limites && Array.isArray(anim.cuadros)) {
      if (limites.cuadrosMax && anim.cuadros.length > limites.cuadrosMax) errores.push('Más de ' + limites.cuadrosMax + ' cuadros');
      if (limites.retrasoMinMs && anim.retrasoMs < limites.retrasoMinMs) errores.push('Retraso menor a ' + limites.retrasoMinMs + ' ms');
      if (limites.retrasoMaxMs && anim.retrasoMs > limites.retrasoMaxMs) errores.push('Retraso mayor a ' + limites.retrasoMaxMs + ' ms');
    }
    return { ok: errores.length === 0, errores };
  }

  function remuestrear(anim, cuadrosMax) {
    const a = normalizar(anim);
    const max = Math.max(1, Math.floor(cuadrosMax) || 1);
    const n = a.cuadros.length;
    if (n <= max) return a;
    const cuadros = [];
    for (let k = 0; k < max; k++) cuadros.push(a.cuadros[Math.floor(k * n / max)].slice());
    return { nombre: a.nombre, retrasoMs: Math.round(a.retrasoMs * n / max), cuadros };
  }

  function ajustarALimites(anim, limites) {
    const l = Object.assign({ cuadrosMax: 64, retrasoMinMs: 20, retrasoMaxMs: 2000 }, limites || {});
    let a = remuestrear(anim, l.cuadrosMax);
    if (a.retrasoMs < l.retrasoMinMs) {
      const n = Math.max(1, Math.round(a.cuadros.length * a.retrasoMs / l.retrasoMinMs));
      a = remuestrear(a, n);
    }
    a.retrasoMs = limitar(a.retrasoMs, l.retrasoMinMs, l.retrasoMaxMs);
    return a;
  }

  function imagenATeclas(imagen, datos, opciones) {
    const ctx = contexto(datos);
    const o = Object.assign({ ajuste: 'cubrir', fondo: '#000000' }, opciones || {});
    const W = imagen.width, H = imagen.height, px = imagen.data;
    const fondo = deHex(o.fondo);
    let sx, sy, ox, oy;
    if (o.ajuste === 'estirar') { sx = W / ctx.ancho; sy = H / ctx.alto; ox = 0; oy = 0; }
    else {
      const s = o.ajuste === 'contener' ? Math.min(W / ctx.ancho, H / ctx.alto) : Math.max(W / ctx.ancho, H / ctx.alto);
      sx = sy = s; ox = (W - ctx.ancho * s) / 2; oy = (H - ctx.alto * s) / 2;
    }
    const salida = vacio();
    for (const t of ctx.teclas) {
      const x0 = ox + t.x * sx, x1 = ox + (t.x + t.w) * sx, y0 = oy + t.y * sy, y1 = oy + (t.y + t.h) * sy;
      const nx = limitar(Math.ceil(x1 - x0), 1, 8), ny = limitar(Math.ceil(y1 - y0), 1, 8);
      let r = 0, g = 0, b = 0, cuenta = 0;
      for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) {
        const x = Math.floor(x0 + (x1 - x0) * (k + 0.5) / nx), y = Math.floor(y0 + (y1 - y0) * (j + 0.5) / ny);
        cuenta++;
        if (x < 0 || y < 0 || x >= W || y >= H) { r += fondo[0]; g += fondo[1]; b += fondo[2]; continue; }
        const p = (y * W + x) * 4, al = px[p + 3] === undefined ? 1 : px[p + 3] / 255;
        r += px[p] * al + fondo[0] * (1 - al); g += px[p + 1] * al + fondo[1] * (1 - al); b += px[p + 2] * al + fondo[2] * (1 - al);
      }
      salida[t.i] = aHex(r / cuenta, g / cuenta, b / cuenta);
    }
    return salida;
  }

  function rellenar(cuadroBase, inicio, color, datos) {
    const ctx = contexto(datos);
    const salida = normalizarCuadro(cuadroBase);
    if (!ctx.porIndice[inicio]) return salida;
    const objetivo = salida[inicio], nuevo = aHex(deHex(color));
    if (objetivo === nuevo) return salida;
    const pila = [inicio], visto = new Set();
    while (pila.length) {
      const i = pila.pop();
      if (visto.has(i)) continue;
      visto.add(i);
      if (salida[i] !== objetivo) continue;
      salida[i] = nuevo;
      for (const v of ctx.vecinos[i]) if (!visto.has(v)) pila.push(v);
    }
    return salida;
  }

  function cebolla(actual, anterior, fuerza) {
    const f = fuerza === undefined ? 0.25 : fuerza;
    return actual.map((h, i) => (h === NEGRO && anterior && anterior[i] && anterior[i] !== NEGRO) ? aHex(escalarRgb(deHex(anterior[i]), f)) : h);
  }

  function listaEfectos() {
    return Object.keys(EFECTOS).map(id => ({ id, nombre: EFECTOS[id].nombre, params: EFECTOS[id].params }));
  }

  const Anim = {
    N, NEGRO, EFECTOS, MODOS, FUENTE,
    deHex, aHex, hsv, paleta, azar, contexto, configurar, vacio, listaEfectos, parametros,
    cuadro, generar, mezclarCuadro, mezclarCapas, brillo, normalizar, normalizarCuadro, validar,
    remuestrear, ajustarALimites, imagenATeclas, rellenar, cebolla, textoAColumnas
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Anim;
  if (typeof window !== 'undefined') window.Anim = Anim;
  else if (raiz) raiz.Anim = Anim;
})(typeof globalThis !== 'undefined' ? globalThis : this);
