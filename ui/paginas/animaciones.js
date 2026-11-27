(function () {
  const { h } = App;
  const NEGRO = '#000000';
  let limpiar = [];

  function miniatura(canvas, cuadro, d) {
    const g = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H);
    const sx = W / d.ancho, sy = H / d.alto;
    for (const t of d.teclas) {
      g.fillStyle = cuadro[t.i] && cuadro[t.i] !== NEGRO ? cuadro[t.i] : 'rgba(128,128,128,.18)';
      g.fillRect(t.x * sx + 0.6, t.y * sy + 0.6, t.w * sx - 1.2, t.h * sy - 1.2);
    }
  }

  function nuevaId() { return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function campoParam(p, valor, alCambiar) {
    if (p.tipo === 'numero') return App.rango(p.nombre, { min: p.min, max: p.max, paso: p.paso, valor, formato: x => (Math.round(x * 100) / 100).toString(), alMover: alCambiar });
    if (p.tipo === 'bool') return App.interruptor(p.nombre, valor, alCambiar);
    if (p.tipo === 'color') return h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), App.selectorColor(valor, alCambiar, { muestras: App.MUESTRAS.slice(0, 6) }));
    if (p.tipo === 'opcion') {
      const i = Math.max(0, p.opciones.findIndex(o => o[0] === valor));
      return h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), App.segmentado(p.opciones.map(o => o[1]), i, k => alCambiar(p.opciones[k][0]), true));
    }
    if (p.tipo === 'texto') {
      const inp = h('input', { class: 'campo campo-ancho', value: valor || '', maxlength: 40 });
      inp.addEventListener('input', () => alCambiar(inp.value));
      return h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), inp);
    }
    if (p.tipo === 'colores') {
      let lista = (valor || []).slice();
      const caja = h('div', { class: 'fila colores-lista' });
      const pinta = () => {
        caja.innerHTML = '';
        lista.forEach((c, k) => {
          const inp = h('input', { type: 'color', value: c });
          inp.addEventListener('input', () => { lista[k] = inp.value; alCambiar(lista.slice()); lab.style.setProperty('--c', inp.value); });
          const lab = h('label', { class: 'selector chico', style: { '--c': c }, title: 'Clic para cambiar' }, inp);
          lab.addEventListener('contextmenu', e => { e.preventDefault(); if (lista.length > 1) { lista.splice(k, 1); alCambiar(lista.slice()); pinta(); } });
          caja.append(lab);
        });
        if (lista.length < 8) caja.append(h('button', { class: 'boton chico redondo-mas', type: 'button', 'aria-label': 'Agregar color', onclick: () => { lista.push('#ffffff'); alCambiar(lista.slice()); pinta(); } }, '+'));
      };
      pinta();
      return h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre), h('span', { class: 'valor tenue' }, 'clic derecho quita')), caja);
    }
    if (p.tipo === 'tecla') {
      const b = App.boton(valor >= 0 ? 'Tecla elegida' : 'Centro del teclado', () => alCambiar('elegir'), 'chico');
      return h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, p.nombre)), b);
    }
    return h('div');
  }

  async function decodificarGif(archivo, max) {
    if (!('ImageDecoder' in window)) throw new Error('Este sistema no puede leer GIF animados');
    const dec = new ImageDecoder({ data: await archivo.arrayBuffer(), type: archivo.type || 'image/gif' });
    await dec.tracks.ready;
    const n = Math.min(dec.tracks.selectedTrack.frameCount, max);
    const cuadros = [], tiempos = [];
    for (let k = 0; k < n; k++) {
      const { image } = await dec.decode({ frameIndex: k });
      const c = new OffscreenCanvas(image.displayWidth, image.displayHeight);
      const g = c.getContext('2d');
      g.drawImage(image, 0, 0);
      cuadros.push(Anim.imagenATeclas(g.getImageData(0, 0, c.width, c.height)));
      tiempos.push((image.duration || 100000) / 1000);
      image.close();
    }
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

  async function decodificarVideo(archivo, n) {
    const url = URL.createObjectURL(archivo);
    const vid = document.createElement('video');
    vid.muted = true; vid.src = url;
    await new Promise((s, f) => { vid.onloadedmetadata = s; vid.onerror = () => f(new Error('No se pudo abrir el video')); });
    const dur = Math.min(vid.duration || 1, 12);
    const c = document.createElement('canvas');
    c.width = 96; c.height = Math.max(8, Math.round(96 * vid.videoHeight / Math.max(1, vid.videoWidth)));
    const g = c.getContext('2d', { willReadFrequently: true });
    const cuadros = [];
    for (let k = 0; k < n; k++) {
      vid.currentTime = dur * k / n;
      await new Promise(s => { vid.onseeked = s; });
      g.drawImage(vid, 0, 0, c.width, c.height);
      cuadros.push(Anim.imagenATeclas(g.getImageData(0, 0, c.width, c.height)));
    }
    URL.revokeObjectURL(url);
    return { cuadros, retrasoMs: Math.round(dur * 1000 / n) };
  }

  Paginas.animaciones = {
    titulo: 'Animaciones',
    ayuda: 'Crea animaciones por tecla y súbelas: se reproducen solas, aunque cierres el programa.',
    async montar(v, acciones) {
      const d = App.modelo();
      const limites = await App.llamar('anim.limites').catch(() => ({ cuadrosMax: 255, retrasoMinMs: 10, retrasoMaxMs: 5000 }));
      let biblioteca = await App.llamar('datos.leer', { nombre: 'animaciones' }).catch(() => null);
      if (!Array.isArray(biblioteca) || !biblioteca.length) {
        biblioteca = [
          { id: nuevaId(), nombre: 'Aurora', retrasoMs: 60, cuadros: Anim.generar('aurora', {}, 48), gen: { efecto: 'aurora', params: {} } },
          { id: nuevaId(), nombre: 'Matrix', retrasoMs: 50, cuadros: Anim.generar('matrix', {}, 60), gen: { efecto: 'matrix', params: {} } },
          { id: nuevaId(), nombre: 'Hola', retrasoMs: 70, cuadros: Anim.generar('texto', { texto: 'HOLA' }, 64), gen: { efecto: 'texto', params: { texto: 'HOLA' } } }
        ];
      }
      let anim = biblioteca[0];
      let actual = 0, reproduciendo = true, velocidad = 1, cebolla = false, color = '#ffffff', herramienta = 0;
      let modoGen = false, gen = anim.gen ? JSON.parse(JSON.stringify(anim.gen)) : { efecto: 'arcoiris', params: {} };
      let nGen = Math.min(anim.cuadros.length || 48, limites.cuadrosMax);
      let elegirTecla = false;

      let guardarT = 0;
      const guardar = () => { clearTimeout(guardarT); guardarT = setTimeout(() => App.llamar('datos.guardar', { nombre: 'animaciones', valor: biblioteca }, { silencio: true }).catch(() => { }), 600); };

      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, {
        datos: d, alTocar: (i, tipo) => {
          if (elegirTecla) { gen.params.origen = i; elegirTecla = false; pintarGenerador(); App.aviso('Origen elegido'); return; }
          if (modoGen) return;
          reproduciendo = false; botonPlay();
          const c = anim.cuadros[actual];
          if (herramienta === 1) { if (tipo === 'inicio') anim.cuadros[actual] = Anim.rellenar(c, i, color); }
          else c[i] = herramienta === 2 ? NEGRO : color;
          pintarCuadro(); refrescarMini(actual); guardar();
        }
      });

      const contador = h('span', { class: 'mono contador' });
      const play = h('button', { class: 'redondo play', type: 'button', 'aria-label': 'Pausa', onclick: () => { reproduciendo = !reproduciendo; botonPlay(); } });
      function botonPlay() {
        play.innerHTML = '';
        play.append(App.svg(reproduciendo ? '<path d="M8 5v14M16 5v14"/>' : '<path d="M7 5v14l12-7z"/>'));
        play.setAttribute('aria-label', reproduciendo ? 'Pausa' : 'Reproducir');
      }
      botonPlay();

      function cuadrosVisibles() { return modoGen ? previaGen : anim.cuadros; }
      let previaGen = [];
      function pintarCuadro() {
        const cs = cuadrosVisibles();
        if (!cs.length) { vista.pintar([]); contador.textContent = '0 / 0'; return; }
        actual = Math.min(actual, cs.length - 1);
        let c = cs[actual];
        if (cebolla && !modoGen && !reproduciendo && actual > 0) c = Anim.cebolla(c, cs[actual - 1], 0.3);
        vista.pintar(c);
        contador.textContent = String(actual + 1).padStart(2, '0') + ' / ' + String(cs.length).padStart(2, '0');
        linea.querySelectorAll('.cuadro').forEach((x, k) => x.classList.toggle('activo', k === actual && !modoGen));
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

      const linea = h('div', { class: 'linea-tiempo' });
      let arrastre = -1;
      function pintarLinea() {
        linea.innerHTML = '';
        anim.cuadros.forEach((c, k) => {
          const cv = h('canvas', { width: 112, height: 44 });
          miniatura(cv, c, d);
          const b = h('button', { class: 'cuadro', type: 'button', draggable: 'true', title: 'Cuadro ' + (k + 1) }, cv, h('span', { class: 'mono' }, k + 1));
          b.addEventListener('click', () => { modoGen = false; reproduciendo = false; botonPlay(); actual = k; pintarCuadro(); pintarModo(); });
          b.addEventListener('dragstart', () => { arrastre = k; b.classList.add('arrastra'); });
          b.addEventListener('dragend', () => b.classList.remove('arrastra'));
          b.addEventListener('dragover', e => e.preventDefault());
          b.addEventListener('drop', e => {
            e.preventDefault();
            if (arrastre < 0 || arrastre === k) return;
            const [m] = anim.cuadros.splice(arrastre, 1);
            anim.cuadros.splice(k, 0, m);
            actual = k; arrastre = -1; pintarLinea(); pintarCuadro(); guardar();
          });
          linea.append(b);
        });
        linea.append(h('button', { class: 'cuadro cuadro-mas', type: 'button', 'aria-label': 'Agregar cuadro', onclick: () => opCuadro('nuevo') }, '+'));
        pintarCuadro();
      }
      function refrescarMini(k) {
        const b = linea.querySelectorAll('.cuadro canvas')[k];
        if (b) miniatura(b, anim.cuadros[k], d);
      }
      function opCuadro(op) {
        const cs = anim.cuadros;
        if (op === 'nuevo') { cs.splice(actual + 1, 0, cs.length ? cs[actual].slice() : Anim.vacio()); actual = Math.min(actual + 1, cs.length - 1); }
        if (op === 'vacio') { cs.splice(actual + 1, 0, Anim.vacio()); actual++; }
        if (op === 'borrar') { if (cs.length <= 1) return App.aviso('Debe quedar al menos un cuadro', true); cs.splice(actual, 1); actual = Math.max(0, actual - 1); }
        if (op === 'invertir') cs.reverse();
        if (op === 'ida') { const vuelta = cs.slice(1, -1).reverse().map(c => c.slice()); if (cs.length + vuelta.length > limites.cuadrosMax) return App.aviso('Pasaría de ' + limites.cuadrosMax + ' cuadros', true); cs.push(...vuelta); }
        modoGen = false; reproduciendo = false; botonPlay(); pintarModo(); pintarLinea(); guardar();
      }

      const listaBib = h('ul', { class: 'filas biblioteca' });
      function pintarBiblioteca() {
        listaBib.innerHTML = '';
        biblioteca.forEach(a => {
          const cv = h('canvas', { width: 80, height: 30 });
          miniatura(cv, a.cuadros[0] || Anim.vacio(), d);
          listaBib.append(h('li', { class: a === anim ? 'activa' : '' },
            h('button', { class: 'bib-item', type: 'button', onclick: () => abrir(a) }, cv, h('span', { class: 'bib-texto' }, h('span', { class: 'nombre' }, a.nombre), h('span', { class: 'tenue mono' }, a.cuadros.length + ' cuadros · ' + a.retrasoMs + ' ms')))));
        });
      }
      function abrir(a) {
        anim = a; actual = 0; modoGen = false; reproduciendo = true;
        gen = a.gen ? JSON.parse(JSON.stringify(a.gen)) : { efecto: 'arcoiris', params: {} };
        nGen = Math.min(a.cuadros.length || 48, limites.cuadrosMax);
        retraso.poner(a.retrasoMs); botonPlay(); pintarBiblioteca(); pintarLinea(); pintarGenerador(); pintarModo();
      }
      async function nueva() {
        const nombre = await App.dialogo('Nueva animación', null, { campo: 'Mi animación', si: 'Crear' });
        if (!nombre) return;
        const a = { id: nuevaId(), nombre, retrasoMs: 80, cuadros: Anim.generar('arcoiris', {}, 32), gen: { efecto: 'arcoiris', params: {} } };
        biblioteca.unshift(a); abrir(a); guardar();
      }
      async function renombrar() {
        const n = await App.dialogo('Renombrar', null, { campo: anim.nombre, si: 'Guardar' });
        if (!n) return;
        anim.nombre = n; pintarBiblioteca(); guardar();
      }
      function duplicar() {
        const a = JSON.parse(JSON.stringify(anim)); a.id = nuevaId(); a.nombre = anim.nombre + ' (copia)';
        biblioteca.splice(biblioteca.indexOf(anim) + 1, 0, a); abrir(a); guardar();
      }
      async function borrar() {
        if (!(await App.dialogo('¿Borrar «' + anim.nombre + '»?', 'Solo se borra de esta PC; lo que ya subiste al teclado se queda.', { si: 'Borrar' }))) return;
        biblioteca.splice(biblioteca.indexOf(anim), 1);
        if (!biblioteca.length) biblioteca.push({ id: nuevaId(), nombre: 'Arcoíris', retrasoMs: 80, cuadros: Anim.generar('arcoiris', {}, 32) });
        abrir(biblioteca[0]); guardar();
      }
      function exportar() {
        const blob = new Blob([JSON.stringify({ nombre: anim.nombre, retrasoMs: anim.retrasoMs, cuadros: anim.cuadros })], { type: 'application/json' });
        const a = h('a', { href: URL.createObjectURL(blob), download: anim.nombre.replace(/[^\w\- ]+/g, '') + '.yokeyz.json' });
        document.body.append(a); a.click(); a.remove();
      }
      const archivo = h('input', { type: 'file', accept: '.json,image/*,video/*', hidden: true });
      archivo.addEventListener('change', async () => {
        const f = archivo.files[0];
        archivo.value = '';
        if (!f) return;
        try {
          let r, nombre = f.name.replace(/\.[^.]+$/, '');
          if (/json$/i.test(f.name)) { const j = Anim.normalizar(JSON.parse(await f.text())); r = j; nombre = j.nombre || nombre; }
          else if (/gif$/i.test(f.type) || /\.gif$/i.test(f.name) || /webp$/i.test(f.type)) r = await decodificarGif(f, limites.cuadrosMax);
          else if (f.type.startsWith('video/')) r = await decodificarVideo(f, Math.min(60, limites.cuadrosMax));
          else r = await decodificarImagen(f);
          const a = Anim.ajustarALimites({ nombre, retrasoMs: r.retrasoMs, cuadros: r.cuadros }, limites);
          a.id = nuevaId();
          biblioteca.unshift(a); abrir(a); guardar();
          App.aviso('Importado: ' + a.cuadros.length + ' cuadros');
        } catch (e) { App.aviso(e.message || 'No se pudo importar', true); }
      });

      const retraso = App.rango('Tiempo por cuadro', { min: Math.max(10, limites.retrasoMinMs), max: Math.min(1000, limites.retrasoMaxMs), paso: 10, valor: anim.retrasoMs, formato: x => x + ' ms', alMover: x => { anim.retrasoMs = x; gen.retraso = x; }, alCambiar: () => { pintarBiblioteca(); guardar(); } });
      const velPrev = App.segmentado(['0.5×', '1×', '2×'], 1, i => { velocidad = [0.5, 1, 2][i]; }, true);

      const selColor = App.selectorColor(color, c => { color = c; if (herramienta === 2) { herramienta = 0; herr.elegir(0); } }, { muestras: App.MUESTRAS.slice(0, 7) });
      const herr = App.segmentado(['Pincel', 'Cubeta', 'Borrar'], 0, i => { herramienta = i; }, true);
      const ceb = App.interruptor('Ver cuadro anterior', false, x => { cebolla = x; pintarCuadro(); });
      const panelPintar = App.bloque('Pintar cuadro', 'Pausa y pinta sobre el cuadro actual.', null, selColor, h('div', { style: { height: '12px' } }), herr, h('div', { style: { height: '14px' } }), ceb);

      const efectos = Anim.listaEfectos();
      const selEfecto = h('div', { class: 'efectos' });
      const formGen = h('div', { class: 'form-gen' });
      const cuadrosGen = App.rango('Cuadros', { min: 2, max: limites.cuadrosMax, valor: nGen, alMover: x => { nGen = x; recalcular(); } });
      let recalcT = 0;
      function recalcular() {
        clearTimeout(recalcT);
        recalcT = setTimeout(() => {
          previaGen = Anim.generar(gen.efecto, gen.params, nGen);
          if (!modoGen) { modoGen = true; pintarModo(); }
          reproduciendo = true; botonPlay(); actual = 0; pintarCuadro();
        }, 60);
      }
      function pintarGenerador() {
        selEfecto.innerHTML = '';
        efectos.forEach(e => {
          const cv = h('canvas', { width: 96, height: 36 });
          miniatura(cv, Anim.cuadro(e.id, {}, 0.15), d);
          selEfecto.append(h('button', { class: 'efecto', type: 'button', 'aria-pressed': e.id === gen.efecto ? 'true' : 'false', onclick: () => { gen = { efecto: e.id, params: {} }; pintarGenerador(); recalcular(); } }, cv, h('span', {}, e.nombre)));
        });
        formGen.innerHTML = '';
        const e = efectos.find(x => x.id === gen.efecto) || efectos[0];
        const p = Anim.parametros(e.id, gen.params);
        e.params.forEach(par => formGen.append(campoParam(par, p[par.id], val => {
          if (val === 'elegir' && par.tipo === 'tecla') { elegirTecla = true; App.aviso('Toca una tecla del teclado'); return; }
          gen.params[par.id] = val; recalcular();
        })));
      }
      function aplicar(alFinal) {
        const nuevos = Anim.generar(gen.efecto, gen.params, nGen);
        if (alFinal) {
          if (anim.cuadros.length + nuevos.length > limites.cuadrosMax) return App.aviso('Pasaría de ' + limites.cuadrosMax + ' cuadros', true);
          anim.cuadros.push(...nuevos);
        } else anim.cuadros = nuevos;
        anim.gen = JSON.parse(JSON.stringify(gen));
        modoGen = false; actual = 0; reproduciendo = true; botonPlay(); pintarModo(); pintarLinea(); pintarBiblioteca(); guardar();
        App.aviso(alFinal ? 'Cuadros agregados' : 'Animación creada');
      }
      const panelGen = App.bloque('Generador', null, null, selEfecto, h('div', { class: 'separa', style: { margin: '14px 0' } }), formGen, h('div', { style: { height: '14px' } }), cuadrosGen,
        h('div', { class: 'fila', style: { marginTop: '16px' } }, App.boton('Usar este efecto', () => aplicar(false), 'primario'), App.boton('Agregar al final', () => aplicar(true))));

      const etiquetaModo = h('span', { class: 'chip chip-vivo' }, h('span', { class: 'punto si' }), '');
      const salirGen = App.boton('Volver a mis cuadros', () => { modoGen = false; actual = 0; pintarModo(); pintarCuadro(); }, 'chico');
      function pintarModo() {
        etiquetaModo.lastChild.textContent = modoGen ? 'Vista previa del generador' : anim.nombre;
        salirGen.style.display = modoGen ? '' : 'none';
        linea.classList.toggle('apagada', modoGen);
      }

      const progreso = h('div', { class: 'progreso' }, h('span'));
      const subir = App.boton('Subir al teclado', async () => {
        const a = Anim.ajustarALimites(anim, limites);
        if (a.cuadros.length !== anim.cuadros.length) App.aviso('Se ajustó a ' + a.cuadros.length + ' cuadros');
        subir.disabled = true; progreso.classList.add('si');
        const fin = Math.min(9000, 600 + a.cuadros.length * 45);
        const t0 = performance.now();
        const anima = setInterval(() => { progreso.firstChild.style.transform = 'scaleX(' + Math.min(0.95, (performance.now() - t0) / fin) + ')'; }, 50);
        try {
          await App.llamar('anim.subir', { cuadros: a.cuadros, retrasoMs: a.retrasoMs }, { guardar: true });
          progreso.firstChild.style.transform = 'scaleX(1)';
          App.aviso('«' + anim.nombre + '» ya corre en tu teclado');
        } catch (e) { } finally {
          clearInterval(anima);
          setTimeout(() => { progreso.classList.remove('si'); progreso.firstChild.style.transform = 'scaleX(0)'; subir.disabled = false; }, 700);
        }
      }, 'primario', '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>');
      acciones.append(progreso, subir);

      v.append(
        h('div', { class: 'anim-rejilla' },
          h('div', { class: 'anim-izq' },
            App.bloque('Biblioteca', null, [App.boton('Nueva', nueva, 'chico')], listaBib,
              h('div', { class: 'fila bib-acciones' }, App.boton('Duplicar', duplicar, 'chico'), App.boton('Renombrar', renombrar, 'chico'), App.boton('Borrar', borrar, 'chico peligro')),
              h('div', { class: 'fila bib-acciones' }, App.boton('Importar GIF, imagen o video', () => archivo.click(), 'chico'), App.boton('Exportar', exportar, 'chico')), archivo)),
          h('div', { class: 'anim-centro' },
            h('div', { class: 'heroe' }, h('div', { class: 'heroe-cabeza' }, etiquetaModo, salirGen, h('span', { style: { marginLeft: 'auto' } }), contador, play), tk,
              h('div', { class: 'anim-controles' }, h('div', { class: 'anim-retraso' }, retraso), velPrev)),
            h('div', { class: 'bloque linea-bloque' },
              h('div', { class: 'bloque-cabeza' }, h('div', {}, h('h2', {}, 'Cuadros')), h('div', { class: 'acciones' },
                App.boton('Duplicar', () => opCuadro('nuevo'), 'chico'), App.boton('Vacío', () => opCuadro('vacio'), 'chico'), App.boton('Ida y vuelta', () => opCuadro('ida'), 'chico'), App.boton('Invertir', () => opCuadro('invertir'), 'chico'), App.boton('Borrar', () => opCuadro('borrar'), 'chico peligro'))),
              linea),
            panelPintar),
          h('div', { class: 'anim-der' }, panelGen)));

      pintarBiblioteca(); pintarLinea(); pintarGenerador(); pintarModo();
      limpiar.push(() => { clearTimeout(guardarT); App.llamar('datos.guardar', { nombre: 'animaciones', valor: biblioteca }, { silencio: true }).catch(() => { }); });
    },
    desmontar() { limpiar.forEach(f => f()); limpiar = []; }
  };
})();
