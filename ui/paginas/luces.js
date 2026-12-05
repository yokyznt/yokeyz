(function () {
  const { h } = App;
  const MODOS = ['Apagado', 'Fijo', 'Respiración', 'Neón', 'Ola', 'Onda al pulsar', 'Gotas', 'Serpiente', 'Reactivo', 'Converger', 'Seno', 'Caleidoscopio', 'Ola en línea', 'Imagen por tecla', 'Láser', 'Ola circular', 'Destellos', 'Lluvia', 'Meteoro', 'Reactivo breve', 'Música patrones', 'Pantalla', 'Música barras', 'Tren', 'Fuegos artificiales', 'Animación propia'];
  const DISPONIBLES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 19, 9, 10, 11, 12, 14, 15, 16, 17, 18, 13];
  const LATERAL = ['Apagado', 'Fijo', 'Respiración', 'Neón', 'Ola', 'Serpiente'];
  const SIN_COLOR = [0, 3, 13];
  const SIN_VEL = [0, 1, 13];
  const DIRECCION = { 4: ['Derecha', 'Izquierda', 'Abajo', 'Arriba'], 7: ['Zigzag', 'Espiral'], 11: ['Hacia fuera', 'Hacia dentro'], 12: ['Derecha', 'Izquierda'], 15: ['Antihorario', 'Horario'] };

  function efectoDe(modo, l) {
    const c = l.color || '#ffffff';
    const arc = !!l.arcoiris;
    const vel = 1 + Math.round((l.velocidad || 0) / 2);
    const col = (e, p) => arc ? ['arcoiris', Object.assign({ velocidad: vel }, p && p.dir ? { direccion: p.dir } : {})] : [e, Object.assign({ color: c, colores: [c, '#000000'], velocidad: vel }, p || {})];
    switch (modo) {
      case 0: return ['solido', { color: '#000000' }];
      case 1: return arc ? ['arcoiris', { velocidad: 1, ancho: 3 }] : ['solido', { color: c }];
      case 2: return arc ? ['respiracion', { colores: ['#ff2d55', '#ffd400', '#2fe06a', '#00d1ff', '#8a3dff'], velocidad: vel }] : ['respiracion', { colores: [c], velocidad: vel }];
      case 3: return ['giro', { colores: arc ? ['#ff2d55', '#ffd400', '#2fe06a', '#00d1ff', '#8a3dff'] : [c, '#000000'], velocidad: vel }];
      case 4: case 10: return arc ? ['arcoiris', { velocidad: vel }] : ['ola', { colores: [c, '#000000'], velocidad: vel }];
      case 5: case 9: return ['onda', { color: arc ? '#00d1ff' : c, velocidad: vel }];
      case 6: case 8: case 19: case 24: return ['estrellas', { color: arc ? '#ffd400' : c, velocidad: vel }];
      case 7: case 14: case 23: return ['escaner', { color: arc ? '#ff2d55' : c, velocidad: vel }];
      case 11: return ['plasma', { velocidad: vel }];
      case 12: return ['escaner', { color: arc ? '#2fe06a' : c, direccion: 'vertical', velocidad: vel }];
      case 15: return col('ola', { dir: 'radial', direccion: 'radial' });
      case 16: return ['arcoiris', { direccion: 'diagonal', velocidad: vel }];
      case 17: return ['lluvia', { color: arc ? '#00d1ff' : c, velocidad: vel }];
      case 18: return ['matrix', { color: arc ? '#8a3dff' : c, velocidad: vel }];
      case 20: case 22: return ['aurora', { velocidad: 2 }];
      case 21: return ['respiracion', { colores: ['#2d6bff', '#ff7a00', '#2fe06a'], velocidad: 1 }];
      case 25: return ['arcoiris', { direccion: 'radial', velocidad: 1 }];
      default: return ['solido', { color: c }];
    }
  }

  function animar(fn, periodo) {
    let raf = 0, vivo = true, t0 = performance.now(), ultimo = 0;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function paso(t) {
      if (!vivo) return;
      if (t - ultimo > 33) { ultimo = t; fn(((t - t0) / periodo) % 1); }
      if (!reduce) raf = requestAnimationFrame(paso);
    }
    raf = requestAnimationFrame(paso);
    return () => { vivo = false; cancelAnimationFrame(raf); };
  }
  App.animar = animar;
  App.efectoDe = efectoDe;
  App.vistaFirmware = (modo, l, f, d) => Firmware.cuadro(modo, l, f, d);

  App.LUZ = { MODOS, DISPONIBLES, LATERAL, SIN_COLOR, SIN_VEL, DIRECCION };

  function escalar(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(x => Math.round(x * f));
    return '#' + c.map(x => x.toString(16).padStart(2, '0')).join('');
  }
  App.escalar = escalar;
})();
