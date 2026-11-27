(function () {
  const { h } = App;
  const NEGRO = '#000000';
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
    subir: '<path d="M7 5.5v13l11-6.5z"/>'
  };
  let limpiar = [];
  const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  const activos = new Set();
  function animarEnHover(disparador, canvas, d, fuente, quieto) {
    let raf = 0, t0 = 0, cs = null, k0 = -1;
    const paso = t => {
      raf = requestAnimationFrame(paso);
      const k = Math.floor((t - t0) / cs.ms) % cs.cuadros.length;
      if (k !== k0) { k0 = k; miniatura(canvas, cs.cuadros[k], d); }
    };
    const parar = () => { if (!raf) return; cancelAnimationFrame(raf); raf = 0; activos.delete(parar); miniatura(canvas, quieto(), d); };
    const iniciar = () => {
      if (raf || reducido()) return;
      cs = fuente();
      if (!cs.cuadros.length) return;
      t0 = performance.now(); k0 = -1; raf = requestAnimationFrame(paso); activos.add(parar);
    };
    disparador.addEventListener('pointerenter', iniciar);
    disparador.addEventListener('pointerleave', parar);
    disparador.addEventListener('focus', iniciar);
    disparador.addEventListener('blur', parar);
    miniatura(canvas, quieto(), d);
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
      pastilla.esColor = true;
      return pastilla;
    }
    if (p.tipo === 'opcion') {
      const i = Math.max(0, p.opciones.findIndex(o => o[0] === valor));
      return h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), App.segmentado(p.opciones.map(o => o[1]), i, k => alCambiar(p.opciones[k][0]), true));
    }
    if (p.tipo === 'texto') {
      const inp = h('input', { class: 'campo campo-ancho', value: valor || '', maxlength: 40, 'aria-label': p.nombre, spellcheck: 'false' });
      inp.addEventListener('input', () => alCambiar(inp.value));
      return h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), inp);
    }
    if (p.tipo === 'colores') {
      let lista = (valor || []).slice();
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
      const b = App.boton(valor >= 0 ? 'Tecla elegida' : 'Centro', () => alCambiar('elegir'), 'chico');
      return h('div', { class: 'control control-linea' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), b);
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
    ayuda: 'Tu R85HE no guarda animaciones propias: se reproducen en vivo con Yokeyz abierto, o fija un cuadro como imagen.',
    async montar(v, acciones) {
      const d = App.modelo();
      const limites = await App.llamar('anim.limites').catch(() => ({ cuadrosMax: 255, retrasoMinMs: 10, retrasoMaxMs: 5000 }));
      let biblioteca = await App.llamar('datos.leer', { nombre: 'animaciones' }).catch(() => null);
      if (!Array.isArray(biblioteca) || !biblioteca.length) {
        biblioteca = [
          { id: nuevaId(), nombre: 'Pulso WASD', retrasoMs: 50, cuadros: Anim.generar('wasd', {}, 48), gen: { efecto: 'wasd', params: {} } },
          { id: nuevaId(), nombre: 'Aurora', retrasoMs: 60, cuadros: Anim.generar('aurora', {}, 48), gen: { efecto: 'aurora', params: {} } },
          { id: nuevaId(), nombre: 'Matrix', retrasoMs: 50, cuadros: Anim.generar('matrix', {}, 60), gen: { efecto: 'matrix', params: {} } },
          { id: nuevaId(), nombre: 'Hola', retrasoMs: 70, cuadros: Anim.generar('texto', { texto: 'HOLA' }, 64), gen: { efecto: 'texto', params: { texto: 'HOLA' } } }
        ];
      }
      let anim = biblioteca[0];
      let enVivo = false, canalVivo = 'barras';
      const dm = App.modelo();
      const esTecla = new Set(dm.teclas.map(t => t.i));
      const brilloDe = x => { const n = parseInt(x.slice(1), 16); return Math.max(n >> 16 & 255, n >> 8 & 255, n & 255) / 255; };
      function simular(cuadro, canal) {
        const salida = Anim.vacio();
        if (canal === 'color') {
          let r = 0, g = 0, b = 0;
          dm.teclas.forEach(t => { const n = parseInt((cuadro[t.i] || '#000000').slice(1), 16); r += n >> 16 & 255; g += n >> 8 & 255; b += n & 255; });
          const k = dm.teclas.length || 1, mx = Math.max(r, g, b) / k;
          const f = mx > 0 ? Math.min(2.2, 255 / mx) : 1;
          const hex = Anim.aHex([r / k * f, g / k * f, b / k * f]);
          dm.teclas.forEach(t => { salida[t.i] = hex; });
          return salida;
        }
        const ahora = performance.now() / 1000;
        for (let k = 0; k < 8; k++) {
          const a = Math.floor(k * 21 / 8), z = Math.max(a + 1, Math.floor((k + 1) * 21 / 8));
          let mejor = 0;
          for (let col = a; col < z; col++) {
            let s = 0, n = 0;
            for (let fila = 0; fila < 6; fila++) { const i = col * 6 + fila; if (!esTecla.has(i)) continue; s += brilloDe(cuadro[i] || '#000000'); n++; }
            if (n) mejor = Math.max(mejor, s / n);
          }
          const filas = Math.round(Math.min(1, mejor) * 6);
          const hex = Anim.aHex(Anim.hsv((k / 8 + ahora * 0.15) % 1, 1, 1));
          for (let col = a; col < z; col++) for (let fila = 0; fila < 6; fila++) if (5 - fila < filas && esTecla.has(col * 6 + fila)) salida[col * 6 + fila] = hex;
        }
        return salida;
      }
      let actual = 0, reproduciendo = true, velocidad = 1, cebolla = false, color = '#ffffff', herramienta = 0;
      let modoGen = false, gen = anim.gen ? JSON.parse(JSON.stringify(anim.gen)) : { efecto: 'arcoiris', params: {} };
      let nGen = Math.min(anim.cuadros.length || 48, limites.cuadrosMax);
      let elegirTecla = false;
      const historial = [];

      let guardarT = 0;
      const guardar = () => { clearTimeout(guardarT); guardarT = setTimeout(() => App.llamar('datos.guardar', { nombre: 'animaciones', valor: biblioteca }, { silencio: true }).catch(() => { }), 600); };
      const recordar = () => { historial.push({ anim, cuadros: anim.cuadros.map(c => c.slice()), actual }); if (historial.length > 40) historial.shift(); };
      function deshacer() {
        const e = historial.pop();
        if (!e) return;
        if (e.anim !== anim) { historial.length = 0; return; }
        anim.cuadros = e.cuadros; actual = Math.min(e.actual, anim.cuadros.length - 1);
        modoGen = false; pintarModo(); pintarLinea(); pintarBiblioteca(); guardar();
      }

      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, {
        datos: d, alTocar: (i, tipo) => {
          if (elegirTecla) { gen.params.origen = i; elegirTecla = false; tk.classList.remove('eligiendo'); pintarGenerador(); recalcular(); App.aviso('Origen elegido'); return; }
          if (modoGen) { modoGen = false; pintarModo(); }
          if (tipo === 'inicio') recordar();
          reproduciendo = false; botonPlay();
          const c = anim.cuadros[actual];
          if (herramienta === 1) { if (tipo === 'inicio') anim.cuadros[actual] = Anim.rellenar(c, i, color); }
          else c[i] = herramienta === 2 ? NEGRO : color;
          pintarCuadro(); refrescarMini(actual); guardar();
        }
      });

      const contador = h('span', { class: 'mono contador' });
      const play = h('button', { class: 'redondo play', type: 'button', onclick: () => { reproduciendo = !reproduciendo; botonPlay(); } });
      function botonPlay() {
        play.innerHTML = '';
        play.append(App.svg(reproduciendo ? '<path d="M9 5.5v13M15 5.5v13"/>' : '<path d="M8 5.5v13l10.5-6.5z"/>'));
        play.setAttribute('aria-label', reproduciendo ? 'Pausa' : 'Reproducir');
        play.title = reproduciendo ? 'Pausa (espacio)' : 'Reproducir (espacio)';
        play.classList.toggle('pausado', !reproduciendo);
      }
      botonPlay();

      let previaGen = [];
      const cuadrosVisibles = () => modoGen ? previaGen : anim.cuadros;
      function pintarCuadro() {
        const cs = cuadrosVisibles();
        if (!cs.length) { vista.pintar([]); contador.textContent = '00 / 00'; return; }
        actual = Math.min(actual, cs.length - 1);
        let c = cs[actual];
        if (cebolla && !modoGen && !reproduciendo && actual > 0) c = Anim.cebolla(c, cs[actual - 1], 0.3);
        vista.pintar(enVivo ? simular(c, canalVivo) : c);
        contador.textContent = String(actual + 1).padStart(2, '0') + ' / ' + String(cs.length).padStart(2, '0');
        const botones = linea.querySelectorAll('.cuadro:not(.cuadro-mas)');
        botones.forEach((x, k) => { const si = k === actual && !modoGen; x.classList.toggle('activo', si); x.setAttribute('aria-current', si ? 'true' : 'false'); });
        const b = botones[actual];
        if (b && !modoGen) {
          const l = b.offsetLeft, r = l + b.offsetWidth;
          if (l < linea.scrollLeft || r > linea.scrollLeft + linea.clientWidth) linea.scrollLeft = l - 12;
        }
      }

      let raf = 0, ultimo = 0;
      function bucle(t) {
        raf = requestAnimationFrame(bucle);
        const cs = cuadrosVisibles();
        const espera = (modoGen ? gen.retraso || anim.retrasoMs : anim.retrasoMs) / velocidad;
        if (reproduciendo && cs.length && t - ultimo >= espera) { ultimo = t; actual = (actual + 1) % cs.length; pintarCuadro(); }
      }
      raf = requestAnimationFrame(bucle);
      limpiar.push(() => cancelAnimationFrame(raf));

      const linea = h('div', { class: 'linea-tiempo', role: 'list' });
      const cuentaCuadros = h('span', { class: 'mono tenue linea-cuenta' });
      let arrastre = -1;
      function mover(de, a) {
        if (a < 0 || a >= anim.cuadros.length || de === a) return;
        recordar();
        const [m] = anim.cuadros.splice(de, 1);
        anim.cuadros.splice(a, 0, m);
        actual = a; pintarLinea(); pintarBiblioteca(); guardar();
        const b = linea.querySelectorAll('.cuadro')[a];
        if (b) b.focus();
      }
      function pintarLinea() {
        linea.innerHTML = '';
        anim.cuadros.forEach((c, k) => {
          const cv = h('canvas', { width: 156, height: 62 });
          miniatura(cv, c, d);
          const b = h('button', { class: 'cuadro', type: 'button', draggable: 'true', role: 'listitem', 'aria-label': 'Cuadro ' + (k + 1), title: 'Cuadro ' + (k + 1) + ' · Alt+flechas para mover' }, cv, h('span', { class: 'mono' }, String(k + 1).padStart(2, '0')));
          b.addEventListener('click', () => { modoGen = false; reproduciendo = false; botonPlay(); actual = k; pintarCuadro(); pintarModo(); });
          b.addEventListener('keydown', e => {
            if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); mover(k, k + (e.key === 'ArrowLeft' ? -1 : 1)); }
            else if (e.key === 'Delete') { e.preventDefault(); actual = k; opCuadro('borrar'); }
          });
          b.addEventListener('dragstart', e => { arrastre = k; b.classList.add('arrastra'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(k)); });
          b.addEventListener('dragend', () => { b.classList.remove('arrastra'); linea.querySelectorAll('.destino').forEach(x => x.classList.remove('destino')); });
          b.addEventListener('dragover', e => { if (arrastre < 0) return; e.preventDefault(); b.classList.toggle('destino', arrastre !== k); });
          b.addEventListener('dragleave', () => b.classList.remove('destino'));
          b.addEventListener('drop', e => {
            e.preventDefault(); b.classList.remove('destino');
            const de = arrastre; arrastre = -1;
            if (de >= 0 && de !== k) mover(de, k);
          });
          linea.append(b);
        });
        linea.append(h('button', { class: 'cuadro cuadro-mas', type: 'button', 'aria-label': 'Agregar cuadro', title: 'Agregar cuadro', onclick: () => opCuadro('nuevo') }, App.svg(ICO.mas)));
        cuentaCuadros.textContent = anim.cuadros.length + ' / ' + limites.cuadrosMax;
        pintarCuadro();
      }
      function refrescarMini(k) {
        const b = linea.querySelectorAll('.cuadro canvas')[k];
        if (b) miniatura(b, anim.cuadros[k], d);
      }
      function opCuadro(op) {
        const cs = anim.cuadros;
        if (op === 'borrar' && cs.length <= 1) return App.aviso('Debe quedar al menos un cuadro', true);
        if ((op === 'nuevo' || op === 'vacio') && cs.length >= limites.cuadrosMax) return App.aviso('Máximo ' + limites.cuadrosMax + ' cuadros', true);
        const vuelta = op === 'ida' ? cs.slice(1, -1).reverse().map(c => c.slice()) : null;
        if (vuelta && cs.length + vuelta.length > limites.cuadrosMax) return App.aviso('Pasaría de ' + limites.cuadrosMax + ' cuadros', true);
        recordar();
        if (op === 'nuevo') { cs.splice(actual + 1, 0, cs.length ? cs[actual].slice() : Anim.vacio()); actual = Math.min(actual + 1, cs.length - 1); }
        if (op === 'vacio') { cs.splice(actual + 1, 0, Anim.vacio()); actual++; }
        if (op === 'borrar') { cs.splice(actual, 1); actual = Math.max(0, Math.min(actual, cs.length - 1)); }
        if (op === 'invertir') { cs.reverse(); actual = cs.length - 1 - actual; }
        if (vuelta) cs.push(...vuelta);
        modoGen = false; reproduciendo = false; botonPlay(); pintarModo(); pintarLinea(); pintarBiblioteca(); guardar();
      }

      const listaBib = h('ul', { class: 'filas biblioteca' });
      function pintarBiblioteca() {
        activos.forEach(f => f());
        listaBib.innerHTML = '';
        biblioteca.forEach(a => {
          const cv = h('canvas', { width: 132, height: 52 });
          const b = h('button', { class: 'bib-item', type: 'button', 'aria-current': a === anim ? 'true' : 'false', onclick: () => abrir(a) }, cv,
            h('span', { class: 'bib-texto' }, h('span', { class: 'nombre' }, a.nombre), h('span', { class: 'tenue mono' }, a.cuadros.length + ' · ' + a.retrasoMs + ' ms')));
          animarEnHover(b, cv, d, () => ({ cuadros: a.cuadros, ms: Math.max(30, a.retrasoMs) }), () => representativo(a.cuadros));
          listaBib.append(h('li', { class: a === anim ? 'activa' : '' }, b));
        });
      }
      function abrir(a) {
        anim = a; actual = 0; modoGen = false; reproduciendo = true; historial.length = 0;
        gen = a.gen ? JSON.parse(JSON.stringify(a.gen)) : { efecto: 'arcoiris', params: {} };
        nGen = Math.min(a.cuadros.length || 48, limites.cuadrosMax);
        cuadrosGen.poner(nGen);
        retraso.poner(a.retrasoMs); botonPlay(); pintarBiblioteca(); pintarLinea(); pintarGenerador(); pintarModo();
      }
      async function nueva() {
        const nombre = await App.dialogo('Nueva animación', null, { campo: 'Mi animación', si: 'Crear' });
        if (!nombre || !nombre.trim()) return;
        const a = { id: nuevaId(), nombre: nombre.trim(), retrasoMs: 80, cuadros: Anim.generar(gen.efecto, gen.params, 32), gen: JSON.parse(JSON.stringify(gen)) };
        biblioteca.unshift(a); abrir(a); guardar();
      }
      async function renombrar() {
        const n = await App.dialogo('Renombrar', null, { campo: anim.nombre, si: 'Guardar' });
        if (!n || !n.trim()) return;
        anim.nombre = n.trim().slice(0, 60); pintarBiblioteca(); pintarModo(); guardar();
      }
      function duplicar() {
        const a = JSON.parse(JSON.stringify(anim)); a.id = nuevaId(); a.nombre = anim.nombre + ' (copia)';
        biblioteca.splice(biblioteca.indexOf(anim) + 1, 0, a); abrir(a); guardar();
      }
      async function borrar() {
        if (!(await App.dialogo('¿Borrar «' + anim.nombre + '»?', 'Solo se borra de esta PC.', { si: 'Borrar', peligro: true }))) return;
        biblioteca.splice(biblioteca.indexOf(anim), 1);
        if (!biblioteca.length) biblioteca.push({ id: nuevaId(), nombre: 'Arcoíris', retrasoMs: 80, cuadros: Anim.generar('arcoiris', {}, 32), gen: { efecto: 'arcoiris', params: {} } });
        abrir(biblioteca[0]); guardar();
      }
      function exportar() {
        const blob = new Blob([JSON.stringify({ nombre: anim.nombre, retrasoMs: anim.retrasoMs, cuadros: anim.cuadros })], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = h('a', { href: url, download: (anim.nombre.replace(/[^\w\- ]+/g, '') || 'animacion') + '.yokeyz.json' });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }

      const archivo = h('input', { type: 'file', accept: '.json,image/*,video/*', hidden: true });
      const zona = h('button', { class: 'anim-importar', type: 'button', onclick: () => archivo.click() },
        App.svg(ICO.importar), h('span', { class: 'anim-importar-t' }, 'Importar'), h('span', { class: 'tenue' }, 'GIF, video o imagen'));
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
          biblioteca.unshift(a); abrir(a); guardar();
          App.aviso('Importado: ' + a.cuadros.length + (a.cuadros.length === 1 ? ' cuadro' : ' cuadros'));
        } catch (e) { App.aviso(e.message || 'No se pudo importar', true); }
        finally { zona.classList.remove('cargando'); zona.disabled = false; }
      }
      archivo.addEventListener('change', () => { const f = archivo.files[0]; archivo.value = ''; importar(f); });
      zona.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); zona.classList.add('encima'); } });
      zona.addEventListener('dragleave', () => zona.classList.remove('encima'));
      zona.addEventListener('drop', e => { e.preventDefault(); zona.classList.remove('encima'); importar(e.dataTransfer.files[0]); });

      const retraso = App.rango('Tiempo por cuadro', { min: Math.max(10, limites.retrasoMinMs), max: Math.min(1000, limites.retrasoMaxMs), paso: 10, valor: anim.retrasoMs, formato: x => x + ' ms', alMover: x => { anim.retrasoMs = x; gen.retraso = x; }, alCambiar: () => { pintarBiblioteca(); guardar(); } });
      const velPrev = App.segmentado(['½×', '1×', '2×'], 1, i => { velocidad = [0.5, 1, 2][i]; }, true);

      const selColor = App.selectorColor(color, c => { color = c; if (herramienta === 2) { herramienta = 0; herr.elegir(0); } }, { muestras: App.MUESTRAS.slice(1, 7) });
      const herr = App.segmentado(['Pincel', 'Cubeta', 'Borrar'], 0, i => { herramienta = i; }, true);
      const ceb = boIco('cebolla', 'Ver cuadro anterior', () => { cebolla = !cebolla; ceb.setAttribute('aria-pressed', cebolla); pintarCuadro(); }, 'alternar');
      ceb.setAttribute('aria-pressed', 'false');
      const barraPintar = h('div', { class: 'anim-pintar' }, selColor, h('span', { class: 'anim-sep' }), herr, h('span', { class: 'anim-pintar-fin' }, ceb, boIco('deshacer', 'Deshacer (Ctrl+Z)', deshacer)));

      const efectos = Anim.listaEfectos();
      const cacheGen = new Map();
      const cuadrosDe = (id, params) => { const k = id + JSON.stringify(params || {}); if (!cacheGen.has(k)) { if (cacheGen.size > 40) cacheGen.clear(); cacheGen.set(k, Anim.generar(id, params || {}, 36)); } return cacheGen.get(k); };
      const selEfecto = h('div', { class: 'efectos', role: 'listbox', 'aria-label': 'Efectos' });
      const formGen = h('div', { class: 'form-gen' });
      const cuadrosGen = App.rango('Cuadros', { min: 2, max: limites.cuadrosMax, valor: nGen, alMover: x => { nGen = x; recalcular(); } });
      let recalcT = 0;
      function recalcular() {
        clearTimeout(recalcT);
        recalcT = setTimeout(() => {
          previaGen = Anim.generar(gen.efecto, gen.params, nGen);
          if (!modoGen) { modoGen = true; pintarModo(); }
          reproduciendo = true; botonPlay(); actual = 0; pintarCuadro();
          const sel = selEfecto.querySelector('[aria-selected="true"] canvas');
          if (sel) miniatura(sel, Anim.cuadro(gen.efecto, gen.params, 0.35), d);
        }, 60);
      }
      function pintarGenerador() {
        selEfecto.innerHTML = '';
        efectos.forEach(e => {
          const cv = h('canvas', { width: 216, height: 84 });
          const elegido = e.id === gen.efecto;
          const b = h('button', { class: 'efecto', type: 'button', role: 'option', 'aria-selected': elegido ? 'true' : 'false', onclick: () => { if (gen.efecto === e.id) return; gen = { efecto: e.id, params: {}, retraso: gen.retraso }; pintarGenerador(); recalcular(); } }, cv, h('span', {}, e.nombre));
          const params = () => (e.id === gen.efecto ? gen.params : {});
          animarEnHover(b, cv, d, () => ({ cuadros: cuadrosDe(e.id, params()), ms: 55 }), () => Anim.cuadro(e.id, params(), 0.35));
          selEfecto.append(b);
        });
        formGen.innerHTML = '';
        const e = efectos.find(x => x.id === gen.efecto) || efectos[0];
        const p = Anim.parametros(e.id, gen.params);
        let colores = null;
        e.params.forEach(par => {
          const campo = campoParam(par, p[par.id], val => {
            if (val === 'elegir' && par.tipo === 'tecla') { elegirTecla = true; tk.classList.add('eligiendo'); App.aviso('Toca una tecla del teclado'); return; }
            gen.params[par.id] = val; recalcular();
          });
          if (campo.esColor) { if (!colores) { colores = h('div', { class: 'gen-colores' }); formGen.append(colores); } colores.append(campo); }
          else formGen.append(campo);
        });
      }
      function aplicar(alFinal) {
        const nuevos = Anim.generar(gen.efecto, gen.params, nGen);
        if (alFinal && anim.cuadros.length + nuevos.length > limites.cuadrosMax) return App.aviso('Pasaría de ' + limites.cuadrosMax + ' cuadros', true);
        recordar();
        if (alFinal) anim.cuadros.push(...nuevos);
        else anim.cuadros = nuevos;
        anim.gen = JSON.parse(JSON.stringify(gen));
        modoGen = false; actual = 0; reproduciendo = true; botonPlay(); pintarModo(); pintarLinea(); pintarBiblioteca(); guardar();
        App.aviso(alFinal ? nuevos.length + ' cuadros agregados' : 'Efecto aplicado a «' + anim.nombre + '»');
      }
      const panelGen = h('div', { class: 'bloque gen-panel' },
        h('div', { class: 'bloque-cabeza gen-cabeza' }, h('div', {}, h('h2', {}, 'Generador')), h('span', { class: 'mono tenue' }, efectos.length + ' efectos')),
        selEfecto,
        h('div', { class: 'gen-cuerpo' }, formGen, cuadrosGen),
        h('div', { class: 'gen-pie' }, App.boton('Usar este efecto', () => aplicar(false), 'primario'), App.boton('Agregar al final', () => aplicar(true))));

      const etiquetaModo = h('span', { class: 'chip chip-vivo anim-modo' }, h('span', { class: 'punto si' }), h('span', { class: 'anim-modo-t' }));
      const salirGen = App.boton('Volver a mis cuadros', () => { modoGen = false; actual = 0; pintarModo(); pintarCuadro(); }, 'chico');
      function pintarModo() {
        etiquetaModo.lastChild.textContent = modoGen ? 'Vista previa' : anim.nombre;
        etiquetaModo.classList.toggle('previa', modoGen);
        salirGen.style.display = modoGen ? '' : 'none';
        linea.classList.toggle('apagada', modoGen);
      }

      const canalSel = h('select', { class: 'campo', 'aria-label': 'Cómo se ve en el teclado' }, [['auto', 'Automático'], ['barras', 'Barras'], ['color', 'Todo un color']].map(([v, n]) => h('option', { value: v }, n)));
      const textoVivo = h('span', {}, 'Reproducir en el teclado');
      const vivo = h('button', { class: 'boton primario anim-subir', type: 'button' }, App.svg(ICO.subir), textoVivo);
      const ponerVivo = x => { enVivo = x; pintarCuadro(); vivo.classList.toggle('subiendo', x); textoVivo.textContent = x ? 'Detener en el teclado' : 'Reproducir en el teclado'; };
      vivo.addEventListener('click', async () => {
        if (enVivo) { await App.llamar('vivo.animacion', { activo: false }).catch(() => { }); ponerVivo(false); return; }
        const a = Anim.ajustarALimites(anim, limites);
        try {
          const r = await App.llamar('vivo.animacion', { activo: true, cuadros: a.cuadros, retrasoMs: a.retrasoMs, canal: canalSel.value });
          canalVivo = r && r.canal === 'color' ? 'color' : 'barras';
          ponerVivo(true);
          pintarCuadro();
          App.aviso(canalVivo === 'color' ? 'En vivo: todo el teclado sigue el color de la animación' : 'En vivo: 8 barras arcoíris siguen la animación');
        } catch (e) { }
      });
      limpiar.push(() => { if (enVivo) App.llamar('vivo.animacion', { activo: false }).catch(() => { }); });
      const capaFija = h('select', { class: 'campo', 'aria-label': 'Imagen donde guardar' }, [1, 2, 3, 4, 5].map(n => h('option', { value: n - 1 }, 'Imagen ' + n)));
      const fijar = App.boton('Fijar cuadro', async () => {
        const capa = Number(capaFija.value);
        if (!(await App.dialogo('¿Fijar este cuadro como imagen ' + (capa + 1) + '?', 'Reemplaza esa imagen del teclado por el cuadro que ves. Queda guardada aunque cierres Yokeyz.', { si: 'Fijar' }))) return;
        if (enVivo) { await App.llamar('vivo.animacion', { activo: false }).catch(() => { }); ponerVivo(false); }
        await App.llamar('pintar.poner', { capa, colores: Anim.normalizarCuadro(anim.cuadros[actual] || Anim.vacio()) }, { guardar: true });
        App.aviso('Cuadro fijado en la imagen ' + (capa + 1));
      }, 'chico');
      canalSel.addEventListener('change', async () => { if (enVivo) { vivo.click(); setTimeout(() => vivo.click(), 300); } });
      acciones.append(capaFija, fijar, canalSel, vivo);

      const teclas = e => {
        if (e.target.closest('input, textarea, select, [contenteditable], dialog')) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); deshacer(); }
        else if (e.key === ' ' && !e.target.closest('button, [role="button"]')) { e.preventDefault(); reproduciendo = !reproduciendo; botonPlay(); }
      };
      document.addEventListener('keydown', teclas);
      limpiar.push(() => document.removeEventListener('keydown', teclas));

      v.append(
        h('div', { class: 'anim-rejilla anim' },
          h('div', { class: 'anim-izq' },
            h('div', { class: 'bloque bib-bloque' },
              h('div', { class: 'bloque-cabeza' }, h('div', {}, h('h2', {}, 'Biblioteca')), h('div', { class: 'acciones' }, boIco('mas', 'Nueva animación', nueva, 'contorno'))),
              listaBib,
              h('div', { class: 'bib-acciones' }, boIco('duplicar', 'Duplicar', duplicar), boIco('renombrar', 'Renombrar', renombrar), boIco('exportar', 'Exportar', exportar), boIco('borrar', 'Borrar', borrar, 'peligro')),
              zona, archivo)),
          h('div', { class: 'anim-centro' },
            h('div', { class: 'heroe' },
              h('div', { class: 'heroe-cabeza' }, etiquetaModo, salirGen, h('span', { class: 'anim-hueco' }), contador, play),
              tk, barraPintar,
              h('div', { class: 'anim-controles' }, h('div', { class: 'anim-retraso' }, retraso), velPrev)),
            h('div', { class: 'bloque linea-bloque' },
              h('div', { class: 'bloque-cabeza' }, h('div', { class: 'linea-titulo' }, h('h2', {}, 'Cuadros'), cuentaCuadros), h('div', { class: 'acciones' },
                boIco('duplicar', 'Duplicar cuadro', () => opCuadro('nuevo')), boIco('vacio', 'Cuadro vacío', () => opCuadro('vacio')), boIco('ida', 'Ida y vuelta', () => opCuadro('ida')), boIco('invertir', 'Invertir orden', () => opCuadro('invertir')), boIco('borrar', 'Borrar cuadro', () => opCuadro('borrar'), 'peligro'))),
              linea)),
          h('div', { class: 'anim-der' }, panelGen)));

      pintarBiblioteca(); pintarLinea(); pintarGenerador(); pintarModo();
      limpiar.push(() => { activos.forEach(f => f()); clearTimeout(guardarT); clearTimeout(recalcT); vista.destruir(); App.llamar('datos.guardar', { nombre: 'animaciones', valor: biblioteca }, { silencio: true }).catch(() => { }); });
    },
    desmontar() { limpiar.forEach(f => f()); limpiar = []; }
  };
})();
