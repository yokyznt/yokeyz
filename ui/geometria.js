(function () {
  const NOMBRES = { 4: 'A', 5: 'B', 6: 'C', 7: 'D', 8: 'E', 9: 'F', 10: 'G', 11: 'H', 12: 'I', 13: 'J', 14: 'K', 15: 'L', 16: 'M', 17: 'N', 18: 'O', 19: 'P', 20: 'Q', 21: 'R', 22: 'S', 23: 'T', 24: 'U', 25: 'V', 26: 'W', 27: 'X', 28: 'Y', 29: 'Z', 30: '1', 31: '2', 32: '3', 33: '4', 34: '5', 35: '6', 36: '7', 37: '8', 38: '9', 39: '0', 40: 'Enter', 41: 'Esc', 42: 'Backspace', 43: 'Tab', 44: 'Space', 45: '-', 46: '=', 47: '[', 48: ']', 49: '\\', 50: 'IntlHash', 51: ';', 52: "'", 53: '`', 54: ',', 55: '.', 56: '/', 57: 'CapsLock', 70: 'PrintScreen', 71: 'ScrollLock', 72: 'Pause', 73: 'Insert', 74: 'Home', 75: 'PageUp', 76: 'Delete', 77: 'End', 78: 'PageDown', 79: 'Right', 80: 'Left', 81: 'Down', 82: 'Up', 83: 'NumLock', 84: 'NumpadDivide', 85: 'NumpadMultiply', 86: 'NumpadSubtract', 87: 'NumpadAdd', 88: 'NumpadEnter', 89: 'Numpad1', 90: 'Numpad2', 91: 'Numpad3', 92: 'Numpad4', 93: 'Numpad5', 94: 'Numpad6', 95: 'Numpad7', 96: 'Numpad8', 97: 'Numpad9', 98: 'Numpad0', 99: 'NumpadDecimal', 100: 'IntlBackslash', 101: 'Application', 224: 'LCtrl', 225: 'LShift', 226: 'LAlt', 227: 'LMeta', 228: 'RCtrl', 229: 'RShift', 230: 'RAlt', 231: 'RMeta', 233: 'VolUp', 234: 'VolDn' };
  for (let k = 0; k < 12; k++) NOMBRES[58 + k] = 'F' + (k + 1);
  const CORTO = { Backspace: '⌫', CapsLock: 'Caps', PrintScreen: 'PrtSc', ScrollLock: 'ScrLk', Insert: 'Ins', PageUp: 'PgUp', PageDown: 'PgDn', Delete: 'Del', Right: '→', Left: '←', Down: '↓', Up: '↑', NumLock: 'Num', NumpadDivide: '/', NumpadMultiply: '*', NumpadSubtract: '-', NumpadAdd: '+', NumpadEnter: '⏎', NumpadDecimal: '.', Numpad0: '0', Numpad1: '1', Numpad2: '2', Numpad3: '3', Numpad4: '4', Numpad5: '5', Numpad6: '6', Numpad7: '7', Numpad8: '8', Numpad9: '9', IntlBackslash: '\\', IntlHash: '#', Application: 'Menú', LCtrl: 'Ctrl', RCtrl: 'Ctrl', LShift: 'Shift', RShift: 'Shift', LAlt: 'Alt', RAlt: 'Alt', LMeta: 'Win', RMeta: 'Win', Space: '', VolUp: 'Vol+', VolDn: 'Vol−' };
  const ANCHOS = { 42: 2, 43: 1.5, 49: 1.5, 57: 1.75, 40: 2.25, 225: 2.25, 229: 2.75, 44: 6.25, 224: 1.25, 226: 1.25, 227: 1.25, 228: 1.25, 230: 1.25, 231: 1.25, 101: 1.25 };
  const NAV = new Set([70, 71, 72, 73, 74, 75, 76, 77, 78]);
  const FLECHAS = new Set([79, 80, 81, 82]);
  const NUM = new Set([83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99]);
  const PRINCIPAL = 15;
  const PAD = { 83: [0, 1], 84: [1, 1], 85: [2, 1], 86: [3, 1], 95: [0, 2], 96: [1, 2], 97: [2, 2], 87: [3, 2], 92: [0, 3], 93: [1, 3], 94: [2, 3], 89: [0, 4], 90: [1, 4], 91: [2, 4], 88: [3, 4], 98: [0, 5], 99: [2, 5] };

  function crear(e, id) {
    const m = e.matriz;
    const sin = new Set(e.sinTecla || []);
    const pos = [];
    const vistos = new Set();
    for (let i = 0; i < Math.min(126, m.length); i++) {
      if (!m[i] || sin.has(i) || m[i] < 4 || vistos.has(m[i])) continue;
      vistos.add(m[i]); pos.push(i);
    }
    const fila5 = pos.filter(i => i % 6 === 5).sort((a, b) => a - b);
    const espacio = fila5.find(i => m[i] === 44);
    const derecha = fila5.find(i => [228, 231, 101, 230].includes(m[i]) && i > (espacio ?? -1));
    let fn = -1;
    if (espacio != null) {
      const hasta = derecha ?? (fila5.find(i => FLECHAS.has(m[i])) ?? 126);
      for (let i = hasta - 6; i > espacio; i -= 6) if (!m[i] && !sin.has(i)) { fn = i; break; }
      if (fn < 0 && derecha == null) for (let i = espacio + 6; i < 126; i += 6) if (!m[i] && !sin.has(i) && m.slice(i + 6, 126).some((h, k) => (i + 6 + k) % 6 === 5 && h)) { fn = i; break; }
    }
    if (fn >= 0) pos.push(fn);
    const hid = i => i === fn ? 0 : m[i];
    const separado = pos.some(i => m[i] === 73) && pos.some(i => m[i] === 74);
    const hayNum = pos.some(i => NUM.has(m[i]));
    const iso = pos.some(i => m[i] === 100);
    const filasUsadas = [0, 1, 2, 3, 4, 5].filter(f => pos.some(i => i % 6 === f));
    const sinF = !pos.some(i => i % 6 === 0 && m[i] >= 58 && m[i] <= 69) && !pos.some(i => i % 6 === 0 && m[i] === 41);
    const yDe = f => sinF ? (f - 1) : (f === 0 ? 0 : f + 0.25);
    const navX = PRINCIPAL + 0.25;
    const numX = separado ? navX + 3.25 : navX + (pos.some(i => NAV.has(m[i]) || FLECHAS.has(m[i])) ? 1.25 : 0);
    const teclas = [];
    const poner = (i, x, f, w) => {
      const h = hid(i), n = i === fn ? 'Fn' : (NOMBRES[h] || '·');
      teclas.push({ n, t: CORTO[n] ?? n, i, hid: h, x, y: yDe(f), w, h: 1 });
    };
    for (const f of filasUsadas) {
      const fila = pos.filter(i => i % 6 === f).sort((a, b) => a - b);
      const principal = fila.filter(i => !NAV.has(m[i]) && !FLECHAS.has(m[i]) && !NUM.has(m[i]));
      const nav = fila.filter(i => NAV.has(m[i]));
      const flechas = fila.filter(i => FLECHAS.has(m[i]));
      const num = fila.filter(i => NUM.has(m[i]));
      const ancho = i => i === fn ? 1.25 : (m[i] === 225 && iso ? 1.25 : (ANCHOS[m[i]] || 1));
      let x = 0;
      if (f === 0 && !sinF) {
        let fs = 0;
        principal.forEach(i => {
          if (m[i] >= 58 && m[i] <= 69) { if (fs % 4 === 0) x += 0.25; fs++; }
          poner(i, x, f, 1); x += 1;
        });
      } else {
        const total = principal.reduce((s, i) => s + ancho(i), 0);
        const ajustable = principal.find(i => m[i] === 44) ?? principal.find(i => m[i] === 229) ?? principal.find(i => m[i] === 42);
        const conFlechas = !separado && flechas.length > 0;
        let objetivo = PRINCIPAL;
        if (conFlechas && f === 4) objetivo = navX - 1.25;
        if (conFlechas && f === 5) objetivo = navX - 2.75;
        const extra = ajustable != null && principal.length > 3 ? objetivo - total : 0;
        principal.forEach(i => {
          let w = ancho(i);
          if (i === ajustable && w + extra >= 1) w += extra;
          poner(i, x, f, w); x += w;
        });
      }
      const base = separado ? navX : Math.max(navX, x + 0.25);
      nav.forEach((i, k) => poner(i, separado ? navX + k : base + k, f, 1));
      if (flechas.length) {
        if (flechas.length === 1) poner(flechas[0], separado ? navX + 1 : navX - 1, f, 1);
        else flechas.sort((a, b) => [80, 81, 79].indexOf(m[a]) - [80, 81, 79].indexOf(m[b])).forEach((i, k) => poner(i, (separado ? navX : navX - 2) + k, f, 1));
      }
      num.forEach(i => { const c = PAD[m[i]]; poner(i, numX + c[0], c[1], m[i] === 98 ? 2 : 1); if (m[i] === 87 || m[i] === 88) teclas[teclas.length - 1].h = 2; });
    }
    const abajo = teclas.filter(t => [79, 80, 81].includes(t.hid));
    if (abajo.length) {
      const fy = abajo[0].y;
      const resto = teclas.filter(t => t.y === fy && !abajo.includes(t) && !NUM.has(t.hid));
      const fin = Math.max(0, ...resto.filter(t => t.x < Math.min(...abajo.map(a => a.x)) + 3).map(t => t.x + t.w));
      const delta = Math.max(0, fin + 0.25 - Math.min(...abajo.map(a => a.x)));
      if (delta > 0) teclas.filter(t => FLECHAS.has(t.hid)).forEach(t => { t.x += delta; });
    }
    for (const y of [...new Set(teclas.map(t => t.y))]) {
      const fila = teclas.filter(t => t.y === y).sort((a, b) => a.x - b.x);
      for (let k = 1; k < fila.length; k++) {
        const fin = fila[k - 1].x + fila[k - 1].w;
        if (fila[k].x < fin - 0.01) fila[k].x = fin;
      }
    }
    const bordes = [...new Set(teclas.map(t => t.x))].sort((a, b) => a - b);
    let corrido = 0;
    const mover = new Map();
    for (const x of bordes) {
      const cubierto = teclas.some(t => t.x < x - 0.01 && t.x + t.w > x - 1.25);
      const previo = Math.max(-Infinity, ...teclas.filter(t => t.x < x - 0.01).map(t => t.x + t.w));
      if (!cubierto && previo > -Infinity && x - previo > 0.75) corrido += x - previo - 0.25;
      mover.set(x, corrido);
    }
    teclas.forEach(t => { t.x -= mover.get(t.x) || 0; });
    const ancho = Math.max(...teclas.map(t => t.x + t.w));
    const alto = Math.max(...teclas.map(t => t.y + t.h));
    let perilla = null;
    if (sin.size >= 2) {
      const s = [...sin];
      perilla = { x: Math.max(ancho - 1, navX), y: 0, bajar: s.find(i => m[i] === 234) ?? s[0], subir: s.find(i => m[i] === 233) ?? s[1] };
    }
    return {
      modelo: [e.c, e.n].filter(Boolean).join(' '), nombre: e.n, id: Number(id), vid: e.vid, pid: e.pid, chip: e.chip,
      magnetico: e.mag, barra: e.lado, efectos: e.efectos, lateral: e.lateral, capas: e.capas,
      matriz: m.slice(0, 128), teclas, ancho, alto, perilla, fnSupuesto: fn >= 0 ? fn : null
    };
  }

  function desdeTeclas(lista) {
    const teclas = lista.map(k => ({ n: k.etiqueta || NOMBRES[k.hid] || ('HID ' + k.hid), t: k.etiqueta || NOMBRES[k.hid] || '', i: k.i, hid: k.hid, x: k.x, y: k.y, w: k.an || 1, h: k.al || 1 }));
    const tam = Math.max(126, ...teclas.map(t => t.i + 1));
    const matriz = new Array(tam).fill(0);
    teclas.forEach(t => { matriz[t.i] = t.hid; });
    return {
      teclas, matriz, posiciones: tam,
      ancho: teclas.length ? Math.max(...teclas.map(t => t.x + t.w)) : 1,
      alto: teclas.length ? Math.max(...teclas.map(t => t.y + t.h)) : 1,
      perilla: null, fnSupuesto: null
    };
  }

  window.Geometria = { crear, desdeTeclas, NOMBRES };
})();
