(function () {
  const Paginas = window.Paginas = window.Paginas || {};
  const h = (...a) => App.h(...a);
  const VELS = [['0.5×', 0.5], ['1×', 1], ['2×', 2]];
  const MAX_PASOS = 32;
  const MIN_MS = 50, MAX_MS = 5000;
  const PALETA = ['#ff1020', '#ff7a1a', '#ffd400', '#2fe06a', '#00e5ff', '#2d7dff', '#9b5cff', '#ff3d9a', '#ffffff'];
  const aRgb = x => { const n = parseInt(String(x || '#000000').slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const aHex = a => '#' + a.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
  const mezcla = (a, b, u) => { const x = aRgb(a), y = aRgb(b); return aHex(x.map((v, i) => v + (y[i] - v) * u)); };
  const copia = o => JSON.parse(JSON.stringify(o));
  const segs = ms => (ms / 1000).toFixed(ms < 1000 ? 2 : 1).replace(/0$/, '') + ' s';
  let paradas = [];

  function enTiempo(an, t) {
    const pasos = an.pasos;
    let ms = t, k = 0;
    while (k < pasos.length - 1 && ms >= pasos[k].ms) { ms -= pasos[k].ms; k++; }
    const u = an.fundido ? Math.min(1, ms / pasos[k].ms) : 0;
    return { k, color: mezcla(pasos[k].c, pasos[(k + 1) % pasos.length].c, u) };
  }

  function aleatoria() {
    const n = 3 + Math.floor(Math.random() * 4), base = Math.random();
    const pasos = Array.from({ length: n }, (_, i) => {
      const hh = (base + i / n + Math.random() * 0.08) % 1;
      const f = k => { const x = (k + hh * 6) % 6; return 255 * Math.max(0, Math.min(1, Math.abs(x - 3) - 1)); };
      return { c: aHex([f(0), f(4), f(2)]), ms: 300 + Math.round(Math.random() * 12) * 100 };
    });
    return { fundido: Math.random() < 0.7, pasos };
  }

  Paginas.animar = {
    titulo: 'Animar',
    async montar(v, acciones) {
      const d = App.modelo();
      let propias = (await App.llamar('datos.leer', { nombre: 'escenas' }).catch(() => null)) || [];
      if (!Array.isArray(propias)) propias = [];
      const PLANTILLAS = (window.Animaciones && window.Animaciones.PLANTILLAS) || [];

      let pedido = null;
      try { pedido = JSON.parse(sessionStorage.getItem('yk-anim-editar') || 'null'); sessionStorage.removeItem('yk-anim-editar'); } catch (x) { }
      let anim = pedido && pedido.anim ? copia(pedido.anim) : { fundido: true, pasos: [{ c: '#ff0040', ms: 700 }, { c: '#00e0ff', ms: 700 }, { c: '#8a3dff', ms: 700 }] };
      let origen = pedido && pedido.i >= 0 && propias[pedido.i] && propias[pedido.i].n === pedido.n ? propias[pedido.i] : null;
      let nombreAn = (pedido ? (origen ? pedido.n : pedido.n + ' mía') : 'Mi animación ' + (propias.filter(p => p.anim).length + 1)).slice(0, 32);
      let sel = 0, t = 0, tocando = true, vel = 1, enVivo = false, sucio = false, envio = 0, arrastre = null;
      const total = () => anim.pasos.reduce((s, p) => s + p.ms, 0);

      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d });
      const nombre = h('input', { class: 'am-nombre', maxlength: 32, value: nombreAn, 'aria-label': 'Nombre de la animación', spellcheck: 'false', oninput: () => { nombreAn = nombre.value; sucio = true; } });
      const estado = h('span', { class: 'esc-cat' }, 'Vista previa');
      const linea = h('div', { class: 'am-linea', role: 'listbox', 'aria-label': 'Colores de la animación' });
      const cabezal = h('i', { class: 'am-cabezal', 'aria-hidden': 'true' });
      const pista = h('div', { class: 'am-pista' }, linea, cabezal);
      const reloj = h('span', { class: 'am-reloj' }, '0.0 s');
      const bPlay = h('button', { class: 'am-play', type: 'button', 'aria-label': 'Pausar', onclick: () => alternar() });
      const velSeg = App.segmentado(VELS.map(x => x[0]), 1, i => { vel = VELS[i][1]; enviar(); }, true);
      const vivoSw = App.interruptor('Ver en mi teclado', false, x => { enVivo = x; if (x) enviar(true); else parar(); pintarEstado(); });
      const transporte = h('div', { class: 'am-transporte' }, bPlay, reloj, h('div', { class: 'am-vel' }, velSeg), vivoSw);

      function pintarPlay() {
        bPlay.innerHTML = tocando ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
        bPlay.setAttribute('aria-label', tocando ? 'Pausar' : 'Reproducir');
      }
      function alternar() { tocando = !tocando; pintarPlay(); }
      function pintarEstado() { estado.textContent = enVivo ? 'En tu teclado · en vivo' : tocando ? 'Vista previa' : 'En pausa'; }

      function pintarLinea(escala) {
        linea.innerHTML = '';
        const tt = total();
        anim.pasos.forEach((p, i) => {
          const sig = anim.pasos[(i + 1) % anim.pasos.length].c;
          const asa = h('span', { class: 'am-asa', title: 'Arrastra para cambiar la duración', 'aria-hidden': 'true' });
          const b = h('button', {
            type: 'button', class: 'am-bloque', role: 'option', 'aria-selected': i === sel ? 'true' : 'false',
            'aria-label': 'Color ' + (i + 1) + ', ' + segs(p.ms),
            style: { flex: escala ? '0 0 ' + Math.max(18, p.ms * escala) + 'px' : p.ms + ' 1 0', background: anim.fundido ? 'linear-gradient(90deg,' + p.c + ',' + sig + ')' : p.c },
            onclick: () => { elegir(i); if (!tocando) { t = anim.pasos.slice(0, i).reduce((s, x) => s + x.ms, 0); } },
            onkeydown: e => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const j = Math.max(0, Math.min(anim.pasos.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1))); elegir(j); linea.children[j].focus(); }
              if (e.key === 'Delete') quitar();
            }
          }, h('span', { class: 'am-dur' }, segs(p.ms)), asa);
          asa.addEventListener('pointerdown', e => {
            e.preventDefault(); e.stopPropagation();
            elegir(i);
            const px = linea.getBoundingClientRect().width / tt;
            arrastre = { i, x: e.clientX, ms: p.ms, px };
            asa.setPointerCapture(e.pointerId);
            pintarLinea(px);
          });
          asa.addEventListener('pointermove', e => {
            if (!arrastre) return;
            const ms = Math.round(Math.max(MIN_MS, Math.min(MAX_MS, arrastre.ms + (e.clientX - arrastre.x) / arrastre.px)) / 10) * 10;
            if (ms === anim.pasos[arrastre.i].ms) return;
            anim.pasos[arrastre.i].ms = ms;
            const bl = linea.children[arrastre.i];
            bl.style.flex = '0 0 ' + Math.max(18, ms * arrastre.px) + 'px';
            bl.firstChild.textContent = segs(ms);
            dur.poner(ms / 1000);
            cambio();
          });
          const soltar = () => { if (!arrastre) return; arrastre = null; pintarLinea(); };
          asa.addEventListener('pointerup', soltar);
          asa.addEventListener('pointercancel', soltar);
          linea.append(b);
        });
        reglaTotal.textContent = segs(tt);
        bMas.disabled = anim.pasos.length >= MAX_PASOS;
        bQuitar.disabled = anim.pasos.length <= 2;
      }
      pista.addEventListener('pointerdown', e => {
        if (e.target.closest('.am-asa')) return;
        const r = linea.getBoundingClientRect();
        t = Math.max(0, Math.min(0.999, (e.clientX - r.left) / r.width)) * total();
      });

      const pasoSel = () => anim.pasos[sel];
      const color = App.selectorColor(anim.pasos[0].c, c => { pasoSel().c = c; pintarLinea(); cambio(); }, { muestras: PALETA });
      color.querySelector('input[type=color]').addEventListener('input', e => { pasoSel().c = e.target.value; pintarLinea(); cambio(); });
      const fijarDur = x => { pasoSel().ms = Math.round(x * 1000); pintarLinea(); cambio(); };
      const dur = App.rango('Duración', { min: MIN_MS / 1000, max: MAX_MS / 1000, paso: 0.05, valor: anim.pasos[0].ms / 1000, formato: x => segs(x * 1000), alMover: fijarDur, alCambiar: fijarDur });
      const titulo = h('h2', {}, 'Color 1');

      function elegir(i) {
        sel = Math.max(0, Math.min(anim.pasos.length - 1, i));
        titulo.textContent = 'Color ' + (sel + 1) + ' de ' + anim.pasos.length;
        color.poner(pasoSel().c);
        dur.poner(pasoSel().ms / 1000);
        [...linea.children].forEach((b, k) => b.setAttribute('aria-selected', k === sel ? 'true' : 'false'));
      }
      function cambio() { sucio = true; enviar(); }
      function rehacer(i) { pintarLinea(); elegir(i == null ? sel : i); cambio(); }
      function agregar() {
        if (anim.pasos.length >= MAX_PASOS) return;
        const p = pasoSel();
        anim.pasos.splice(sel + 1, 0, { c: PALETA[(PALETA.indexOf(p.c) + 1) % PALETA.length] || PALETA[anim.pasos.length % PALETA.length], ms: p.ms });
        rehacer(sel + 1);
      }
      function duplicar() { if (anim.pasos.length < MAX_PASOS) { anim.pasos.splice(sel + 1, 0, Object.assign({}, pasoSel())); rehacer(sel + 1); } }
      function quitar() { if (anim.pasos.length > 2) { anim.pasos.splice(sel, 1); rehacer(Math.min(sel, anim.pasos.length - 1)); } }
      function mover(dx) {
        const j = sel + dx;
        if (j < 0 || j >= anim.pasos.length) return;
        [anim.pasos[sel], anim.pasos[j]] = [anim.pasos[j], anim.pasos[sel]];
        rehacer(j);
      }

      const bMas = App.boton('Agregar color', agregar, 'chico');
      const bQuitar = App.boton('Quitar', quitar, 'chico');
      const reglaTotal = h('span', {}, '');
      const regla = h('div', { class: 'am-regla' }, h('span', {}, '0 s'), reglaTotal);
      const bColor = h('div', { class: 'bloque' },
        h('div', { class: 'bloque-cabeza' }, h('div', {}, titulo, h('p', { class: 'ayuda' }, 'Elige un color en la línea de tiempo. Arrastra su borde derecho para alargarlo.'))),
        color, dur,
        h('div', { class: 'an-botones' }, App.boton('←', () => mover(-1), 'chico'), App.boton('→', () => mover(1), 'chico'), App.boton('Duplicar', duplicar, 'chico'), bQuitar, bMas));

      const transCaja = h('div', { class: 'control' });
      function pintarTrans() {
        transCaja.innerHTML = '';
        transCaja.append(h('div', { class: 'control-cabeza' }, h('span', {}, 'Cambio entre colores')), App.segmentado(['Suave', 'De golpe'], anim.fundido ? 0 : 1, i => { anim.fundido = i === 0; pintarLinea(); cambio(); }, true));
      }
      const bTodo = App.bloque('Toda la animación', null, null, transCaja,
        h('div', { class: 'an-botones' },
          App.boton('Al revés', () => { anim.pasos.reverse(); rehacer(anim.pasos.length - 1 - sel); }, 'chico'),
          App.boton('Más rápida', () => escalarTodo(0.8), 'chico'),
          App.boton('Más lenta', () => escalarTodo(1.25), 'chico'),
          App.boton('Sorpréndeme', () => cargar(aleatoria(), null, nombreAn), 'chico')));
      function escalarTodo(f) { anim.pasos.forEach(p => { p.ms = Math.round(Math.max(MIN_MS, Math.min(MAX_MS, p.ms * f)) / 10) * 10; }); t = 0; rehacer(); }

      function franja(an) {
        const tt = an.pasos.reduce((s, p) => s + p.ms, 0);
        let acc = 0;
        const partes = an.pasos.map((p, i) => {
          const a = acc / tt * 100; acc += p.ms; const b = acc / tt * 100;
          return an.fundido ? p.c + ' ' + a + '%, ' + an.pasos[(i + 1) % an.pasos.length].c + ' ' + b + '%' : p.c + ' ' + a + '% ' + b + '%';
        });
        return h('span', { class: 'am-franja', style: { background: 'linear-gradient(90deg,' + partes.join(',') + ')' }, 'aria-hidden': 'true' });
      }
      const plantillas = h('div', { class: 'am-lista' });
      PLANTILLAS.forEach(p => plantillas.append(h('button', { type: 'button', class: 'am-item', onclick: () => cargar(p.anim, null, p.n + ' mía') }, franja(p.anim), h('span', { class: 'am-item-n' }, p.n))));
      const mias = h('div', { class: 'am-lista' });
      function pintarMias() {
        mias.innerHTML = '';
        const lista = propias.filter(p => p.anim);
        if (!lista.length) mias.append(h('p', { class: 'ayuda' }, 'Aquí aparecen las que guardes.'));
        lista.forEach(p => mias.append(h('div', { class: 'am-fila' },
          h('button', { type: 'button', class: 'am-item', 'aria-current': p === origen ? 'true' : null, onclick: () => cargar(p.anim, p, p.n) }, franja(p.anim), h('span', { class: 'am-item-n' }, p.n)),
          h('button', { type: 'button', class: 'am-borrar', 'aria-label': 'Borrar ' + p.n, title: 'Borrar', onclick: () => borrar(p) }, '×'))));
      }
      async function borrar(p) {
        if (!await App.dialogo('Borrar «' + p.n + '»', 'No se puede deshacer.', { si: 'Borrar', peligro: true })) return;
        propias = propias.filter(x => x !== p);
        if (origen === p) origen = null;
        await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
        pintarMias();
      }
      async function cargar(a, de, n) {
        if (sucio && !await App.dialogo('¿Descartar cambios?', 'Tu animación actual tiene cambios sin guardar.', { si: 'Descartar' })) return;
        anim = copia(a); origen = de; nombreAn = String(n).slice(0, 32); nombre.value = nombreAn;
        t = 0; tocando = true; pintarPlay(); pintarTrans(); pintarLinea(); elegir(0); pintarMias(); enviar();
        sucio = false;
      }

      async function guardar() {
        nombreAn = (nombre.value.trim() || 'Mi animación').slice(0, 32);
        nombre.value = nombreAn;
        const e = { n: nombreAn, cat: 'Mía', anim: copia(anim) };
        const k = origen ? propias.indexOf(origen) : -1;
        if (k >= 0) propias[k] = e; else propias.unshift(e);
        origen = e;
        await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
        sucio = false;
        pintarMias();
        if (enVivo) enviar(true);
        App.aviso('«' + nombreAn + '» guardada');
      }
      async function nueva() {
        await cargar({ fundido: true, pasos: [{ c: '#ffffff', ms: 600 }, { c: '#000000', ms: 600 }] }, null, 'Mi animación ' + (propias.filter(p => p.anim).length + 1));
      }

      let cola = Promise.resolve();
      function enviar(ya) {
        if (!enVivo) return;
        clearTimeout(envio);
        envio = setTimeout(() => {
          const datos = { nombre: origen && !sucio ? origen.n : '', fundido: anim.fundido, pasos: anim.pasos.map(p => ({ c: p.c, ms: Math.max(30, Math.round(p.ms / vel)) })) };
          cola = cola.then(() => App.llamar('vivo.colores', datos, { guardar: true })).then(() => { t = 0; }).catch(() => { });
        }, ya ? 0 : 250);
      }
      function parar() {
        clearTimeout(envio);
        cola = cola.then(() => App.llamar('vivo.parar', { restaurar: true })).catch(() => { });
      }

      let previo = performance.now(), raf = 0;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      function cuadro(ahora) {
        const dt = ahora - previo; previo = ahora;
        const tt = total();
        if (tocando && !arrastre) t = (t + dt * vel) % tt;
        const r = enTiempo(anim, t);
        vista.pintar(new Array(126).fill(r.color));
        if (!arrastre) cabezal.style.left = (t / tt * 100) + '%';
        reloj.textContent = (t / 1000).toFixed(1) + ' / ' + (tt / 1000).toFixed(1) + ' s';
        [...linea.children].forEach((b, k) => b.classList.toggle('sonando', k === r.k));
        if (!reduce || !tocando) raf = requestAnimationFrame(cuadro);
        else raf = setTimeout(() => cuadro(performance.now()), 120);
      }
      raf = requestAnimationFrame(cuadro);
      const teclas = e => {
        if (e.target.closest('input, textarea, [contenteditable]')) return;
        if (e.code === 'Space') { e.preventDefault(); alternar(); pintarEstado(); }
      };
      document.addEventListener('keydown', teclas);
      paradas.push(() => { cancelAnimationFrame(raf); clearTimeout(raf); document.removeEventListener('keydown', teclas); clearTimeout(envio); if (enVivo && (sucio || !origen)) App.llamar('vivo.parar', { restaurar: true }).catch(() => { }); });

      acciones.append(App.boton('Nueva', nueva, 'chico'), App.boton('Guardar', guardar, 'primario chico'));
      v.append(
        h('div', { class: 'heroe am-heroe' },
          h('div', { class: 'heroe-cabeza' }, nombre, estado),
          tk,
          h('div', { class: 'am-tiempo' }, pista, regla, transporte)),
        h('div', { class: 'dos' },
          h('div', { class: 'columna' }, bColor, bTodo),
          h('div', { class: 'pegado columna' },
            App.bloque('Mis animaciones', null, null, mias),
            App.bloque('Empezar desde', 'Una base para modificar.', null, plantillas))));
      pintarPlay(); pintarTrans(); pintarLinea(); elegir(0); pintarMias(); pintarEstado();
      bPlay.addEventListener('click', pintarEstado);
    },
    desmontar() { paradas.forEach(f => f()); paradas = []; }
  };
})();
