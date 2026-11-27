(function () {
  const { h } = App;
  const MODOS = [['normal', 'Normal'], ['dks', 'DKS'], ['modtap', 'Mod-Tap'], ['toggle', 'Toggle'], ['snaptap', 'SnapTap']];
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
      const porI = () => Object.fromEntries(info.teclas.map(t => [t.i, t]));
      const fmt = x => x.toFixed(x < 0.1 ? 3 : 2).replace(/0+$/, '').replace(/\.$/, '') + ' mm';
      function pintarMapa() {
        const p = porI(), val = {}, calor = {};
        const campo = ['actuacion', 'rtPresion', 'muertaAbajo'][vistaValor];
        const max = vistaValor === 0 ? 3.4 : vistaValor === 1 ? 2.5 : 1;
        d.teclas.forEach(t => {
          const k = p[t.i];
          if (!k) return;
          const x = vistaValor === 1 && !k.rt ? null : k[campo];
          val[t.i] = x == null ? '' : x.toFixed(2);
          calor[t.i] = x == null ? null : 1 - Math.min(1, x / max);
          if (k.modo !== 'normal') val[t.i] = (MODOS.find(m => m[0] === k.modo) || ['', ''])[1];
        });
        vista.valores(val); vista.calor(calor);
      }
      const titulo = h('b', {}, 'Selecciona teclas');
      const sub = h('span', { class: 'tenue' }, '');
      const act = App.rango('Punto de activación', { min: 0.1, max: 3.4, paso: 0.005, valor: 1.2, formato: fmt, alCambiar: x => poner({ actuacion: x, liberacion: x }) });
      const rt = App.interruptor('Rapid Trigger', false, x => poner({ rt: x }));
      const rtp = App.rango('Sensibilidad al presionar', { min: 0.005, max: 2.5, paso: 0.005, valor: 0.3, formato: fmt, alCambiar: x => poner({ rtPresion: x }) });
      const rtl = App.rango('Sensibilidad al soltar', { min: 0.005, max: 2.5, paso: 0.005, valor: 0.3, formato: fmt, alCambiar: x => poner({ rtLiberacion: x }) });
      const ma = App.rango('Zona muerta abajo', { min: 0, max: 1, paso: 0.005, valor: 0, formato: fmt, alCambiar: x => poner({ muertaAbajo: x }) });
      const mr = App.rango('Zona muerta arriba', { min: 0, max: 1, paso: 0.005, valor: 0, formato: fmt, alCambiar: x => poner({ muertaArriba: x }) });
      const modoCaja = h('div', { class: 'control' });
      const extra = h('div', {});
      let modoSel = 0;
      function panel() {
        const p = porI();
        const ks = sel.map(i => p[i]).filter(Boolean);
        const nombres = sel.map(i => (d.teclas.find(t => t.i === i) || {}).t || '').filter(Boolean);
        titulo.textContent = ks.length ? (ks.length === 1 ? nombres[0] : ks.length + ' teclas') : 'Selecciona teclas';
        sub.textContent = ks.length > 1 ? nombres.slice(0, 6).join(' ') + (nombres.length > 6 ? '…' : '') : '';
        [act, rtp, rtl, ma, mr].forEach(c => c.desactivar(!ks.length));
        rt.disabled = !ks.length;
        if (!ks.length) return;
        const k = ks[0];
        act.poner(k.actuacion); rt.poner(k.rt); rtp.poner(k.rtPresion || 0.3); rtl.poner(k.rtLiberacion || 0.3); ma.poner(k.muertaAbajo); mr.poner(k.muertaArriba);
        rtp.style.display = rtl.style.display = k.rt ? '' : 'none';
        modoSel = Math.max(0, MODOS.findIndex(m => m[0] === k.modo));
        modoCaja.innerHTML = '';
        modoCaja.append(h('div', { class: 'control-cabeza' }, h('span', {}, 'Modo')), App.segmentado(MODOS.map(m => m[1]), modoSel, i => { modoSel = i; pintarExtra(k); if (i !== 4) poner({ modo: MODOS[i][0] }); }, true));
        pintarExtra(k);
      }
      function pintarExtra(k) {
        extra.innerHTML = '';
        const m = MODOS[modoSel][0];
        if (m === 'dks') {
          extra.append(App.rango('Primer punto (DKS)', { min: 0.1, max: 3.4, paso: 0.005, valor: k.dks.recorrido || 0.5, formato: fmt, alCambiar: x => poner({ dks: { recorrido: x } }) }),
            h('p', { class: 'ayuda' }, 'Las 4 acciones del DKS se asignan en Teclas, capas Base a Capa 3.'));
          const nombres = ['Presión ligera', 'Presión completa', 'Al empezar a soltar', 'Al soltar del todo'];
          nombres.forEach((n, f) => {
            const vval = (k.dks.filas || [0, 0, 0, 0])[f] || 0;
            extra.append(h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, 'Capa ' + (f === 0 ? 'Base' : f) + ' · ' + n)),
              App.segmentado(['Nada', 'Toque', 'Mantener'], Math.min(2, (vval >> (2 * f)) & 3), i => {
                const filas = (k.dks.filas || [0, 0, 0, 0]).slice(); filas[f] = i << (2 * f); poner({ dks: { filas } });
              }, true)));
          });
        }
        if (m === 'modtap') extra.append(App.rango('Tiempo para mantener', { min: 10, max: 1000, paso: 10, valor: k.modtapMs || 200, formato: x => x + ' ms', alCambiar: x => poner({ modtapMs: x }) }), h('p', { class: 'ayuda' }, 'Toque = Base, mantener = Capa 1 (asígnalas en Teclas).'));
        if (m === 'toggle') extra.append(h('p', { class: 'ayuda' }, 'Un toque la deja presionada, otro la suelta.'));
        if (m === 'snaptap') {
          const sel2 = h('select', { class: 'campo', 'aria-label': 'Tecla pareja' }, h('option', { value: '' }, 'Elige la pareja'), d.teclas.filter(t => t.i !== k.i).map(t => h('option', { value: t.i, selected: t.i === k.snaptapPareja && k.modo === 'snaptap' }, t.n)));
          sel2.addEventListener('change', () => { if (sel2.value !== '') poner({ modo: 'snaptap', snaptapPareja: Number(sel2.value) }); });
          extra.append(h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, 'Con la tecla')), sel2), h('p', { class: 'ayuda' }, 'Gana la última que presionas, como en A y D.'));
        }
      }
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
        cola = cola.then(() => App.llamar('mag.poner', { teclas }, { guardar: true })).catch(() => { });
      }
      const vistaSeg = App.segmentado(['Activación', 'Rapid Trigger', 'Zona muerta'], 0, i => { vistaValor = i; pintarMapa(); }, true);

      let profOn = false;
      const finProf = yk.on('profundidad', e => { if (profOn) vista.barra(e.i, e.mm / 3.6); });
      quitar.push(finProf);
      const prof = App.interruptor('Ver profundidad en vivo', false, async x => {
        profOn = x;
        await App.llamar('mag.profundidad', { activo: x }).catch(() => { });
        if (!x) vista.barras({});
      });
      quitar.push(() => { if (profOn) App.llamar('mag.profundidad', { activo: false }).catch(() => { }); });
      const calibrar = App.boton('Calibrar', async () => {
        if (!(await App.dialogo('Calibrar teclas', 'Suelta todas las teclas. Después te pediremos presionarlas todas hasta el fondo.', { si: 'Empezar' }))) return;
        await App.llamar('mag.calibrar', { fase: 'min' }, { guardar: true });
        await App.llamar('mag.calibrar', { fase: 'max' });
        await App.dialogo('Presiona todas las teclas', 'Una por una, hasta el fondo. Cuando termines, pulsa Listo.', { si: 'Listo', no: null });
        await App.llamar('mag.calibrar', { fase: 'fin' }, { guardar: true });
        App.aviso('Calibración terminada');
      }, 'chico');
      acciones.append(App.boton('Seleccionar todas', () => vista.todas(), 'chico'), App.boton('Ninguna', () => vista.limpiar(), 'chico'));

      v.append(
        h('div', { class: 'heroe' }, h('div', { class: 'heroe-cabeza' }, vistaSeg, h('span', { class: 'etiqueta' }, 'Más claro = más sensible')), tk),
        h('div', { class: 'dos' },
          App.bloque(null, null, null, h('div', { class: 'asignado' }, titulo, sub), act, h('div', { style: { height: '16px' } }), rt, rtp, rtl, h('div', { class: 'separa', style: { margin: '16px 0' } }), ma, mr),
          h('div', { class: 'pegado columna' },
            App.bloque('Modo de la tecla', null, null, modoCaja, extra),
            App.bloque('Sensor', 'Paso de ' + (info.paso * 1000).toFixed(0) / 1000 + ' mm.', [calibrar], prof))));
      pintarMapa(); panel();
    },
    desmontar() { quitar.forEach(f => f()); quitar = []; }
  };
})();
