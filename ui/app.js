(function () {
  const Paginas = window.Paginas = window.Paginas || {};
  const GRUPOS = [
    { id: 'luces', titulo: 'Luces', subs: [['escenas', 'Efectos'], ['animar', 'Animar'], ['pintar', 'Pintar']] },
    { id: 'teclas', titulo: 'Teclas', subs: [['teclas', 'Reasignar'], ['magnetico', 'Magnético']] },
    { id: 'ajustes', titulo: 'Ajustes', subs: [['ajustes', 'Ajustes']] }
  ];
  const grupoDe = id => GRUPOS.find(g => g.subs.some(s => s[0] === id));
  const capsAct = () => modelo && modelo.caps;
  const subsVisibles = g => Caps.subsVisibles(g, capsAct(), Paginas);
  const visible = id => Caps.visible(id, capsAct());
  const $ = (s, r) => (r || document).querySelector(s);

  const ICONOS = {
    inicio: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z"/>',
    luces: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    pintar: '<path d="M14.5 4.5 19.5 9.5 10 19H5v-5z"/><path d="M12.5 6.5 17.5 11.5"/>',
    escenas: '<circle cx="6" cy="6" r="1.6"/><circle cx="12" cy="6" r="1.6"/><circle cx="18" cy="6" r="1.6"/><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/><circle cx="6" cy="18" r="1.6"/><circle cx="12" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/>',
    vivo: '<path d="M4 14v-4M8 17V7M12 20V4M16 16V8M20 13v-2"/>',
    teclas: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    magnetico: '<path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M6 8h4M14 8h4"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
  };

  function h(tag, attrs, ...hijos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') { for (const [a, b] of Object.entries(v)) a.startsWith('--') ? e.style.setProperty(a, b) : (e.style[a] = b); }
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of hijos.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  }

  const svg = (d, cls) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls || 'ico'); s.innerHTML = d; return s; };

  function aviso(texto, error) {
    if ([...$('#avisos').children].some(x => x.textContent === texto && !x.classList.contains('sale'))) return;
    const a = h('div', { class: 'aviso' + (error ? ' error' : '') }, texto);
    $('#avisos').append(a);
    setTimeout(() => { a.classList.add('sale'); setTimeout(() => a.remove(), 320); }, error ? 4200 : 2400);
  }

  let guardando = 0, listoInicio = false;
  async function llamar(metodo, args, opciones) {
    const o = opciones || {};
    if (o.guardar) { guardando++; $('#guardando').classList.add('si'); }
    try {
      return await yk.llamar(metodo, args);
    } catch (e) {
      const msg = e.message || String(e);
      const sinTeclado = msg === 'Conecta el teclado' || msg === 'desconectado';
      if (!o.silencio && !(sinTeclado && (!conectado || !listoInicio))) aviso(sinTeclado ? 'Conecta el teclado' : msg, true);
      throw e;
    } finally {
      if (o.guardar && --guardando <= 0) { guardando = 0; $('#guardando').classList.remove('si'); }
    }
  }

  function dialogo(titulo, texto, opciones) {
    const o = Object.assign({ si: 'Continuar', no: 'Cancelar', peligro: false, campo: null }, opciones);
    return new Promise(res => {
      const campo = o.campo != null ? h('input', { class: 'campo', style: { width: '100%', marginTop: '14px', fontFamily: 'inherit' }, value: o.campo }) : null;
      const d = h('dialog', { class: 'dialogo' },
        h('h3', {}, titulo), texto ? h('p', {}, texto) : null, campo,
        h('div', { class: 'pie' },
          o.no ? h('button', { class: 'boton', type: 'button', onclick: () => cerrar(false) }, o.no) : null,
          h('button', { class: 'boton primario' + (o.peligro ? ' peligro-p' : ''), type: 'button', onclick: () => cerrar(true) }, o.si)));
      function cerrar(v) { d.close(); d.remove(); res(v ? (campo ? campo.value : true) : false); }
      d.addEventListener('cancel', e => { e.preventDefault(); cerrar(false); });
      if (campo) campo.addEventListener('keydown', e => { if (e.key === 'Enter') cerrar(true); });
      document.body.append(d);
      d.showModal();
      (campo || d.querySelector('.primario')).focus();
    });
  }

  function rango(etiqueta, o) {
    const fmt = o.formato || (v => v);
    const val = h('span', { class: 'valor' }, fmt(o.valor));
    const inp = h('input', { class: 'rango', type: 'range', min: o.min, max: o.max, step: o.paso || 1, value: o.valor, 'aria-label': etiqueta });
    const pinta = () => inp.style.setProperty('--p', ((inp.value - o.min) / (o.max - o.min) * 100) + '%');
    pinta();
    inp.addEventListener('input', () => { pinta(); val.textContent = fmt(Number(inp.value)); if (o.alMover) o.alMover(Number(inp.value)); });
    inp.addEventListener('change', () => o.alCambiar && o.alCambiar(Number(inp.value)));
    const el = h('div', { class: 'control' }, h('div', { class: 'control-cabeza' }, h('span', {}, etiqueta), val), inp);
    el.poner = v => { inp.value = v; pinta(); val.textContent = fmt(Number(v)); };
    el.valor = () => Number(inp.value);
    el.desactivar = s => { inp.disabled = s; el.style.opacity = s ? .4 : 1; };
    return el;
  }

  function interruptor(texto, activo, alCambiar) {
    const b = h('button', { class: 'interruptor', type: 'button', role: 'switch', 'aria-checked': activo ? 'true' : 'false' }, h('span', {}, texto), h('span', { class: 'carril' }));
    b.addEventListener('click', () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); alCambiar && alCambiar(v, b); });
    b.poner = v => b.setAttribute('aria-checked', v ? 'true' : 'false');
    b.valor = () => b.getAttribute('aria-checked') === 'true';
    return b;
  }

  function segmentado(opciones, actual, alCambiar, compacto) {
    const c = h('div', { class: 'sg-control' + (compacto ? ' compacto' : ''), role: 'tablist' },
      opciones.map((t, i) => h('button', { class: 'sg-opcion', type: 'button', role: 'tab', 'aria-selected': i === actual ? 'true' : 'false' }, t)));
    let intentos = 0;
    const crear = () => {
      if (c._sg) return;
      if ((!c.isConnected || !c.clientWidth) && intentos++ < 120) return requestAnimationFrame(crear);
      c._sg = Segmentos(c, { cambia: alCambiar });
      if (window.ResizeObserver) {
        let ancho = c.clientWidth, cuadro = 0;
        new ResizeObserver(() => {
          if (c.clientWidth === ancho || cuadro) return;
          ancho = c.clientWidth;
          cuadro = requestAnimationFrame(() => { cuadro = 0; dispatchEvent(new Event('resize')); });
        }).observe(c);
      }
    };
    requestAnimationFrame(crear);
    c.elegir = i => { if (c._sg && c._sg.actual() !== i) c._sg.elige(i); };
    return c;
  }

  const MUESTRAS = ['#ffffff', '#ff2d55', '#ff7a00', '#ffd400', '#2fe06a', '#00d1ff', '#2d6bff', '#8a3dff', '#ff3dd2'];
  function selectorColor(color, alCambiar, extra) {
    const o = Object.assign({ muestras: MUESTRAS }, extra);
    let actual = color;
    const inp = h('input', { type: 'color', value: color, 'aria-label': 'Color' });
    const sel = h('label', { class: 'selector', style: { '--c': color } }, inp);
    const hex = h('input', { class: 'hex', value: color, maxlength: 7, 'aria-label': 'Código de color', spellcheck: 'false' });
    const ms = o.muestras.map(c => h('button', { class: 'muestra', type: 'button', style: { '--c': c }, 'aria-label': c, 'aria-pressed': c === color ? 'true' : 'false', onclick: () => poner(c, true) }));
    function poner(c, avisar) {
      if (!/^#[0-9a-f]{6}$/i.test(c)) return;
      actual = c.toLowerCase();
      inp.value = actual; hex.value = actual; sel.style.setProperty('--c', actual);
      ms.forEach(m => m.setAttribute('aria-pressed', m.getAttribute('aria-label') === actual ? 'true' : 'false'));
      if (avisar && alCambiar) alCambiar(actual);
    }
    inp.addEventListener('input', () => poner(inp.value, false));
    inp.addEventListener('change', () => poner(inp.value, true));
    hex.addEventListener('change', () => { let v = hex.value.trim(); if (!v.startsWith('#')) v = '#' + v; poner(v, true); });
    const el = h('div', { class: 'color' }, h('div', { class: 'color-actual' }, sel, hex), ms.length ? h('div', { class: 'color-muestras' }, ms) : null);
    el.poner = c => poner(c, false);
    el.valor = () => actual;
    return el;
  }

  function bloque(titulo, ayuda, acciones, ...hijos) {
    return h('div', { class: 'bloque' },
      (titulo || acciones) ? h('div', { class: 'bloque-cabeza' }, h('div', {}, titulo ? h('h2', {}, titulo) : null, ayuda ? h('p', { class: 'ayuda' }, ayuda) : null), acciones ? h('div', { class: 'acciones' }, acciones) : null) : null,
      ...hijos);
  }

  function boton(texto, onclick, clase, icono) {
    return h('button', { class: 'boton ' + (clase || ''), type: 'button', onclick }, icono ? svg(icono) : null, texto);
  }

  let modelo = null, actual = null, conectado = false;
  const nav = () => $('#nav');

  function moverPildora() {
    const p = $('.nav-pildora'), b = $('#nav button[aria-current="page"]');
    if (!p || !b) return;
    p.style.transform = 'translateY(' + b.offsetTop + 'px)';
    p.style.height = b.offsetHeight + 'px';
    p.style.opacity = 1;
  }

  async function ir(id) {
    if (!Paginas[id]) return;
    if (!visible(id)) id = Caps.primera(GRUPOS, capsAct(), Paginas);
    if (actual && Paginas[actual] && Paginas[actual].desmontar) { try { Paginas[actual].desmontar(); } catch (e) { console.error(e); } }
    actual = id;
    const g = grupoDe(id);
    nav().querySelectorAll('button').forEach(b => { if (b.dataset.id !== g.id) b.removeAttribute('aria-current'); else b.setAttribute('aria-current', 'page'); });
    moverPildora();
    const p = Paginas[id];
    $('#titulo').textContent = g.titulo;
    const sub = $('#subtitulo');
    sub.innerHTML = '';
    const subs = subsVisibles(g);
    if (subs.length > 1) sub.append(...subs.map(([s, n]) => h('button', { type: 'button', class: 'sub', 'aria-current': s === id ? 'page' : null, onclick: () => ir(s) }, n)));
    $('#acciones').innerHTML = '';
    const v = $('#vista');
    v.innerHTML = '';
    v.classList.remove('entra'); void v.offsetWidth; v.classList.add('entra');
    $('#principal').scrollTop = 0;
    try { await p.montar(v, $('#acciones')); } catch (e) { console.error(e); v.append(h('div', { class: 'no-pagina' }, e.message || 'No se pudo cargar')); }
    if (App._ultimo) App._ultimo[g.id] = id;
    try { localStorage.setItem('yk-pagina', id); } catch (e) { }
  }

  function tema(t) {
    document.documentElement.dataset.tema = t;
    const b = $('#tema');
    const otro = t === 'oscuro' ? 'claro' : 'oscuro';
    b.setAttribute('aria-label', 'Cambiar a tema ' + otro);
    b.title = 'Cambiar a tema ' + otro;
    $('#tema-ico').setAttribute('d', t === 'oscuro' ? 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z' : 'M12 4V2M12 22v-2M4.9 4.9 3.5 3.5M20.5 20.5l-1.4-1.4M4 12H2M22 12h-2M4.9 19.1l-1.4 1.4M20.5 3.5l-1.4 1.4M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z');
    try { localStorage.setItem('yk-tema', t); } catch (e) { }
    yk.llamar('ventana.tema', { tema: t }).catch(() => { });
  }

  document.querySelectorAll('[data-ventana]').forEach(b => b.addEventListener('click', () => yk.llamar('ventana.accion', { accion: b.dataset.ventana }).catch(() => { })));
  document.addEventListener('mousedown', e => {
    if (e.button !== 0 || !e.target.closest('.cabeza, .lateral') || e.target.closest('button, input, select, textarea, a, label, [role="button"], [role="radio"], [role="tab"], .nav, .perfil-lat, .subnav, .acciones')) return;
    e.preventDefault();
    yk.llamar('ventana.accion', { accion: 'mover' }).catch(() => { });
  });
  yk.on('maximizada', si => {
    document.documentElement.classList.toggle('max', !!si);
    const b = document.querySelector('[data-ventana="max"]'), t = si ? 'Restaurar' : 'Maximizar';
    if (b) { b.title = t; b.setAttribute('aria-label', t); }
  });

  function cambiarTema() {
    const b = $('#tema');
    const nuevo = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
    b.classList.toggle('gira');
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return tema(nuevo);
    const r = b.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = document.startViewTransition(() => tema(nuevo));
    t.ready.then(() => document.documentElement.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' }));
  }

  let base = null, catalogo = null, idModelo = null;
  async function cargarModelo(e) {
    if (!base) base = await (await fetch('data/r85he.json')).json();
    if (!catalogo) catalogo = (await (await fetch('data/dispositivos.json')).json()).dispositivos;
    const em = e && e.modelo && typeof e.modelo === 'object' ? e.modelo : null;
    const familia = em && em.familia || 'rongyuan';
    const id = e && e.id ? Number(e.id) : 3123;
    const llave = (e && e.clave || familia) + ':' + id;
    if (llave === idModelo && modelo) return false;
    const x = familia === 'rongyuan' ? catalogo[id] : null;
    let nuevo;
    if (em && em.caps && em.caps.teclas) {
      const c = em.caps;
      nuevo = Object.assign(Geometria.desdeTeclas(c.teclas), {
        id, nombre: em.nombre || 'Teclado', modelo: em.modelo || em.nombre || 'Teclado',
        magnetico: !!c.magnetico, barra: !!c.lateral, efectos: c.efectos || [], lateral: em.lateral || [], capas: c.capas || 1, aviso: em.aviso || '', tam: em.tam || ''
      });
    } else if (id === 3123 || !x) {
      const r = catalogo[3123] || {};
      nuevo = Object.assign({}, base, {
        id, nombre: x ? x.n : 'Teclado ' + id, modelo: x ? [x.c, x.n].filter(Boolean).join(' ') : 'Teclado RongYuan ' + id,
        magnetico: x ? x.mag : true, barra: x ? x.lado : true, efectos: (x || r).efectos, lateral: (x || r).lateral, capas: (x || r).capas || 4, desconocido: !x
      });
    } else nuevo = Geometria.crear(x, id);
    nuevo.familia = familia;
    nuevo.caps = Caps.desdeModelo(em && em.caps ? em : nuevo);
    modelo = nuevo; idModelo = llave;
    Anim.configurar(modelo);
    pintarNav();
    moverPildora();
    return true;
  }

  async function antiFantasma() {
    try {
      if (!conectado || (modelo && (modelo.familia !== 'rongyuan' || modelo.magnetico === false)) || localStorage.getItem('yk-antifantasma') === 'no') return;
      const aj = await llamar('ajustes.leer');
      if (!aj.antiToque) await llamar('ajustes.poner', { antiToque: true });
    } catch (x) { }
  }

  async function ponerConexion(si, e) {
    const antes = conectado;
    conectado = si;
    if (si && !antes) setTimeout(antiFantasma, 800);
    if (si) {
      try { e = e || await yk.llamar('estado'); if (await cargarModelo(e) && actual) ir(actual); } catch (x) { }
    }
    pintarTeclados();
    pintarPerfil(perfilAct);
    const c = $('#conexion');
    c.innerHTML = '';
    c.append(h('span', { class: 'punto ' + (si ? 'si' : 'no') }), h('span', {}, si ? (yk.real ? (modelo ? modelo.nombre : 'Teclado') + ' conectado' : 'Demostración') : 'Sin teclado'));
  }

  function pintarNav() {
    nav().querySelectorAll('button[data-id]').forEach(b => {
      const g = GRUPOS.find(x => x.id === b.dataset.id);
      b.hidden = !g || !subsVisibles(g).length;
    });
    moverPildora();
  }

  const corto = n => String(n || 'Teclado').replace(/^Teclado\s+/i, '').slice(0, 18);
  let pidiendoLista = false;
  async function pintarTeclados() {
    const caja = $('#teclados');
    if (!caja || pidiendoLista) return;
    pidiendoLista = true;
    let l = [];
    try { l = await yk.llamar('teclados.lista'); } catch (x) { } finally { pidiendoLista = false; }
    caja.innerHTML = '';
    if (!Array.isArray(l) || l.length < 2) return;
    caja.append(h('span', { class: 'perfil-t' }, 'Teclado'), ...l.map(t => h('button', {
      type: 'button', class: 'teclado-n', 'aria-pressed': t.actual ? 'true' : 'false', title: t.nombre, 'aria-label': t.nombre,
      onclick: async () => {
        if (t.actual) return;
        try {
          await yk.llamar('teclados.elegir', { clave: t.clave });
          await ponerConexion(true);
          aviso(t.nombre + ' elegido');
        } catch (x) { aviso(x.message || 'No se pudo cambiar'); }
      }
    }, corto(t.nombre))));
  }

  let perfilAct = 0;
  function pintarPerfil(n) {
    perfilAct = n;
    const caja = $('#perfil');
    caja.innerHTML = '';
    if (modelo && modelo.familia !== 'rongyuan') return;
    caja.append(h('span', { class: 'perfil-t' }, 'Perfil'), ...[0, 1, 2, 3].map(i => h('button', {
      type: 'button', class: 'perfil-n', 'aria-pressed': i === n ? 'true' : 'false', 'aria-label': 'Perfil ' + (i + 1), title: 'Perfil ' + (i + 1),
      onclick: async () => {
        if (i === n) return;
        await llamar('perfil.poner', { n: i }, { guardar: true });
        pintarPerfil(i);
        antiFantasma();
        aviso('Perfil ' + (i + 1) + ' activo');
        if (actual) ir(actual);
      }
    }, String(i + 1))));
  }

  async function iniciar() {
    let t = 'oscuro';
    try { t = localStorage.getItem('yk-tema') || 'oscuro'; } catch (e) { }
    tema(t);
    $('#tema').addEventListener('click', cambiarTema);
    await cargarModelo(null);
    const ultimo = {};
    for (const g of GRUPOS) {
      nav().append(h('button', { type: 'button', 'data-id': g.id, onclick: () => ir(ultimo[g.id] && Paginas[ultimo[g.id]] ? ultimo[g.id] : g.subs[0][0]) }, svg(ICONOS[g.id] || ''), h('span', {}, g.titulo)));
    }
    App._ultimo = ultimo;
    pintarNav();
    yk.on('conexion', d => {
      const antes = conectado;
      ponerConexion(d.conectado);
      if (d.conectado && !antes && actual && Paginas[actual] && Paginas[actual].alConectar) Paginas[actual].alConectar();
    });
    yk.on('guardando', d => $('#guardando').classList.toggle('si', !!d.activo));
    const est = await yk.llamar('estado').catch(() => null);
    if (est && est.conectado) await cargarModelo(est).catch(() => { });
    ponerConexion(!!(est && est.conectado), est);
    addEventListener('resize', moverPildora);
    pintarPerfil(est && est.perfil || 0);
    yk.on('perfil', x => pintarPerfil(x.n));
    let inicio = 'escenas';
    try { inicio = localStorage.getItem('yk-pagina') || 'escenas'; } catch (e) { }
    if (!grupoDe(inicio) || !Paginas[inicio]) inicio = 'escenas';
    await ir(inicio);
    requestAnimationFrame(() => { $('.nav-pildora').classList.add('lista'); });
    setTimeout(() => { listoInicio = true; }, 4000);
  }

  window.App = {
    iniciar, ir, h, svg, aviso, llamar, dialogo, rango, interruptor, segmentado, selectorColor, bloque, boton,
    modelo: () => modelo, caps: () => capsAct() || {}, conectado: () => conectado, MUESTRAS
  };
})();
