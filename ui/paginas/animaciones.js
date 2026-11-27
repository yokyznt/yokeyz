(function () {
  const { h } = App;
  const NEGRO = '#000000';
  const N_EFECTO = 64, MS_EFECTO = 50;
  const ICO = {
    mas: '<path d="M12 5v14M5 12h14"/>',
    duplicar: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
    renombrar: '<path d="M4.5 19.5h4l10-10-4-4-10 10z"/><path d="M13 7l4 4"/>',
    borrar: '<path d="M4.5 7h15M10 11v5.5M14 11v5.5M6.5 7l.8 11.2A1.5 1.5 0 0 0 8.8 19.5h6.4a1.5 1.5 0 0 0 1.5-1.3L17.5 7M9.5 7V4.5h5V7"/>',
    exportar: '<path d="M12 4.5v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14"/>',
    importar: '<path d="M12 15.5v-11M7.5 9 12 4.5 16.5 9M5 19.5h14"/>',
    vacio: '<rect x="4.5" y="5.5" width="15" height="13" rx="2.5" stroke-dasharray="2.6 2.6"/>',
    ida: '<path d="M4.5 9h14l-3.5-3.5M19.5 15h-14l3.5 3.5"/>',
    invertir: '<path d="M7.5 19.5v-15M4.5 7.5l3-3 3 3M16.5 4.5v15M13.5 16.5l3 3 3-3"/>',
    cebolla: '<rect x="3.5" y="6.5" width="11" height="11" rx="2.5" opacity=".45"/><rect x="9.5" y="6.5" width="11" height="11" rx="2.5"/>',
    deshacer: '<path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5h9.5a5.5 5.5 0 0 1 0 11H11"/>',
    pausa: '<path d="M9 5.5v13M15 5.5v13"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    editar: '<path d="M4.5 19.5h4l10-10-4-4-10 10z"/>',
    fijar: '<rect x="4.5" y="4.5" width="15" height="15" rx="3"/><path d="m4.5 15.5 4-4 3.5 3.5 2.5-2.5 5 5"/>',
    teclado: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'
  };
  let limpiar = [];
  const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const copiar = x => JSON.parse(JSON.stringify(x));
  const leerLocal = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch (e) { return def; } };
  const guardarLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

  function miniatura(canvas, cuadro, d) {
    const g = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H);
    const m = W * 0.035;
    const s = Math.min((W - m * 2) / d.ancho, (H - m * 2) / d.alto);
    const ox = (W - d.ancho * s) / 2, oy = (H - d.alto * s) / 2, r = s * 0.16, hueco = Math.max(1, s * 0.09);
    for (const t of d.teclas) {
      const c = cuadro && cuadro[t.i];
      g.fillStyle = c && c !== NEGRO ? c : 'rgba(255,255,255,.07)';
      g.beginPath();
      g.roundRect(ox + t.x * s + hueco / 2, oy + t.y * s + hueco / 2, t.w * s - hueco, t.h * s - hueco, r);
      g.fill();
    }
  }

  function representativo(cuadros) {
    if (!cuadros || !cuadros.length) return Anim.vacio();
    const paso = Math.max(1, Math.floor(cuadros.length / 16));
    let mejor = cuadros[0], max = -1;
    for (let k = 0; k < cuadros.length; k += paso) {
      let s = 0;
      for (const hx of cuadros[k]) if (hx !== NEGRO) { const v = parseInt(hx.slice(1), 16); s += ((v >> 16) & 255) + ((v >> 8) & 255) + (v & 255); }
      if (s > max) { max = s; mejor = cuadros[k]; }
    }
    return mejor;
  }

  function nuevaId() { return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  const boIco = (nombre, etiqueta, fn, clase) => h('button', { class: 'anim-ico ' + (clase || ''), type: 'button', 'aria-label': etiqueta, title: etiqueta, onclick: fn }, App.svg(ICO[nombre]));

  function campoParam(p, valor, alCambiar) {
    if (p.tipo === 'numero') return App.rango(p.nombre, { min: p.min, max: p.max, paso: p.paso, valor, formato: x => (Math.round(x * 100) / 100).toString(), alMover: alCambiar });
    if (p.tipo === 'bool') return App.interruptor(p.nombre, valor, alCambiar);
    if (p.tipo === 'color') {
      const inp = h('input', { type: 'color', value: valor, 'aria-label': p.nombre });
      const pastilla = h('label', { class: 'gen-color', style: { '--c': valor } }, inp, h('span', { class: 'gen-color-punto' }), h('span', { class: 'gen-color-nombre' }, p.nombre), h('span', { class: 'mono gen-color-hex' }, valor));
      inp.addEventListener('input', () => { pastilla.style.setProperty('--c', inp.value); pastilla.lastChild.textContent = inp.value; alCambiar(inp.value); });
      return pastilla;
    }
    if (p.tipo === 'opcion') {
      const i = Math.max(0, p.opciones.findIndex(o => o[0] === valor));
      return h('div', { class: 'control' + (p.opciones.length > 2 ? ' an-fila-entera' : '') }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), App.segmentado(p.opciones.map(o => o[1]), i, k => alCambiar(p.opciones[k][0]), true));
    }
    if (p.tipo === 'texto') {
      const inp = h('input', { class: 'campo campo-ancho', value: valor || '', maxlength: 40, 'aria-label': p.nombre, spellcheck: 'false' });
      inp.addEventListener('input', () => alCambiar(inp.value));
      return h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), inp);
    }
    if (p.tipo === 'colores') {
      const lista = (valor || []).slice();
      const caja = h('div', { class: 'fila colores-lista' });
      const pinta = () => {
        caja.innerHTML = '';
        lista.forEach((c, k) => {
          const inp = h('input', { type: 'color', value: c, 'aria-label': 'Color ' + (k + 1) });
          const lab = h('label', { class: 'selector chico', style: { '--c': c }, title: 'Clic: cambiar · clic derecho: quitar' }, inp);
          inp.addEventListener('input', () => { lista[k] = inp.value; alCambiar(lista.slice()); lab.style.setProperty('--c', inp.value); });
          lab.addEventListener('contextmenu', e => { e.preventDefault(); if (lista.length > 1) { lista.splice(k, 1); alCambiar(lista.slice()); pinta(); } });
          caja.append(lab);
        });
        if (lista.length < 8) caja.append(h('button', { class: 'anim-ico redondo-mas', type: 'button', 'aria-label': 'Agregar color', title: 'Agregar color', onclick: () => { lista.push('#ffffff'); alCambiar(lista.slice()); pinta(); } }, App.svg(ICO.mas)));
      };
      pinta();
      return h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), caja);
    }
    if (p.tipo === 'tecla') {
      const tecla = valor >= 0 ? (App.modelo().teclas.find(t => t.i === valor) || {}).t : '';
      return h('div', { class: 'control an-tecla' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre), h('span', { class: 'valor' }, tecla || 'Centro')), App.boton('Elegir en el teclado', () => alCambiar('elegir'), 'chico'));
    }
    return h('div');
  }

  async function decodificarGif(archivo, max) {
    if (!('ImageDecoder' in window)) return decodificarImagen(archivo);
    const dec = new ImageDecoder({ data: await archivo.arrayBuffer(), type: archivo.type || 'image/gif' });
    await dec.tracks.ready;
    await dec.completed.catch(() => { });
    const n = Math.min(dec.tracks.selectedTrack.frameCount, max);
    const cuadros = [], tiempos = [];
    let c = null, g = null;
    for (let k = 0; k < n; k++) {
      const { image } = await dec.decode({ frameIndex: k });
      if (!c) { c = new OffscreenCanvas(image.displayWidth, image.displayHeight); g = c.getContext('2d', { willReadFrequently: true }); }
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(image, 0, 0);
      cuadros.push(Anim.imagenATeclas(g.getImageData(0, 0, c.width, c.height)));
      tiempos.push((image.duration || 100000) / 1000);
      image.close();
    }
    dec.close();
    const prom = tiempos.reduce((a, b) => a + b, 0) / Math.max(1, tiempos.length);
    return { cuadros, retrasoMs: Math.round(prom) || 100 };
  }

  async function decodificarImagen(archivo) {
    const bmp = await createImageBitmap(archivo);
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const g = c.getContext('2d');
    g.drawImage(bmp, 0, 0);
    return { cuadros: [Anim.imagenATeclas(g.getImageData(0, 0, c.width, c.height))], retrasoMs: 500 };
  }

  function esperarEvento(el, evento, ms) {
    return new Promise((si, no) => {
      const ok = () => { clearTimeout(t); si(); };
      const t = setTimeout(() => { el.removeEventListener(evento, ok); no(new Error('El video tardó demasiado')); }, ms);
      el.addEventListener(evento, ok, { once: true });
    });
  }

  async function decodificarVideo(archivo, n) {
    const url = URL.createObjectURL(archivo);
    const vid = document.createElement('video');
    vid.muted = true; vid.preload = 'auto'; vid.playsInline = true;
    try {
      const listo = esperarEvento(vid, 'loadeddata', 8000);
      const fallo = new Promise((_, f) => { vid.onerror = () => f(new Error('Este formato de video no se puede abrir')); });
      vid.src = url;
      await Promise.race([listo, fallo]);
      const dur = Math.min(isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 1, 12);
      const total = Math.max(2, Math.min(n, Math.round(dur * 20)));
      const c = document.createElement('canvas');
      c.width = 96; c.height = Math.max(8, Math.round(96 * vid.videoHeight / Math.max(1, vid.videoWidth)));
      const g = c.getContext('2d', { willReadFrequently: true });
      const cuadros = [];
      for (let k = 0; k < total; k++) {
        const visto = esperarEvento(vid, 'seeked', 4000);
        vid.currentTime = Math.min(dur - 0.001, dur * k / total + 0.0005);
        await visto;
        g.drawImage(vid, 0, 0, c.width, c.height);
        cuadros.push(Anim.imagenATeclas(g.getImageData(0, 0, c.width, c.height)));
      }
      return { cuadros, retrasoMs: Math.round(dur * 1000 / total) };
    } finally {
      vid.removeAttribute('src'); vid.load();
      URL.revokeObjectURL(url);
    }
  }

  Paginas.animaciones = {
    titulo: 'Animaciones',
    ayuda: 'Elige un efecto o una animación tuya y ponla en tu teclado.',
    async montar(v) {
      const d = App.modelo();
      const limites = await App.llamar('anim.limites').catch(() => ({ cuadrosMax: 255, retrasoMinMs: 10, retrasoMaxMs: 5000 }));
      let biblioteca = await App.llamar('datos.leer', { nombre: 'animaciones' }).catch(() => null);
      if (!Array.isArray(biblioteca)) {
        biblioteca = [
          { id: nuevaId(), nombre: 'Pulso WASD', retrasoMs: 50, cuadros: Anim.generar('wasd', {}, 48), gen: { efecto: 'wasd', params: {} } },
          { id: nuevaId(), nombre: 'Aurora', retrasoMs: 60, cuadros: Anim.generar('aurora', {}, 48), gen: { efecto: 'aurora', params: {} } },
          { id: nuevaId(), nombre: 'Matrix', retrasoMs: 50, cuadros: Anim.generar('matrix', {}, 60), gen: { efecto: 'matrix', params: {} } },
          { id: nuevaId(), nombre: 'Hola', retrasoMs: 70, cuadros: Anim.generar('texto', { texto: 'HOLA' }, 64), gen: { efecto: 'texto', params: { texto: 'HOLA' } } }
        ];
      }
      const efectos = Anim.listaEfectos();
      const ajustesEf = leerLocal('yk-anim-efectos', {});
      const paramsDe = id => (ajustesEf[id] = ajustesEf[id] || {});

      const cache = new Map();
      let presupuesto = Infinity;
      function cuadrosEfecto(id, params) {
        const k = id + JSON.stringify(params || {});
        let cs = cache.get(k);
        if (cs) { cache.delete(k); cache.set(k, cs); return cs; }
        if (presupuesto <= 0) return [];
        presupuesto--;
        cs = Anim.generar(id, params || {}, N_EFECTO);
        cache.set(k, cs);
        if (cache.size > 60) cache.delete(cache.keys().next().value);
        return cs;
      }

      const guardado = leerLocal('yk-anim-sel', 'e:arcoiris');
      let sel = { tipo: 'efecto', id: 'arcoiris' };
      if (typeof guardado === 'string' && guardado.startsWith('p:')) { const a = biblioteca.find(x => x.id === guardado.slice(2)); if (a) sel = { tipo: 'propia', anim: a }; }
      else if (typeof guardado === 'string' && efectos.some(e => 'e:' + e.id === guardado)) sel = { tipo: 'efecto', id: guardado.slice(2) };

      const esEfecto = () => sel.tipo === 'efecto';
      const cuadrosSel = () => esEfecto() ? cuadrosEfecto(sel.id, paramsDe(sel.id)) : sel.anim.cuadros;
      const retrasoSel = () => esEfecto() ? MS_EFECTO : sel.anim.retrasoMs;
      const nombreSel = () => esEfecto() ? (efectos.find(e => e.id === sel.id) || {}).nombre : sel.anim.nombre;

      let actual = 0, reproduciendo = true, ultimo = 0, editando = false, elegirTecla = false;
      let cebolla = false, color = '#ffffff', herramienta = 0;
      const historial = [];

      let guardarT = 0;
      const guardar = () => { clearTimeout(guardarT); guardarT = setTimeout(() => App.llamar('datos.guardar', { nombre: 'animaciones', valor: biblioteca }, { silencio: true }).catch(() => { }), 600); };

      const CANALES = ['color', 'barras0', 'barras1', 'barras2'];
      let puesto = false, canal = CANALES.includes(leerLocal('yk-anim-canal2', 'color')) ? leerLocal('yk-anim-canal2', 'color') : 'color', enviarT = 0;
      async function enviar() {
        const a = Anim.ajustarALimites({ nombre: nombreSel(), retrasoMs: retrasoSel(), cuadros: cuadrosSel() }, limites);
        const r = await App.llamar('vivo.animacion', { activo: true, cuadros: a.cuadros, retrasoMs: a.retrasoMs, canal: canal === 'color' ? 'color' : 'barras', estilo: canal === 'color' ? 0 : Number(canal.slice(-1)) });
        espejo = r && r.canal === 'color' && Array.isArray(r.colores) && r.colores.length ? { colores: r.colores, retraso: r.retrasoMs || a.retrasoMs, t0: performance.now() } : null;
        pintarEspejo();
      }
      let espejo = null, espejoRaf = 0;
      const muestraEspejo = h('span', { class: 'an-espejo-c' });
      const espejoCaja = h('div', { class: 'an-espejo', hidden: true }, muestraEspejo, h('span', {}, 'Así lo ve tu teclado'));
      const mezclaHex = (a, b, u) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); const m = s => Math.round(((x >> s) & 255) * (1 - u) + ((y >> s) & 255) * u); return 'rgb(' + m(16) + ',' + m(8) + ',' + m(0) + ')'; };
      function pintarEspejo() {
        cancelAnimationFrame(espejoRaf);
        espejoCaja.hidden = !(puesto && espejo);
        if (!puesto || !espejo) return;
        const paso = () => {
          if (!puesto || !espejo) return;
          const pos = (performance.now() - espejo.t0) / espejo.retraso, n = espejo.colores.length;
          const k = Math.floor(pos) % n, u = pos - Math.floor(pos);
          const col = mezclaHex(espejo.colores[k], espejo.colores[(k + 1) % n], u);
          muestraEspejo.style.background = col;
          muestraEspejo.style.boxShadow = '0 0 18px ' + col;
          espejoRaf = requestAnimationFrame(paso);
        };
        espejoRaf = requestAnimationFrame(paso);
      }
      function actualizarTeclado() {
        if (!puesto) return;
        clearTimeout(enviarT);
        enviarT = setTimeout(() => { if (puesto) enviar().catch(() => { }); }, 400);
      }
      async function quitar() {
        clearTimeout(enviarT);
        if (!puesto) return;
        puesto = false; pintarPoner(); pintarEspejo();
        await App.llamar('vivo.animacion', { activo: false }).catch(() => { });
      }

      const tk = h('div', { class: 'heroe-tk an-tk' });
      const vista = crearTeclado(tk, {
        datos: d, alTocar: (i, tipo) => {
          if (elegirTecla) { paramsDe(sel.id).origen = i; elegirTecla = false; tk.classList.remove('eligiendo'); guardarLocal('yk-anim-efectos', ajustesEf); pintarAjustes(); pintarCuadro(); actualizarTeclado(); return; }
          if (!editando || esEfecto()) return;
          if (tipo === 'inicio') recordar();
          reproduciendo = false; botonPlay();
          const cs = sel.anim.cuadros, c = cs[actual];
          if (herramienta === 1) { if (tipo === 'inicio') cs[actual] = Anim.rellenar(c, i, color); }
          else c[i] = herramienta === 2 ? NEGRO : color;
          pintarCuadro(); refrescarMini(actual); guardar(); actualizarTeclado();
        }
      });

      function pintarCuadro() {
        const cs = cuadrosSel();
        if (!cs.length) { vista.pintar([]); return; }
        actual = Math.min(actual, cs.length - 1);
        let c = cs[actual];
        if (editando && cebolla && !reproduciendo && actual > 0) c = Anim.cebolla(c, cs[actual - 1], 0.3);
        vista.pintar(c);
        if (!editando) return;
        contador.textContent = String(actual + 1).padStart(2, '0') + ' / ' + String(cs.length).padStart(2, '0');
        const botones = linea.querySelectorAll('.cuadro:not(.cuadro-mas)');
        botones.forEach((x, k) => { x.classList.toggle('activo', k === actual); x.setAttribute('aria-current', k === actual ? 'true' : 'false'); });
        const b = botones[actual];
        if (b) { const l = b.offsetLeft, r = l + b.offsetWidth; if (l < linea.scrollLeft || r > linea.scrollLeft + linea.clientWidth) linea.scrollLeft = l - 12; }
      }

      const minis = [];
      let ultimoMini = 0;
      function animarMinis(t) {
        if (t - ultimoMini < 40) return;
        ultimoMini = t;
        const quieto = reducido();
        presupuesto = 2;
        for (const m of minis) {
          if (!m.cv.isConnected) continue;
          const f = m.fuente();
          if (!f.cuadros.length) continue;
          const k = quieto ? -2 : Math.floor(t / Math.max(60, f.ms)) % f.cuadros.length;
          if (k === m.k && f.cuadros === m.cs) continue;
          m.k = k; m.cs = f.cuadros;
          miniatura(m.cv, quieto ? representativo(f.cuadros) : f.cuadros[k], d);
        }
        presupuesto = Infinity;
      }

      let raf = 0;
      function bucle(t) {
        raf = requestAnimationFrame(bucle);
        const cs = cuadrosSel();
        if (reproduciendo && cs.length && t - ultimo >= retrasoSel()) { ultimo = t; actual = (actual + 1) % cs.length; pintarCuadro(); }
        animarMinis(t);
      }
      raf = requestAnimationFrame(bucle);
      limpiar.push(() => cancelAnimationFrame(raf));

      function tarjeta(nombre, fuente, alElegir, clave) {
        const cv = h('canvas', { width: 216, height: 84 });
        const b = h('button', { class: 'an-tarjeta', type: 'button', 'data-clave': clave, 'aria-pressed': 'false', title: nombre, onclick: alElegir }, cv, h('span', { class: 'an-tarjeta-n' }, nombre));
        minis.push({ cv, fuente, k: -1, cs: null });
        return b;
      }
      const claveSel = () => esEfecto() ? 'e:' + sel.id : 'p:' + sel.anim.id;
      function marcarGaleria() {
        const k = claveSel();
        galeria.querySelectorAll('.an-tarjeta[data-clave]').forEach(b => {
          const si = b.dataset.clave === k;
          b.setAttribute('aria-pressed', si ? 'true' : 'false');
          if (si) { const g = galeria.getBoundingClientRect(), r = b.getBoundingClientRect(); if (r.bottom < g.top || r.top > g.bottom) galeria.scrollTop += r.top - g.top - 44; }
        });
      }

      const archivo = h('input', { type: 'file', accept: '.json,image/*,video/*', hidden: true });
      const accion = (ico, nombre, sub, fn) => h('button', { class: 'an-tarjeta an-accion', type: 'button', onclick: fn }, h('span', { class: 'an-accion-ico' }, App.svg(ico)), h('span', { class: 'an-tarjeta-n' }, nombre), h('span', { class: 'an-accion-sub' }, sub));
      const zona = accion(ICO.importar, 'Importar', 'GIF, video o imagen', () => archivo.click());
      const nuevaB = accion(ICO.mas, 'Nueva vacía', 'Dibuja cuadro a cuadro', () => nueva());
      const rejillaPropias = h('div', { class: 'an-rejilla' });
      const cuentaPropias = h('span', { class: 'mono an-cuenta' });
      function pintarPropias() {
        for (let k = minis.length - 1; k >= 0; k--) if (rejillaPropias.contains(minis[k].cv)) minis.splice(k, 1);
        rejillaPropias.innerHTML = '';
        biblioteca.forEach(a => rejillaPropias.append(tarjeta(a.nombre, () => ({ cuadros: a.cuadros, ms: a.retrasoMs }), () => elegir({ tipo: 'propia', anim: a }), 'p:' + a.id)));
        rejillaPropias.append(zona, nuevaB);
        cuentaPropias.textContent = biblioteca.length;
        marcarGaleria();
      }
      const rejillaEfectos = h('div', { class: 'an-rejilla' }, efectos.map(e => tarjeta(e.nombre, () => ({ cuadros: cuadrosEfecto(e.id, paramsDe(e.id)), ms: MS_EFECTO }), () => elegir({ tipo: 'efecto', id: e.id }), 'e:' + e.id)));
      const galeria = h('nav', { class: 'an-galeria', 'aria-label': 'Animaciones' },
        h('section', { class: 'an-grupo' }, h('div', { class: 'an-grupo-cabeza' }, h('h2', {}, 'Mis animaciones'), cuentaPropias), rejillaPropias),
        h('section', { class: 'an-grupo' }, h('div', { class: 'an-grupo-cabeza' }, h('h2', {}, 'Efectos'), h('span', { class: 'mono an-cuenta' }, efectos.length)), rejillaEfectos),
        archivo);

      function elegir(nuevo) {
        sel = nuevo;
        actual = 0; ultimo = performance.now(); reproduciendo = true; historial.length = 0;
        elegirTecla = false; tk.classList.remove('eligiendo');
        if (esEfecto() && editando) cerrarEditor();
        guardarLocal('yk-anim-sel', claveSel());
        marcarGaleria(); pintarCabeza(); pintarAjustes(); botonPlay();
        if (editando) pintarLinea(); else pintarCuadro();
        actualizarTeclado();
      }

      function nueva() {
        const a = { id: nuevaId(), nombre: 'Animación nueva', retrasoMs: 100, cuadros: [Anim.vacio()] };
        biblioteca.unshift(a); guardar(); pintarPropias();
        elegir({ tipo: 'propia', anim: a }); abrirEditor();
      }

      async function importar(f) {
        if (!f) return;
        zona.classList.add('cargando'); zona.disabled = true;
        try {
          let r, nombre = f.name.replace(/\.[^.]+$/, '');
          if (/json$/i.test(f.name)) { const j = Anim.normalizar(JSON.parse(await f.text())); r = j; nombre = j.nombre || nombre; }
          else if (/gif$|webp$|apng$|png$/i.test(f.type) && 'ImageDecoder' in window) r = await decodificarGif(f, limites.cuadrosMax);
          else if (f.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|ogv)$/i.test(f.name)) r = await decodificarVideo(f, Math.min(90, limites.cuadrosMax));
          else r = await decodificarImagen(f);
          const a = Anim.ajustarALimites({ nombre, retrasoMs: r.retrasoMs, cuadros: r.cuadros }, limites);
          a.id = nuevaId();
          biblioteca.unshift(a); guardar(); pintarPropias(); elegir({ tipo: 'propia', anim: a });
          App.aviso('Importado: ' + a.cuadros.length + (a.cuadros.length === 1 ? ' cuadro' : ' cuadros'));
        } catch (e) { App.aviso(e.message || 'No se pudo importar', true); }
        finally { zona.classList.remove('cargando'); zona.disabled = false; }
      }
      archivo.addEventListener('change', () => { const f = archivo.files[0]; archivo.value = ''; importar(f); });
      galeria.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); zona.classList.add('encima'); } });
      galeria.addEventListener('dragleave', e => { if (!galeria.contains(e.relatedTarget)) zona.classList.remove('encima'); });
      galeria.addEventListener('drop', e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); zona.classList.remove('encima'); importar(e.dataTransfer.files[0]); });

      const titulo = h('h2', { class: 'an-titulo' });
      const meta = h('span', { class: 'mono an-meta' });
      const chipPuesto = h('span', { class: 'chip chip-vivo an-chip' }, h('span', { class: 'punto si' }), 'En tu teclado');
      const textoEditar = h('span', {}, 'Editar cuadros');
      const botonEditar = h('button', { class: 'boton chico an-sec', type: 'button', 'aria-pressed': 'false', onclick: () => editar() }, App.svg(ICO.editar), textoEditar);
      const botonFijar = h('button', { class: 'boton chico an-sec', type: 'button', onclick: () => fijar() }, App.svg(ICO.fijar), h('span', {}, 'Fijar cuadro como imagen'));
      function pintarCabeza() {
        titulo.textContent = nombreSel();
        const n = cuadrosSel().length;
        meta.textContent = esEfecto() ? 'Efecto' : n + (n === 1 ? ' cuadro' : ' cuadros');
        textoEditar.textContent = editando ? 'Cerrar editor' : 'Editar cuadros';
        botonEditar.setAttribute('aria-pressed', editando ? 'true' : 'false');
        botonEditar.title = esEfecto() ? 'Crea una copia editable en Mis animaciones' : '';
      }

      const textoPoner = h('span', {}, 'Poner en mi teclado');
      const botonPoner = h('button', { class: 'boton primario an-poner', type: 'button', onclick: () => alternarPoner() }, App.svg(ICO.teclado), textoPoner);
      function pintarPoner() {
        textoPoner.textContent = puesto ? 'Quitar de mi teclado' : 'Poner en mi teclado';
        botonPoner.classList.toggle('primario', !puesto);
        botonPoner.classList.toggle('puesto', puesto);
        chipPuesto.classList.toggle('si', puesto);
      }
      async function alternarPoner() {
        if (puesto) return quitar();
        botonPoner.disabled = true;
        try { await enviar(); puesto = true; } catch (e) { }
        finally { botonPoner.disabled = false; pintarPoner(); pintarEspejo(); }
      }
      const canalSel = h('select', { class: 'campo an-canal-sel' }, [['color', 'Un color'], ['barras0', 'Barras hacia arriba'], ['barras1', 'Barras desde el centro'], ['barras2', 'Barras desde la izquierda']].map(([v, n]) => h('option', { value: v, selected: v === canal }, n)));
      canalSel.addEventListener('change', () => {
        canal = canalSel.value; guardarLocal('yk-anim-canal2', canal);
        if (puesto) { clearTimeout(enviarT); enviar().catch(() => { }); }
      });
      canalSel.setAttribute('aria-label', 'Cómo lo muestra tu teclado');

      function dialogoFijar() {
        return new Promise(res => {
          const cuadro = (cuadrosSel()[actual] || Anim.vacio()).slice();
          const cv = h('canvas', { class: 'an-fijar-mini', width: 744, height: 260 });
          miniatura(cv, cuadro, d);
          const dlg = h('dialog', { class: 'dialogo an-fijar' },
            h('h3', {}, 'Fijar cuadro como imagen'),
            h('p', {}, 'Se guarda en tu teclado y se queda aunque cierres Yokeyz.'),
            cv,
            h('div', { class: 'an-fijar-num' }, [1, 2, 3, 4, 5].map(n => h('button', { class: 'boton', type: 'button', 'aria-label': 'Imagen ' + n, onclick: () => cerrar(n - 1) }, String(n)))),
            h('div', { class: 'pie' }, h('button', { class: 'boton', type: 'button', onclick: () => cerrar(-1) }, 'Cancelar')));
          function cerrar(capa) { dlg.close(); dlg.remove(); res(capa >= 0 ? { capa, cuadro } : null); }
          dlg.addEventListener('cancel', e => { e.preventDefault(); cerrar(-1); });
          document.body.append(dlg);
          dlg.showModal();
          dlg.querySelector('.an-fijar-num .boton').focus();
        });
      }
      async function fijar() {
        const r = await dialogoFijar();
        if (!r) return;
        await quitar();
        try {
          await App.llamar('pintar.poner', { capa: r.capa, colores: Anim.normalizarCuadro(r.cuadro) }, { guardar: true });
          App.aviso('Cuadro fijado en la imagen ' + (r.capa + 1));
        } catch (e) { }
      }

      const ajustes = h('div', { class: 'an-ajustes' });
      function pintarAjustes() {
        ajustes.innerHTML = '';
        if (!esEfecto()) {
          const a = sel.anim;
          ajustes.append(App.rango('Tiempo por cuadro', {
            min: Math.max(10, limites.retrasoMinMs), max: Math.min(1000, limites.retrasoMaxMs), paso: 10, valor: a.retrasoMs, formato: x => x + ' ms',
            alMover: x => { a.retrasoMs = x; actualizarTeclado(); }, alCambiar: () => guardar()
          }));
          return;
        }
        const e = efectos.find(x => x.id === sel.id);
        const p = Anim.parametros(e.id, paramsDe(e.id));
        const orden = ['color', 'colores', 'texto', 'tecla', 'opcion', 'numero', 'bool'];
        e.params.slice().sort((x, y) => orden.indexOf(x.tipo) - orden.indexOf(y.tipo)).forEach(par => ajustes.append(campoParam(par, p[par.id], val => {
          if (val === 'elegir' && par.tipo === 'tecla') { elegirTecla = true; tk.classList.add('eligiendo'); App.aviso('Toca una tecla del teclado'); return; }
          paramsDe(e.id)[par.id] = val;
          guardarLocal('yk-anim-efectos', ajustesEf);
          pintarCuadro(); actualizarTeclado();
        })));
      }

      const recordar = () => { historial.push({ anim: sel.anim, cuadros: sel.anim.cuadros.map(c => c.slice()), actual }); if (historial.length > 40) historial.shift(); };
      function deshacer() {
        const e = historial.pop();
        if (!e || esEfecto()) return;
        if (e.anim !== sel.anim) { historial.length = 0; return; }
        sel.anim.cuadros = e.cuadros; actual = Math.min(e.actual, e.cuadros.length - 1);
        pintarLinea(); guardar(); actualizarTeclado();
      }

      const contador = h('span', { class: 'mono an-contador' });
      const play = h('button', { class: 'anim-ico an-play', type: 'button', onclick: () => { reproduciendo = !reproduciendo; botonPlay(); pintarCuadro(); } });
      function botonPlay() {
        play.innerHTML = '';
        play.append(App.svg(reproduciendo ? ICO.pausa : ICO.play));
        play.setAttribute('aria-label', reproduciendo ? 'Pausa' : 'Reproducir');
        play.title = reproduciendo ? 'Pausa (espacio)' : 'Reproducir (espacio)';
      }
      botonPlay();

      const linea = h('div', { class: 'linea-tiempo', role: 'list' });
      let arrastre = -1;
      function mover(de, a) {
        const cs = sel.anim.cuadros;
        if (a < 0 || a >= cs.length || de === a) return;
        recordar();
        const [m] = cs.splice(de, 1);
        cs.splice(a, 0, m);
        actual = a; pintarLinea(); guardar(); actualizarTeclado();
        const b = linea.querySelectorAll('.cuadro')[a];
        if (b) b.focus();
      }
      function pintarLinea() {
        linea.innerHTML = '';
        if (esEfecto()) return;
        sel.anim.cuadros.forEach((c, k) => {
          const cv = h('canvas', { width: 156, height: 62 });
          miniatura(cv, c, d);
          const b = h('button', { class: 'cuadro', type: 'button', draggable: 'true', role: 'listitem', 'aria-label': 'Cuadro ' + (k + 1), title: 'Cuadro ' + (k + 1) + ' · Alt+flechas para mover' }, cv, h('span', { class: 'mono' }, String(k + 1).padStart(2, '0')));
          b.addEventListener('click', () => { reproduciendo = false; botonPlay(); actual = k; pintarCuadro(); });
          b.addEventListener('keydown', e => {
            if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); mover(k, k + (e.key === 'ArrowLeft' ? -1 : 1)); }
            else if (e.key === 'Delete') { e.preventDefault(); actual = k; opCuadro('borrar'); }
          });
          b.addEventListener('dragstart', e => { arrastre = k; b.classList.add('arrastra'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(k)); });
          b.addEventListener('dragend', () => { b.classList.remove('arrastra'); linea.querySelectorAll('.destino').forEach(x => x.classList.remove('destino')); });
          b.addEventListener('dragover', e => { if (arrastre < 0) return; e.preventDefault(); b.classList.toggle('destino', arrastre !== k); });
          b.addEventListener('dragleave', () => b.classList.remove('destino'));
          b.addEventListener('drop', e => { e.preventDefault(); b.classList.remove('destino'); const de = arrastre; arrastre = -1; if (de >= 0 && de !== k) mover(de, k); });
          linea.append(b);
        });
        linea.append(h('button', { class: 'cuadro cuadro-mas', type: 'button', 'aria-label': 'Agregar cuadro', title: 'Agregar cuadro', onclick: () => opCuadro('nuevo') }, App.svg(ICO.mas)));
        pintarCabeza();
        pintarCuadro();
      }
      function refrescarMini(k) {
        const b = linea.querySelectorAll('.cuadro canvas')[k];
        if (b) miniatura(b, sel.anim.cuadros[k], d);
      }
      function opCuadro(op) {
        const cs = sel.anim.cuadros;
        if (op === 'borrar' && cs.length <= 1) return App.aviso('Debe quedar al menos un cuadro', true);
        if ((op === 'nuevo' || op === 'vacio') && cs.length >= limites.cuadrosMax) return App.aviso('Máximo ' + limites.cuadrosMax + ' cuadros', true);
        const vuelta = op === 'ida' ? cs.slice(1, -1).reverse().map(c => c.slice()) : null;
        if (vuelta && cs.length + vuelta.length > limites.cuadrosMax) return App.aviso('Pasaría de ' + limites.cuadrosMax + ' cuadros', true);
        recordar();
        if (op === 'nuevo') { cs.splice(actual + 1, 0, cs[actual].slice()); actual++; }
        if (op === 'vacio') { cs.splice(actual + 1, 0, Anim.vacio()); actual++; }
        if (op === 'borrar') { cs.splice(actual, 1); actual = Math.max(0, Math.min(actual, cs.length - 1)); }
        if (op === 'invertir') { cs.reverse(); actual = cs.length - 1 - actual; }
        if (vuelta) cs.push(...vuelta);
        reproduciendo = false; botonPlay(); pintarLinea(); guardar(); actualizarTeclado();
      }

      async function renombrar() {
        const n = await App.dialogo('Renombrar', null, { campo: sel.anim.nombre, si: 'Guardar' });
        if (!n || !n.trim()) return;
        sel.anim.nombre = n.trim().slice(0, 60); pintarPropias(); pintarCabeza(); guardar();
      }
      function duplicar() {
        const a = copiar(sel.anim); a.id = nuevaId(); a.nombre = sel.anim.nombre + ' (copia)';
        biblioteca.splice(biblioteca.indexOf(sel.anim) + 1, 0, a); guardar(); pintarPropias(); elegir({ tipo: 'propia', anim: a });
      }
      async function borrar() {
        const a = sel.anim;
        if (!(await App.dialogo('¿Borrar «' + a.nombre + '»?', 'Solo se borra de esta PC.', { si: 'Borrar', peligro: true }))) return;
        biblioteca.splice(biblioteca.indexOf(a), 1); guardar(); cerrarEditor(); pintarPropias();
        elegir(biblioteca.length ? { tipo: 'propia', anim: biblioteca[0] } : { tipo: 'efecto', id: 'arcoiris' });
      }
      function exportar() {
        const a = sel.anim;
        const blob = new Blob([JSON.stringify({ nombre: a.nombre, retrasoMs: a.retrasoMs, cuadros: a.cuadros })], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const enlace = h('a', { href: url, download: (a.nombre.replace(/[^\w\- ]+/g, '') || 'animacion') + '.yokeyz.json' });
        document.body.append(enlace); enlace.click(); enlace.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }

      const selColor = App.selectorColor(color, c => { color = c; if (herramienta === 2) { herramienta = 0; herr.elegir(0); } }, { muestras: App.MUESTRAS.slice(0, 7) });
      const herr = App.segmentado(['Pincel', 'Cubeta', 'Borrar'], 0, i => { herramienta = i; }, true);
      const ceb = boIco('cebolla', 'Ver cuadro anterior', () => { cebolla = !cebolla; ceb.setAttribute('aria-pressed', cebolla); pintarCuadro(); }, 'alternar');
      ceb.setAttribute('aria-pressed', 'false');
      const editor = h('div', { class: 'bloque an-editor', hidden: true },
        h('div', { class: 'an-editor-cabeza' },
          play, contador,
          h('span', { class: 'anim-sep' }),
          boIco('duplicar', 'Duplicar cuadro', () => opCuadro('nuevo')), boIco('vacio', 'Cuadro vacío', () => opCuadro('vacio')), boIco('ida', 'Ida y vuelta', () => opCuadro('ida')), boIco('invertir', 'Invertir orden', () => opCuadro('invertir')), boIco('borrar', 'Borrar cuadro', () => opCuadro('borrar'), 'peligro'),
          h('span', { class: 'anim-hueco' }),
          boIco('renombrar', 'Renombrar animación', () => renombrar()), boIco('duplicar', 'Duplicar animación', duplicar), boIco('exportar', 'Exportar', exportar), boIco('borrar', 'Borrar animación', () => borrar(), 'peligro')),
        h('div', { class: 'anim-pintar' }, selColor, h('span', { class: 'anim-sep' }), herr, h('span', { class: 'anim-pintar-fin' }, ceb, boIco('deshacer', 'Deshacer (Ctrl+Z)', deshacer))),
        linea);

      function abrirEditor() {
        if (esEfecto()) return;
        editando = true; editor.hidden = false; tk.classList.add('editando');
        pintarLinea(); pintarCabeza();
      }
      function cerrarEditor() {
        editando = false; editor.hidden = true; tk.classList.remove('editando');
        cebolla = false; ceb.setAttribute('aria-pressed', 'false');
        reproduciendo = true; botonPlay(); pintarCabeza(); pintarCuadro();
      }
      function editar() {
        if (!esEfecto()) return editando ? cerrarEditor() : abrirEditor();
        const e = efectos.find(x => x.id === sel.id);
        const a = { id: nuevaId(), nombre: e.nombre, retrasoMs: MS_EFECTO, cuadros: cuadrosSel().map(c => c.slice()), gen: { efecto: e.id, params: copiar(paramsDe(e.id)) } };
        biblioteca.unshift(a); guardar(); pintarPropias();
        elegir({ tipo: 'propia', anim: a }); abrirEditor();
        App.aviso('Copia editable en Mis animaciones');
      }

      const teclas = e => {
        if (!editando || e.target.closest('input, textarea, select, [contenteditable], dialog')) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); deshacer(); }
        else if (e.key === ' ' && !e.target.closest('button, [role="button"]')) { e.preventDefault(); reproduciendo = !reproduciendo; botonPlay(); pintarCuadro(); }
      };
      document.addEventListener('keydown', teclas);
      limpiar.push(() => document.removeEventListener('keydown', teclas));

      v.append(h('div', { class: 'an' },
        galeria,
        h('div', { class: 'an-centro' },
          h('div', { class: 'heroe an-heroe' },
            h('div', { class: 'an-cabeza' }, h('div', { class: 'an-nombre' }, titulo, meta, chipPuesto), h('div', { class: 'an-secundarias' }, botonEditar, botonFijar)),
            tk,
            h('div', { class: 'an-pie' }, botonPoner, canalSel, espejoCaja, h('p', { class: 'an-nota' }, 'Tu teclado no puede pintarla tecla por tecla. Un color: todo el teclado sigue los colores que pasan por el centro. Barras: usa los colores arcoíris fijos del teclado. Solo con Yokeyz abierto.'))),
          editor,
          ajustes)));

      pintarPropias(); pintarCabeza(); pintarAjustes(); pintarPoner(); pintarCuadro();
      limpiar.push(() => {
        clearTimeout(guardarT); clearTimeout(enviarT);
        if (puesto) { puesto = false; App.llamar('vivo.animacion', { activo: false }).catch(() => { }); }
        vista.destruir();
        App.llamar('datos.guardar', { nombre: 'animaciones', valor: biblioteca }, { silencio: true }).catch(() => { });
      });
    },
    desmontar() { limpiar.forEach(f => { try { f(); } catch (e) { console.error(e); } }); limpiar = []; }
  };
})();
