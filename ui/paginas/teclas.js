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
  [['Vol +', 0xe9], ['Vol −', 0xea], ['Silencio', 0xe2], ['Play/Pausa', 0xcd], ['Siguiente', 0xb5], ['Anterior', 0xb6], ['Detener', 0xb7], ['Calculadora', 0x192], ['Mi PC', 0x194], ['Correo', 0x18a], ['Navegador', 0x223]].forEach(([n, c]) => add('Multimedia', n, [3, 0, c & 255, c >> 8], null));
  [['Clic izq', 1], ['Clic der', 2], ['Clic medio', 4], ['Atrás', 8], ['Adelante', 16]].forEach(([n, c]) => add('Ratón', n, [1, 0, c, 0], null));
  for (let k = 0; k < 16; k++) add('Macros', 'M' + (k + 1), [9, 0, k, 0], null);
  add('Otros', 'Nada', [0, 0, 0, 0], null);
  const GRUPOS = [...new Set(T.map(t => t.g))];
  const MODS = [['Ctrl', 1], ['Shift', 2], ['Alt', 4], ['Win', 8]];
  const porCode = Object.fromEntries(T.filter(t => t.code).map(t => [t.code, t.v[2]]));
  const porHid = Object.fromEntries(T.filter(t => t.v[0] === 0 && t.v[2]).map(t => [t.v[2], t.n]));

  function nombre(v) {
    if (!v) return '';
    const [a, m, k, x] = v;
    if (a === 0 && m === 0 && k === 0 && x === 0) return '—';
    if (a === 0) {
      const mods = MODS.filter(([, b]) => m & b || m & (b << 4)).map(([n]) => n);
      const base = porHid[k] || (k ? 'HID ' + k : '');
      return [...mods, base].filter(Boolean).join('+');
    }
    const t = T.find(t => t.v[0] === a && t.v[2] === k && t.v[3] === x);
    if (t) return t.n;
    if (a === 9) return 'M' + (k + 1);
    return 'Función';
  }
  App.nombreTecla = nombre;
  App.hidPorCode = porCode;
  App.nombreHid = k => porHid[k] || ('HID ' + k);

  Paginas.teclas = {
    titulo: 'Teclas',
    ayuda: 'Reasigna cualquier tecla en cada capa y crea macros.',
    async montar(v) {
      const d = App.modelo();
      let capa = 0, matriz = null, sel = -1, grupo = 'Letras', mods = 0;
      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d, seleccion: 'una', alSeleccionar: l => { sel = l[0]; panel(); } });
      async function cargar() {
        matriz = capa === 4 ? (await App.llamar('fn.leer', { so: 0 })).matriz : (await App.llamar('teclas.leer', { capa })).matriz;
        const et = {}, val = {};
        d.teclas.forEach(t => {
          const v = matriz[t.i];
          const orig = capa === 0 ? [0, 0, d.matriz[t.i], 0] : [0, 0, 0, 0];
          const cambiada = v.join() !== orig.join();
          if (cambiada) { et[t.i] = nombre(v); val[t.i] = '●'; }
        });
        vista.etiquetas(et); vista.valores(val);
        panel();
      }
      const titulo = h('b', {}, 'Elige una tecla');
      const sub = h('span', { class: 'tenue' }, '');
      const gruposEl = h('div', { class: 'grupos' });
      const cat = h('div', { class: 'catalogo' });
      const modsEl = h('div', { class: 'mods' });
      const restaurar = App.boton('Restaurar', () => asignar(capa === 0 ? [0, 0, d.matriz[sel], 0] : [0, 0, 0, 0]), 'chico');
      function panel() {
        const t = d.teclas.find(x => x.i === sel);
        titulo.textContent = t ? t.t || t.n : 'Elige una tecla';
        sub.textContent = t && matriz ? '→ ' + nombre(matriz[sel]) : '';
        gruposEl.innerHTML = '';
        GRUPOS.forEach(g => gruposEl.append(h('button', { class: 'grupo', type: 'button', 'aria-pressed': g === grupo ? 'true' : 'false', onclick: () => { grupo = g; panel(); } }, g)));
        cat.innerHTML = '';
        T.filter(x => x.g === grupo).forEach(x => {
          const activo = matriz && sel >= 0 && matriz[sel].join() === x.v.join();
          cat.append(h('button', { class: 'cat-tecla', type: 'button', title: x.n, 'aria-pressed': activo ? 'true' : 'false', disabled: sel < 0, onclick: () => asignar(x.v[0] === 0 && x.v[2] ? [0, mods, x.v[2], 0] : x.v) }, x.n));
        });
        modsEl.innerHTML = '';
        MODS.forEach(([n, b]) => modsEl.append(h('button', { class: 'grupo', type: 'button', 'aria-pressed': mods & b ? 'true' : 'false', onclick: () => { mods ^= b; panel(); } }, n)));
        restaurar.disabled = sel < 0;
      }
      async function asignar(valor) {
        if (sel < 0) return;
        await App.llamar(capa === 4 ? 'fn.poner' : 'teclas.poner', capa === 4 ? { so: 0, cambios: [{ i: sel, valor }] } : { capa, cambios: [{ i: sel, valor }] }, { guardar: true });
        matriz[sel] = valor;
        App.aviso((d.teclas.find(x => x.i === sel) || {}).n + ' → ' + nombre(valor));
        mods = 0;
        await cargar();
      }
      const capas = App.segmentado(['Base', 'Capa 1', 'Capa 2', 'Capa 3', 'Fn'], 0, async i => { capa = i; await cargar(); }, true);

      let macro = 0, datosMacro = null, grabando = false, ultimoT = 0;
      const nums = h('div', { class: 'macros-n' });
      const eventos = h('ul', { class: 'filas eventos' });
      const repes = h('input', { class: 'campo', type: 'number', min: 0, max: 255, value: 1, 'aria-label': 'Repeticiones' });
      const grabar = App.boton('Grabar', () => alternarGrabar(), 'chico');
      function pintarNums() {
        nums.innerHTML = '';
        for (let k = 0; k < 16; k++) nums.append(h('button', { class: 'grupo', type: 'button', 'aria-pressed': k === macro ? 'true' : 'false', onclick: () => { macro = k; leerMacro(); } }, 'M' + (k + 1)));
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
        await App.llamar('macros.poner', { n: macro, repeticiones: Number(repes.value) || 1, eventos: datosMacro.eventos }, { guardar: true });
        App.aviso('M' + (macro + 1) + ' guardada. Asígnala a una tecla desde Macros.');
      }, 'primario chico');

      v.append(
        h('div', { class: 'heroe' }, h('div', { class: 'heroe-cabeza' }, capas, h('span', { class: 'etiqueta' }, '● = cambiada')), tk),
        h('div', { class: 'dos' },
          App.bloque(null, null, null, h('div', { class: 'asignado' }, titulo, sub), gruposEl, cat,
            h('div', { class: 'herramientas' }, h('span', { class: 'etiqueta' }, 'Con'), modsEl, h('span', { style: { marginLeft: 'auto' } }), restaurar, App.boton('Desactivar', () => asignar([0, 0, 0, 0]), 'chico'))),
          h('div', { class: 'pegado' }, App.bloque('Macros', 'Graba una secuencia y asígnala a una tecla.', [grabar], nums, h('div', { style: { height: '12px' } }), eventos,
            h('div', { class: 'herramientas' }, h('span', { class: 'etiqueta' }, 'Repetir'), repes, h('span', { style: { marginLeft: 'auto' } }), guardarMacro)))));
      await cargar();
      await leerMacro();
    },
    desmontar() { if (this._quitar) this._quitar(); }
  };
})();
