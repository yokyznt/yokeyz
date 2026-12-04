(function () {
  const { h } = App;
  let parar = null;

  Paginas.inicio = {
    titulo: 'Inicio',
    ayuda: 'Tu teclado, todo en un lugar.',
    async montar(v) {
      const d = App.modelo();
      const [e, aj, l] = await Promise.all([App.llamar('estado'), App.llamar('ajustes.leer').catch(() => null), App.llamar('luces.leer').catch(() => null)]);
      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, { datos: d });
      if (l && l.modo === 13) {
        const img = (await App.llamar('pintar.leer', { capa: l.capa || 0 })).colores;
        vista.pintar(img);
      } else {
        const ls = l || { modo: 4, color: '#ffffff', arcoiris: true, velocidad: 2 };
        parar = App.animar(f => vista.pintar(Firmware.cuadro(ls.modo, ls, f, d)), 5200 - (ls.velocidad || 0) * 900);
      }
      const perfiles = App.segmentado(['Perfil 1', 'Perfil 2', 'Perfil 3', 'Perfil 4'], e.perfil || 0, async i => {
        await App.llamar('perfil.poner', { n: i }, { guardar: true });
        App.aviso('Perfil ' + (i + 1) + ' activo');
      }, true);
      perfiles.setAttribute('aria-label', 'Perfil activo');
      const icono = id => { const s = document.querySelector('#nav [data-id="' + id + '"] svg'); return App.svg(s ? s.innerHTML : ''); };
      const acc = (id, titulo, texto) => h('button', { class: 'acceso', type: 'button', onclick: () => App.ir(id) },
        h('span', { class: 'fila' }, h('span', { class: 'acceso-ico' }, icono(id)), h('span', { class: 'flecha', 'aria-hidden': 'true' }, '→')),
        h('span', {}, h('b', { class: 'acceso-t' }, titulo), h('span', { class: 'acceso-p' }, texto)));
      const dato = (t, valor) => h('div', {}, h('span', { class: 'etiqueta' }, t), h('b', { class: 'mono' }, valor));
      v.append(
        h('div', { class: 'heroe heroe-inicio' },
          h('div', { class: 'heroe-cabeza' },
            h('span', { class: 'chip chip-vivo' }, h('span', { class: 'punto ' + (e.conectado ? 'si' : 'no') }), e.conectado ? (yk.real ? 'Conectado por USB' : 'Modo demostración') : 'Conecta el teclado'),
            h('span', { class: 'heroe-der' }, h('span', { class: 'etiqueta' }, 'Perfil activo'), perfiles)),
          tk,
          h('div', { class: 'datos' },
            dato('Modelo', d.nombre || 'R85HE'),
            dato('Firmware', e.version || '—'),
            dato('Polling', aj ? aj.polling + ' Hz' : '—'),
            dato('Teclas', d.teclas.length + (d.magnetico === false ? '' : ' magnéticas')))),
        h('div', { class: 'accesos' },
          acc('escenas', 'Escenas', 'Un toque y listo'),
          acc('pintar', 'Pintar', 'Un color por tecla'),
          acc('teclas', 'Teclas', 'Reasigna y graba macros'),
          d.magnetico === false ? acc('ajustes', 'Ajustes', 'Polling, reposo y respaldos') : acc('magnetico', 'Magnético', 'Actuación y Rapid Trigger')));
    },
    desmontar() { if (parar) parar(); parar = null; }
  };
})();
