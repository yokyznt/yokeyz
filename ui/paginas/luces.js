(function () {
  const { h } = App;
  const MODOS = ['Apagado', 'Fijo', 'Respiración', 'Neón', 'Ola', 'Onda al pulsar', 'Gotas', 'Serpiente', 'Reactivo', 'Converger', 'Seno', 'Caleidoscopio', 'Ola en línea', 'Imagen por tecla', 'Láser', 'Ola circular', 'Destellos', 'Lluvia', 'Meteoro', 'Reactivo breve', 'Música patrones', 'Pantalla', 'Música barras', 'Tren', 'Fuegos artificiales', 'Animación propia'];
  const DISPONIBLES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 19, 9, 10, 11, 12, 14, 15, 16, 17, 18, 13];
  const LATERAL = ['Apagado', 'Fijo', 'Respiración', 'Neón', 'Ola', 'Serpiente'];
  const SIN_COLOR = [0, 3, 13];
  const SIN_VEL = [0, 1, 13];
  const DIRECCION = { 4: ['Derecha', 'Izquierda', 'Abajo', 'Arriba'], 7: ['Zigzag', 'Espiral'], 11: ['Hacia fuera', 'Hacia dentro'], 12: ['Derecha', 'Izquierda'], 15: ['Antihorario', 'Horario'] };

  function efectoDe(modo, l) {
    const c = l.color || '#ffffff';
    const arc = !!l.arcoiris;
    const vel = 1 + Math.round((l.velocidad || 0) / 2);
    const col = (e, p) => arc ? ['arcoiris', Object.assign({ velocidad: vel }, p && p.dir ? { direccion: p.dir } : {})] : [e, Object.assign({ color: c, colores: [c, '#000000'], velocidad: vel }, p || {})];
    switch (modo) {
      case 0: return ['solido', { color: '#000000' }];
      case 1: return arc ? ['arcoiris', { velocidad: 1, ancho: 3 }] : ['solido', { color: c }];
      case 2: return arc ? ['respiracion', { colores: ['#ff2d55', '#ffd400', '#2fe06a', '#00d1ff', '#8a3dff'], velocidad: vel }] : ['respiracion', { colores: [c], velocidad: vel }];
      case 3: return ['giro', { colores: arc ? ['#ff2d55', '#ffd400', '#2fe06a', '#00d1ff', '#8a3dff'] : [c, '#000000'], velocidad: vel }];
      case 4: case 10: return arc ? ['arcoiris', { velocidad: vel }] : ['ola', { colores: [c, '#000000'], velocidad: vel }];
      case 5: case 9: return ['onda', { color: arc ? '#00d1ff' : c, velocidad: vel }];
      case 6: case 8: case 19: case 24: return ['estrellas', { color: arc ? '#ffd400' : c, velocidad: vel }];
      case 7: case 14: case 23: return ['escaner', { color: arc ? '#ff2d55' : c, velocidad: vel }];
      case 11: return ['plasma', { velocidad: vel }];
      case 12: return ['escaner', { color: arc ? '#2fe06a' : c, direccion: 'vertical', velocidad: vel }];
      case 15: return col('ola', { dir: 'radial', direccion: 'radial' });
      case 16: return ['arcoiris', { direccion: 'diagonal', velocidad: vel }];
      case 17: return ['lluvia', { color: arc ? '#00d1ff' : c, velocidad: vel }];
      case 18: return ['matrix', { color: arc ? '#8a3dff' : c, velocidad: vel }];
      case 20: case 22: return ['aurora', { velocidad: 2 }];
      case 21: return ['respiracion', { colores: ['#2d6bff', '#ff7a00', '#2fe06a'], velocidad: 1 }];
      case 25: return ['arcoiris', { direccion: 'radial', velocidad: 1 }];
      default: return ['solido', { color: c }];
    }
  }

  function animar(fn, periodo) {
    let raf = 0, vivo = true, t0 = performance.now(), ultimo = 0;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function paso(t) {
      if (!vivo) return;
      if (t - ultimo > 33) { ultimo = t; fn(((t - t0) / periodo) % 1); }
      if (!reduce) raf = requestAnimationFrame(paso);
    }
    raf = requestAnimationFrame(paso);
    return () => { vivo = false; cancelAnimationFrame(raf); };
  }
  App.animar = animar;
  App.efectoDe = efectoDe;
  App.vistaFirmware = (modo, l, f, d) => Firmware.cuadro(modo, l, f, d);

  let paradas = [], tiras = null;

  Paginas.luces = {
    titulo: 'Luces',
    ayuda: 'Efecto del teclado y de la barra de luz trasera.',
    async montar(v) {
      const d = App.modelo();
      let l = await App.llamar('luces.leer');
      let imagen = null;
      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d, etiquetas: true });
      const nombre = h('span', { class: 'chip chip-vivo' }, h('span', { class: 'punto si' }), h('span', {}, MODOS[l.modo] || ''));
      const brilloGlobal = () => 0.35 + l.brillo / 4 * 0.65;

      async function previa() {
        paradas.forEach(f => f()); paradas = [];
        nombre.lastChild.textContent = MODOS[l.modo] || '';
        nombre.firstChild.className = 'punto' + (l.modo ? ' si' : '');
        if (l.modo === 13) {
          imagen = (await App.llamar('pintar.leer', { capa: l.capa || 0 })).colores;
          vista.pintar(imagen.map(c => escalar(c, brilloGlobal())));
          return;
        }
        const periodo = 5200 - (l.velocidad || 0) * 900;
        paradas.push(animar(f => vista.pintar(Firmware.cuadro(l.modo, l, f, d).map(c => escalar(c, brilloGlobal()))), periodo));
      }

      const efectosModelo = d.efectos || DISPONIBLES;
      const tarjetas = DISPONIBLES.filter(i => efectosModelo.includes(i)).map(i => {
        const n = MODOS[i];
        const tira = h('span', { class: 'modo-tira' }, Array.from({ length: 10 }, () => h('i')));
        const b = h('button', { class: 'modo', type: 'button', 'aria-pressed': i === l.modo ? 'true' : 'false', onclick: () => cambiar({ modo: i }) }, h('span', { class: 'modo-cabeza' }, h('span', { class: 'modo-nombre' }, n), h('span', { class: 'mono' }, String(i).padStart(2, '0'))), tira);
        b._tira = [...tira.childNodes];
        b._modo = i;
        return b;
      });
      const columnas = Array.from({ length: 10 }, (_, k) => d.teclas.filter(t => Math.min(9, Math.floor((t.x + t.w / 2) / d.ancho * 10)) === k).map(t => t.i));
      const luz = c => { const n = parseInt(c.slice(1), 16); return (n >> 16 & 255) + (n >> 8 & 255) + (n & 255); };
      tiras = animar(f => {
        tarjetas.forEach(b => {
          const i = b._modo;
          if (i === 0) { b._tira.forEach(x => { x.style.background = ''; }); return; }
          const c = i === 13 ? null : Firmware.cuadro(i, Object.assign({}, l, { color: '#ffffff', arcoiris: i !== 1 && i !== 2 }), f, d);
          b._tira.forEach((x, k) => {
            if (i === 13) { x.style.background = ['#ff2d55', '#ffd400', '#2fe06a', '#00d1ff', '#8a3dff'][k % 5]; return; }
            let mejor = '#000000';
            for (const t of columnas[k]) if (luz(c[t]) > luz(mejor)) mejor = c[t];
            x.style.background = luz(mejor) < 60 ? '' : mejor;
          });
        });
      }, 4200);

      const vel = App.rango('Velocidad', { min: 0, max: 4, valor: l.velocidad, alCambiar: x => cambiar({ velocidad: x }) });
      const bri = App.rango('Brillo', { min: 0, max: 4, valor: l.brillo, alCambiar: x => cambiar({ brillo: x }) });
      const color = App.selectorColor(l.color || '#ffffff', c => cambiar({ color: c, arcoiris: false }));
      const arc = App.interruptor('Colores arcoíris', l.arcoiris, x => cambiar({ arcoiris: x }));
      const dirCaja = h('div', { class: 'control' });
      const capaCaja = h('div', { class: 'control' });

      function controles() {
        tarjetas.forEach(b => b.setAttribute('aria-pressed', b._modo === l.modo ? 'true' : 'false'));
        vel.desactivar(SIN_VEL.includes(l.modo));
        color.style.display = SIN_COLOR.includes(l.modo) ? 'none' : '';
        arc.style.display = SIN_COLOR.includes(l.modo) || l.modo === 0 ? 'none' : '';
        color.poner(l.color || '#ffffff'); arc.poner(l.arcoiris); vel.poner(l.velocidad); bri.poner(l.brillo);
        dirCaja.innerHTML = '';
        const ops = DIRECCION[l.modo];
        if (ops) dirCaja.append(h('div', { class: 'control-cabeza' }, h('span', {}, 'Dirección')), App.segmentado(ops, Math.min(l.direccion || 0, ops.length - 1), i => cambiar({ direccion: i }), true));
        capaCaja.innerHTML = '';
        if (l.modo === 13) capaCaja.append(h('div', { class: 'control-cabeza' }, h('span', {}, 'Imagen guardada')), App.segmentado(['1', '2', '3', '4', '5'], l.capa || 0, i => cambiar({ capa: i }), true));
      }

      let cola = Promise.resolve();
      function cambiar(cambio) {
        Object.assign(l, cambio);
        if ('modo' in cambio && !('direccion' in cambio)) l.direccion = 0;
        controles();
        previa();
        cola = cola.then(() => App.llamar('luces.poner', Object.assign({}, l.modo === 13 ? { modo: 13, capa: l.capa || 0, brillo: l.brillo, velocidad: l.velocidad } : l), { guardar: true })).catch(() => { });
      }

      const s = l.lateral;
      const latVel = App.rango('Velocidad', { min: 0, max: 4, valor: s.velocidad, alCambiar: x => lateral({ velocidad: x }) });
      const latBri = App.rango('Brillo', { min: 0, max: 4, valor: s.brillo, alCambiar: x => lateral({ brillo: x }) });
      const latColor = App.selectorColor(s.color || '#ffffff', c => lateral({ color: c, arcoiris: false }));
      const latArc = App.interruptor('Colores arcoíris', s.arcoiris, x => lateral({ arcoiris: x }));
      const barra = h('div', { class: 'barra-luz' }, h('span'));
      function pintarBarra() {
        const b = barra.firstChild;
        b.style.setProperty('--c', s.color || '#ffffff');
        b.dataset.modo = s.modo;
        b.classList.toggle('arco', !!s.arcoiris);
        b.style.setProperty('--vel', (4.6 - s.velocidad) + 's');
        b.style.opacity = s.modo === 0 ? 0.06 : 0.35 + s.brillo / 4 * 0.65;
      }
      let colaL = Promise.resolve();
      function lateral(cambio) {
        Object.assign(s, cambio);
        pintarBarra();
        latColor.poner(s.color || '#ffffff'); latArc.poner(s.arcoiris);
        colaL = colaL.then(() => App.llamar('luces.lateral', s, { guardar: true })).catch(() => { });
      }
      const latModos = h('div', { class: 'grupos grupos-rejilla' }, LATERAL.map((n, i) => (d.lateral && d.lateral.length && !d.lateral.includes(i)) ? null : h('button', { class: 'grupo', type: 'button', 'aria-pressed': i === s.modo ? 'true' : 'false', onclick: e => { latModos.querySelectorAll('.grupo').forEach(b => b.setAttribute('aria-pressed', b === e.currentTarget ? 'true' : 'false')); lateral({ modo: i }); } }, n)));
      pintarBarra();

      v.append(
        h('div', { class: 'heroe' }, h('div', { class: 'heroe-cabeza' }, nombre, h('span', { class: 'etiqueta' }, 'Vista previa')), tk, d.barra === false ? null : barra),
        h('div', { class: 'dos' },
          App.bloque('Efecto', null, null, h('div', { class: 'modos' }, tarjetas)),
          h('div', { class: 'pegado columna' },
            App.bloque('Ajustes del efecto', null, null, bri, vel, dirCaja, capaCaja, color, arc),
            d.barra === false ? null : App.bloque('Barra de luz', 'El neón de la parte de atrás.', null,
              latModos, latBri, latVel, latColor, latArc))));
      controles();
      previa();
    },
    desmontar() { paradas.forEach(f => f()); paradas = []; if (tiras) tiras(); tiras = null; }
  };

  function escalar(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(x => Math.round(x * f));
    return '#' + c.map(x => x.toString(16).padStart(2, '0')).join('');
  }
  App.escalar = escalar;
})();
