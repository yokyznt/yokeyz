(function () {
  const N = 126;
  const DOS_PI = Math.PI * 2;
  const fr = x => x - Math.floor(x);
  const lim = (x, a, b) => Math.min(b, Math.max(a, x));
  const azar = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
  const deHex = s => { const n = parseInt(String(s || '#000000').slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const aHex = c => '#' + c.map(v => lim(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  function hsv(h, s, v) {
    h = fr(h) * 6;
    const i = Math.floor(h), f = h - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    const m = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6];
    return [m[0] * 255, m[1] * 255, m[2] * 255];
  }
  const escalar = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };

  let cache = null;
  function geo(d) {
    if (cache && cache.d === d) return cache;
    const teclas = d.teclas.map(t => ({ i: t.i, x: (t.x + t.w / 2) / d.ancho, y: (t.y + t.h / 2) / d.alto, col: Math.floor(t.i / 6), fila: t.i % 6 }));
    const filas = [...new Set(teclas.map(t => Math.round(t.y * 10)))].sort((a, b) => a - b);
    const ordenFila = t => filas.indexOf(Math.round(t.y * 10));
    const zig = teclas.slice().sort((a, b) => ordenFila(a) - ordenFila(b) || (ordenFila(a) % 2 ? b.x - a.x : a.x - b.x));
    const espiral = teclas.slice().sort((a, b) => {
      const ra = Math.max(Math.abs(a.x - 0.5) * 2.6, Math.abs(a.y - 0.5) * 2), rb = Math.max(Math.abs(b.x - 0.5) * 2.6, Math.abs(b.y - 0.5) * 2);
      const ca = Math.round(ra * 4), cb = Math.round(rb * 4);
      return cb - ca || Math.atan2(a.y - 0.5, a.x - 0.5) - Math.atan2(b.y - 0.5, b.x - 0.5);
    });
    cache = { d, teclas, zig, espiral };
    return cache;
  }

  function cuadro(modo, l, u, d) {
    const g = geo(d);
    const salida = new Array(N).fill('#000000');
    const base = deHex(l.color || '#ffffff');
    const arc = !!l.arcoiris;
    const dir = l.direccion || 0;
    const tono = h => arc ? hsv(h, 1, 1) : base;
    const pon = (t, c) => { salida[t.i] = aHex(c); };
    switch (modo) {
      case 0: break;
      case 1: g.teclas.forEach(t => pon(t, arc ? hsv(t.x, 1, 1) : base)); break;
      case 2: {
        const k = Math.pow(suave(0.5 - 0.5 * Math.cos(DOS_PI * u)), 1.3);
        const c = arc ? hsv(Math.floor(u * 7) / 7 + 0.001, 1, 1) : base;
        g.teclas.forEach(t => pon(t, escalar(c, k)));
        break;
      }
      case 3: g.teclas.forEach(t => pon(t, hsv(u, 1, 1))); break;
      case 4: {
        const pos = t => [t.x, 1 - t.x, t.y, 1 - t.y][dir] ?? t.x;
        g.teclas.forEach(t => {
          const p = pos(t) - u;
          pon(t, arc ? hsv(-p, 1, 1) : escalar(base, 0.15 + 0.85 * suave(0.5 + 0.5 * Math.cos(DOS_PI * p))));
        });
        break;
      }
      case 5: case 9: {
        g.teclas.forEach(t => {
          const r = modo === 5 ? Math.hypot((t.x - 0.5) * 2.6, (t.y - 0.5) * 1) : 1 - Math.abs(t.x - 0.5) * 2;
          const frente = modo === 5 ? u * 1.6 : u;
          const v = Math.max(0, 1 - Math.abs(r - frente) / 0.18);
          pon(t, escalar(tono(r), suave(v)));
        });
        break;
      }
      case 6: case 8: case 16: {
        const ritmo = modo === 16 ? 4 : 2;
        g.teclas.forEach(t => {
          const fase = fr(u * ritmo + azar(t.i, 3));
          const prob = modo === 16 ? 1 : 0.35;
          if (azar(t.i, Math.floor(u * ritmo + azar(t.i, 3))) > prob) return;
          const v = Math.pow(Math.max(0, 1 - fase), 2);
          const c = arc ? hsv(azar(t.i, Math.floor(u * ritmo + azar(t.i, 3)) + 9), 1, 1) : base;
          pon(t, escalar(c, modo === 16 ? 0.35 + 0.65 * v : v));
        });
        break;
      }
      case 7: {
        const camino = dir === 1 ? g.espiral : g.zig;
        const n = camino.length, cabeza = u * n, largo = 9;
        camino.forEach((t, k) => {
          const atras = fr((cabeza - k) / n) * n;
          if (atras > largo) return;
          pon(t, escalar(tono(k / n), Math.pow(1 - atras / largo, 1.2)));
        });
        break;
      }
      case 10: {
        g.teclas.forEach(t => {
          const linea = 0.5 + 0.38 * Math.sin(DOS_PI * (t.x - u));
          const v = Math.max(0, 1 - Math.abs(t.y - linea) / 0.2);
          pon(t, escalar(tono(t.x - u), suave(v)));
        });
        break;
      }
      case 11: {
        g.teclas.forEach(t => {
          const r = Math.hypot((t.x - 0.5) * 2.6, t.y - 0.5);
          const k = fr(dir === 1 ? r + u : r - u);
          pon(t, arc ? hsv(k, 1, 1) : escalar(base, 0.12 + 0.88 * suave(0.5 + 0.5 * Math.cos(DOS_PI * k * 2))));
        });
        break;
      }
      case 12: {
        const pos = dir === 1 ? 1 - u : u;
        g.teclas.forEach(t => {
          const v = Math.max(0, 1 - Math.abs(t.x - pos) / 0.09);
          pon(t, escalar(tono(t.x), suave(v)));
        });
        break;
      }
      case 13: break;
      case 14: {
        const k = Math.floor(u * 3), w = fr(u * 3);
        const o = g.teclas[Math.floor(azar(k, 5) * g.teclas.length)];
        g.teclas.forEach(t => {
          const enFila = Math.abs(t.y - o.y) < 0.05, enCol = Math.abs(t.x - o.x) < 0.04;
          if (!enFila && !enCol) return;
          const dist = enFila ? Math.abs(t.x - o.x) : Math.abs(t.y - o.y) * 0.4;
          const v = Math.max(0, 1 - Math.abs(dist - w) / 0.12) * (1 - w * 0.4);
          pon(t, escalar(tono(dist), v));
        });
        break;
      }
      case 15: {
        g.teclas.forEach(t => {
          const ang = Math.atan2((t.y - 0.5), (t.x - 0.5) * 2.6) / DOS_PI;
          const k = fr(dir === 1 ? ang - u : ang + u);
          pon(t, arc ? hsv(k, 1, 1) : escalar(base, 0.12 + 0.88 * suave(0.5 + 0.5 * Math.cos(DOS_PI * k))));
        });
        break;
      }
      case 17: case 18: {
        const cols = new Map();
        g.teclas.forEach(t => {
          const c = Math.round(t.x * 18);
          if (!cols.has(c)) cols.set(c, { v: 0.6 + azar(c, 1) * 0.9, o: azar(c, 2) });
          const k = cols.get(c);
          const cabeza = fr(u * k.v + k.o) * 1.6 - 0.2;
          const atras = cabeza - t.y;
          const largo = modo === 18 ? 0.55 : 0.25;
          if (atras < 0 || atras > largo) return;
          const v = Math.pow(1 - atras / largo, 1.5);
          pon(t, escalar(tono(c / 18), v));
        });
        break;
      }
      case 19: {
        g.teclas.forEach(t => {
          const fase = fr(u * 2 + azar(t.i, 3));
          const apagada = azar(t.i, Math.floor(u * 2 + azar(t.i, 3))) < 0.25;
          const v = apagada ? Math.min(1, fase * 1.6) : 1;
          pon(t, escalar(tono(t.x), v));
        });
        break;
      }
      case 21: {
        const c = hsv(0.55 + 0.1 * Math.sin(DOS_PI * u), 0.7, 0.9);
        g.teclas.forEach(t => pon(t, c));
        break;
      }
      case 22: {
        g.teclas.forEach(t => {
          const b = Math.floor(t.x * 8);
          const alto = 0.25 + 0.7 * Math.abs(Math.sin(DOS_PI * (u * (1 + b * 0.13) + azar(b, 1))));
          if (1 - t.y > alto) return;
          pon(t, hsv(b / 8 + u, 1, 1));
        });
        break;
      }
    }
    return salida;
  }

  window.Firmware = { cuadro };
})();
