(function () {
  const { h } = App;
  const TASAS = [125, 250, 500, 1000, 2000, 4000, 8000];

  Paginas.ajustes = {
    titulo: 'Ajustes',
    ayuda: 'Respuesta, ahorro de energía y respaldos.',
    async montar(v) {
      const caps = App.caps();
      const conAjustes = caps.ajustes !== false, conRespaldos = caps.respaldos !== false;
      const [a, e] = await Promise.all([conAjustes ? App.llamar('ajustes.leer') : Promise.resolve({ polling: 1000, sueno: {} }), App.llamar('estado').catch(() => ({}))]);
      const md = App.modelo();
      const dato = (t, valor) => h('div', {}, h('span', { class: 'etiqueta' }, t), h('b', { class: 'mono' }, valor));
      const poner = c => App.llamar('ajustes.poner', c, { guardar: true }).then(() => App.aviso('Guardado')).catch(() => { });
      const polling = App.segmentado(TASAS.map(t => t >= 1000 ? t / 1000 + 'K' : String(t)), Math.max(0, TASAS.indexOf(a.polling)), i => { hz.textContent = TASAS[i] + ' Hz'; poner({ polling: TASAS[i] }); }, true);
      polling.setAttribute('aria-label', 'Polling');
      const hz = h('span', { class: 'chip' }, a.polling + ' Hz');
      const lista = h('ul', { class: 'filas respaldos' });
      async function pintarRespaldos() {
        const r = await App.llamar('respaldo.lista').catch(() => []);
        lista.innerHTML = '';
        if (!r.length) lista.append(h('li', { class: 'vacio' }, 'Aún no hay respaldos.'));
        r.slice(0, 8).forEach(x => {
          const f = new Date(x.fecha);
          lista.append(h('li', {},
            h('span', { class: 'evento-tipo', title: x.auto ? 'Automático' : 'Manual' }, x.auto ? 'A' : 'M'),
            h('span', { class: 'respaldo-texto' }, h('span', { class: 'nombre' }, f.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) + ' · ' + f.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })), h('span', { class: 'tenue' }, x.auto ? 'Automático' : 'Manual')),
            h('span', { class: 'der' }, App.boton('Restaurar', async () => {
              if (!(await App.dialogo('¿Restaurar este respaldo?', 'Luces, imágenes, teclas, macros y magnético vuelven a como estaban. Antes se guarda uno de lo actual.', { si: 'Restaurar' }))) return;
              await App.llamar('respaldo.restaurar', { archivo: x.archivo }, { guardar: true });
              App.aviso('Respaldo restaurado'); pintarRespaldos();
            }, 'chico'))));
        });
      }
      const importarVia = () => {
        const entrada = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } });
        entrada.addEventListener('change', async () => {
          const f = entrada.files && entrada.files[0];
          if (!f) return;
          try {
            const r = await App.llamar('via.importar', { json: await f.text() });
            await App.llamar('teclados.elegir', { clave: r.clave, reabrir: true });
            App.aviso('Definición importada');
            location.reload();
          } catch (x) { App.aviso(x.message || 'No se pudo importar'); }
        });
        return h('span', {}, entrada, App.boton('Importar JSON', () => entrada.click(), 'primario chico'));
      };
      v.append(h('div', { class: 'datos aj-datos' },
        dato('Teclado', md.nombre || 'Teclado'),
        dato('Firmware', e.version || '—'),
        dato('Teclas', String(md.teclas.length))),
        !conAjustes ? h('div', { class: 'dos-iguales' }, h('div', { class: 'columna' },
          e.modelo && e.modelo.sinDefinicion ? App.bloque('Definición VIA', 'Yokeyz no encontró el mapa de este teclado. Importa el JSON de VIA de tu teclado (lo da el fabricante o está en github.com/the-via/keyboards).', [importarVia()]) : conRespaldos ? App.bloque('Respaldos', null, [App.boton('Crear respaldo', async () => { await App.llamar('respaldo.crear', {}, { guardar: true }); App.aviso('Respaldo creado'); pintarRespaldos(); }, 'chico')], lista) : App.bloque('Este teclado', 'Este teclado no tiene ajustes internos que Yokeyz pueda cambiar.' + (md.aviso && md.familia !== 'generico' ? ' ' + md.aviso.replace(/\.?$/, '.') : ''), null))) :
        h('div', { class: 'dos-iguales' },
        h('div', { class: 'columna' },
          App.bloque('Polling', null, [hz], polling),
          App.bloque('Respuesta', null, null,
            App.rango('Antirrebote', { min: 0, max: 10, valor: a.debounceMs, formato: x => x + ' ms', alCambiar: x => poner({ debounceMs: x }) }),
            App.rango('Estabilidad del Rapid Trigger', { min: 0, max: 125, paso: 25, valor: a.rtEstabilidad, formato: x => x + ' ms', alCambiar: x => poner({ rtEstabilidad: x }) }),
            h('div', { class: 'separa-control' }),
            App.interruptor('WASD funciona como flechas', a.wasd, x => poner({ wasd: x })),
            App.interruptor('Evitar teclas fantasma (recomendado)', a.antiToque, x => { try { localStorage.setItem('yk-antifantasma', x ? 'si' : 'no'); } catch (e) { } poner({ antiToque: x }); }))),
        h('div', { class: 'columna' },
          App.bloque('Reposo', null, null,
            App.rango('Apagar luces tras', { min: 1, max: 120, valor: Math.max(1, a.sueno.min), formato: x => x + ' min', alCambiar: x => poner({ sueno: { min: x } }) }),
            App.rango('Reposo profundo tras', { min: 1, max: 240, valor: Math.max(1, a.sueno.profundoMin), formato: x => x + ' min', alCambiar: x => poner({ sueno: { profundoMin: x } }) })),
          App.bloque('Respaldos', null, [App.boton('Crear respaldo', async () => { await App.llamar('respaldo.crear', {}, { guardar: true }); App.aviso('Respaldo creado'); pintarRespaldos(); }, 'chico')], lista))));
      if (conRespaldos) pintarRespaldos();
      if (md.familia === 'generico') {
        const tams = [['100', '100%'], ['tkl', 'TKL'], ['60', '60%']];
        v.append(h('div', { class: 'dos-iguales' }, App.bloque('Distribución', md.aviso || null, tams.map(([t, n]) => App.boton(n, async () => {
          await App.llamar('generico.tam', { tam: t }, { guardar: true });
          await App.llamar('teclados.elegir', { clave: e.clave, reabrir: true });
          location.reload();
        }, (md.tam || 'tkl') === t ? 'primario chico' : 'chico')))));
      }
      if ((e.familia || 'rongyuan') !== 'rongyuan') {
        const caja = h('div', { class: 'dos-iguales' });
        v.append(caja);
        const pintarMas = async () => {
          const [r, otros] = await Promise.all([App.llamar('teclados.openrgb', {}, { silencio: true }).catch(() => null), App.llamar('teclados.desconocidos', {}, { silencio: true }).catch(() => [])]);
          if (!caja.isConnected) return;
          caja.replaceChildren();
          if (r && !r.activo) {
            let texto, acc = [];
            if (r.descargando) texto = 'Descargando OpenRGB… ' + r.progreso + '%';
            else if (r.instalado) texto = 'OpenRGB está instalado; Yokeyz lo abre solo y tu teclado aparecerá en unos segundos.';
            else {
              texto = r.error || 'Yokeyz puede usar OpenRGB (gratis, 21 MB) para mover las luces de cientos de teclados: Redragon, Razer, Corsair, Logitech, HyperX, Aula y más.';
              acc = [App.boton('Activar luces de más marcas', async () => { await App.llamar('teclados.openrgb.instalar'); pintarMas(); }, 'primario chico')];
            }
            caja.append(App.bloque('Más teclados', texto, acc));
            if (r.descargando || r.instalado) setTimeout(pintarMas, 1500);
          }
          if (otros && otros.length) caja.append(App.bloque('¿Tu teclado no aparece?', 'Las teclas y macros ya funcionan. Para sus luces, manda su ID y lo agregamos.', otros.slice(0, 3).map(o => App.boton(o.nombre + ' · ' + o.vid + ':' + o.pid, () => App.llamar('ventana.enlace', { url: 'https://github.com/yokyznt/yokeyz-comunidad/issues/new?labels=soporte&title=' + encodeURIComponent('Soporte: ' + o.nombre + ' ' + o.vid + ':' + o.pid) + '&body=' + encodeURIComponent('Teclado: ' + o.nombre + '\nVID:PID: ' + o.vid + ':' + o.pid + '\nMarca y modelo: ') }), 'chico'))));
        };
        pintarMas();
      }
    }
  };
})();
