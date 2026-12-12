(function () {
  const { h } = App;
  const NEGRO = '#000000';
  const PISTAS = ['Clic o arrastra para pintar', 'Clic para rellenar la zona', 'Clic en una tecla para tomar su color', 'Clic o arrastra para apagar'];

  Paginas.pintar = {
    titulo: 'Pintar',
    async montar(v, acciones) {
      const d = App.modelo();
      const fw = App.caps().lucesFirmware !== false;
      const l = fw ? await App.llamar('luces.leer') : { modo: 0 };
      let capa = l.modo === 13 ? l.capa || 0 : 0;
      let colores = (await App.llamar('pintar.leer', { capa })).colores;
      let color = '#ffffff', herramienta = 0, cambiado = false;
      const historial = [];
      const tk = h('div', { class: 'heroe-tk' });
      const vista = crearTeclado(tk, {
        datos: d, alTocar: (i, tipo) => {
          if (herramienta === 2) { if (tipo === 'inicio' && colores[i] !== NEGRO) { color = colores[i]; selector.poner(color); App.aviso('Color tomado'); } return; }
          if (tipo === 'inicio') historial.push(colores.slice());
          if (herramienta === 1) { if (tipo === 'inicio') colores = Anim.rellenar(colores, i, color); }
          else colores[i] = herramienta === 3 ? NEGRO : color;
          marcar();
        }
      });
      vista.pintar(colores);
      const estado = h('span', { class: 'etiqueta' }, '');
      const pista = h('span', { class: 'etiqueta' }, PISTAS[0]);
      function marcar() { cambiado = true; vista.pintar(colores); pintarUsados(); estado.textContent = 'Sin guardar'; guardar.disabled = false; }
      const usados = h('div', { class: 'color-muestras usados' });
      const usadosCaja = h('div', { class: 'usados-caja' }, h('span', { class: 'etiqueta' }, 'En esta imagen'), usados);
      let firmaUsados = '';
      function pintarUsados() {
        const u = [...new Set(colores.filter(c => c && c.toLowerCase() !== NEGRO).map(c => c.toLowerCase()))].slice(0, 16);
        const firma = u.join();
        if (firma === firmaUsados) return;
        firmaUsados = firma;
        usados.replaceChildren(...u.map(c => h('button', { class: 'muestra', type: 'button', style: { '--c': c }, 'aria-label': c, title: c, onclick: () => { color = c; selector.poner(c); if (herramienta >= 2) herr.elegir(0); } })));
        usadosCaja.hidden = !u.length;
      }
      const selector = App.selectorColor(color, c => { color = c; if (herramienta >= 2) herr.elegir(0); });
      const herr = App.segmentado(['Pincel', 'Cubeta', 'Gotero', 'Borrar'], 0, i => { herramienta = i; pista.textContent = PISTAS[i]; }, true);
      const capas = App.segmentado(['1', '2', '3', '4', '5'], capa, async i => {
        if (i === capa) return;
        if (cambiado && !(await App.dialogo('¿Cambiar de imagen?', 'Perderás lo que no guardaste en esta.', { si: 'Cambiar' }))) { capas.elegir(capa); return; }
        capa = i; colores = (await App.llamar('pintar.leer', { capa })).colores; historial.length = 0; cambiado = false; estado.textContent = ''; guardar.disabled = true; vista.pintar(colores); pintarUsados();
      }, true);
      capas.setAttribute('aria-label', 'Imagen guardada');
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
      const guardar = App.boton(fw ? 'Guardar en el teclado' : 'Aplicar', async () => {
        guardar.disabled = true;
        try {
          await App.llamar('pintar.poner', { capa, colores }, { guardar: true });
          cambiado = false; estado.textContent = 'Guardado'; App.aviso(fw ? 'Imagen ' + (capa + 1) + ' guardada' : 'Colores aplicados');
        } catch (e) { guardar.disabled = false; }
      }, 'primario');
      guardar.disabled = true;
      acciones.append(estado, guardar);
      pintarUsados();
      v.append(
        h('div', { class: 'heroe' },
          h('div', { class: 'heroe-cabeza' }, herr, pista, fw ? h('span', { class: 'heroe-der' }, h('span', { class: 'etiqueta' }, 'Imagen'), capas) : null),
          tk),
        h('div', { class: 'dos-iguales estirar' },
          App.bloque('Color', null, null, selector, usadosCaja),
          App.bloque('Rellenar', null, [App.boton('Deshacer', deshacer, 'chico', '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>')],
            h('div', { class: 'fila' }, App.boton('Todo', todo, 'chico'), App.boton('Arcoíris', arcoiris, 'chico'), App.boton('Apagar todo', limpiar, 'chico')),
            h('div', { class: 'fila degradado' }, h('span', { class: 'control-texto' }, 'Degradado hasta'), selB, App.boton('Horizontal', () => degradado('h'), 'chico'), App.boton('Vertical', () => degradado('v'), 'chico')))));
      this._teclas = e => { if (e.ctrlKey && e.key === 'z') { e.preventDefault(); deshacer(); } };
      addEventListener('keydown', this._teclas);
    },
    desmontar() { removeEventListener('keydown', this._teclas); }
  };
})();
