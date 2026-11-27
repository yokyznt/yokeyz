(function () {
  const { h } = App;
  const MODOS = [['normal', 'Normal', 'Una acción'], ['dks', 'DKS', '4 acciones'], ['modtap', 'Mod-Tap', 'Toque / mantener'], ['toggle', 'Toggle', 'Queda fija'], ['snaptap', 'SnapTap', 'Gana la última']];
  const VISTAS = [['actuacion', 0.1, 3.4], ['rtPresion', 0.005, 2.5], ['muertaAbajo', 0, 1]];
  const RECORRIDO = 3.6;
  let quitar = [];

  Paginas.magnetico = {
    titulo: 'Magnético',
    ayuda: 'Punto de activación, Rapid Trigger y modos por tecla. Selecciona varias arrastrando.',
    async montar(v, acciones) {
      const d = App.modelo();
      let info = await App.llamar('mag.leer');
      let sel = [], vistaValor = 0;
      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d, seleccion: 'varias', alSeleccionar: l => { sel = l; panel(); } });
      const elementos = new Map([...tk.querySelectorAll('.tk-tecla')].map(e => [Number(e.dataset.i), e]));
      const nombreDe = i => (d.teclas.find(t => t.i === i) || {}).t || '';
      const porI = () => Object.fromEntries(info.teclas.map(t => [t.i, t]));
      const fmt = x => x.toFixed(x < 0.1 ? 3 : 2).replace(/0+$/, '').replace(/\.$/, '') + ' mm';
      const leyendaMin = h('span', {}), leyendaMax = h('span', {});
      const leyenda = h('div', { class: 'mag-leyenda', title: 'Más intenso = más sensible' }, leyendaMin, h('i'), leyendaMax);

      function pintarMapa() {
        const p = porI(), val = {};
        const [campo, min, max] = VISTAS[vistaValor];
        leyendaMin.textContent = fmt(vistaValor === 2 ? max : Math.max(min, 0.1)); leyendaMax.textContent = fmt(vistaValor === 2 ? min : max);
        const cuenta = new Map();
        d.teclas.forEach(t => { const k = p[t.i]; if (k && !(vistaValor === 1 && !k.rt)) { const x = k[campo].toFixed(2); cuenta.set(x, (cuenta.get(x) || 0) + 1); } });
        const comun = [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0];
        d.teclas.forEach(t => {
          const k = p[t.i], e = elementos.get(t.i);
          if (!k || !e) return;
          const x = vistaValor === 1 && !k.rt ? null : k[campo];
          const modo = k.modo !== 'normal' ? (MODOS.find(m => m[0] === k.modo) || ['', ''])[1] : '';
          val[t.i] = modo || (x == null ? '' : x.toFixed(2));
          if (x == null) { e.removeAttribute('data-k'); e.removeAttribute('data-claro'); e.style.removeProperty('--k'); }
          else {
            const nivel = Math.pow(vistaValor === 2 ? Math.min(1, x / max) : 1 - Math.min(1, Math.max(0, (x - min) / (max - min))), 2.4);
            e.dataset.k = nivel.toFixed(2); e.style.setProperty('--k', nivel.toFixed(3));
            e.toggleAttribute('data-claro', nivel > 0.55);
          }
          e.classList.toggle('mag-igual', !modo && x != null && !!comun && x.toFixed(2) === comun[0] && cuenta.size > 1);
          e.classList.toggle('mag-modo', !!modo);
        });
        vista.valores(val);
      }

      const titulo = h('b', {}, 'Selecciona teclas');
      const sub = h('span', { class: 'tenue' }, '');
      const act = App.rango('Punto de activación', { min: 0.1, max: 3.4, paso: 0.005, valor: 1.2, formato: fmt, alCambiar: x => poner({ actuacion: x, liberacion: x }) });
      const rt = App.interruptor('Rapid Trigger', false, x => poner({ rt: x }));
      const rtp = App.rango('Sensibilidad al presionar', { min: 0.005, max: 2.5, paso: 0.005, valor: 0.3, formato: fmt, alCambiar: x => poner({ rtPresion: x }) });
      const rtl = App.rango('Sensibilidad al soltar', { min: 0.005, max: 2.5, paso: 0.005, valor: 0.3, formato: fmt, alCambiar: x => poner({ rtLiberacion: x }) });
      const ma = App.rango('Zona muerta abajo', { min: 0, max: 1, paso: 0.005, valor: 0, formato: fmt, alCambiar: x => poner({ muertaAbajo: x }) });
      const mr = App.rango('Zona muerta arriba', { min: 0, max: 1, paso: 0.005, valor: 0, formato: fmt, alCambiar: x => poner({ muertaArriba: x }) });
      const modoCaja = h('div', { class: 'mag-modos', role: 'radiogroup', 'aria-label': 'Modo de la tecla' });
      const extra = h('div', { class: 'mag-extra' });
      let modoSel = 0;

      function pintarModos(k) {
        modoCaja.innerHTML = '';
        MODOS.forEach((m, i) => {
          modoCaja.append(h('button', {
            class: 'mag-modo', type: 'button', role: 'radio', 'aria-checked': i === modoSel ? 'true' : 'false', disabled: !k, onclick: () => {
              modoSel = i;
              modoCaja.querySelectorAll('.mag-modo').forEach((x, j) => x.setAttribute('aria-checked', j === i ? 'true' : 'false'));
              pintarExtra(k);
              if (i !== 4) poner({ modo: m[0] });
            }
          }, h('b', {}, m[1]), h('span', {}, m[2])));
        });
      }

      function panel() {
        const p = porI();
        const ks = sel.map(i => p[i]).filter(Boolean);
        const nombres = sel.map(nombreDe).filter(Boolean);
        titulo.textContent = ks.length ? (ks.length === 1 ? nombres[0] : ks.length + ' teclas') : 'Selecciona teclas';
        sub.textContent = ks.length > 1 ? nombres.slice(0, 8).join(' ') + (nombres.length > 8 ? ' …' : '') : '';
        [act, rtp, rtl, ma, mr].forEach(c => c.desactivar(!ks.length));
        rt.disabled = !ks.length;
        rt.style.opacity = ks.length ? 1 : 0.4;
        if (!ks.length) { modoSel = 0; pintarModos(null); extra.innerHTML = ''; return; }
        const k = ks[0];
        act.poner(k.actuacion); rt.poner(k.rt); rtp.poner(k.rtPresion || 0.3); rtl.poner(k.rtLiberacion || 0.3); ma.poner(k.muertaAbajo); mr.poner(k.muertaArriba);
        rtp.style.display = rtl.style.display = k.rt ? '' : 'none';
        modoSel = Math.max(0, MODOS.findIndex(m => m[0] === k.modo));
        pintarModos(k);
        pintarExtra(k);
      }

      function pintarExtra(k) {
        extra.innerHTML = '';
        if (!k) return;
        const m = MODOS[modoSel][0];
        if (m === 'dks') {
          extra.append(App.rango('Primer punto', { min: 0.1, max: 3.4, paso: 0.005, valor: k.dks.recorrido || 0.5, formato: fmt, alCambiar: x => poner({ dks: { recorrido: x } }) }));
          const nombres = [['Presión ligera', 'Base'], ['Presión completa', 'Capa 1'], ['Empieza a soltar', 'Capa 2'], ['Suelta del todo', 'Capa 3']];
          const filas = h('div', { class: 'mag-dks' });
          nombres.forEach(([n, capa], f) => {
            const vval = (k.dks.filas || [0, 0, 0, 0])[f] || 0;
            filas.append(h('div', { class: 'mag-dks-fila' }, h('span', { title: capa + ' · ' + n }, n),
              App.segmentado(['Nada', 'Toque', 'Fija'], Math.min(2, (vval >> (2 * f)) & 3), i => {
                const nuevas = (k.dks.filas || [0, 0, 0, 0]).slice(); nuevas[f] = i << (2 * f); poner({ dks: { filas: nuevas } });
              }, true)));
          });
          extra.append(filas, h('p', { class: 'ayuda' }, 'Cada acción usa la tecla de su capa (Base a Capa 3) en Teclas.'));
        }
        if (m === 'modtap') extra.append(App.rango('Tiempo para mantener', { min: 10, max: 1000, paso: 10, valor: k.modtapMs || 200, formato: x => x + ' ms', alCambiar: x => poner({ modtapMs: x }) }), h('p', { class: 'ayuda' }, 'Toque = Base, mantener = Capa 1 (asígnalas en Teclas).'));
        if (m === 'toggle') extra.append(h('p', { class: 'ayuda' }, 'Un toque la deja presionada, otro la suelta.'));
        if (m === 'snaptap') {
          const sel2 = h('select', { class: 'campo', 'aria-label': 'Tecla pareja' }, h('option', { value: '' }, 'Elige la pareja'), d.teclas.filter(t => t.i !== k.i).map(t => h('option', { value: t.i, selected: t.i === k.snaptapPareja && k.modo === 'snaptap' }, t.n)));
          sel2.addEventListener('change', () => { if (sel2.value !== '') poner({ modo: 'snaptap', snaptapPareja: Number(sel2.value) }); });
          extra.append(h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, 'Con la tecla')), sel2), h('p', { class: 'ayuda' }, 'Si presionas las dos, gana la última, como en A y D.'));
        }
      }

      const profCaja = h('div', { class: 'mag-prof' });
      const profFilas = new Map();
      let cola = Promise.resolve();
      function poner(cambio) {
        if (!sel.length) return;
        const p = porI();
        const teclas = sel.map(i => {
          const k = p[i];
          if (k) { Object.assign(k, cambio, cambio.dks ? { dks: Object.assign({}, k.dks, cambio.dks) } : {}); if (cambio.snaptapPareja != null) { const o = p[cambio.snaptapPareja]; if (o) { o.modo = 'snaptap'; o.snaptapPareja = i; } } }
          return Object.assign({ i }, cambio);
        });
        if (cambio.rt !== undefined) { rtp.style.display = rtl.style.display = cambio.rt ? '' : 'none'; }
        pintarMapa();
        profFilas.forEach((f, i) => { const k = p[i]; if (k) f.marca.style.left = (k.actuacion / RECORRIDO * 100) + '%'; });
        cola = cola.then(() => App.llamar('mag.poner', { teclas }, { guardar: true })).catch(() => { });
      }
      const vistaSeg = App.segmentado(['Activación', 'Rapid Trigger', 'Zona muerta'], 0, i => { vistaValor = i; pintarMapa(); }, true);

      let profOn = false;
      function filaProf(i) {
        if (profFilas.has(i)) return profFilas.get(i);
        const k = porI()[i] || { actuacion: 1.2 };
        const barra = h('i'), marca = h('u', { style: { left: (k.actuacion / RECORRIDO * 100) + '%' }, title: 'Punto de activación' }), mm = h('span', { class: 'mono' }, '0.00 mm');
        const el = h('div', { class: 'mag-prof-fila' }, h('b', {}, nombreDe(i)), h('div', { class: 'mag-prof-carril' }, barra, marca), mm);
        const f = { el, barra, marca, mm };
        profFilas.set(i, f);
        const x = j => (d.teclas.find(t => t.i === j) || {}).x || 0;
        [...profFilas.keys()].sort((a, b) => x(a) - x(b)).forEach(j => profCaja.append(profFilas.get(j).el));
        return f;
      }
      const finProf = yk.on('profundidad', e => {
        if (!profOn) return;
        const x = Math.max(0, Math.min(1, e.mm / RECORRIDO));
        vista.barra(e.i, x);
        const f = filaProf(e.i);
        f.barra.style.transform = 'scaleX(' + x + ')';
        f.mm.textContent = e.mm.toFixed(2) + ' mm';
        const k = porI()[e.i];
        f.el.classList.toggle('activa', !!k && e.mm >= k.actuacion);
      });
      quitar.push(finProf);
      const prof = App.interruptor('Ver profundidad en vivo', false, async x => {
        profOn = x;
        await App.llamar('mag.profundidad', { activo: x }).catch(() => { });
        if (!x) { vista.barras({}); profFilas.clear(); profCaja.innerHTML = ''; }
      });
      quitar.push(() => { if (profOn) App.llamar('mag.profundidad', { activo: false }).catch(() => { }); profOn = false; vista.destruir(); });
      const calibrar = App.boton('Calibrar', async () => {
        if (!(await App.dialogo('Calibrar teclas', 'Suelta todas las teclas. Después te pediremos presionarlas todas hasta el fondo.', { si: 'Empezar' }))) return;
        await App.llamar('mag.calibrar', { fase: 'min' }, { guardar: true });
        await App.llamar('mag.calibrar', { fase: 'max' });
        await App.dialogo('Presiona todas las teclas', 'Una por una, hasta el fondo. Cuando termines, pulsa Listo.', { si: 'Listo', no: null });
        await App.llamar('mag.calibrar', { fase: 'fin' }, { guardar: true });
        App.aviso('Calibración terminada');
      }, 'chico');
      acciones.append(App.boton('Seleccionar todas', () => vista.todas(), 'chico'), App.boton('Ninguna', () => vista.limpiar(), 'chico'));

      v.append(h('div', { class: 'mag' },
        h('div', { class: 'heroe' }, h('div', { class: 'heroe-cabeza' }, vistaSeg, leyenda), tk),
        h('div', { class: 'dos' },
          App.bloque(null, null, null, h('div', { class: 'mag-panel-cabeza' }, titulo, sub), act, h('div', { style: { height: '16px' } }), rt, rtp, rtl, h('div', { class: 'separa', style: { margin: '16px 0' } }), ma, mr),
          h('div', { class: 'pegado columna' },
            App.bloque('Modo de la tecla', null, null, modoCaja, extra),
            App.bloque('Sensor', 'Paso de ' + (info.paso * 1000).toFixed(0) / 1000 + ' mm.', [calibrar], prof, profCaja)))));
      pintarMapa(); panel();
    },
    desmontar() { quitar.forEach(f => f()); quitar = []; }
  };
})();
