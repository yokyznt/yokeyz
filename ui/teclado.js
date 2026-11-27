(function () {
  const NEGRO = '#000000';

  window.crearTeclado = function (el, opciones) {
    const o = Object.assign({ seleccion: 'ninguna', etiquetas: true, alSeleccionar: null, alTocar: null, perilla: true }, opciones);
    const d = o.datos;
    el.classList.add('tk');
    el.innerHTML = '';
    const caja = document.createElement('div');
    caja.className = 'tk-caja';
    const tablero = document.createElement('div');
    tablero.className = 'tk-tablero';
    tablero.style.aspectRatio = d.ancho + ' / ' + d.alto;
    caja.appendChild(tablero);
    el.appendChild(caja);
    const porI = new Map();
    let marcadas = new Set();
    const puede = o.seleccion !== 'ninguna' || !!o.alTocar;

    for (const t of d.teclas) {
      const b = document.createElement('div');
      b.className = 'tk-tecla' + (puede ? ' puede' : '');
      b.style.left = (t.x / d.ancho * 100) + '%';
      b.style.top = (t.y / d.alto * 100) + '%';
      b.style.width = (t.w / d.ancho * 100) + '%';
      b.style.height = (t.h / d.alto * 100) + '%';
      b.dataset.i = t.i;
      if (puede) { b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', t.n); }
      const cara = document.createElement('div');
      cara.className = 'tk-cara';
      const barra = document.createElement('div');
      barra.className = 'tk-barra';
      const et = document.createElement('span');
      et.className = 'tk-et';
      et.textContent = o.etiquetas ? t.t : '';
      const valor = document.createElement('span');
      valor.className = 'tk-valor';
      cara.append(barra, et, valor);
      b.appendChild(cara);
      tablero.appendChild(b);
      porI.set(t.i, { b, cara, et, valor, barra, t });
    }
    if (o.perilla && d.perilla) {
      const p = document.createElement('div');
      p.className = 'tk-perilla';
      p.style.left = (d.perilla.x / d.ancho * 100) + '%';
      p.style.top = (d.perilla.y / d.alto * 100) + '%';
      p.style.width = (1 / d.ancho * 100) + '%';
      p.style.height = (1 / d.alto * 100) + '%';
      p.innerHTML = '<div class="tk-cara"></div>';
      tablero.appendChild(p);
    }

    function aplicarMarca() {
      porI.forEach((v, i) => v.b.classList.toggle('is-marcada', marcadas.has(i)));
    }
    function avisar() { if (o.alSeleccionar) o.alSeleccionar([...marcadas]); }

    let arrastrando = false, modoArrastre = true, ultimo = -1;
    function teclaDe(e) {
      const x = document.elementFromPoint(e.clientX, e.clientY);
      const k = x && x.closest('.tk-tecla');
      return k && tablero.contains(k) ? Number(k.dataset.i) : -1;
    }
    function tocar(i, tipo, e) {
      if (i < 0) return;
      if (o.alTocar) o.alTocar(i, tipo, e);
      if (o.seleccion === 'una') { marcadas = new Set([i]); aplicarMarca(); avisar(); }
      else if (o.seleccion === 'varias') {

        modoArrastre ? marcadas.add(i) : marcadas.delete(i);
        aplicarMarca(); avisar();
      }
    }
    if (puede) {
      tablero.addEventListener('pointerdown', e => {
        const i = teclaDe(e);
        if (i < 0) return;
        e.preventDefault();
        arrastrando = true; ultimo = i;
        if (o.seleccion === 'varias') modoArrastre = !marcadas.has(i);
        tocar(i, 'inicio', e);
      });
      window.addEventListener('pointermove', mover);
      window.addEventListener('pointerup', soltar);
      tablero.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const k = e.target.closest('.tk-tecla');
        if (!k) return;
        e.preventDefault();
        const i = Number(k.dataset.i);
        if (o.seleccion === 'varias') modoArrastre = !marcadas.has(i);
        tocar(i, 'inicio', e);
      });
    }
    function mover(e) {
      if (!arrastrando) return;
      const i = teclaDe(e);
      if (i >= 0 && i !== ultimo) { ultimo = i; tocar(i, 'arrastre', e); }
    }
    function soltar() { arrastrando = false; ultimo = -1; }

    return {
      el: tablero,
      pintar(colores) {
        porI.forEach((v, i) => {
          const c = colores && colores[i] ? colores[i] : NEGRO;
          const on = c.toLowerCase() !== NEGRO;
          v.b.classList.toggle('tk-led', on);
          v.b.style.setProperty('--led', on ? c : 'transparent');
        });
      },
      marcar(indices) { marcadas = new Set(indices || []); aplicarMarca(); },
      valores(mapa) { porI.forEach((v, i) => { v.valor.textContent = mapa && mapa[i] != null ? mapa[i] : ''; }); },
      etiquetas(mapa) { porI.forEach((v, i) => { v.et.textContent = mapa && mapa[i] != null ? mapa[i] : v.t.t; }); },
      barras(mapa) { porI.forEach((v, i) => { const x = mapa && mapa[i] != null ? Math.max(0, Math.min(1, mapa[i])) : 0; v.barra.style.transform = 'scaleY(' + x + ')'; }); },
      barra(i, x) { const v = porI.get(i); if (v) v.barra.style.transform = 'scaleY(' + Math.max(0, Math.min(1, x)) + ')'; },
      calor(mapa) {
        porI.forEach((v, i) => {
          const x = mapa && mapa[i] != null ? mapa[i] : null;
          v.cara.style.background = x == null ? '' : 'color-mix(in srgb, var(--tx) ' + Math.round(6 + x * 40) + '%, var(--cara))';
        });
      },
      seleccion: () => [...marcadas],
      limpiar() { marcadas.clear(); aplicarMarca(); avisar(); },
      todas() { marcadas = new Set(d.teclas.map(t => t.i)); aplicarMarca(); avisar(); },
      destruir() { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); el.innerHTML = ''; }
    };
  };
})();
