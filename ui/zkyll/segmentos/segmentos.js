
(function () {
  'use strict';
  const PASO = 1 / 240;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const acota = (v, a, b) => Math.max(a, Math.min(b, v));
  const muelle = x => ({ x, v: 0, meta: x });
  const integra = (b, k, c, h) => { b.v += (k * (b.meta - b.x) - c * b.v) * h; b.x += b.v * h; };
  const quieto = (b, eps) => Math.abs(b.meta - b.x) < eps && Math.abs(b.v) < eps * 10;
  function bucle(paso, pinta) {
    let raf = 0, antes = 0;
    function cuadro(t) {
      raf = 0;
      const dt = antes ? Math.min((t - antes) / 1000, 1 / 30) : 1 / 60;
      antes = t;
      let sigue = false;
      if (dt > 0) {
        const n = Math.ceil(dt / PASO), h = dt / n;
        for (let k = 0; k < n; k++) sigue = paso(h);
      } else sigue = true;
      pinta();
      if (sigue) raf = requestAnimationFrame(cuadro);
    }
    return () => { if (!raf) { antes = 0; raf = requestAnimationFrame(cuadro); } };
  }
  const PUNTA = { k: 520, c: 33 }, COLA = { k: 190, c: 26 };
  function Segmentos(control, opciones) {
    const o = Object.assign({ cambia: null }, opciones);
    const botones = Array.from(control.querySelectorAll('[role="tab"], button'));
    const tinta = document.createElement('div');
    tinta.className = 'sg-tinta';
    tinta.setAttribute('aria-hidden', 'true');
    botones.forEach(b => { const s = document.createElement('span'); s.textContent = b.textContent; tinta.appendChild(s); });
    const sombra = document.createElement('span');
    sombra.className = 'sg-sombra-pildora';
    control.append(sombra, tinta);
    let actual = Math.max(0, botones.findIndex(b => b.getAttribute('aria-selected') === 'true'));
    const izq = muelle(0), der = muelle(0);
    izq.par = der.par = COLA;
    let W = 0, H = 0, M = 5, pos = [];
    function mide() {
      W = control.clientWidth; H = control.clientHeight;
      M = parseFloat(getComputedStyle(control).paddingTop) || 5;
      pos = botones.map(b => [b.offsetLeft, b.offsetLeft + b.offsetWidth]);
    }
    function pinta() {
      const largo = Math.max(1, der.x - izq.x);
      const aplasta = Math.min(3.5, Math.abs(izq.v + der.v) / 2 / 900);
      const arriba = (M + aplasta).toFixed(2);
      tinta.style.clipPath = 'inset(' + arriba + 'px ' + (W - der.x).toFixed(2) + 'px ' + arriba + 'px ' + izq.x.toFixed(2) + 'px round 99px)';
      sombra.style.transform = 'translateX(' + izq.x.toFixed(2) + 'px) scale(' + (largo / 100).toFixed(4) + ', ' + (1 - aplasta / (H - 2 * M)).toFixed(4) + ')';
    }
    const anda = bucle(h => {
      integra(izq, izq.par.k, izq.par.c, h);
      integra(der, der.par.k, der.par.c, h);
      if (der.x - izq.x < 20) { const m = (izq.x + der.x) / 2; izq.x = m - 10; der.x = m + 10; }
      const fin = quieto(izq, .05) && quieto(der, .05);
      if (fin) { izq.x = izq.meta; der.x = der.meta; izq.v = der.v = 0; }
      return !fin;
    }, pinta);
    function elige(i, sinMover) {
      const va = i > actual ? 1 : i < actual ? -1 : 0;
      actual = i;
      botones.forEach((b, k) => {
        b.setAttribute('aria-selected', k === i ? 'true' : 'false');
        b.tabIndex = k === i ? 0 : -1;
      });
      der.par = va > 0 ? PUNTA : COLA;
      izq.par = va < 0 ? PUNTA : COLA;
      izq.meta = pos[i][0]; der.meta = pos[i][1];
      if (sinMover || reduce) { izq.x = izq.meta; der.x = der.meta; izq.v = der.v = 0; pinta(); }
      else anda();
    }
    botones.forEach((b, i) => b.addEventListener('click', () => {
      if (i === actual) return;
      elige(i);
      if (o.cambia) o.cambia(i);
    }));
    control.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const i = (actual + d + botones.length) % botones.length;
      botones[i].focus();
      botones[i].click();
    });
    addEventListener('resize', () => { mide(); elige(actual, true); });
    if (document.fonts) document.fonts.ready.then(() => { mide(); elige(actual, true); });
    mide();
    elige(actual, true);
    return { elige: i => botones[i].click(), actual: () => actual };
  }
  const TAMBOR = { k: 170, c: 16 };
  const CORRE = { k: 220, c: 30 };
  function odometro(el, opciones) {
    const o = Object.assign({ cifras: 6, escalon: .045, sigue: [] }, opciones);
    const inicial = parseInt(el.textContent.replace(/\D/g, ''), 10) || 0;
    el.textContent = '';
    el.setAttribute('aria-label', inicial.toLocaleString('es-CL'));
    const numero = document.createElement('span');
    numero.className = 'sg-numero';
    numero.setAttribute('aria-hidden', 'true');
    el.appendChild(numero);
    const tambores = [];
    let sep = null;
    for (let k = o.cifras - 1; k >= 0; k--) {
      const col = document.createElement('span');
      col.className = 'sg-col';
      const tira = document.createElement('span');
      tira.className = 'sg-tira';
      [9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach(d => { const s = document.createElement('span'); s.textContent = d; tira.appendChild(s); });
      col.appendChild(tira);
      numero.appendChild(col);
      tambores.push({ col, tira, peso: k, d: muelle(0), espera: 0 });
      if (k === 3) { sep = document.createElement('span'); sep.className = 'sg-col sg-sep'; sep.textContent = '.'; numero.appendChild(sep); }
    }
    const corre = muelle(0);
    function pinta() {
      tambores.forEach(t => { t.tira.style.transform = 'translateY(' + (-(t.d.x + 1) * 100 / 12).toFixed(3) + '%)'; });
      numero.style.transform = 'translateX(' + (-corre.x).toFixed(2) + 'px)';
      o.sigue.forEach(s => { s.style.translate = (-corre.x).toFixed(2) + 'px 0'; });
    }
    const anda = bucle(h => {
      let sigue = false;
      tambores.forEach(t => {
        if (t.espera > 0) { t.espera -= h; sigue = true; return; }
        integra(t.d, TAMBOR.k, TAMBOR.c, h);
        if (quieto(t.d, .002)) { t.d.x = t.d.meta; t.d.v = 0; } else sigue = true;
      });
      integra(corre, CORRE.k, CORRE.c, h);
      if (quieto(corre, .05)) { corre.x = corre.meta; corre.v = 0; } else sigue = true;
      return sigue;
    }, pinta);
    let ultimo = inicial;
    function va(valor, sinMover) {
      valor = ultimo = Math.max(0, Math.round(valor));
      el.setAttribute('aria-label', valor.toLocaleString('es-CL'));
      const largo = Math.max(1, String(valor).length);
      let fuera = 0;
      tambores.forEach(t => {
        const sobra = t.peso >= largo;
        t.col.classList.toggle('is-oculta', sobra);
        if (sobra) fuera += t.col.offsetWidth;
      });
      if (sep) { const sobra = largo <= 3; sep.classList.toggle('is-oculta', sobra); if (sobra) fuera += sep.offsetWidth; }
      corre.meta = fuera;
      let n = 0;
      tambores.forEach(t => {
        const d = Math.floor(valor / Math.pow(10, t.peso)) % 10;
        if (d === t.d.meta && t.d.x === d) return;
        t.d.meta = d;
        t.espera = n++ * o.escalon;
      });
      if (sinMover || reduce) {
        tambores.forEach(t => { t.d.x = t.d.meta; t.d.v = 0; t.espera = 0; });
        corre.x = corre.meta; corre.v = 0;
        pinta();
      } else anda();
    }
    va(inicial, true);
    addEventListener('resize', () => va(ultimo, true));
    return { va };
  }
  const BARRA = { k: 150, c: 13 };
  const MARCA = { k: 260, c: 26 };
  const TECHO = .86;
  function barras(el, opciones) {
    const o = Object.assign({ escalon: .03, agacha: 1.5, formato: v => v.toLocaleString('es-CL') }, opciones);
    const caja = el.querySelector('.sg-columnas');
    const marca = el.querySelector('.sg-marca'), texto = marca.querySelector('span');
    let lista = [], datos = [], total = 0, sobre = -1, marcada = -1, W = 0, H = 0, centros = [];
    const mx = muelle(0);
    function crea(n) {
      while (lista.length < n) {
        const col = document.createElement('div');
        col.className = 'sg-columna';
        const barra = document.createElement('div');
        barra.className = 'sg-barra';
        col.appendChild(barra);
        caja.appendChild(col);
        lista.push({ col, barra, h: muelle(0), espera: 0 });
      }
    }
    function mide() {
      W = caja.clientWidth; H = caja.clientHeight;
      centros = lista.map(b => b.col.offsetLeft + b.col.offsetWidth / 2);
    }
    function marcaEn(i, forzar) {
      if (i === marcada && !forzar) return;
      if (marcada >= 0) lista[marcada].col.classList.remove('is-marcada');
      marcada = i;
      lista[i].col.classList.add('is-marcada');
      const suma = datos.reduce((a, b) => a + b, 0) || 1;
      texto.textContent = o.formato(Math.round(total * datos[i] / suma));
      mx.meta = centros[i];
      const w = texto.offsetWidth, c = centros[i];
      const corre = Math.min(0, W - (c + w / 2)) + Math.max(0, w / 2 - c);
      texto.style.setProperty('--corre', corre.toFixed(1) + 'px');
      anda();
    }
    const alta = () => datos.indexOf(Math.max(...datos));
    function pinta() {
      lista.forEach(b => { b.barra.style.transform = 'translateY(' + ((1 - b.h.x) * 100).toFixed(3) + '%)'; });
      if (marcada >= 0) marca.style.transform = 'translate(' + mx.x.toFixed(2) + 'px, ' + ((1 - lista[marcada].h.x) * H).toFixed(2) + 'px)';
    }
    const anda = bucle(h => {
      let sigue = false;
      lista.forEach(b => {
        if (b.espera > 0) {
          b.espera -= h;
          if (b.espera <= 0) b.h.v = -(b.h.meta - b.h.x) * o.agacha;
          sigue = true;
          return;
        }
        integra(b.h, BARRA.k, BARRA.c, h);
        if (quieto(b.h, .0008)) { b.h.x = b.h.meta; b.h.v = 0; } else sigue = true;
      });
      integra(mx, MARCA.k, MARCA.c, h);
      if (quieto(mx, .05)) { mx.x = mx.meta; mx.v = 0; } else sigue = true;
      return sigue;
    }, pinta);
    function va(nuevos, suma, sinMover) {
      crea(nuevos.length);
      datos = nuevos.slice(); total = suma || 0;
      if (!centros.length || sinMover) mide();
      lista.forEach((b, i) => {
        b.h.meta = acota(datos[i], 0, 1) * TECHO;
        b.espera = sinMover || reduce ? 0 : .02 + i * o.escalon;
      });
      marcaEn(sobre >= 0 ? sobre : alta(), true);
      if (sinMover || reduce) {
        lista.forEach(b => { b.h.x = b.h.meta; b.h.v = 0; });
        mx.x = mx.meta; mx.v = 0;
        pinta();
      } else anda();
    }
    el.addEventListener('pointermove', e => {
      if (!lista.length) return;
      const r = caja.getBoundingClientRect();
      const i = acota(Math.floor((e.clientX - r.left) / r.width * lista.length), 0, lista.length - 1);
      if (i !== sobre) { sobre = i; marcaEn(i); }
    });
    el.addEventListener('pointerleave', () => { sobre = -1; if (datos.length) marcaEn(alta()); });
    addEventListener('resize', () => { mide(); mx.x = mx.meta = centros[Math.max(0, marcada)] || 0; pinta(); });
    return { va };
  }
  Segmentos.odometro = odometro;
  Segmentos.barras = barras;
  window.Segmentos = Segmentos;
})();
