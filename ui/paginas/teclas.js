(function () {
  const { h } = App;
  const T = [];
  const add = (g, n, v, code) => T.push({ g, n, v, code });
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((l, k) => add('Letras', l, [0, 0, 4 + k, 0], 'Key' + l));
  '1234567890'.split('').forEach((l, k) => add('Números', l, [0, 0, 30 + k, 0], 'Digit' + l));
  [['-', 45, 'Minus'], ['=', 46, 'Equal'], ['[', 47, 'BracketLeft'], [']', 48, 'BracketRight'], ['\\', 49, 'Backslash'], [';', 51, 'Semicolon'], ["'", 52, 'Quote'], ['`', 53, 'Backquote'], [',', 54, 'Comma'], ['.', 55, 'Period'], ['/', 56, 'Slash']].forEach(([n, c, code]) => add('Números', n, [0, 0, c, 0], code));
  for (let k = 1; k <= 24; k++) add('F1–F24', 'F' + k, [0, 0, k <= 12 ? 57 + k : 91 + k, 0], 'F' + k);
  [['Esc', 41, 'Escape'], ['Enter', 40, 'Enter'], ['Tab', 43, 'Tab'], ['Espacio', 44, 'Space'], ['Borrar', 42, 'Backspace'], ['Supr', 76, 'Delete'], ['Insert', 73, 'Insert'], ['Inicio', 74, 'Home'], ['Fin', 77, 'End'], ['RePág', 75, 'PageUp'], ['AvPág', 78, 'PageDown'], ['↑', 82, 'ArrowUp'], ['↓', 81, 'ArrowDown'], ['←', 80, 'ArrowLeft'], ['→', 79, 'ArrowRight'], ['ImpPnt', 70, 'PrintScreen'], ['Bloq Despl', 71, 'ScrollLock'], ['Pausa', 72, 'Pause'], ['Bloq Mayús', 57, 'CapsLock'], ['Menú', 101, 'ContextMenu']].forEach(([n, c, code]) => add('Navegación', n, [0, 0, c, 0], code));
  [['Num 1', 89], ['Num 2', 90], ['Num 3', 91], ['Num 4', 92], ['Num 5', 93], ['Num 6', 94], ['Num 7', 95], ['Num 8', 96], ['Num 9', 97], ['Num 0', 98], ['Num .', 99], ['Num /', 84], ['Num *', 85], ['Num -', 86], ['Num +', 87], ['Num Enter', 88], ['Bloq Num', 83]].forEach(([n, c], k) => add('Numérico', n, [0, 0, c, 0], ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad7', 'Numpad8', 'Numpad9', 'Numpad0', 'NumpadDecimal', 'NumpadDivide', 'NumpadMultiply', 'NumpadSubtract', 'NumpadAdd', 'NumpadEnter', 'NumLock'][k]));
  [['Ctrl', 224, 'ControlLeft'], ['Shift', 225, 'ShiftLeft'], ['Alt', 226, 'AltLeft'], ['Win', 227, 'MetaLeft'], ['Ctrl der', 228, 'ControlRight'], ['Shift der', 229, 'ShiftRight'], ['Alt Gr', 230, 'AltRight'], ['Win der', 231, 'MetaRight']].forEach(([n, c, code]) => add('Modificadores', n, [0, 0, c, 0], code));
  [['Vol +', 0xe9], ['Vol −', 0xea], ['Silencio', 0xe2], ['Play/Pausa', 0xcd], ['Siguiente', 0xb5], ['Anterior', 0xb6], ['Detener', 0xb7], ['Reproductor', 0x183], ['Calculadora', 0x192], ['Mi PC', 0x194], ['Correo', 0x18a], ['Buscar', 0x221], ['Web inicio', 0x223], ['Web atrás', 0x224], ['Recargar', 0x227], ['Pantalla +', 0x6f], ['Pantalla −', 0x70]].forEach(([n, c]) => add('Multimedia', n, [3, 0, c & 255, c >> 8], null));
  [['Clic izq', 0xf0, 0], ['Clic der', 0xf1, 0], ['Clic medio', 0xf2, 0], ['Atrás', 0xf3, 0], ['Adelante', 0xf4, 0], ['Rueda ↑', 0xf5, 1], ['Rueda ↓', 0xf5, 255], ['Mover ↑', 0xf7, 251], ['Mover ↓', 0xf7, 5], ['Mover ←', 0xf6, 251], ['Mover →', 0xf6, 5]].forEach(([n, c, x]) => add('Ratón', n, [1, 0, c, x], null));
  [['Efecto', [13, 1, 0, 0]], ['Brillo +', [13, 2, 1, 0]], ['Brillo −', [13, 2, 2, 0]], ['Vel. +', [13, 3, 2, 0]], ['Vel. −', [13, 3, 1, 0]], ['Color', [13, 5, 0, 0]], ['On/Off', [10, 9, 0, 0]], ['Barra ↻', [13, 8, 0, 0]], ['Barra +', [13, 8, 1, 0]], ['Barra −', [13, 8, 2, 0]], ['Barra ◐', [13, 8, 3, 0]]].forEach(([n, v]) => add('Luz', n, v, null));
  [['Bloquear Win', [10, 3, 0, 0]], ['Modo Win', [10, 5, 0, 0]], ['Modo Mac', [10, 5, 1, 0]], ['Ahorro', [10, 12, 0, 0]], ['Vol ↔ brillo', [10, 14, 0, 0]], ['Fn', [10, 1, 0, 0]], ['Micrófono', [6, 128, 0, 0]], ['Apagar', [2, 0, 129, 0]], ['Suspender', [2, 0, 130, 0]], ['Despertar', [2, 0, 131, 0]]].forEach(([n, v]) => add('Sistema', n, v, null));
  for (let k = 0; k < 4; k++) add('Perfiles', 'Perfil ' + (k + 1), [8, 0, 4, k], null);
  [['Perfil +', [8, 0, 1, 0]], ['Perfil −', [8, 0, 2, 0]], ['Ciclar', [8, 0, 3, 0]]].forEach(([n, v]) => add('Perfiles', n, v, null));
  [['Escritorio', [0, 0, 227, 7]], ['Explorador', [0, 0, 227, 8]], ['Bloquear PC', [0, 0, 227, 15]], ['Emojis', [0, 0, 227, 55]], ['Tareas', [10, 24, 227, 43]], ['Recorte', [0, 227, 225, 22]], ['Copiar', [0, 224, 6, 0]], ['Pegar', [0, 224, 25, 0]], ['Cortar', [0, 224, 27, 0]], ['Deshacer', [0, 224, 29, 0]], ['Zoom +', [0, 0, 227, 46]], ['Zoom −', [0, 0, 227, 45]]].forEach(([n, v]) => add('Atajos', n, v, null));
  for (let k = 0; k < 16; k++) add('Macros', 'M' + (k + 1), [9, 0, k, 0], null);
  add('Otros', 'Nada', [0, 0, 0, 0], null);
  const GRUPOS = [...new Set(T.map(t => t.g))];
  const SOLO_RY = ['Luz', 'Perfiles', 'Sistema', 'Ratón'];
  const MODS = [['Ctrl', 224], ['Shift', 225], ['Alt', 226], ['Win', 227]];
  const MODOS_MACRO = ['Veces', 'Alternar', 'Mantener'];
  const EXTRA = { '10,2,0,0': 'Restablecer', '10,13,0,0': 'Bloqueo Fn', '10,15,0,0': 'Vol ↔ brillo', '10,1,1,0': 'Fn der', '19,3,1,0': 'Capa 1', '19,3,2,0': 'Capa 2', '19,3,3,0': 'Capa 3' };
  const TECLAS = ['Letras', 'Números', 'F1–F24', 'Navegación', 'Numérico', 'Modificadores'];
  const CORTO = { Restablecer: 'Reset', 'Pantalla −': 'Pant −', 'Pantalla +': 'Pant +', Escritorio: 'Win+D', Explorador: 'Win+E', 'Bloquear PC': 'Win+L', 'Play/Pausa': 'Play', Siguiente: 'Sig.', Anterior: 'Ant.', 'Modo Win': 'Win', 'Modo Mac': 'Mac', 'Bloquear Win': 'Bloq Win', Calculadora: 'Calc', Reproductor: 'Media', 'Web inicio': 'Web', 'Web atrás': 'Web ←', Suspender: 'Susp.', Despertar: 'Desp.', Micrófono: 'Mic', 'Vol ↔ brillo': 'Vol ↔', 'Bloqueo Fn': 'Fn lock', 'Clic izq': 'Clic I', 'Clic der': 'Clic D', 'Clic medio': 'Clic M', Adelante: 'Adel.', Recargar: 'Recarga', Deshacer: 'Desh.' };
  const porCode = Object.fromEntries(T.filter(t => t.code).map(t => [t.code, t.v[2]]));
  const porHid = Object.fromEntries(T.filter(t => t.v[0] === 0 && t.v[1] === 0 && t.v[3] === 0 && t.v[2]).map(t => [t.v[2], t.n]));
  const hidNombre = k => porHid[k] || ('HID ' + k);
  const combo = (mods, k) => { const l = [...mods.slice(0, 2), k]; return l.length === 1 ? [0, 0, k, 0] : l.length === 2 ? [0, l[0], l[1], 0] : [0, ...l]; };

  function nombre(v) {
    if (!v) return '';
    const [a, b, c, d] = v;
    if (a === 0 && b === 0 && d === 0 && (c === 0 || c === 3)) return '—';
    if (a === 254) return 'QMK 0x' + ((b << 8) | c).toString(16).toUpperCase().padStart(4, '0');
    const t = T.find(t => t.v.join() === v.join());
    if (t) return t.n;
    if (EXTRA[v.join()]) return EXTRA[v.join()];
    if (a === 0) return [b, c, d].filter(Boolean).map(hidNombre).join('+');
    if (a === 9) return 'M' + (c + 1) + (b === 1 ? ' alternar' : b === 2 ? ' mantener' : '');
    if (a === 3) return 'Multimedia ' + (c | d << 8).toString(16).toUpperCase();
    if (a === 10 && b === 24) return [c, d].filter(Boolean).map(hidNombre).join('+');
    if (a === 10 && b === 5) return 'Modo ' + ['Win', 'Mac', 'Android', 'iOS'][c];
    if (a === 8 && b === 0 && c === 4) return 'Perfil ' + (d + 1);
    if (a === 19) return 'Capa ' + c;
    if (a === 13 && b === 5) return 'Color';
    if (a === 13) return 'Luz ' + b + '.' + c;
    if (a === 1) return 'Ratón ' + c;
    return 'Función ' + v.join('.');
  }
  const corto = v => { const n = nombre(v); return CORTO[n] || n.replace(/^Perfil (\d)$/, 'P$1').replace(/ mantener$/, ' ●').replace(/ alternar$/, ' ⇄'); };
  App.nombreTecla = nombre;
  App.hidPorCode = porCode;
  App.nombreHid = hidNombre;
  App.catalogoTeclas = T;

  Paginas.teclas = {
    titulo: 'Teclas',
    async montar(v) {
      const d = App.modelo();
      let capa = 0, matriz = null, sel = -1, grupo = 'Letras', mods = [], modoMacro = 0;
      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d, seleccion: 'una', alSeleccionar: l => { sel = l[0]; panel(); } });
      async function cargar() {
        matriz = capa === 4 ? (await App.llamar('fn.leer', { so: 0 })).matriz : (await App.llamar('teclas.leer', { capa })).matriz;
        const et = {}, val = {};
        d.teclas.forEach(t => {
          const v = matriz[t.i];
          const orig = capa === 0 ? [0, 0, d.matriz[t.i], 0] : [0, 0, 0, 0];
          const cambiada = v.join() !== orig.join();
          if (cambiada) { et[t.i] = corto(v); val[t.i] = '●'; }
        });
        vista.etiquetas(et); vista.valores(val);
        panel();
      }
      const titulo = h('b', {}, 'Elige una tecla');
      const sub = h('span', { class: 'tenue' }, '');
      const gruposEl = h('div', { class: 'grupos' });
      const cat = h('div', { class: 'catalogo', style: { gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))' } });
      const modsEl = h('div', { class: 'mods' });
      const restaurar = App.boton('Restaurar', () => asignar(capa === 0 ? [0, 0, d.matriz[sel], 0] : [0, 0, 0, 0]), 'chico');
      const etiquetaCon = h('span', { class: 'etiqueta' }, 'Con');
      const valorDe = x => x.v[0] === 9 ? [9, modoMacro, x.v[2], 0] : x.v[0] === 0 && x.v[1] === 0 && x.v[3] === 0 && x.v[2] ? combo(mods, x.v[2]) : x.v;
      function panel() {
        const t = d.teclas.find(x => x.i === sel);
        titulo.textContent = t ? t.t || t.n : 'Elige una tecla';
        sub.textContent = t && matriz ? '→ ' + nombre(matriz[sel]) : '';
        gruposEl.innerHTML = '';
        GRUPOS.filter(g => (App.modelo().familia || 'rongyuan') === 'rongyuan' || !SOLO_RY.includes(g)).filter(g => g !== 'Macros' || App.caps().macros !== false).forEach(g => gruposEl.append(h('button', { class: 'grupo', type: 'button', 'aria-pressed': g === grupo ? 'true' : 'false', onclick: () => { grupo = g; panel(); } }, g)));
        cat.innerHTML = '';
        T.filter(x => x.g === grupo).forEach(x => {
          const activo = matriz && sel >= 0 && matriz[sel].join() === valorDe(x).join();
          cat.append(h('button', { class: 'cat-tecla', type: 'button', title: x.n, 'aria-pressed': activo ? 'true' : 'false', disabled: sel < 0, onclick: () => asignar(valorDe(x)) }, x.n));
        });
        modsEl.innerHTML = '';
        const conMods = grupo === 'Macros' || TECLAS.includes(grupo);
        etiquetaCon.style.visibility = modsEl.style.visibility = conMods ? '' : 'hidden';
        if (grupo === 'Macros') {
          etiquetaCon.textContent = 'Modo';
          MODOS_MACRO.forEach((n, k) => modsEl.append(h('button', { class: 'grupo', type: 'button', 'aria-pressed': k === modoMacro ? 'true' : 'false', onclick: () => { modoMacro = k; panel(); } }, n)));
        } else {
          etiquetaCon.textContent = 'Con';
          MODS.forEach(([n, b]) => modsEl.append(h('button', { class: 'grupo', type: 'button', 'aria-pressed': mods.includes(b) ? 'true' : 'false', onclick: () => { mods = mods.includes(b) ? mods.filter(m => m !== b) : [...mods, b].slice(-2); panel(); } }, n)));
        }
        restaurar.disabled = sel < 0;
      }
      async function asignar(valor) {
        if (sel < 0) return;
        await App.llamar(capa === 4 ? 'fn.poner' : 'teclas.poner', capa === 4 ? { so: 0, cambios: [{ i: sel, valor }] } : { capa, cambios: [{ i: sel, valor }] }, { guardar: true });
        matriz[sel] = valor;
        App.aviso((d.teclas.find(x => x.i === sel) || {}).n + ' → ' + nombre(valor));
        mods = [];
        await cargar();
      }
      const cp = App.caps(), nCapas = Math.max(1, Math.min(4, cp.capas || 4));
      const opCapas = ['Base', 'Capa 1', 'Capa 2', 'Capa 3'].slice(0, nCapas).map((n, i) => [n, i]).concat(cp.fn !== false ? [['Fn', 4]] : []);
      const capas = opCapas.length > 1 ? App.segmentado(opCapas.map(x => x[0]), 0, async i => { capa = opCapas[i][1]; await cargar(); }, true) : null;

      let macro = 0, datosMacro = null, grabando = false, ultimoT = 0;
      const nums = h('div', { class: 'macros-n', style: { display: 'grid', gridTemplateColumns: 'repeat(8, minmax(0, 1fr))', gap: '6px' } });
      const eventos = h('ul', { class: 'filas eventos' });
      const repes = h('input', { class: 'campo', type: 'number', min: 1, max: 65535, value: 1, 'aria-label': 'Repeticiones' });
      const grabar = App.boton('Grabar', () => alternarGrabar(), 'chico');
      function pintarNums() {
        nums.innerHTML = '';
        for (let k = 0; k < 16; k++) nums.append(h('button', { class: 'grupo', type: 'button', 'aria-pressed': k === macro ? 'true' : 'false', style: { minWidth: '0', padding: '0' }, onclick: () => { macro = k; leerMacro(); } }, 'M' + (k + 1)));
      }
      async function leerMacro() {
        pintarNums();
        datosMacro = await App.llamar('macros.leer', { n: macro });
        repes.value = datosMacro.repeticiones || 1;
        pintarEventos();
      }
      function pintarEventos() {
        eventos.innerHTML = '';
        if (!datosMacro.eventos.length) { eventos.append(h('li', { class: 'vacio' }, 'Vacía. Pulsa Grabar y escribe.')); return; }
        datosMacro.eventos.forEach((e, k) => {
          let cuerpo;
          if (e.tipo === 'retraso') {
            const inp = h('input', { class: 'campo', type: 'number', min: 1, max: 65535, value: e.ms });
            inp.addEventListener('change', () => { e.ms = Math.max(1, Number(inp.value) || 1); });
            cuerpo = [h('span', { class: 'evento-tipo' }, '⏱'), h('span', { class: 'tenue' }, 'Esperar'), inp, h('span', { class: 'tenue' }, 'ms')];
          } else if (e.tipo === 'tecla') cuerpo = [h('span', { class: 'evento-tipo' }, e.abajo ? '↓' : '↑'), h('span', { class: 'nombre' }, App.nombreHid(e.hid)), h('span', { class: 'tenue' }, e.abajo ? 'presionar' : 'soltar')];
          else cuerpo = [h('span', { class: 'evento-tipo' }, e.abajo ? '↓' : '↑'), h('span', { class: 'nombre' }, ['Clic izq', 'Clic der', 'Clic medio', 'Atrás', 'Adelante'][e.boton] || 'Ratón'), h('span', { class: 'tenue' }, e.abajo ? 'presionar' : 'soltar')];
          eventos.append(h('li', {}, ...cuerpo, h('span', { class: 'der' }, h('button', { class: 'boton chico', type: 'button', 'aria-label': 'Quitar', onclick: () => { datosMacro.eventos.splice(k, 1); pintarEventos(); } }, '×'))));
        });
      }
      function registrar(e, abajo) {
        if (!grabando) return;
        e.preventDefault(); e.stopPropagation();
        if (e.repeat) return;
        const hid = porCode[e.code];
        if (!hid) return;
        const ahora = performance.now();
        if (datosMacro.eventos.length) datosMacro.eventos.push({ tipo: 'retraso', ms: Math.max(1, Math.min(65535, Math.round(ahora - ultimoT))) });
        ultimoT = ahora;
        datosMacro.eventos.push({ tipo: 'tecla', hid, abajo });
        pintarEventos();
      }
      const kd = e => registrar(e, true), ku = e => registrar(e, false);
      function alternarGrabar() {
        grabando = !grabando;
        grabar.classList.toggle('grabando', grabando);
        grabar.lastChild.textContent = grabando ? 'Detener' : 'Grabar';
        if (grabando) { datosMacro.eventos = []; ultimoT = performance.now(); pintarEventos(); grabar.blur(); }
        else if (datosMacro.eventos.length) datosMacro.eventos.push({ tipo: 'retraso', ms: 10 });
      }
      addEventListener('keydown', kd, true);
      addEventListener('keyup', ku, true);
      this._quitar = () => { removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); };
      const guardarMacro = App.boton('Guardar macro', async () => {
        if (grabando) alternarGrabar();
        await App.llamar('macros.poner', { n: macro, repeticiones: Math.max(1, Math.min(65535, Number(repes.value) || 1)), eventos: datosMacro.eventos }, { guardar: true });
        App.aviso('M' + (macro + 1) + ' guardada');
      }, 'primario chico');

      v.append(
        h('div', { class: 'heroe' }, h('div', { class: 'heroe-cabeza' }, capas, h('span', { class: 'etiqueta' }, (App.modelo().familia === 'generico' ? 'Solo con Yokeyz abierto · ' : '') + '● = cambiada')), tk),
        h('div', { class: 'dos' },
          App.bloque(null, null, null, h('div', { class: 'asignado' }, titulo, sub), gruposEl, cat,
            h('div', { class: 'herramientas' }, etiquetaCon, modsEl, h('span', { style: { marginLeft: 'auto' } }), restaurar, App.boton('Desactivar', () => asignar([0, 0, 0, 0]), 'chico'))),
          cp.macros === false ? null : h('div', { class: 'pegado' }, App.bloque('Macros', 'Graba una secuencia y asígnala a una tecla.', [grabar], nums, h('div', { style: { height: '12px' } }), eventos,
            h('div', { class: 'herramientas' }, h('span', { class: 'etiqueta' }, 'Repetir'), repes, h('span', { style: { marginLeft: 'auto' } }), guardarMacro)))));
      await cargar();
      if (cp.macros !== false) await leerMacro();
    },
    desmontar() { if (this._quitar) this._quitar(); }
  };
})();
