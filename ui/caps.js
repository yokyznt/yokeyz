(function (raiz) {
  const REGLAS = {
    escenas: c => !!(c.lucesFirmware || c.lucesStream),
    animar: c => !!c.lucesStream,
    pintar: c => !!c.lucesPorTecla,
    teclas: c => !!(c.reasignar || c.macros),
    magnetico: c => !!c.magnetico,
    ajustes: () => true
  };

  function desdeModelo(m) {
    if (!m) return null;
    if (m.caps) return m.caps;
    return {
      lucesFirmware: true, lucesPorTecla: true, lucesStream: true, lateral: m.barra !== false, reasignar: true,
      capas: m.capas || 4, fn: true, macros: true, magnetico: m.magnetico !== false, ajustes: true, respaldos: true,
      efectos: m.efectos || [], teclas: null
    };
  }

  const visible = (id, c) => !c || (REGLAS[id] ? REGLAS[id](c) : true);
  const subsVisibles = (g, c, paginas) => g.subs.filter(([id]) => paginas[id] && visible(id, c));
  const primera = (grupos, c, paginas) => { for (const g of grupos) { const s = subsVisibles(g, c, paginas); if (s.length) return s[0][0]; } return 'ajustes'; };

  const SIMULADAS = {
    rongyuan: { lucesFirmware: true, lucesPorTecla: true, lucesStream: true, lateral: true, reasignar: true, capas: 4, fn: true, macros: true, magnetico: true, ajustes: true, respaldos: true, efectos: [], teclas: null },
    via: { lucesFirmware: true, lucesPorTecla: false, lucesStream: false, lateral: false, reasignar: true, capas: 4, fn: false, macros: true, magnetico: false, ajustes: false, respaldos: true, efectos: [], teclas: null },
    lamparray: { lucesFirmware: false, lucesPorTecla: true, lucesStream: true, lateral: false, reasignar: false, capas: 0, fn: false, macros: false, magnetico: false, ajustes: false, respaldos: false, efectos: [], teclas: null },
    openrgb: { lucesFirmware: false, lucesPorTecla: true, lucesStream: true, lateral: false, reasignar: false, capas: 0, fn: false, macros: false, magnetico: false, ajustes: false, respaldos: false, efectos: [], teclas: null },
    generico: { lucesFirmware: false, lucesPorTecla: false, lucesStream: false, lateral: false, reasignar: true, capas: 1, fn: false, macros: true, magnetico: false, ajustes: false, respaldos: false, efectos: [], teclas: null }
  };
  const simulada = f => Object.assign({}, SIMULADAS[f] || SIMULADAS.rongyuan);

  const Caps = { desdeModelo, visible, subsVisibles, primera, simulada, FAMILIAS: Object.keys(SIMULADAS) };
  if (typeof module !== 'undefined' && module.exports) module.exports = Caps;
  else raiz.Caps = Caps;
})(typeof window !== 'undefined' ? window : globalThis);
