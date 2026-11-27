(function () {
  const { h } = App;
  const TASAS = [125, 250, 500, 1000, 2000, 4000, 8000];

  Paginas.ajustes = {
    titulo: 'Ajustes',
    ayuda: 'Respuesta, ahorro de energía y respaldos.',
    async montar(v) {
      const a = await App.llamar('ajustes.leer');
      const poner = c => App.llamar('ajustes.poner', c, { guardar: true }).then(() => App.aviso('Guardado')).catch(() => { });
      const polling = App.segmentado(TASAS.map(t => t >= 1000 ? t / 1000 + 'K' : String(t)), Math.max(0, TASAS.indexOf(a.polling)), i => poner({ polling: TASAS[i] }), true);
      const lista = h('ul', { class: 'filas' });
      async function pintarRespaldos() {
        const r = await App.llamar('respaldo.lista').catch(() => []);
        lista.innerHTML = '';
        if (!r.length) lista.append(h('li', { class: 'vacio' }, 'Aún no hay respaldos.'));
        r.slice(0, 12).forEach(x => {
          const f = new Date(x.fecha);
          lista.append(h('li', {},
            h('span', { class: 'evento-tipo' }, x.auto ? 'A' : 'M'),
            h('span', {}, h('span', { class: 'nombre' }, f.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) + ' · ' + f.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })), ' ', h('span', { class: 'tenue' }, x.auto ? 'automático' : 'manual')),
            h('span', { class: 'der' }, App.boton('Restaurar', async () => {
              if (!(await App.dialogo('¿Restaurar este respaldo?', 'Vuelve las luces, imágenes, teclas, macros y magnético a como estaban. Antes se guarda uno de lo actual.', { si: 'Restaurar' }))) return;
              await App.llamar('respaldo.restaurar', { archivo: x.archivo }, { guardar: true });
              App.aviso('Respaldo restaurado'); pintarRespaldos();
            }, 'chico'))));
        });
      }
      v.append(h('div', { class: 'dos-iguales' },
        h('div', { class: 'columna' },
          App.bloque('Polling', 'Veces por segundo que el teclado le habla a la PC.', null, polling),
          App.bloque('Respuesta', null, null,
            App.rango('Antirrebote', { min: 0, max: 10, valor: a.debounceMs, formato: x => x + ' ms', alCambiar: x => poner({ debounceMs: x }) }),
            App.rango('Estabilidad del Rapid Trigger', { min: 0, max: 125, paso: 25, valor: a.rtEstabilidad, formato: x => x + ' ms', alCambiar: x => poner({ rtEstabilidad: x }) }),
            App.interruptor('WASD funciona como flechas', a.wasd, x => poner({ wasd: x })),
            App.interruptor('Evitar toques accidentales', a.antiToque, x => poner({ antiToque: x }))),
          App.bloque('Reposo', null, null,
            App.rango('Apagar luces tras', { min: 1, max: 120, valor: Math.max(1, a.sueno.min), formato: x => x + ' min', alCambiar: x => poner({ sueno: { min: x } }) }),
            App.rango('Reposo profundo tras', { min: 1, max: 240, valor: Math.max(1, a.sueno.profundoMin), formato: x => x + ' min', alCambiar: x => poner({ sueno: { profundoMin: x } }) }))),
        h('div', { class: 'columna' },
          App.bloque('Respaldos', 'Se crea uno automático antes de cada cambio importante.', [App.boton('Crear respaldo', async () => { await App.llamar('respaldo.crear', {}, { guardar: true }); App.aviso('Respaldo creado'); pintarRespaldos(); }, 'chico')], lista))));
      pintarRespaldos();
    }
  };
})();
