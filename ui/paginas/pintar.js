(function () {
  const { h } = App;
  const NEGRO = '#000000';

  Paginas.pintar = {
    titulo: 'Pintar',
    ayuda: 'Elige un color y pinta las teclas. Se guarda en el teclado.',
    async montar(v, acciones) {
      const d = App.modelo();
      const l = await App.llamar('luces.leer');
      let capa = l.modo === 13 ? l.capa || 0 : 0;
      let colores = (await App.llamar('pintar.leer', { capa })).colores;
      let color = '#ffffff', herramienta = 0, cambiado = false;
      const historial = [];
      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, {
        datos: d, alTocar: (i, tipo) => {
          if (tipo === 'inicio') historial.push(colores.slice());
          if (herramienta === 2) { color = colores[i] === NEGRO ? color : colores[i]; selector.poner(color); App.aviso('Color tomado'); return; }
          if (herramienta === 1) { if (tipo === 'inicio') colores = Anim.rellenar(colores, i, color); }
          else colores[i] = herramienta === 3 ? NEGRO : color;
          marcar();
        }
      });
      vista.pintar(colores);
      const estado = h('span', { class: 'etiqueta' }, '');
      function marcar() { cambiado = true; vista.pintar(colores); estado.textContent = 'Sin guardar'; guardar.disabled = false; }
      const selector = App.selectorColor(color, c => { color = c; if (herramienta >= 2) { herramienta = 0; herr.elegir(0); } });
      const herr = App.segmentado(['Pincel', 'Cubeta', 'Gotero', 'Borrar'], 0, i => { herramienta = i; }, true);
      const capas = App.segmentado(['1', '2', '3', '4', '5'], capa, async i => {
        if (cambiado && !(await App.dialogo('¿Cambiar de imagen?', 'Perderás lo que no guardaste en esta.', { si: 'Cambiar' }))) { capas.elegir(capa); return; }
        capa = i; colores = (await App.llamar('pintar.leer', { capa })).colores; cambiado = false; estado.textContent = ''; guardar.disabled = true; vista.pintar(colores);
      }, true);
      const todo = () => { historial.push(colores.slice()); d.teclas.forEach(t => { colores[t.i] = color; }); marcar(); };
      const limpiar = () => { historial.push(colores.slice()); colores = colores.map(() => NEGRO); marcar(); };
      const deshacer = () => { if (!historial.length) return; colores = historial.pop(); marcar(); };
      let colorB = '#00d1ff';
      const selB = App.selectorColor(colorB, c => { colorB = c; }, { muestras: [] });
      const degradado = dir => {
        historial.push(colores.slice());
        const a = Anim.deHex(color), b = Anim.deHex(colorB);
        d.teclas.forEach(t => {
          const f = dir === 'h' ? (t.x + t.w / 2) / d.ancho : (t.y + t.h / 2) / d.alto;
          colores[t.i] = Anim.aHex(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
        });
        marcar();
      };
      const arcoiris = () => { historial.push(colores.slice()); colores = Anim.cuadro('arcoiris', { ancho: 1 }, 0); marcar(); };
      const guardar = App.boton('Guardar en el teclado', async () => {
        guardar.disabled = true;
        try {
          await App.llamar('pintar.poner', { capa, colores }, { guardar: true });
          cambiado = false; estado.textContent = 'Guardado'; App.aviso('Imagen ' + (capa + 1) + ' guardada');
        } catch (e) { guardar.disabled = false; }
      }, 'primario');
      guardar.disabled = true;
      acciones.append(estado, guardar);
      v.append(
        h('div', { class: 'heroe' }, h('div', { class: 'heroe-cabeza' }, h('span', { class: 'chip' }, 'Imagen ' + (capa + 1)), h('span', { class: 'etiqueta' }, 'Clic o arrastra')), tk),
        h('div', { class: 'tres' },
          App.bloque('Color', null, null, selector, h('div', { style: { height: '14px' } }), herr),
          App.bloque('Rellenar', null, null,
            h('div', { class: 'fila' }, App.boton('Todo', todo, 'chico'), App.boton('Arcoíris', arcoiris, 'chico'), App.boton('Apagar todo', limpiar, 'chico'), App.boton('Deshacer', deshacer, 'chico')),
            h('div', { class: 'separa', style: { margin: '14px 0' } }),
            h('div', { class: 'fila' }, h('span', { class: 'etiqueta' }, 'Degradado hasta'), selB),
            h('div', { class: 'fila', style: { marginTop: '10px' } }, App.boton('Horizontal', () => degradado('h'), 'chico'), App.boton('Vertical', () => degradado('v'), 'chico'))),
          App.bloque('Imagen guardada', 'El teclado guarda 5 imágenes.', null, capas)));
      this._teclas = e => { if (e.ctrlKey && e.key === 'z') { e.preventDefault(); deshacer(); } };
      addEventListener('keydown', this._teclas);
    },
    desmontar() { removeEventListener('keydown', this._teclas); }
  };
})();
