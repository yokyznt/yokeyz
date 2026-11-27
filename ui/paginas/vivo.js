(function () {
  const { h } = App;
  let parar = null;

  Paginas.vivo = {
    titulo: 'En vivo',
    ayuda: 'Efectos que dependen de tu PC. Funcionan mientras Yokeyz esté abierto.',
    async montar(v) {
      const d = App.modelo();
      const e = await App.llamar('vivo.estado').catch(() => ({}));
      let estilo = 0, ganancia = e.ganancia || 1, zona = e.zona || 'todo';
      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d, etiquetas: false });
      const cols = [...new Set(d.teclas.map(t => Math.floor(t.x + t.w / 2)))].sort((a, b) => a - b);
      let modo = e.musica ? 'musica' : e.pantalla ? 'pantalla' : '';
      parar = App.animar(f => {
        const c = Anim.vacio();
        if (modo === 'musica') {
          const alturas = cols.map((x, k) => 0.5 + 0.5 * Math.sin(f * 6.283 * 3 + k * 0.7) * Math.sin(f * 6.283 + k * 0.23));
          d.teclas.forEach(t => {
            const k = cols.indexOf(Math.floor(t.x + t.w / 2));
            const nivel = alturas[k] * ganancia * 6;
            if (6 - t.y <= nivel) c[t.i] = Anim.aHex(Anim.hsv(k / cols.length + f, 1, 1));
          });
        } else if (modo === 'pantalla') {
          const col = Anim.aHex(Anim.hsv(f, 0.8, 1));
          d.teclas.forEach(t => { c[t.i] = col; });
        }
        vista.pintar(c);
      }, 6000);
      const mus = App.interruptor('Las luces siguen tu música', !!e.musica, async x => {
        try {
          await App.llamar('vivo.musica', { activo: x, estilo, ganancia }, { guardar: true });
          modo = x ? 'musica' : ''; pan.poner(false);
        } catch (err) { mus.poner(!x); }
      });
      const pan = App.interruptor('Las luces copian el color de tu pantalla', !!e.pantalla, async x => {
        try {
          await App.llamar('vivo.pantalla', { activo: x, zona }, { guardar: true });
          modo = x ? 'pantalla' : ''; mus.poner(false);
        } catch (err) { pan.poner(!x); }
      });
      const reenviar = () => { if (mus.valor()) App.llamar('vivo.musica', { activo: true, estilo, ganancia }).catch(() => { }); };
      v.append(
        h('div', { class: 'heroe' }, h('div', { class: 'heroe-cabeza' }, h('span', { class: 'etiqueta' }, 'Vista previa')), tk),
        h('div', { class: 'dos-iguales' },
          App.bloque('Música', 'Escucha lo que suena en tu PC, cualquier app o juego.', null, mus, h('div', { style: { height: '16px' } }),
            h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, 'Estilo')), App.segmentado(['Barras', 'Desde el centro', 'Desde la izquierda'], 0, i => { estilo = i; reenviar(); }, true)),
            App.rango('Sensibilidad', { min: 0.2, max: 4, paso: 0.1, valor: ganancia, formato: x => x.toFixed(1) + '×', alCambiar: x => { ganancia = x; reenviar(); } })),
          App.bloque('Pantalla', 'Ambilight: el teclado toma el color dominante de tu monitor.', null, pan, h('div', { style: { height: '16px' } }),
            h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, 'Zona')), App.segmentado(['Toda la pantalla', 'Solo el centro'], zona === 'centro' ? 1 : 0, i => { zona = i ? 'centro' : 'todo'; if (pan.valor()) App.llamar('vivo.pantalla', { activo: true, zona }).catch(() => { }); }, true)))));
    },
    desmontar() { if (parar) parar(); parar = null; }
  };
})();
