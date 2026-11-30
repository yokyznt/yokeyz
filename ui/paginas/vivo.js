(function () {
  const { h } = App;
  let parar = null;

  Paginas.vivo = {
    titulo: 'En vivo',
    ayuda: 'Efectos que dependen de tu PC mientras Yokeyz está abierto.',
    async montar(v) {
      const d = App.modelo();
      const e = await App.llamar('vivo.estado').catch(() => ({}));
      let estilo = 0, ganancia = e.ganancia || 1, zona = e.zona || 'todo';
      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d, etiquetas: false });
      const cols = [...new Set(d.teclas.map(t => Math.floor(t.x + t.w / 2)))].sort((a, b) => a - b);
      let modo = e.musica ? 'musica' : e.pantalla ? 'pantalla' : '';
      let muestra = modo || 'musica';
      const chip = h('span', { class: 'chip chip-vivo' }, h('span', { class: 'punto' }), h('span'));
      const nota = h('span', { class: 'etiqueta' });
      function pintarEstado() {
        chip.firstChild.className = 'punto' + (modo ? ' si' : '');
        chip.lastChild.textContent = modo === 'musica' ? 'Siguiendo tu música' : modo === 'pantalla' ? 'Copiando tu pantalla' : 'Apagado';
        nota.textContent = modo ? 'En vivo' : 'Vista de ejemplo';
        tk.classList.toggle('tk-tenue', !modo);
      }
      parar = App.animar(f => {
        const c = Anim.vacio();
        if (muestra === 'musica') {
          const n = cols.length, centro = (n - 1) / 2;
          const alturas = cols.map((x, k) => {
            const pos = estilo === 1 ? Math.abs(k - centro) / centro : estilo === 2 ? k / (n - 1) : 0;
            const base = 0.5 + 0.5 * Math.sin(f * 6.283 * 3 + k * 0.7) * Math.sin(f * 6.283 + k * 0.23);
            return estilo ? Math.max(0, (0.55 + 0.45 * Math.sin(f * 6.283 * 4)) * 1.3 - pos) : base;
          });
          d.teclas.forEach(t => {
            const k = cols.indexOf(Math.floor(t.x + t.w / 2));
            const nivel = alturas[k] * ganancia * 6;
            if (6 - t.y <= nivel) c[t.i] = Anim.aHex(Anim.hsv(k / cols.length + f, 1, 1));
          });
        } else {
          const a = Anim.hsv(f, 0.85, 1), b = Anim.hsv(f + 0.12, 0.85, 1);
          d.teclas.forEach(t => {
            const u = (t.x + t.w / 2) / d.ancho;
            const fuera = zona === 'centro' ? Math.max(0.15, 1 - Math.abs(u - 0.5) * 1.7) : 1;
            c[t.i] = Anim.aHex(a.map((x, i) => (x + (b[i] - x) * u) * fuera));
          });
        }
        vista.pintar(c);
      }, 6000);
      const mus = App.interruptor('Las luces siguen tu música', !!e.musica, async x => {
        try {
          await App.llamar('vivo.musica', { activo: x, estilo, ganancia }, { guardar: true });
          modo = x ? 'musica' : ''; muestra = 'musica'; pan.poner(false); pintarEstado();
        } catch (err) { mus.poner(!x); }
      });
      const pan = App.interruptor('Las luces copian el color de tu pantalla', !!e.pantalla, async x => {
        try {
          await App.llamar('vivo.pantalla', { activo: x, zona }, { guardar: true });
          modo = x ? 'pantalla' : ''; muestra = 'pantalla'; mus.poner(false); pintarEstado();
        } catch (err) { pan.poner(!x); }
      });
      const reenviar = () => { if (mus.valor()) App.llamar('vivo.musica', { activo: true, estilo, ganancia }).catch(() => { }); };
      const mirar = id => () => { if (!modo) muestra = id; };
      const bMus = App.bloque('Música', 'Escucha lo que suena en tu PC, cualquier app o juego.', null, mus,
        h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, 'Estilo')), App.segmentado(['Barras', 'Desde el centro', 'Desde la izquierda'], 0, i => { estilo = i; muestra = modo || 'musica'; reenviar(); }, true)),
        App.rango('Sensibilidad', { min: 0.2, max: 4, paso: 0.1, valor: ganancia, formato: x => x.toFixed(1) + '×', alMover: x => { ganancia = x; }, alCambiar: x => { ganancia = x; reenviar(); } }));
      const bPan = App.bloque('Pantalla', 'El teclado toma el color dominante de tu monitor.', null, pan,
        h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, 'Zona')), App.segmentado(['Toda la pantalla', 'Solo el centro'], zona === 'centro' ? 1 : 0, i => { zona = i ? 'centro' : 'todo'; if (pan.valor()) App.llamar('vivo.pantalla', { activo: true, zona }).catch(() => { }); }, true)));
      bMus.addEventListener('pointerenter', mirar('musica'));
      bPan.addEventListener('pointerenter', mirar('pantalla'));
      bMus.addEventListener('focusin', mirar('musica'));
      bPan.addEventListener('focusin', mirar('pantalla'));
      pintarEstado();
      v.append(
        h('div', { class: 'heroe' }, h('div', { class: 'heroe-cabeza' }, chip, h('span', { class: 'heroe-der' }, nota)), tk),
        h('div', { class: 'dos-iguales estirar' }, bMus, bPan));
    },
    desmontar() { if (parar) parar(); parar = null; }
  };
})();
