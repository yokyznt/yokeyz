(function () {
  const { h } = App;
  const ARC = true;
  const E = (n, cat, l, b) => ({ n, cat, l, b });
  const ESCENAS = [
    E('Sigilo rojo', 'Gaming', { modo: 2, velocidad: 1, color: '#ff1020', arcoiris: false }, { modo: 2, velocidad: 1, color: '#ff1020', arcoiris: false }),
    E('Arcade neón', 'Gaming', { modo: 3, velocidad: 3, arcoiris: ARC }, { modo: 3, velocidad: 3, arcoiris: ARC }),
    E('Reflejos', 'Gaming', { modo: 8, velocidad: 4, color: '#00e5ff', arcoiris: false }, { modo: 1, color: '#00e5ff', arcoiris: false }),
    E('Láser táctico', 'Gaming', { modo: 14, velocidad: 3, color: '#ff2a00', arcoiris: false }, { modo: 4, velocidad: 3, color: '#ff2a00', arcoiris: false }),
    E('Serpiente veloz', 'Gaming', { modo: 7, velocidad: 4, arcoiris: ARC, direccion: 0 }, { modo: 5, velocidad: 4, arcoiris: ARC }),
    E('Onda de impacto', 'Gaming', { modo: 5, velocidad: 3, color: '#ffffff', arcoiris: false }, { modo: 1, color: '#ffffff', arcoiris: false }),
    E('Océano', 'Calma', { modo: 2, velocidad: 1, color: '#0066ff', arcoiris: false }, { modo: 2, velocidad: 1, color: '#00b3ff', arcoiris: false }),
    E('Aurora', 'Calma', { modo: 10, velocidad: 1, color: '#00ff9c', arcoiris: false }, { modo: 4, velocidad: 1, color: '#8a2bff', arcoiris: false }),
    E('Lluvia nocturna', 'Calma', { modo: 17, velocidad: 1, color: '#3d9bff', arcoiris: false }, { modo: 2, velocidad: 1, color: '#3d9bff', arcoiris: false }),
    E('Bosque', 'Calma', { modo: 4, velocidad: 1, color: '#2fe06a', arcoiris: false, direccion: 0 }, { modo: 2, velocidad: 1, color: '#2fe06a', arcoiris: false }),
    E('Lavanda', 'Calma', { modo: 2, velocidad: 0, color: '#9b5cff', arcoiris: false }, { modo: 1, color: '#9b5cff', arcoiris: false }),
    E('Atardecer', 'Calma', { modo: 12, velocidad: 1, color: '#ff7a1a', arcoiris: false, direccion: 0 }, { modo: 4, velocidad: 1, color: '#ff3d6e', arcoiris: false }),
    E('Destellos', 'Fiesta', { modo: 16, velocidad: 3, arcoiris: ARC }, { modo: 4, velocidad: 4, arcoiris: ARC }),
    E('Caleidoscopio', 'Fiesta', { modo: 11, velocidad: 4, direccion: 0, arcoiris: ARC }, { modo: 3, velocidad: 4, arcoiris: ARC }),
    E('Ola arcoíris', 'Fiesta', { modo: 4, velocidad: 3, arcoiris: ARC, direccion: 0 }, { modo: 4, velocidad: 3, arcoiris: ARC }),
    E('Remolino', 'Fiesta', { modo: 15, velocidad: 4, direccion: 1, arcoiris: ARC }, { modo: 5, velocidad: 4, arcoiris: ARC }),
    E('Meteoros', 'Fiesta', { modo: 18, velocidad: 3, arcoiris: ARC }, { modo: 5, velocidad: 3, arcoiris: ARC }),
    E('Gotas de color', 'Fiesta', { modo: 6, velocidad: 3, arcoiris: ARC }, { modo: 3, velocidad: 3 }),
    E('Blanco suave', 'Trabajo', { modo: 1, color: '#f2f2f2', arcoiris: false }, { modo: 1, color: '#ffffff', arcoiris: false }),
    E('Ámbar nocturno', 'Trabajo', { modo: 1, color: '#ff9a3c', arcoiris: false }, { modo: 1, color: '#ff9a3c', arcoiris: false }),
    E('Concentración', 'Trabajo', { modo: 1, color: '#2d7dff', arcoiris: false }, { modo: 0 }),
    E('Converger', 'Trabajo', { modo: 9, velocidad: 2, color: '#ffffff', arcoiris: false }, { modo: 1, color: '#ffffff', arcoiris: false }),
    E('Solo la barra', 'Trabajo', { modo: 0 }, { modo: 2, velocidad: 1, color: '#ffffff', arcoiris: false }),
    E('Todo apagado', 'Trabajo', { modo: 0 }, { modo: 0 })
  ];
  const CATS = ['Todas', 'Gaming', 'Calma', 'Fiesta', 'Trabajo', 'Efectos', 'Mías'];
  const MODOS_PERMITIDOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19];
  const DIRS = { 4: 4, 7: 2, 11: 2, 12: 2, 15: 2 };
  const PALETA = ['#ff1020', '#ff7a1a', '#ffd400', '#2fe06a', '#00e5ff', '#2d7dff', '#9b5cff', '#ff3d9a', '#ffffff'];
  let paradas = [];

  const periodo = l => 5200 - (l.velocidad || 0) * 900;
  const aRgb = x => { const n = parseInt(String(x || '#000000').slice(1), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const hsv = (hh, s, v) => {
    hh = ((hh % 1) + 1) % 1 * 6;
    const i = Math.floor(hh), f = hh - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i % 6].map(x => Math.round(x * 255));
  };
  const apagado = () => new Array(126).fill('#000000');

  function barraColores(b, u, n) {
    const salida = [];
    for (let k = 0; k < n; k++) {
      const x = k / n;
      const base = b.arcoiris ? hsv(x + u, 1, 1) : aRgb(b.color || '#ffffff');
      let f = 1;
      if (!b.modo) f = 0;
      else if (b.modo === 2) f = 0.5 - 0.5 * Math.cos(Math.PI * 2 * u);
      else if (b.modo === 3) { salida.push(hsv(u, 1, 1)); continue; }
      else if (b.modo === 4) f = 0.2 + 0.8 * (0.5 + 0.5 * Math.cos(Math.PI * 2 * (x - u)));
      else if (b.modo === 5) { const dd = ((x - u) % 1 + 1) % 1; f = dd < 0.25 ? 1 - dd / 0.25 : 0; }
      salida.push(base.map(c => Math.round(c * f)));
    }
    return salida;
  }

  function cuadroDe(l, t, d) {
    if (!l.modo) return apagado();
    if (l.modo === 13) return new Array(126).fill('#7a2bff');
    return Firmware.cuadro(l.modo, l, (t / periodo(l)) % 1, d);
  }

  function miniatura(canvas, d) {
    const g = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const m = 10, s = Math.min((W - m * 2) / d.ancho, (H - m * 2 - 14) / d.alto);
    const ox = (W - d.ancho * s) / 2, oy = m;
    const radio = Math.max(2, s * 0.3);
    return (colores, barra) => {
      g.clearRect(0, 0, W, H);
      for (const t of d.teclas) {
        const c = colores[t.i] || '#000000';
        const lum = Math.max(...aRgb(c));
        g.fillStyle = lum > 18 ? c : 'rgba(128,128,128,.2)';
        g.beginPath(); g.arc(ox + (t.x + t.w / 2) * s, oy + (t.y + t.h / 2) * s, radio, 0, Math.PI * 2); g.fill();
      }
      const n = barra.length, y = H - m, paso = (W - m * 4) / n;
      barra.forEach((c, k) => {
        g.fillStyle = Math.max(...c) > 18 ? 'rgb(' + c.join(',') + ')' : 'rgba(128,128,128,.2)';
        g.beginPath(); g.arc(m * 2 + paso * (k + 0.5), y, radio * 0.8, 0, Math.PI * 2); g.fill();
      });
    };
  }

  function bucle(fn, cada) {
    let raf = 0, vivo = true, ultimo = 0;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function paso(t) {
      if (!vivo) return;
      if (t - ultimo > cada) { ultimo = t; fn(t); }
      if (!reduce) raf = requestAnimationFrame(paso);
    }
    raf = requestAnimationFrame(paso);
    return () => { vivo = false; cancelAnimationFrame(raf); };
  }

  Paginas.escenas = {
    titulo: 'Efectos',
    async montar(v, acciones) {
      const d = App.modelo();
      const Z = App.LUZ;
      let propias = (await App.llamar('datos.leer', { nombre: 'escenas' }).catch(() => null)) || [];
      if (!Array.isArray(propias)) propias = [];
      let l = await App.llamar('luces.leer');
      let s = Object.assign({ modo: 0, velocidad: 2, brillo: 4, color: '#ffffff', arcoiris: false }, l.lateral || {});
      delete l.lateral;
      let cat = 'Todas', activa = null, previa = null, imagen = null, nombreActual = Z.MODOS[l.modo] || '';
      try { cat = localStorage.getItem('yk-esc-cat') || 'Todas'; } catch (x) { }
      if (!CATS.includes(cat)) cat = 'Todas';
      const efectos = (d.efectos && d.efectos.length ? Z.DISPONIBLES.filter(i => d.efectos.includes(i)) : Z.DISPONIBLES);
      const tarjetasEfecto = efectos.map(i => Object.assign(E(Z.MODOS[i], 'Efecto', { modo: i }, null), { efecto: true }));
      const conActual = e => e.efecto ? Object.assign({}, l, { modo: e.l.modo, direccion: 0 }) : e.l;
      const brillo = x => 0.35 + (x == null ? 4 : x) / 4 * 0.65;

      async function cargarImagen() {
        imagen = l.modo === 13 ? ((await App.llamar('pintar.leer', { capa: l.capa || 0 }).catch(() => null)) || {}).colores || null : null;
      }
      await cargarImagen();

      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d });
      const barra = h('div', { class: 'esc-barra', 'aria-hidden': 'true' }, Array.from({ length: 36 }, () => h('i')));
      const puntos = [...barra.children];
      const nombre = h('span', { class: 'esc-nombre' }, nombreActual);
      const etiqueta = h('span', { class: 'esc-cat' }, 'En tu teclado');
      function rotulo() {
        nombre.textContent = previa ? previa.n : nombreActual;
        etiqueta.textContent = previa ? 'Vista previa' : 'En tu teclado';
      }

      paradas.push(bucle(t => {
        const pl = previa ? conActual(previa) : l;
        const pb = previa && previa.b ? previa.b : s;
        const cuadro = !previa && l.modo === 13 && imagen ? imagen : cuadroDe(pl, t, d);
        vista.pintar(cuadro.map(c => App.escalar(c, brillo(pl.brillo))));
        if (d.barra === false) return;
        barraColores(pb, (t / periodo(pb)) % 1, puntos.length).forEach((c, k) => {
          const lum = Math.max(...c), rgb = 'rgb(' + c.join(',') + ')';
          puntos[k].style.background = lum > 18 ? rgb : '';
          puntos[k].style.boxShadow = lum > 40 ? '0 0 8px ' + rgb : '';
        });
      }, 33));

      const rejilla = h('div', { class: 'esc-rejilla' });
      let dibujos = [];

      function tarjeta(e, propia, indice) {
        const cv = h('canvas', { width: 280, height: 116, class: 'esc-mini', 'aria-hidden': 'true' });
        const salir = () => { if (previa === e) { previa = null; rotulo(); } };
        const b = h('button', {
          class: 'esc-tarjeta', type: 'button', 'aria-pressed': activa === e ? 'true' : 'false',
          onmouseenter: () => { previa = e; rotulo(); }, onfocus: () => { previa = e; rotulo(); },
          onmouseleave: salir, onblur: salir, onclick: () => aplicar(e)
        }, cv, h('span', { class: 'esc-pie' }, h('span', { class: 'esc-t' }, e.n), h('span', { class: 'esc-c' }, e.efecto ? String(e.l.modo).padStart(2, '0') : e.cat)));
        dibujos.push({ e, b, pinta: miniatura(cv, d) });
        const borrar = propia ? h('button', {
          class: 'esc-borrar', type: 'button', 'aria-label': 'Borrar ' + e.n, onclick: async () => {
            if (!(await App.dialogo('¿Borrar «' + e.n + '»?', null, { si: 'Borrar', peligro: true }))) return;
            propias.splice(indice, 1);
            await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
            pintarRejilla();
          }
        }, '×') : null;
        return h('div', { class: 'esc-celda' }, b, borrar);
      }

      function pintarRejilla() {
        dibujos = [];
        rejilla.innerHTML = '';
        const mias = propias.map((e, i) => [e, true, i]);
        const la = d.lateral || [];
        const vale = e => efectos.concat(0).includes(e.l.modo || 0) && (d.barra === false || !la.length || la.includes(e.b.modo || 0));
        const base = ESCENAS.filter(vale);
        const lista = cat === 'Mías' ? mias : cat === 'Efectos' ? tarjetasEfecto.map(e => [e, false]) : cat === 'Todas' ? [...mias, ...base.map(e => [e, false])] : base.filter(e => e.cat === cat).map(e => [e, false]);
        if (!lista.length) rejilla.append(h('p', { class: 'esc-vacio' }, 'Aún no guardas escenas. Ajusta tus luces y pulsa «Guardar».'));
        lista.forEach(([e, p, i]) => rejilla.append(tarjeta(e, p, i)));
      }

      paradas.push(bucle(t => {
        for (const { e, pinta } of dibujos) {
          const b = e.b || s;
          pinta(cuadroDe(conActual(e), t, d), barraColores(b, (t / periodo(b)) % 1, d.barra === false ? 0 : 20));
        }
      }, 66));

      const vel = App.rango('Velocidad', { min: 0, max: 4, valor: l.velocidad, alCambiar: x => cambiar({ velocidad: x }) });
      const bri = App.rango('Brillo', { min: 0, max: 4, valor: l.brillo, alCambiar: x => cambiar({ brillo: x }) });
      const color = App.selectorColor(l.color || '#ffffff', c => cambiar({ color: c, arcoiris: false }));
      const arc = App.interruptor('Colores arcoíris', l.arcoiris, x => cambiar({ arcoiris: x }));
      const dirCaja = h('div', { class: 'control' });
      const capaCaja = h('div', { class: 'control' });
      function controles() {
        dibujos.forEach(x => x.b.setAttribute('aria-pressed', x.e === activa || (x.e.efecto && !activa && x.e.l.modo === l.modo) ? 'true' : 'false'));
        vel.desactivar(Z.SIN_VEL.includes(l.modo));
        color.style.display = Z.SIN_COLOR.includes(l.modo) ? 'none' : '';
        arc.style.display = Z.SIN_COLOR.includes(l.modo) ? 'none' : '';
        color.poner(l.color || '#ffffff'); arc.poner(!!l.arcoiris); vel.poner(l.velocidad || 0); bri.poner(l.brillo == null ? 4 : l.brillo);
        dirCaja.innerHTML = '';
        const ops = Z.DIRECCION[l.modo];
        if (ops) dirCaja.append(h('div', { class: 'control-cabeza' }, h('span', {}, 'Dirección')), App.segmentado(ops, Math.min(l.direccion || 0, ops.length - 1), i => cambiar({ direccion: i }), true));
        capaCaja.innerHTML = '';
        if (l.modo === 13) capaCaja.append(h('div', { class: 'control-cabeza' }, h('span', {}, 'Imagen guardada')), App.segmentado(['1', '2', '3', '4', '5'], l.capa || 0, i => cambiar({ capa: i }), true));
      }

      let cola = Promise.resolve();
      const enviarLuz = () => { cola = cola.then(() => App.llamar('luces.poner', Object.assign({}, l.modo === 13 ? { modo: 13, capa: l.capa || 0, brillo: l.brillo, velocidad: l.velocidad } : l), { guardar: true })).catch(() => { }); return cola; };
      const enviarBarra = () => { cola = cola.then(() => App.llamar('luces.lateral', Object.assign({}, s), { guardar: true })).catch(() => { }); return cola; };

      function cambiar(cambio) {
        Object.assign(l, cambio);
        if ('modo' in cambio || 'capa' in cambio) cargarImagen();
        controles();
        enviarLuz();
      }

      function aplicar(e) {
        activa = e.efecto ? null : e;
        previa = null;
        l = Object.assign({}, l, { direccion: 0 }, e.efecto ? { modo: e.l.modo } : e.l);
        if (e.b && d.barra !== false) { s = Object.assign({}, s, { direccion: 0 }, e.b); pintarBarraControles(); enviarBarra(); }
        nombreActual = e.n;
        rotulo();
        cargarImagen();
        controles();
        enviarLuz().then(() => { if (!e.efecto) App.aviso('«' + e.n + '» en tu teclado'); });
      }

      const latVel = App.rango('Velocidad', { min: 0, max: 4, valor: s.velocidad, alCambiar: x => lateral({ velocidad: x }) });
      const latBri = App.rango('Brillo', { min: 0, max: 4, valor: s.brillo, alCambiar: x => lateral({ brillo: x }) });
      const latColor = App.selectorColor(s.color || '#ffffff', c => lateral({ color: c, arcoiris: false }));
      const latArc = App.interruptor('Colores arcoíris', s.arcoiris, x => lateral({ arcoiris: x }));
      const latModos = h('div', { class: 'grupos grupos-rejilla' }, Z.LATERAL.map((n, i) => (d.lateral && d.lateral.length && !d.lateral.includes(i)) ? null : h('button', { class: 'grupo', type: 'button', 'data-i': i, onclick: () => lateral({ modo: i }) }, n)));
      function pintarBarraControles() {
        latModos.querySelectorAll('.grupo').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.i) === s.modo ? 'true' : 'false'));
        latVel.poner(s.velocidad || 0); latBri.poner(s.brillo == null ? 4 : s.brillo); latColor.poner(s.color || '#ffffff'); latArc.poner(!!s.arcoiris);
        const sinColor = s.modo === 0 || s.modo === 3;
        latColor.style.display = sinColor ? 'none' : ''; latArc.style.display = sinColor ? 'none' : '';
        latVel.desactivar(s.modo === 0 || s.modo === 1);
      }
      function lateral(cambio) {
        Object.assign(s, cambio);
        activa = null;
        pintarBarraControles();
        controles();
        enviarBarra();
      }

      function azar() {
        const permitidos = MODOS_PERMITIDOS.filter(x => efectos.includes(x));
        const modo = permitidos[Math.floor(Math.random() * permitidos.length)];
        const a = Math.random() < 0.4;
        const c = PALETA[Math.floor(Math.random() * PALETA.length)];
        const nl = { modo, velocidad: Math.floor(Math.random() * 5), color: c, arcoiris: a };
        if (DIRS[modo]) nl.direccion = Math.floor(Math.random() * DIRS[modo]);
        aplicar(E('Sorpresa', 'Azar', nl, { modo: 1 + Math.floor(Math.random() * 5), velocidad: Math.floor(Math.random() * 5), color: c, arcoiris: a }));
      }

      async function guardarActual() {
        const n = await App.dialogo('Guardar como escena', null, { si: 'Guardar', campo: 'Mi escena ' + (propias.length + 1) });
        if (!n) return;
        const nl = { modo: l.modo, velocidad: l.velocidad, brillo: l.brillo, color: l.color, arcoiris: l.arcoiris, direccion: l.direccion };
        if (l.modo === 13) nl.capa = l.capa || 0;
        propias.unshift(E(String(n).trim().slice(0, 32) || 'Mi escena', 'Mía', nl, { modo: s.modo, velocidad: s.velocidad, brillo: s.brillo, color: s.color, arcoiris: s.arcoiris, direccion: s.direccion }));
        await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
        elegirCat('Mías');
        App.aviso('Escena guardada');
      }

      const hacerFiltros = () => {
        const x = App.segmentado(CATS, CATS.indexOf(cat), i => elegirCat(CATS[i]), true);
        x.classList.add('esc-filtros');
        return x;
      };
      let filtros = hacerFiltros();
      function elegirCat(c) {
        const cambio = c !== cat;
        cat = c;
        try { localStorage.setItem('yk-esc-cat', c); } catch (x) { }
        if (cambio) { const nuevo = hacerFiltros(); filtros.replaceWith(nuevo); filtros = nuevo; }
        pintarRejilla();
        controles();
      }

      acciones.append(App.boton('Sorpréndeme', azar, 'chico'), App.boton('Guardar', guardarActual, 'primario chico'));
      v.append(
        h('div', { class: 'heroe esc-heroe' },
          h('div', { class: 'heroe-cabeza' }, h('span', { class: 'esc-titulo' }, nombre, etiqueta)),
          tk, d.barra === false ? null : barra),
        h('div', { class: 'dos' },
          h('div', { class: 'columna' }, h('div', { class: 'esc-barra-filtros' }, filtros), rejilla),
          h('div', { class: 'pegado columna' },
            App.bloque('Ajustar', null, null, bri, vel, dirCaja, capaCaja, color, arc),
            d.barra === false ? null : App.bloque('Barra de luz', null, null, latModos, latBri, latVel, latColor, latArc))));
      pintarRejilla();
      pintarBarraControles();
      controles();
    },
    desmontar() { paradas.forEach(f => f()); paradas = []; }
  };
})();
