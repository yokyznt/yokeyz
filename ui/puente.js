(function () {
  const esperando = new Map();
  const oyentes = {};
  let siguiente = 1;
  const wv = window.chrome && window.chrome.webview;

  function emitir(evento, datos) {
    (oyentes[evento] || []).forEach(f => { try { f(datos); } catch (e) { console.error(e); } });
  }

  if (wv) {
    wv.addEventListener('message', e => {
      const m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      if (m.evento) return emitir(m.evento, m.datos);
      const p = esperando.get(m.id);
      if (!p) return;
      esperando.delete(m.id);
      m.ok ? p.si(m.datos) : p.no(new Error(m.error || 'Error'));
    });
  }

  const sim = (function () {
    const hex = n => '#' + n.toString(16).padStart(6, '0');
    const estado = {
      perfil: 0,
      luz: { modo: 4, velocidad: 2, brillo: 4, color: '#7c4dff', arcoiris: true, direccion: 0, capa: 0 },
      lateral: { modo: 4, velocidad: 2, brillo: 4, color: '#ae00ff', arcoiris: false, direccion: 0 },
      capas: Array.from({ length: 5 }, (_, c) => Array.from({ length: 126 }, (_, i) => c === 0 ? hex(0x59006b) : '#000000')),
      matriz: null, fn: null,
      macros: Array.from({ length: 16 }, (_, n) => n === 0 ? { repeticiones: 1, eventos: [{ tipo: 'tecla', hid: 4, abajo: true }, { tipo: 'retraso', ms: 30 }, { tipo: 'tecla', hid: 4, abajo: false }, { tipo: 'retraso', ms: 30 }] } : { repeticiones: 1, eventos: [] }),
      mag: null,
      ajustes: { polling: 8000, debounceMs: 0, sueno: { min: 1, profundoMin: 28 }, wasd: false, rtEstabilidad: 0, antiToque: false, capaFn: 0, perfil: 0 },
      vivo: { musica: false, pantalla: false },
      datos: {}, prof: null, respaldos: [{ archivo: 'manual-20261126-201500.json', fecha: new Date().toISOString(), auto: false }]
    };
    let modelo = null;
    let familia = 'rongyuan';
    try { familia = new URLSearchParams(location.search).get('familia') || localStorage.getItem('yk-sim-familia') || 'rongyuan'; } catch (e) { }
    if (!window.Caps || !Caps.FAMILIAS.includes(familia)) familia = 'rongyuan';
    const NOMBRES_SIM = { rongyuan: 'R85HE', via: 'Keychron Q1', lamparray: 'Teclado Dynamic Lighting', openrgb: 'Corsair K70 (OpenRGB)', generico: 'Teclado genérico' };
    const CLAVES_SIM = { rongyuan: 'rongyuan:3151:5029', via: 'via:3434:0110', lamparray: 'lamparray:045e:0001', openrgb: 'openrgb:0', generico: 'generico:0' };
    const PREFIJOS = {
      via: ['luces.', 'teclas.', 'macros.', 'respaldo.'],
      lamparray: ['luces.', 'pintar.', 'vivo.'],
      openrgb: ['luces.', 'pintar.', 'vivo.'],
      generico: ['teclas.', 'macros.']
    };
    function capsSim() {
      const c = Caps.simulada(familia);
      if (familia !== 'rongyuan') c.teclas = modelo.teclas.map(t => ({ i: t.i, x: t.x, y: t.y, an: t.w, al: t.h, hid: t.hid, etiqueta: t.t || t.n }));
      if (familia === 'via') c.efectos = [0, 1, 2, 3, 4];
      return c;
    }
    function permitido(metodo) {
      if (familia === 'rongyuan' || !PREFIJOS[familia]) return true;
      if (/^(estado|teclados\.|datos\.|ventana\.)/.test(metodo)) return true;
      return PREFIJOS[familia].some(p => metodo.startsWith(p));
    }
    async function cargar() {
      if (modelo) return modelo;
      modelo = await (await fetch('data/r85he.json')).json();
      estado.matriz = [0, 1, 2, 3].map(c => modelo.matriz.map(h => c === 0 ? [0, 0, h, 0] : [0, 0, 0, 0]));
      estado.fn = modelo.matriz.map(() => [0, 0, 0, 0]);
      estado.mag = {
        paso: 0.005, factor: 200, teclas: modelo.matriz.map((h, i) => ({
          i, actuacion: [9, 15, 21, 14].includes(i) ? 0.1 : 1.2, liberacion: [9, 15, 21, 14].includes(i) ? 0.1 : 1.2, rt: [9, 15, 21, 14].includes(i), rtPresion: 0.25, rtLiberacion: 0.175,
          muertaAbajo: 0.3, muertaArriba: 0, modo: 'normal', dks: { recorrido: 0, filas: [0, 0, 0, 0] }, modtapMs: 200, snaptapPareja: 0
        }))
      };
      return modelo;
    }
    const m = {
      'estado': () => familia === 'rongyuan'
        ? ({ conectado: true, modelo: '', id: Number(localStorage.getItem('yk-sim-id') || 3123), version: '5.11', perfil: estado.perfil, simulado: true, familia, clave: CLAVES_SIM.rongyuan })
        : ({ conectado: true, id: 0, version: familia === 'via' ? 'VIA 12' : '', perfil: 0, simulado: true, familia, clave: CLAVES_SIM[familia], modelo: { familia, nombre: NOMBRES_SIM[familia], modelo: NOMBRES_SIM[familia], aviso: familia === 'lamparray' ? 'Las luces se controlan mientras Yokeyz está al frente' : familia === 'generico' ? 'El remapeo funciona mientras Yokeyz está abierto. Algunos juegos con anticheat ignoran las teclas simuladas.' : '', tam: 'tkl', caps: capsSim() } }),
      'teclados.lista': () => [familia, familia === 'rongyuan' ? 'via' : 'rongyuan'].map(f => ({ familia: f, clave: CLAVES_SIM[f], nombre: NOMBRES_SIM[f], vid: 0, pid: 0, actual: f === familia })),
      'generico.tam': () => ({ clave: 'generico:0' }),
      'teclados.openrgb': () => ({ activo: familia === 'openrgb', instalado: false, descargando: false, progreso: 0, error: null }),
      'teclados.openrgb.instalar': () => ({ activo: false, instalado: false, descargando: true, progreso: 0, error: null }),
      'teclados.desconocidos': () => familia === 'generico' ? [{ vid: '258a', pid: '002a', nombre: 'Gaming Keyboard' }] : [],
      'ventana.enlace': () => ({}),
      'teclados.elegir': a => { const f = Object.keys(CLAVES_SIM).find(k => CLAVES_SIM[k] === a.clave); if (!f) throw new Error('Ese teclado ya no está conectado'); familia = f; try { localStorage.setItem('yk-sim-familia', f); } catch (e) { } return {}; },
      'perfil.poner': a => { estado.perfil = a.n; estado.ajustes.perfil = a.n; return {}; },
      'luces.leer': () => ({ ...estado.luz, lateral: { ...estado.lateral } }),
      'luces.poner': a => { estado.vivo = { musica: false, pantalla: false, animacion: false }; Object.assign(estado.luz, a); return {}; },
      'luces.lateral': a => { Object.assign(estado.lateral, a); return {}; },
      'pintar.leer': a => ({ colores: estado.capas[a.capa || 0].slice() }),
      'pintar.poner': a => { estado.capas[a.capa] = a.colores.slice(); estado.luz.modo = 13; estado.luz.capa = a.capa; return {}; },
      'anim.limites': () => ({ cuadrosMax: 255, retrasoMinMs: 10, retrasoMaxMs: 5000 }),
      'vivo.animacion': a => { estado.vivo = { musica: false, pantalla: false, animacion: !!a.activo }; return a.canal === 'color' ? { canal: 'color', colores: ['#ff0040', '#ffb000', '#00e070', '#0080ff'], retrasoMs: a.retrasoMs || 80 } : { canal: 'barras' }; },
      'vivo.musica': a => { estado.vivo = { musica: !!a.activo, pantalla: false, estilo: a.estilo || 0, ganancia: a.ganancia || 1 }; return {}; },
      'vivo.pantalla': a => { estado.vivo = { musica: false, pantalla: !!a.activo, zona: a.zona || 'todo' }; return {}; },
      'vivo.colores': a => { estado.vivo = { musica: false, pantalla: false, animacion: true, nombre: a.nombre || '' }; estado.luz.modo = 21; return {}; },
      'vivo.parar': () => { estado.vivo = { musica: false, pantalla: false, animacion: false }; return {}; },
      'vivo.estado': () => ({ ...estado.vivo }),
      'teclas.leer': a => ({ matriz: estado.matriz[a.capa || 0].map(v => v.slice()) }),
      'teclas.poner': a => { a.cambios.forEach(c => { estado.matriz[a.capa][c.i] = c.valor.slice(); }); return {}; },
      'fn.leer': () => ({ matriz: estado.fn.map(v => v.slice()) }),
      'fn.poner': a => { a.cambios.forEach(c => { estado.fn[c.i] = c.valor.slice(); }); return {}; },
      'macros.leer': a => JSON.parse(JSON.stringify(estado.macros[a.n])),
      'macros.poner': a => { estado.macros[a.n] = { repeticiones: a.repeticiones, eventos: a.eventos }; return {}; },
      'mag.leer': () => JSON.parse(JSON.stringify(estado.mag)),
      'mag.poner': a => { a.teclas.forEach(t => { const k = estado.mag.teclas[t.i]; Object.assign(k, t, { dks: { ...k.dks, ...(t.dks || {}) } }); }); return {}; },
      'mag.profundidad': a => {
        clearInterval(estado.prof);
        if (a.activo) {
          let f = 0;
          estado.prof = setInterval(() => {
            f++;
            [9, 15, 21, 14].forEach((i, k) => emitir('profundidad', { i, mm: Math.max(0, Math.sin(f / 6 + k) * 3.6) }));
          }, 50);
        }
        return {};
      },
      'mag.calibrar': () => ({}),
      'ajustes.leer': () => ({ ...estado.ajustes, perfil: estado.perfil }),
      'ajustes.poner': a => { Object.assign(estado.ajustes, a); return {}; },
      'respaldo.crear': () => { const r = { archivo: 'manual-' + Date.now() + '.json', fecha: new Date().toISOString(), auto: false }; estado.respaldos.unshift(r); return { archivo: r.archivo }; },
      'respaldo.lista': () => estado.respaldos.slice(),
      'respaldo.restaurar': () => ({}),
      'datos.leer': a => estado.datos[a.nombre] ?? JSON.parse(localStorage.getItem('yk-' + a.nombre) || 'null'),
      'datos.guardar': a => { estado.datos[a.nombre] = a.valor; localStorage.setItem('yk-' + a.nombre, JSON.stringify(a.valor)); return {}; },
      'ventana.tema': () => ({}),
      'ventana.accion': () => ({})
    };
    return async (metodo, args) => {
      await cargar();
      await new Promise(r => setTimeout(r, 60));
      if (!m[metodo] || !permitido(metodo)) throw new Error('Función no disponible: ' + metodo);
      return m[metodo](args || {});
    };
  })();

  window.yk = {
    real: !!wv,
    llamar(metodo, args) {
      if (!wv) return sim(metodo, args);
      const id = siguiente++;
      return new Promise((si, no) => {
        esperando.set(id, { si, no });
        wv.postMessage({ id, metodo, args: args || {} });
      });
    },
    on(evento, f) { (oyentes[evento] = oyentes[evento] || []).push(f); return () => { oyentes[evento] = oyentes[evento].filter(x => x !== f); }; }
  };
  if (!wv) setTimeout(() => emitir('conexion', { conectado: true }), 200);
})();
