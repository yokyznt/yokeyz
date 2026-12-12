(function () {
  const { h } = App;
  const ARC = true;
  const REACTIVOS = [5, 8, 14, 19];
  const E = (n, l, b) => ({ n, cat: REACTIVOS.includes(l.modo) ? 'Reactivo' : 'Pasivo', l, b });
  const ESCENAS = [
    E('Sigilo rojo', { modo: 2, velocidad: 1, color: '#ff1020', arcoiris: false }, { modo: 2, velocidad: 1, color: '#ff1020', arcoiris: false }),
    E('Arcade neón', { modo: 3, velocidad: 3, arcoiris: ARC }, { modo: 3, velocidad: 3, arcoiris: ARC }),
    E('Reflejos', { modo: 8, velocidad: 4, color: '#00e5ff', arcoiris: false }, { modo: 1, color: '#00e5ff', arcoiris: false }),
    E('Láser táctico', { modo: 14, velocidad: 3, color: '#ff2a00', arcoiris: false }, { modo: 4, velocidad: 3, color: '#ff2a00', arcoiris: false }),
    E('Serpiente veloz', { modo: 7, velocidad: 4, arcoiris: ARC, direccion: 0 }, { modo: 5, velocidad: 4, arcoiris: ARC }),
    E('Onda de impacto', { modo: 5, velocidad: 3, color: '#ffffff', arcoiris: false }, { modo: 1, color: '#ffffff', arcoiris: false }),
    E('Océano', { modo: 2, velocidad: 1, color: '#0066ff', arcoiris: false }, { modo: 2, velocidad: 1, color: '#00b3ff', arcoiris: false }),
    E('Aurora', { modo: 10, velocidad: 1, color: '#00ff9c', arcoiris: false }, { modo: 4, velocidad: 1, color: '#8a2bff', arcoiris: false }),
    E('Lluvia nocturna', { modo: 17, velocidad: 1, color: '#3d9bff', arcoiris: false }, { modo: 2, velocidad: 1, color: '#3d9bff', arcoiris: false }),
    E('Bosque', { modo: 4, velocidad: 1, color: '#2fe06a', arcoiris: false, direccion: 0 }, { modo: 2, velocidad: 1, color: '#2fe06a', arcoiris: false }),
    E('Lavanda', { modo: 2, velocidad: 0, color: '#9b5cff', arcoiris: false }, { modo: 1, color: '#9b5cff', arcoiris: false }),
    E('Atardecer', { modo: 12, velocidad: 1, color: '#ff7a1a', arcoiris: false, direccion: 0 }, { modo: 4, velocidad: 1, color: '#ff3d6e', arcoiris: false }),
    E('Destellos', { modo: 16, velocidad: 3, arcoiris: ARC }, { modo: 4, velocidad: 4, arcoiris: ARC }),
    E('Caleidoscopio', { modo: 11, velocidad: 4, direccion: 0, arcoiris: ARC }, { modo: 3, velocidad: 4, arcoiris: ARC }),
    E('Ola arcoíris', { modo: 4, velocidad: 3, arcoiris: ARC, direccion: 0 }, { modo: 4, velocidad: 3, arcoiris: ARC }),
    E('Remolino', { modo: 15, velocidad: 4, direccion: 1, arcoiris: ARC }, { modo: 5, velocidad: 4, arcoiris: ARC }),
    E('Meteoros', { modo: 18, velocidad: 3, arcoiris: ARC }, { modo: 5, velocidad: 3, arcoiris: ARC }),
    E('Gotas de color', { modo: 6, velocidad: 3, arcoiris: ARC }, { modo: 3, velocidad: 3 }),
    E('Blanco suave', { modo: 1, color: '#f2f2f2', arcoiris: false }, { modo: 1, color: '#ffffff', arcoiris: false }),
    E('Ámbar nocturno', { modo: 1, color: '#ff9a3c', arcoiris: false }, { modo: 1, color: '#ff9a3c', arcoiris: false }),
    E('Concentración', { modo: 1, color: '#2d7dff', arcoiris: false }, { modo: 0 }),
    E('Converger', { modo: 9, velocidad: 2, color: '#ffffff', arcoiris: false }, { modo: 1, color: '#ffffff', arcoiris: false }),
    E('Solo la barra', { modo: 0 }, { modo: 2, velocidad: 1, color: '#ffffff', arcoiris: false }),
    E('Todo apagado', { modo: 0 }, { modo: 0 }),
    E('Pulso eléctrico', { modo: 19, velocidad: 4, color: '#00e5ff', arcoiris: false }, { modo: 2, velocidad: 3, color: '#00e5ff', arcoiris: false }),
    E('Sangre', { modo: 10, velocidad: 2, color: '#ff0010', arcoiris: false }, { modo: 2, velocidad: 2, color: '#ff0010', arcoiris: false }),
    E('Tóxico', { modo: 17, velocidad: 3, color: '#7dff00', arcoiris: false }, { modo: 4, velocidad: 3, color: '#7dff00', arcoiris: false }),
    E('Plasma', { modo: 12, velocidad: 3, arcoiris: ARC, direccion: 0 }, { modo: 4, velocidad: 3, arcoiris: ARC }),
    E('Marea', { modo: 10, velocidad: 1, color: '#00b3ff', arcoiris: false }, { modo: 2, velocidad: 1, color: '#0066ff', arcoiris: false }),
    E('Luciérnagas', { modo: 6, velocidad: 1, color: '#ffd400', arcoiris: false }, { modo: 0 }),
    E('Nieve', { modo: 17, velocidad: 0, color: '#ffffff', arcoiris: false }, { modo: 2, velocidad: 0, color: '#bfefff', arcoiris: false }),
    E('Rosa', { modo: 2, velocidad: 1, color: '#ff3d9a', arcoiris: false }, { modo: 2, velocidad: 1, color: '#ff3d9a', arcoiris: false }),
    E('Lluvia arcoíris', { modo: 17, velocidad: 3, arcoiris: ARC }, { modo: 4, velocidad: 3, arcoiris: ARC }),
    E('Láser disco', { modo: 14, velocidad: 4, arcoiris: ARC }, { modo: 5, velocidad: 4, arcoiris: ARC }),
    E('Onda arcoíris', { modo: 5, velocidad: 3, arcoiris: ARC }, { modo: 4, velocidad: 3, arcoiris: ARC }),
    E('Neón total', { modo: 3, velocidad: 4 }, { modo: 3, velocidad: 4 }),
    E('Teclas que brillan', { modo: 8, velocidad: 2, color: '#ffffff', arcoiris: false }, { modo: 0 }),
    E('Cian tenue', { modo: 1, color: '#00c8d0', arcoiris: false }, { modo: 1, color: '#00c8d0', arcoiris: false }),
    E('Lectura', { modo: 1, color: '#ffd9a0', arcoiris: false }, { modo: 1, color: '#ffd9a0', arcoiris: false }),
    E('Huellas', { modo: 8, velocidad: 2, arcoiris: ARC }, { modo: 4, velocidad: 2, arcoiris: ARC }),
    E('Apagón', { modo: 19, velocidad: 3, color: '#ffffff', arcoiris: false }, { modo: 1, color: '#ffffff', arcoiris: false }),
    E('Eco rojo', { modo: 5, velocidad: 3, color: '#ff1020', arcoiris: false }, { modo: 2, velocidad: 2, color: '#ff1020', arcoiris: false })
  ];
  const A = (n, fundido, ...pasos) => ({ n, cat: 'Pasivo', anim: { fundido, pasos: pasos.map(([c, ms]) => ({ c, ms })) } });
  const ANIMADAS = [
    A('Latido', true, ['#140003', 520], ['#ff1030', 110], ['#3a0008', 110], ['#ff1030', 110], ['#140003', 640]),
    A('Policía', false, ['#ff0000', 90], ['#000000', 60], ['#ff0000', 90], ['#000000', 260], ['#0040ff', 90], ['#000000', 60], ['#0040ff', 90], ['#000000', 260]),
    A('Vela', true, ['#ff8a1a', 180], ['#ff6a00', 120], ['#ffa040', 220], ['#ff7010', 90], ['#ff9530', 260], ['#e05a00', 140]),
    A('Fuego', true, ['#ff2a00', 150], ['#ff7a00', 120], ['#ff4000', 90], ['#ffb000', 140], ['#ff1a00', 110]),
    A('Tormenta', false, ['#050a20', 1800], ['#ffffff', 60], ['#050a20', 90], ['#c8d8ff', 50], ['#050a20', 2400]),
    A('Mar profundo', true, ['#003cff', 1800], ['#00b3ff', 1800], ['#0066cc', 1800], ['#00e0c0', 1800]),
    A('Puesta de sol', true, ['#ff3d00', 2500], ['#ff7a1a', 2500], ['#ff2d7a', 2500], ['#7a2bff', 2500]),
    A('Aurora boreal', true, ['#00ff9c', 2200], ['#00c8ff', 2200], ['#8a2bff', 2200], ['#00ff60', 2200]),
    A('Arcoíris lento', true, ['#ff0000', 1200], ['#ffd000', 1200], ['#00ff40', 1200], ['#00e0ff', 1200], ['#2040ff', 1200], ['#ff00d0', 1200]),
    A('Disco', false, ['#ff0040', 200], ['#00e0ff', 200], ['#ffe000', 200], ['#8a2bff', 200], ['#00ff60', 200], ['#ff7a00', 200]),
    A('Estrobo', false, ['#ffffff', 50], ['#000000', 90]),
    A('Alerta', true, ['#ff0000', 350], ['#200000', 350]),
    A('Neón pulso', true, ['#ff00d4', 900], ['#00f0ff', 900]),
    A('Matrix', true, ['#00ff41', 400], ['#003b0f', 300], ['#00c832', 500], ['#002208', 250]),
    A('Hielo', true, ['#bfefff', 1600], ['#4fc3ff', 1600], ['#ffffff', 1600]),
    A('Lava', true, ['#ff1a00', 1400], ['#ff5a00', 1000], ['#b30000', 1400]),
    A('Navidad', true, ['#ff0018', 900], ['#00d040', 900], ['#ffffff', 600]),
    A('México', true, ['#00a84f', 1200], ['#ffffff', 1200], ['#e0001a', 1200]),
    A('Vaporwave', true, ['#ff6ad5', 1500], ['#c774e8', 1500], ['#94d0ff', 1500], ['#8795e8', 1500]),
    A('Halloween', true, ['#ff6a00', 900], ['#7a00ff', 900]),
    A('Semáforo', false, ['#00d040', 1500], ['#ffd000', 700], ['#ff0010', 1500])
  ];
  const VEL_ANIM = [0.4, 0.65, 1, 1.6, 2.5];
  function colorAnim(an, t, f) {
    const total = an.pasos.reduce((s, p) => s + p.ms, 0) / f;
    let ms = t % total, k = 0;
    while (k < an.pasos.length - 1 && ms >= an.pasos[k].ms / f) { ms -= an.pasos[k].ms / f; k++; }
    const a = aRgb(an.pasos[k].c), b = aRgb(an.pasos[(k + 1) % an.pasos.length].c);
    const u = an.fundido ? ms / (an.pasos[k].ms / f) : 0;
    return '#' + a.map((x, i) => Math.round(x + (b[i] - x) * u).toString(16).padStart(2, '0')).join('');
  }
  const P = (n, pc) => ({ n, cat: 'Tu PC', pc });
  const PC = [
    P('Música en barras', { tipo: 'musica', estilo: 0 }),
    P('Música desde el centro', { tipo: 'musica', estilo: 1 }),
    P('Música desde la izquierda', { tipo: 'musica', estilo: 2 }),
    P('Color de tu pantalla', { tipo: 'pantalla', zona: 'todo' }),
    P('Centro de tu pantalla', { tipo: 'pantalla', zona: 'centro' })
  ];
  const CATS = ['Todas', 'Pasivos', 'Reactivos', 'Con tu PC', 'Mías'];
  const aHex = a => '#' + a.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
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
      const caps = App.caps();
      const fw = caps.lucesFirmware !== false, stream = caps.lucesStream !== false;
      const ev = stream ? await App.llamar('vivo.estado').catch(() => ({})) : {};
      let l = fw ? await App.llamar('luces.leer') : { modo: 0, velocidad: 2, brillo: 4, color: '#ffffff', arcoiris: false };
      let s = Object.assign({ modo: 0, velocidad: 2, brillo: 4, color: '#ffffff', arcoiris: false }, l.lateral || {});
      delete l.lateral;
      let vivoAnim = ev.animacion && ev.nombre ? [...propias, ...ANIMADAS].find(x => x.anim && x.n === ev.nombre) || null : null;
      let pcAct = ev.musica ? PC.find(p => p.pc.tipo === 'musica' && p.pc.estilo === (ev.estilo || 0)) : ev.pantalla ? PC.find(p => p.pc.tipo === 'pantalla' && p.pc.zona === (ev.zona || 'todo')) : null;
      let velA = 2, editor = null, ganancia = ev.ganancia || 1;
      let cat = 'Todas', activa = vivoAnim || pcAct, previa = null, imagen = null, nombreActual = activa ? activa.n : fw ? Z.MODOS[l.modo] || '' : 'Elige un efecto';
      try { cat = localStorage.getItem('yk-esc-cat') || 'Todas'; } catch (x) { }
      const cats = CATS.filter(c => fw || (c !== 'Reactivos' && (c !== 'Pasivos' || stream) && (c !== 'Con tu PC' || stream)));
      if (!cats.includes(cat)) cat = 'Todas';
      const efectos = (d.efectos && d.efectos.length ? Z.DISPONIBLES.filter(i => d.efectos.includes(i)) : Z.DISPONIBLES);
      const cols = [...new Set(d.teclas.map(k => Math.floor(k.x + k.w / 2)))].sort((a, b) => a - b);
      function cuadroPc(pc, t) {
        const f = (t % 6000) / 6000, c = apagado();
        if (pc.tipo === 'musica') {
          const n = cols.length, centro = (n - 1) / 2;
          const alt = cols.map((x, k) => {
            const pos = pc.estilo === 1 ? Math.abs(k - centro) / centro : pc.estilo === 2 ? k / (n - 1) : 0;
            return pc.estilo ? Math.max(0, (0.55 + 0.45 * Math.sin(f * 6.283 * 4)) * 1.3 - pos) : 0.5 + 0.5 * Math.sin(f * 6.283 * 3 + k * 0.7) * Math.sin(f * 6.283 + k * 0.23);
          });
          d.teclas.forEach(k => { const j = cols.indexOf(Math.floor(k.x + k.w / 2)); if (6 - k.y <= alt[j] * 6) c[k.i] = aHex(hsv(j / n + f, 1, 1)); });
        } else {
          const a = hsv(f, 0.85, 1), b = hsv(f + 0.12, 0.85, 1);
          d.teclas.forEach(k => {
            const u = (k.x + k.w / 2) / d.ancho;
            const fuera = pc.zona === 'centro' ? Math.max(0.15, 1 - Math.abs(u - 0.5) * 1.7) : 1;
            c[k.i] = aHex(a.map((x, i) => (x + (b[i] - x) * u) * fuera));
          });
        }
        return c;
      }
      const conActual = e => e.efecto ? Object.assign({}, l, { modo: e.l.modo, direccion: 0 }) : e.l;
      const brillo = x => 0.35 + (x == null ? 4 : x) / 4 * 0.65;
      const uniforme = c => new Array(126).fill(c);
      const cuadroTarjeta = (e, t) => e.pc ? cuadroPc(e.pc, t) : e.anim ? uniforme(colorAnim(e.anim, t, e === vivoAnim ? VEL_ANIM[velA] : 1)) : cuadroDe(conActual(e), t, d);

      async function cargarImagen() {
        imagen = fw && l.modo === 13 ? ((await App.llamar('pintar.leer', { capa: l.capa || 0 }).catch(() => null)) || {}).colores || null : null;
      }
      await cargarImagen();

      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d });
      const barra = h('div', { class: 'esc-barra', 'aria-hidden': 'true' }, Array.from({ length: 36 }, () => h('i')));
      const puntos = [...barra.children];
      const nombre = h('span', { class: 'esc-nombre' }, nombreActual);
      const etiqueta = h('span', { class: 'esc-cat' }, 'En tu teclado');
      function rotulo() {
        nombre.textContent = editor ? editor.e.n : previa ? previa.n : nombreActual;
        etiqueta.textContent = editor ? 'Creando' : previa ? 'Vista previa' : vivoAnim || pcAct ? 'En tu teclado · con Yokeyz abierto' : 'En tu teclado';
      }

      paradas.push(bucle(t => {
        const fuente = editor ? editor.e : previa;
        const pb = previa && previa.b ? previa.b : s;
        const cuadro = fuente ? cuadroTarjeta(fuente, t) : vivoAnim || pcAct ? cuadroTarjeta(vivoAnim || pcAct, t) : l.modo === 13 && imagen ? imagen : cuadroDe(l, t, d);
        const br = fuente && fuente.l ? conActual(fuente).brillo : l.brillo;
        vista.pintar(cuadro.map(c => App.escalar(c, brillo(br))));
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
        }, cv, h('span', { class: 'esc-pie' }, h('span', { class: 'esc-t' }, e.n), h('span', { class: 'esc-c' }, e.cat)));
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
        const la = d.lateral || [];
        const vale = e => !e.l ? stream : fw && (efectos.concat(0).includes(e.l.modo || 0) && (d.barra === false || !la.length || la.includes(e.b.modo || 0)));
        const base = ESCENAS.filter(vale);
        const mias = propias.map((e, i) => [e, true, i]).filter(([e]) => vale(e));
        const x = a => a.map(e => [e, false]);
        const pasivos = [...base.filter(e => e.cat === 'Pasivo'), ...(stream ? ANIMADAS : [])], reactivos = base.filter(e => e.cat === 'Reactivo');
        const lista = cat === 'Mías' ? mias : cat === 'Pasivos' ? x(pasivos) : cat === 'Reactivos' ? x(reactivos) : cat === 'Con tu PC' ? x(stream ? PC : []) : [...mias, ...x(pasivos), ...x(reactivos), ...x(stream ? PC : [])];
        if (stream && (cat === 'Pasivos' || cat === 'Mías')) rejilla.append(h('div', { class: 'esc-celda' }, h('button', { class: 'esc-tarjeta esc-crear', type: 'button', onclick: () => abrirEditor(null) },
          h('span', { class: 'esc-mas', 'aria-hidden': 'true' }, '+'), h('span', { class: 'esc-pie' }, h('span', { class: 'esc-t' }, 'Crear animación'), h('span', { class: 'esc-c' }, 'Tuya')))));
        if (!lista.length) rejilla.append(h('p', { class: 'esc-vacio' }, 'Aún no tienes nada guardado. Crea una animación o ajusta tus luces y pulsa «Guardar».'));
        lista.forEach(([e, p, i]) => rejilla.append(tarjeta(e, p, i)));
      }

      paradas.push(bucle(t => {
        for (const { e, pinta } of dibujos) {
          const b = e.b || s;
          pinta(cuadroTarjeta(e, t), barraColores(b, (t / periodo(b)) % 1, d.barra === false ? 0 : 20));
        }
      }, 66));

      const vel = App.rango('Velocidad', { min: 0, max: 4, valor: l.velocidad, alCambiar: x => cambiar({ velocidad: x }) });
      const bri = App.rango('Brillo', { min: 0, max: 4, valor: l.brillo, alCambiar: x => cambiar({ brillo: x }) });
      const color = App.selectorColor(l.color || '#ffffff', c => cambiar({ color: c, arcoiris: false }));
      const arc = App.interruptor('Colores arcoíris', l.arcoiris, x => cambiar({ arcoiris: x }));
      const dirCaja = h('div', { class: 'control' });
      const capaCaja = h('div', { class: 'control' });
      function controles() {
        dibujos.forEach(x => x.b.setAttribute('aria-pressed', x.e === activa || x.e === vivoAnim || x.e === pcAct ? 'true' : 'false'));
        bAjustar.style.display = !fw || vivoAnim || pcAct || editor ? 'none' : '';
        bAnim.style.display = vivoAnim && !editor ? '' : 'none';
        bPc.style.display = pcAct && !editor ? '' : 'none';
        pintarPc();
        bEditor.style.display = editor ? '' : 'none';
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
      const enviarLuz = () => { if (!fw) return cola; cola = cola.then(() => App.llamar('luces.poner', Object.assign({}, l.modo === 13 ? { modo: 13, capa: l.capa || 0, brillo: l.brillo, velocidad: l.velocidad } : l), { guardar: true })).catch(() => { }); return cola; };
      const enviarBarra = () => { cola = cola.then(() => App.llamar('luces.lateral', Object.assign({}, s), { guardar: true })).catch(() => { }); return cola; };

      function cambiar(cambio) {
        vivoAnim = null; pcAct = null;
        Object.assign(l, cambio);
        if ('modo' in cambio || 'capa' in cambio) cargarImagen();
        controles();
        enviarLuz();
      }

      function mandarPc() {
        const pc = pcAct.pc;
        cola = cola.then(() => pc.tipo === 'musica' ? App.llamar('vivo.musica', { activo: true, estilo: pc.estilo, ganancia }, { guardar: true }) : App.llamar('vivo.pantalla', { activo: true, zona: pc.zona }, { guardar: true })).catch(e => App.aviso(e && e.message ? e.message : 'No se pudo iniciar'));
        return cola;
      }

      function mandarAnim() {
        const an = vivoAnim, f = VEL_ANIM[velA];
        cola = cola.then(() => App.llamar('vivo.colores', { nombre: an.n, fundido: an.anim.fundido, pasos: an.anim.pasos.map(p => ({ c: p.c, ms: Math.round(p.ms / f) })) }, { guardar: true })).catch(() => { });
        return cola;
      }

      function aplicar(e) {
        editor = null;
        previa = null;
        if (e.pc) {
          activa = pcAct = e; vivoAnim = null; nombreActual = e.n;
          rotulo(); controles();
          mandarPc().then(() => App.aviso('«' + e.n + '» en tu teclado'));
          return;
        }
        pcAct = null;
        if (e.anim) {
          activa = e; vivoAnim = e; nombreActual = e.n;
          rotulo(); controles();
          mandarAnim().then(() => App.aviso('«' + e.n + '» en tu teclado'));
          return;
        }
        vivoAnim = null;
        activa = e;
        l = Object.assign({}, l, { direccion: 0 }, e.l);
        if (e.b && d.barra !== false) { s = Object.assign({}, s, { direccion: 0 }, e.b); pintarBarraControles(); enviarBarra(); }
        nombreActual = e.n;
        rotulo();
        cargarImagen();
        controles();
        enviarLuz().then(() => App.aviso('«' + e.n + '» en tu teclado'));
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

      const animVel = App.rango('Velocidad', { min: 0, max: 4, valor: velA, alCambiar: x => { velA = x; if (vivoAnim) mandarAnim(); } });
      const bAnim = App.bloque('Animación', 'Se ve en tu teclado mientras Yokeyz esté abierto.', null, animVel,
        h('div', { class: 'an-botones' }, App.boton('Editar copia', () => abrirEditor(vivoAnim), 'chico'), App.boton('Detener', detenerAnim, 'chico')));
      const pcCaja = h('div');
      const bPc = App.bloque('Con tu PC', 'Funciona mientras Yokeyz esté abierto.', null, pcCaja);
      function pintarPc() {
        pcCaja.innerHTML = '';
        if (!pcAct) return;
        const pc = pcAct.pc, cab = n => h('div', { class: 'control-cabeza' }, h('span', {}, n));
        const otra = cambio => aplicar(PC.find(p => p.pc.tipo === pc.tipo && Object.keys(cambio).every(k => p.pc[k] === cambio[k])));
        if (pc.tipo === 'musica') pcCaja.append(
          h('p', { class: 'ayuda' }, 'Escucha lo que suena en tu PC: cualquier app o juego.'),
          h('div', { class: 'control' }, cab('Estilo'), App.segmentado(['Barras', 'Centro', 'Izquierda'], pc.estilo, i => otra({ estilo: i }), true)),
          App.rango('Sensibilidad', { min: 0.2, max: 4, paso: 0.1, valor: ganancia, formato: x => x.toFixed(1) + '×', alCambiar: x => { ganancia = x; mandarPc(); } }));
        else pcCaja.append(
          h('p', { class: 'ayuda' }, 'El teclado toma el color de tu monitor.'),
          h('div', { class: 'control' }, cab('Zona'), App.segmentado(['Toda la pantalla', 'Solo el centro'], pc.zona === 'centro' ? 1 : 0, i => otra({ zona: i ? 'centro' : 'todo' }), true)));
        pcCaja.append(h('div', { class: 'an-botones' }, App.boton('Detener', detenerAnim, 'chico')));
      }
      async function detenerAnim() {
        vivoAnim = null; pcAct = null; activa = null;
        if (stream) await App.llamar('vivo.parar', { restaurar: true }).catch(() => { });
        l = fw ? await App.llamar('luces.leer') : l;
        Object.assign(s, l.lateral || {});
        delete l.lateral;
        nombreActual = Z.MODOS[l.modo] || '';
        rotulo(); await cargarImagen(); controles();
      }

      const edNombre = h('input', { class: 'campo an-nombre', maxlength: 32, 'aria-label': 'Nombre de la animación', spellcheck: 'false', oninput: () => { editor.e.n = edNombre.value || 'Mi animación'; rotulo(); } });
      const edPasos = h('div', { class: 'an-pasos' });
      const pasoSel = () => editor.e.anim.pasos[editor.sel];
      const edColor = App.selectorColor('#ff0040', c => { pasoSel().c = c; pintarPasos(); });
      const fijarDur = x => { pasoSel().ms = Math.round(x * 1000); };
      const edDur = App.rango('Cuánto dura este color', { min: 0.1, max: 3, paso: 0.1, valor: 0.6, formato: x => x.toFixed(1) + ' s', alMover: fijarDur, alCambiar: fijarDur });
      const edTrans = h('div', { class: 'control' });
      const bEditor = App.bloque('Crear animación', 'El teclado pasa de un color a otro, en orden.', null, edNombre, edPasos, edColor, edDur, edTrans,
        h('div', { class: 'an-botones' }, App.boton('Probar', probar, 'chico'), App.boton('Cancelar', cerrarEditor, 'chico'), App.boton('Guardar', guardarEditor, 'primario chico')));
      function abrirEditor(base) {
        const anim = base ? JSON.parse(JSON.stringify(base.anim)) : { fundido: true, pasos: [{ c: '#ff0040', ms: 700 }, { c: '#00e0ff', ms: 700 }, { c: '#8a3dff', ms: 700 }] };
        const n = base ? (base.cat === 'Mía' ? base.n : base.n + ' mía') : 'Mi animación ' + (propias.filter(p => p.anim).length + 1);
        editor = { e: { n: n.slice(0, 32), cat: 'Mía', anim }, sel: 0, origen: base && base.cat === 'Mía' ? base : null };
        previa = null;
        edNombre.value = editor.e.n;
        edTrans.innerHTML = '';
        edTrans.append(h('div', { class: 'control-cabeza' }, h('span', {}, 'Cambio entre colores')), App.segmentado(['Suave', 'De golpe'], anim.fundido ? 0 : 1, i => { editor.e.anim.fundido = i === 0; }, true));
        elegirPaso(0);
        rotulo(); controles();
        edNombre.focus();
      }
      function pintarPasos() {
        const pasos = editor.e.anim.pasos;
        edPasos.innerHTML = '';
        pasos.forEach((p, i) => edPasos.append(h('button', { type: 'button', class: 'an-paso', 'aria-pressed': i === editor.sel ? 'true' : 'false', style: { '--c': p.c }, 'aria-label': 'Color ' + (i + 1), onclick: () => elegirPaso(i) })));
        if (pasos.length < 16) edPasos.append(h('button', { type: 'button', class: 'an-paso an-boton', 'aria-label': 'Agregar color', title: 'Agregar color', onclick: () => { pasos.splice(editor.sel + 1, 0, { c: PALETA[pasos.length % PALETA.length], ms: pasoSel().ms }); elegirPaso(editor.sel + 1); } }, '+'));
        if (pasos.length > 2) edPasos.append(h('button', { type: 'button', class: 'an-paso an-boton', 'aria-label': 'Quitar este color', title: 'Quitar este color', onclick: () => { pasos.splice(editor.sel, 1); elegirPaso(Math.min(editor.sel, pasos.length - 1)); } }, '−'));
      }
      function elegirPaso(i) {
        editor.sel = i;
        edColor.poner(pasoSel().c);
        edDur.poner(pasoSel().ms / 1000);
        pintarPasos();
      }
      function cerrarEditor() { editor = null; rotulo(); controles(); }
      function probar() {
        vivoAnim = activa = editor.e; velA = 2; animVel.poner(2);
        mandarAnim();
        App.aviso('Probando en tu teclado');
      }
      async function guardarEditor() {
        const e = editor.e;
        e.n = (edNombre.value.trim() || 'Mi animación').slice(0, 32);
        const k = editor.origen ? propias.indexOf(editor.origen) : -1;
        if (k >= 0) propias[k] = e; else propias.unshift(e);
        await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
        elegirCat('Mías');
        aplicar(e);
        App.aviso('Animación guardada');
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
        if (editor) return guardarEditor();
        const n = await App.dialogo(vivoAnim ? 'Guardar animación' : 'Guardar como escena', null, { si: 'Guardar', campo: vivoAnim || pcAct ? (vivoAnim || pcAct).n : 'Mi escena ' + (propias.length + 1) });
        if (!n) return;
        if (pcAct) {
          propias.unshift({ n: String(n).trim().slice(0, 32) || pcAct.n, cat: 'Mía', pc: Object.assign({}, pcAct.pc) });
          await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
          elegirCat('Mías');
          return App.aviso('Guardado');
        }
        if (vivoAnim) {
          propias.unshift({ n: String(n).trim().slice(0, 32) || 'Mi animación', cat: 'Mía', anim: JSON.parse(JSON.stringify(vivoAnim.anim)) });
          vivoAnim = activa = propias[0];
          await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
          elegirCat('Mías');
          return App.aviso('Animación guardada');
        }
        const nl = { modo: l.modo, velocidad: l.velocidad, brillo: l.brillo, color: l.color, arcoiris: l.arcoiris, direccion: l.direccion };
        if (l.modo === 13) nl.capa = l.capa || 0;
        propias.unshift(E(String(n).trim().slice(0, 32) || 'Mi escena', 'Mía', nl, { modo: s.modo, velocidad: s.velocidad, brillo: s.brillo, color: s.color, arcoiris: s.arcoiris, direccion: s.direccion }));
        await App.llamar('datos.guardar', { nombre: 'escenas', valor: propias }).catch(() => { });
        elegirCat('Mías');
        App.aviso('Escena guardada');
      }

      const hacerFiltros = () => {
        const x = App.segmentado(cats, cats.indexOf(cat), i => elegirCat(cats[i]), true);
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

      acciones.append(...[stream ? App.boton('Crear animación', () => abrirEditor(null), 'chico') : null, fw ? App.boton('Sorpréndeme', azar, 'chico') : null, App.boton('Guardar', guardarActual, 'primario chico')].filter(Boolean));
      const bAjustar = App.bloque('Ajustar', null, null, bri, vel, dirCaja, capaCaja, color, arc);
      v.append(
        h('div', { class: 'heroe esc-heroe' },
          h('div', { class: 'heroe-cabeza' }, h('span', { class: 'esc-titulo' }, nombre, etiqueta)),
          tk, d.barra === false ? null : barra),
        h('div', { class: 'dos' },
          h('div', { class: 'columna' }, h('div', { class: 'esc-barra-filtros' }, filtros), rejilla),
          h('div', { class: 'pegado columna' },
            bAjustar, bAnim, bPc, bEditor,
            d.barra === false ? null : App.bloque('Barra de luz', null, null, latModos, latBri, latVel, latColor, latArc))));
      pintarRejilla();
      pintarBarraControles();
      controles();
      rotulo();
    },
    desmontar() { paradas.forEach(f => f()); paradas = []; }
  };
})();
