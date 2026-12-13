(function () {
  const Paginas = window.Paginas = window.Paginas || {};
  const h = (...a) => App.h(...a);
  const B = () => window.Biblioteca;
  const NEGRO = '#000000';
  const MAX_CUADROS = 120, MIN_MS = 30, MAX_MS = 5000;
  const PALETA = ['#ff1020', '#ff7a1a', '#ffd400', '#2fe06a', '#00e5ff', '#2d7dff', '#9b5cff', '#ff3d9a', '#ffffff'];
  const HERRAMIENTAS = ['Pincel', 'Rellenar', 'Gotero', 'Borrar'];
  const copia = o => JSON.parse(JSON.stringify(o));
  const segs = ms => ms < 1000 ? (ms / 1000).toFixed(2).replace(/0$/, '') + ' s' : (ms / 1000).toFixed(1) + ' s';
  let paradas = [];

  Paginas.animar = {
    titulo: 'Animar',
    async montar(v, acciones) {
      const d = App.modelo();
      const caps = App.caps();
      const porTecla = B().porTeclaReal(d);
      let propias = (await App.llamar('datos.leer', { nombre: 'escenas' }).catch(() => null)) || [];
      if (!Array.isArray(propias)) propias = [];
      const incluidas = [...B().plantillas(d), ...((window.Animaciones && window.Animaciones.PLANTILLAS) || [])];

      let pedido = null;
      try { pedido = JSON.parse(sessionStorage.getItem('yk-anim-editar') || 'null'); sessionStorage.removeItem('yk-anim-editar'); } catch (x) { }
      let origen = pedido && pedido.i >= 0 && propias[pedido.i] && propias[pedido.i].n === pedido.n ? propias[pedido.i] : null;
      let anim = pedido && pedido.anim ? B().aEditable(pedido.anim) : B().aEditable(incluidas[0].anim);
      let nombreAn = (pedido ? (origen ? pedido.n : pedido.n + ' mía') : 'Mi animación ' + (propias.filter(p => p.anim).length + 1)).slice(0, 32);
      let sel = 0, t = 0, tocando = true, sucio = !origen, subida = false, arrastre = null;
      let pincel = '#ff1020', herramienta = 0;
      const total = () => anim.cuadros.reduce((s, q) => s + q.ms, 0);
      const inicioDe = i => anim.cuadros.slice(0, i).reduce((s, q) => s + q.ms, 0);

      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d, alTocar: (i, tipo) => tocar(i, tipo) });
      const nombre = h('input', { class: 'am-nombre', maxlength: 32, value: nombreAn, 'aria-label': 'Nombre de la animación', spellcheck: 'false', oninput: () => { nombreAn = nombre.value; marcar(); } });
      const estado = h('span', { class: 'esc-cat' }, '');
      const interior = h('div', { class: 'am-linea', role: 'listbox', 'aria-label': 'Cuadros de la animación' });
      const cabezal = h('i', { class: 'am-cabezal', 'aria-hidden': 'true' });
      const pista = h('div', { class: 'am-pista' }, h('div', { class: 'am-interior' }, interior, cabezal));
      const reloj = h('span', { class: 'am-reloj' }, '');
      const bPlay = h('button', { class: 'am-play', type: 'button', onclick: () => alternar() });
      const contador = h('span', { class: 'am-contador' }, '');
      const transporte = h('div', { class: 'am-transporte' }, bPlay, reloj, contador);
      const pista2 = h('p', { class: 'ayuda am-pista-txt' }, '');

      function pintarEstado() {
        estado.textContent = subida && !sucio ? 'En tu teclado' : subida ? 'Cambios sin subir' : 'Sin subir';
        estado.classList.toggle('am-pendiente', !subida || sucio);
        bSubir.textContent = subida ? 'Actualizar en el teclado' : 'Subir al teclado';
        pista2.textContent = tocando ? 'Pausa o toca una tecla para pintar el cuadro.' : HERRAMIENTAS[herramienta] + ' · cuadro ' + (sel + 1) + '. Toca o arrastra sobre las teclas.';
      }
      function marcar() { sucio = true; pintarEstado(); }
      function pintarPlay() {
        bPlay.innerHTML = tocando ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
        bPlay.setAttribute('aria-label', tocando ? 'Pausar' : 'Reproducir');
      }
      function alternar(x) { tocando = x == null ? !tocando : x; if (!tocando) t = inicioDe(sel); pintarPlay(); pintarEstado(); }

      let historial = [];
      function tocar(i, tipo) {
        if (tocando) alternar(false);
        const q = anim.cuadros[sel];
        if (herramienta === 2) { if (tipo === 'inicio' && q.c[i] !== NEGRO) { pincel = q.c[i]; color.poner(pincel); App.aviso('Color tomado'); } return; }
        if (tipo === 'inicio') { historial.push({ k: sel, c: q.c.slice() }); if (historial.length > 60) historial.shift(); }
        if (herramienta === 1) { if (tipo === 'inicio') q.c = Anim.rellenar(q.c, i, pincel, d); }
        else q.c[i] = herramienta === 3 ? NEGRO : pincel;
        repintarMini(sel); marcar();
      }
      function deshacer() {
        const x = historial.pop();
        if (!x || !anim.cuadros[x.k]) return;
        anim.cuadros[x.k].c = x.c; elegir(x.k); repintarMini(x.k); marcar();
      }

      let minis = [], escala = 1;
      function pintarLinea() {
        interior.innerHTML = '';
        minis = [];
        const tt = total(), n = anim.cuadros.length;
        escala = Math.max(0.0001, (pista.clientWidth - 4 * n) / tt);
        anim.cuadros.forEach((q, i) => {
          const cv = h('canvas', { width: 84, height: 36, class: 'am-mini', 'aria-hidden': 'true' });
          const asa = h('span', { class: 'am-asa', title: 'Arrastra para cambiar la duración', 'aria-hidden': 'true' });
          const b = h('button', {
            type: 'button', class: 'am-bloque', role: 'option', 'aria-selected': i === sel ? 'true' : 'false',
            'aria-label': 'Cuadro ' + (i + 1) + ', ' + segs(q.ms),
            style: { width: Math.max(26, q.ms * escala) + 'px' }, 'data-estrecho': q.ms * escala < 48 ? '1' : null,
            onclick: () => { elegir(i); alternar(false); },
            onkeydown: e => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const j = Math.max(0, Math.min(n - 1, i + (e.key === 'ArrowRight' ? 1 : -1))); elegir(j); alternar(false); interior.children[j].focus(); }
              if (e.key === 'Delete') quitar();
            }
          }, cv, h('span', { class: 'am-dur' }, segs(q.ms)), asa);
          asa.addEventListener('pointerdown', e => {
            e.preventDefault(); e.stopPropagation();
            elegir(i);
            arrastre = { i, x: e.clientX, ms: q.ms };
            asa.setPointerCapture(e.pointerId);
          });
          asa.addEventListener('pointermove', e => {
            if (!arrastre) return;
            const ms = Math.round(Math.max(MIN_MS, Math.min(MAX_MS, arrastre.ms + (e.clientX - arrastre.x) / escala)) / 10) * 10;
            if (ms === anim.cuadros[arrastre.i].ms) return;
            anim.cuadros[arrastre.i].ms = ms;
            const bl = interior.children[arrastre.i];
            bl.style.width = Math.max(26, ms * escala) + 'px';
            bl.querySelector('.am-dur').textContent = segs(ms);
            dur.poner(ms / 1000);
            marcar();
          });
          const soltar = () => { if (!arrastre) return; arrastre = null; pintarLinea(); };
          asa.addEventListener('pointerup', soltar);
          asa.addEventListener('pointercancel', soltar);
          interior.append(b);
          const p = B().miniatura(cv, d);
          p(q.c);
          minis.push(p);
        });
        bMas.disabled = n >= MAX_CUADROS;
        bDup.disabled = n >= MAX_CUADROS;
        bQuitar.disabled = n <= 1;
      }
      function repintarMini(i) { if (minis[i]) minis[i](anim.cuadros[i].c); }

      const color = App.selectorColor(pincel, c => { pincel = c; if (herramienta >= 2) elegirHerr(0); }, { muestras: PALETA });
      const herrCaja = h('div', { class: 'control' });
      function elegirHerr(i) {
        herramienta = i;
        herrCaja.innerHTML = '';
        herrCaja.append(h('div', { class: 'control-cabeza' }, h('span', {}, 'Herramienta')), App.segmentado(HERRAMIENTAS, i, elegirHerr, true));
        pintarEstado();
      }
      const fijarDur = x => { anim.cuadros[sel].ms = Math.round(x * 1000); pintarLinea(); marcar(); };
      const dur = App.rango('Duración del cuadro', { min: MIN_MS / 1000, max: MAX_MS / 1000, paso: 0.01, valor: anim.cuadros[0].ms / 1000, formato: x => segs(x * 1000), alMover: fijarDur, alCambiar: fijarDur });
      const titulo = h('h2', {}, '');

      function elegir(i) {
        sel = Math.max(0, Math.min(anim.cuadros.length - 1, i));
        titulo.textContent = 'Cuadro ' + (sel + 1) + ' de ' + anim.cuadros.length;
        dur.poner(anim.cuadros[sel].ms / 1000);
        [...interior.children].forEach((b, k) => b.setAttribute('aria-selected', k === sel ? 'true' : 'false'));
        const b = interior.children[sel];
        if (b) { const l = b.offsetLeft, r = l + b.offsetWidth; if (l < pista.scrollLeft || r > pista.scrollLeft + pista.clientWidth) pista.scrollLeft = l - 40; }
        pintarEstado();
      }
      function rehacer(i) { pintarLinea(); elegir(i == null ? sel : i); if (!tocando) t = inicioDe(sel); marcar(); }
      function agregar() { if (anim.cuadros.length < MAX_CUADROS) { anim.cuadros.splice(sel + 1, 0, { ms: anim.cuadros[sel].ms, c: new Array(B().N).fill(NEGRO) }); rehacer(sel + 1); alternar(false); } }
      function duplicar() { if (anim.cuadros.length < MAX_CUADROS) { anim.cuadros.splice(sel + 1, 0, copia(anim.cuadros[sel])); rehacer(sel + 1); alternar(false); } }
      function quitar() { if (anim.cuadros.length > 1) { anim.cuadros.splice(sel, 1); rehacer(Math.min(sel, anim.cuadros.length - 1)); } }
      function mover(dx) {
        const j = sel + dx;
        if (j < 0 || j >= anim.cuadros.length) return;
        [anim.cuadros[sel], anim.cuadros[j]] = [anim.cuadros[j], anim.cuadros[sel]];
        rehacer(j);
      }
      function llenar() { historial.push({ k: sel, c: anim.cuadros[sel].c.slice() }); anim.cuadros[sel].c = anim.cuadros[sel].c.map(() => pincel); repintarMini(sel); alternar(false); marcar(); }
      function limpiar() { historial.push({ k: sel, c: anim.cuadros[sel].c.slice() }); anim.cuadros[sel].c = anim.cuadros[sel].c.map(() => NEGRO); repintarMini(sel); alternar(false); marcar(); }

      const bMas = App.boton('Cuadro vacío', agregar, 'chico');
      const bDup = App.boton('Duplicar', duplicar, 'chico');
      const bQuitar = App.boton('Quitar', quitar, 'chico');
      const bPintar = App.bloque('Pintar', 'Pausa y pinta tecla por tecla el cuadro elegido.', null, color, herrCaja,
        h('div', { class: 'an-botones' }, App.boton('Llenar todo', llenar, 'chico'), App.boton('Borrar cuadro', limpiar, 'chico'), App.boton('Deshacer', deshacer, 'chico')));
      const bCuadro = h('div', { class: 'bloque' },
        h('div', { class: 'bloque-cabeza' }, h('div', {}, titulo, h('p', { class: 'ayuda' }, 'Arrastra el borde derecho de un cuadro en la línea de tiempo para alargarlo.'))),
        dur,
        h('div', { class: 'an-botones' }, App.boton('←', () => mover(-1), 'chico'), App.boton('→', () => mover(1), 'chico'), bDup, bMas, bQuitar));

      const transCaja = h('div', { class: 'control' });
      function pintarTrans() {
        transCaja.innerHTML = '';
        transCaja.append(h('div', { class: 'control-cabeza' }, h('span', {}, 'Cambio entre cuadros')), App.segmentado(['Suave', 'De golpe'], anim.fundido ? 0 : 1, i => { anim.fundido = i === 0; marcar(); }, true));
      }
      function escalarTodo(f) { anim.cuadros.forEach(q => { q.ms = Math.round(Math.max(MIN_MS, Math.min(MAX_MS, q.ms * f)) / 10) * 10; }); t = 0; rehacer(); }
      const bTodo = App.bloque('Toda la animación', null, null, transCaja,
        h('div', { class: 'an-botones' },
          App.boton('Al revés', () => { anim.cuadros.reverse(); rehacer(anim.cuadros.length - 1 - sel); }, 'chico'),
          App.boton('Más rápida', () => escalarTodo(0.8), 'chico'),
          App.boton('Más lenta', () => escalarTodo(1.25), 'chico'),
          App.boton('Sorpréndeme', () => { const s = B().sorpresa(d); cargar(s.anim, null, s.n + ' mía'); }, 'chico')));

      const rejilla = h('div', { class: 'esc-rejilla am-rejilla' });
      const masMenu = h('div', { class: 'am-mas-menu', hidden: true });
      let vistaGal = 0, comunidad = null, dibujos = [];
      const visibles = new Set();
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) visibles.add(e.target); else visibles.delete(e.target); }));

      function tarjeta(e, extra, al, borrar) {
        const cv = h('canvas', { width: 280, height: 116, class: 'esc-mini', 'aria-hidden': 'true' });
        const b = h('button', { class: 'esc-tarjeta', type: 'button', 'aria-pressed': e === origen ? 'true' : 'false', onclick: al },
          cv, h('span', { class: 'esc-pie' }, h('span', { class: 'esc-t' }, e.n), h('span', { class: 'esc-c' }, extra)));
        const pinta = B().miniatura(cv, d);
        dibujos.push({ anim: e.anim, cv, pinta });
        io.observe(cv);
        pinta(B().cuadroEn(e.anim, 0));
        return h('div', { class: 'esc-celda' }, b, borrar ? h('button', { class: 'esc-borrar', type: 'button', 'aria-label': 'Borrar ' + e.n, onclick: borrar }, '×') : null);
      }
      const cabeza = txt => h('h3', { class: 'am-seccion' }, txt);
      function limpiarRejilla() { io.disconnect(); visibles.clear(); dibujos = []; rejilla.innerHTML = ''; }

      function pintarGaleria() {
        limpiarRejilla();
        masMenu.hidden = true;
        const mias = propias.filter(p => p.anim);
        if (mias.length) { rejilla.append(cabeza('Mías')); mias.forEach(p => rejilla.append(tarjeta(p, 'Mía', () => cargar(p.anim, p, p.n), () => borrar(p)))); }
        rejilla.append(cabeza('Incluidas'));
        incluidas.forEach(p => rejilla.append(tarjeta(p, B().uniforme(p.anim, d) ? 'Todo el teclado' : 'Tecla por tecla', () => cargar(p.anim, null, p.n + ' mía'))));
        rejilla.append(h('div', { class: 'esc-celda' }, h('button', { class: 'esc-tarjeta esc-crear am-agregar', type: 'button', 'aria-expanded': 'false', onclick: e => abrirMas(e.currentTarget) },
          h('span', { class: 'esc-mas', 'aria-hidden': 'true' }, '+'), h('span', { class: 'esc-pie' }, h('span', { class: 'esc-t' }, 'Agregar'), h('span', { class: 'esc-c' }, 'Tuyo')))));
      }

      async function pintarComunidad() {
        limpiarRejilla();
        masMenu.hidden = true;
        rejilla.append(h('p', { class: 'esc-vacio' }, 'Cargando la comunidad…'));
        if (!comunidad) {
          try {
            const items = await B().comunidad();
            comunidad = [];
            for (const it of items) { try { const x = await B().decodificar(it.codigo, d); comunidad.push({ n: it.n || x.n, autor: it.autor || '', anim: x.anim }); } catch (e) { } }
          } catch (e) { comunidad = null; }
        }
        if (vistaGal !== 1) return;
        limpiarRejilla();
        if (comunidad === null) {
          rejilla.append(h('div', { class: 'esc-vacio' }, h('p', {}, 'No se pudo cargar. Revisa tu conexión a internet.'), App.boton('Reintentar', pintarComunidad, 'chico')));
          return;
        }
        if (!comunidad.length) rejilla.append(h('p', { class: 'esc-vacio' }, 'Todavía no hay nada publicado. ¡Sé el primero con «Compartir»!'));
        comunidad.forEach(p => rejilla.append(tarjeta(p, p.autor ? 'por ' + p.autor : 'Comunidad', () => cargar(p.anim, null, p.n))));
        rejilla.append(h('div', { class: 'esc-celda' }, h('button', { class: 'esc-tarjeta esc-crear', type: 'button', onclick: compartir },
          h('span', { class: 'esc-mas', 'aria-hidden': 'true' }, '↑'), h('span', { class: 'esc-pie' }, h('span', { class: 'esc-t' }, 'Publicar la mía'), h('span', { class: 'esc-c' }, 'Compartir')))));
      }
      function pintarRejilla() { vistaGal === 0 ? pintarGaleria() : pintarComunidad(); }

      async function guardarNueva(n, a) {
        const e = { n: String(n).slice(0, 32), cat: 'Mía', anim: a };
        propias.unshift(e);
        await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
        await cargar(a, e, e.n, true);
        App.aviso('«' + e.n + '» guardada en Mías');
      }
      function abrirMas(boton) {
        if (!masMenu.hidden) { masMenu.hidden = true; boton.setAttribute('aria-expanded', 'false'); return; }
        boton.setAttribute('aria-expanded', 'true');
        masMenu.innerHTML = '';
        const area = h('textarea', { class: 'campo am-codigo', rows: 3, placeholder: 'Pega aquí un código YKZ1.…', spellcheck: 'false' });
        const opciones = [];
        if (caps.lucesFirmware !== false) opciones.push(App.boton('Efecto actual del teclado', async () => {
          const l = await App.llamar('luces.leer').catch(() => null);
          if (!l || !l.modo) return App.aviso('Tu teclado tiene las luces apagadas');
          if (l.modo === 13) { const p = await App.llamar('pintar.leer', { capa: l.capa || 0 }); return guardarNueva('Mi pintura', B().desdePintura(p.colores)); }
          guardarNueva((App.LUZ && App.LUZ.MODOS[l.modo]) || 'Mi efecto', B().desdeEfecto(l.modo, l, d));
        }, 'chico'));
        if (caps.lucesPorTecla) opciones.push(App.boton('Mi pintura de «Pintar»', async () => {
          const p = await App.llamar('pintar.leer', { capa: 0 }).catch(() => null);
          if (!p || !p.colores) return App.aviso('No se pudo leer tu pintura');
          guardarNueva('Mi pintura', B().desdePintura(p.colores));
        }, 'chico'));
        opciones.push(App.boton('Animación actual', () => guardarNueva(nombreAn || 'Mi animación', copia(anim)), 'chico'));
        masMenu.append(
          h('p', { class: 'ayuda' }, 'Guarda en «Mías» lo que tengas ahora o un código que te compartieron.'),
          h('div', { class: 'an-botones' }, ...opciones),
          area,
          h('div', { class: 'an-botones' }, App.boton('Importar código', async () => {
            try { const x = await B().decodificar(area.value, d); await guardarNueva(x.n, x.anim); } catch (e) { App.aviso(e && e.message ? e.message : 'Código no válido'); }
          }, 'primario chico')));
        masMenu.hidden = false;
        masMenu.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }

      async function borrar(p) {
        if (!await App.dialogo('¿Borrar «' + p.n + '»?', 'No se puede deshacer.', { si: 'Borrar', peligro: true })) return;
        propias = propias.filter(x => x !== p);
        if (origen === p) origen = null;
        await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
        pintarRejilla();
      }
      async function cargar(a, de, n, sinPreguntar) {
        if (!sinPreguntar && sucio && subida && !await App.dialogo('¿Descartar cambios?', 'Tienes cambios sin subir al teclado.', { si: 'Descartar' })) return;
        anim = B().aEditable(a); origen = de; nombreAn = String(n).slice(0, 32); nombre.value = nombreAn;
        historial = []; t = 0; sel = 0; sucio = !de; subida = false;
        tocando = true; pintarPlay(); pintarTrans(); pintarLinea(); elegir(0);
        if (vistaGal === 0) pintarGaleria();
        else dibujos.forEach(x => x.cv.closest('.esc-tarjeta').setAttribute('aria-pressed', 'false'));
        window.scrollTo({ top: 0, behavior: 'smooth' });
        document.querySelector('#principal, main')?.scrollTo?.({ top: 0, behavior: 'smooth' });
      }

      let cola = Promise.resolve();
      async function subir() {
        nombreAn = (nombre.value.trim() || 'Mi animación').slice(0, 32);
        nombre.value = nombreAn;
        const e = { n: nombreAn, cat: 'Mía', anim: copia(anim) };
        const k = origen ? propias.indexOf(origen) : -1;
        if (k >= 0) propias[k] = e; else propias.unshift(e);
        origen = e;
        bSubir.disabled = true;
        cola = cola.then(async () => {
          await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
          const r = await B().subir(e.anim, e.n);
          subida = true; sucio = false;
          const c = r && r.canal;
          App.aviso(c === 'barras' ? 'En tu teclado. Tu modelo no anima tecla por tecla en vivo: se ve como barras que siguen la animación' : c === 'color' && !B().uniforme(e.anim, d) ? 'En tu teclado. Tu modelo solo muestra un color a la vez en vivo' : '«' + e.n + '» en tu teclado');
        }).catch(x => App.aviso(x && x.message ? x.message : 'No se pudo subir')).finally(() => { bSubir.disabled = false; pintarEstado(); if (vistaGal === 0) pintarGaleria(); });
      }

      async function compartir() {
        const nom = nombre.value.trim() || 'Mi animación';
        const codigo = await B().codificar(anim, nom, d);
        try { await navigator.clipboard.writeText(codigo); } catch (x) { }
        const si = await App.dialogo('Compartir «' + nom + '»', 'El código ya está copiado: mándalo a quien quieras y lo importa con «+» en la galería. Para que todos la vean, publícala en la comunidad (necesitas una cuenta de GitHub, es gratis).', { si: 'Publicar en la comunidad', no: 'Listo' });
        if (!si) return;
        const e = B().enlacePublicar(nom, codigo);
        if (e.pegar) App.aviso('Es grande: pega el código (ya copiado) en el campo «Código»');
        App.llamar('ventana.enlace', { url: e.url }).catch(() => App.aviso('No se pudo abrir el navegador'));
      }

      async function nueva() {
        await cargar({ fundido: true, cuadros: [{ ms: 500, c: new Array(B().N).fill(NEGRO) }] }, null, 'Mi animación ' + (propias.filter(p => p.anim).length + 1));
        alternar(false);
      }

      let previo = performance.now(), raf = 0, ultimoTile = 0;
      function cuadro(ahora) {
        const dt = Math.min(100, ahora - previo); previo = ahora;
        const tt = total();
        if (tocando && !arrastre) t = (t + dt) % tt;
        const r = B().indiceEn(anim, t);
        vista.pintar(tocando ? B().cuadroEn(anim, t) : anim.cuadros[sel].c);
        const b = interior.children[tocando ? r.k : sel];
        if (b && !arrastre) cabezal.style.left = (b.offsetLeft + (tocando ? r.u : 0) * b.offsetWidth) + 'px';
        reloj.textContent = (t / 1000).toFixed(1) + ' / ' + (tt / 1000).toFixed(1) + ' s';
        contador.textContent = 'Cuadro ' + ((tocando ? r.k : sel) + 1) + '/' + anim.cuadros.length;
        if (ahora - ultimoTile > 66) {
          ultimoTile = ahora;
          for (const x of dibujos) if (visibles.has(x.cv)) x.pinta(B().cuadroEn(x.anim, ahora));
        }
        raf = requestAnimationFrame(cuadro);
      }
      raf = requestAnimationFrame(cuadro);
      const teclas = e => {
        if (e.target.closest('input, textarea, [contenteditable]')) return;
        if (e.code === 'Space') { e.preventDefault(); alternar(); }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); deshacer(); }
      };
      document.addEventListener('keydown', teclas);
      const alCambiarTam = () => { if (!arrastre) pintarLinea(); };
      window.addEventListener('resize', alCambiarTam);
      paradas.push(() => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('keydown', teclas); window.removeEventListener('resize', alCambiarTam); });

      const bSubir = App.boton('Subir al teclado', subir, 'primario chico');
      acciones.append(App.boton('Nueva', nueva, 'chico'), App.boton('Compartir', compartir, 'chico'), bSubir);
      const filtros = App.segmentado(['Galería', 'Comunidad'], 0, i => { vistaGal = i; pintarRejilla(); }, true);
      filtros.classList.add('esc-filtros');
      const aviso = porTecla ? null : h('p', { class: 'ayuda am-aviso' }, 'Tu teclado guarda pinturas tecla por tecla, pero en vivo solo muestra un color o barras: las animaciones tecla por tecla se ven completas aquí y aproximadas en el teclado.');
      v.append(
        h('div', { class: 'heroe am-heroe' },
          h('div', { class: 'heroe-cabeza' }, nombre, estado),
          tk,
          h('div', { class: 'am-tiempo' }, pista, transporte, pista2, aviso)),
        h('div', { class: 'dos' },
          h('div', { class: 'columna' }, bPintar),
          h('div', { class: 'columna' }, bCuadro, bTodo)),
        h('div', { class: 'am-galeria' }, h('div', { class: 'am-galeria-cabeza' }, h('h2', {}, 'Animaciones'), filtros), rejilla, masMenu));
      pintarPlay(); pintarTrans(); elegirHerr(0); pintarLinea(); elegir(0); pintarGaleria(); pintarEstado();
    },
    desmontar() { paradas.forEach(f => f()); paradas = []; }
  };
})();
