const fs = require('fs');
const path = require('path');
const vm = require('vm');

const MouseKey = { Left: -1000, Right: -999, Middle: -998, Forward: -997, Back: -996, Dpi: -995, WheelForward: -994, WheelBack: -993, WheelLeft: -992, WheelRight: -991, SCROLLUP: -988, SCROLLDOWN: -987, XUP: -986, XDOWN: -985, YUP: -984, YDOWN: -983, AI: -982, PRINT_SCREEN: -981, WIN_D: -980 };
const mouseKeyTable = { [MouseKey.Left]: [1, 0, 240, 0], [MouseKey.Right]: [1, 0, 241, 0], [MouseKey.Middle]: [1, 0, 242, 0], [MouseKey.Forward]: [1, 0, 244, 0], [MouseKey.Back]: [1, 0, 243, 0], [MouseKey.Dpi]: [20, 0, 0, 0], [MouseKey.WheelForward]: [1, 0, 247, 0], [MouseKey.WheelBack]: [1, 0, 248, 0], [MouseKey.WheelLeft]: [1, 0, 245, 0], [MouseKey.WheelRight]: [1, 0, 246, 0], [MouseKey.SCROLLUP]: [1, 0, 245, 1], [MouseKey.SCROLLDOWN]: [1, 0, 245, 255], [MouseKey.XUP]: [1, 0, 246, 251], [MouseKey.XDOWN]: [1, 0, 246, 5], [MouseKey.YUP]: [1, 0, 247, 251], [MouseKey.YDOWN]: [1, 0, 247, 5], [MouseKey.AI]: [0, 227, 225, 114], [MouseKey.PRINT_SCREEN]: [0, 0, 70, 0], [MouseKey.WIN_D]: [0, 0, 227, 7] };
const specialBasicFnc = { 上一曲: [3, 0, 182, 0], 下一曲: [3, 0, 181, 0], 停止: [3, 0, 183, 0], 播放暂停: [3, 0, 205, 0], 播放器: [3, 0, 131, 1], 静音: [3, 0, 226, 0], 音量减: [3, 0, 234, 0], 音量加: [3, 0, 233, 0], 计算器: [3, 0, 146, 1], fn: [10, 1, 0, 0], 邮件: [3, 0, 138, 1], 我的电脑: [3, 0, 148, 1], 搜索: [3, 0, 33, 2], 主页: [3, 0, 35, 2], 亮度减: [3, 0, 112, 0], 亮度加: [3, 0, 111, 0], 系统电源: [2, 0, 129, 0], 系统睡眠: [2, 0, 130, 0], 电脑唤醒: [2, 0, 131, 0], 缩小: [0, 0, 227, 45], 放大: [0, 0, 227, 46], 麦克风开关: [6, 128, 0, 0], 返回: [3, 0, 36, 2], 锁屏: [0, 0, 227, 15], 刷新: [3, 0, 39, 2], 'Profile+': [8, 0, 1, 0], 'Profile-': [8, 0, 2, 0], profile_loop: [8, 0, 3, 0], profile_exchange: [8, 0, 4, 0], profile_exchange2: [8, 0, 4, 1], profile_exchange3: [8, 0, 4, 2], profile_exchange4: [8, 0, 4, 3], LEDBIRINC: [13, 2, 1, 0], LEDBIRDEC: [13, 2, 2, 0] };
const hidMapping = { LEDONOFF: [10, 9, 0, 0], Powersave: [10, 12, 0, 0], 'Vol-Bri': [10, 14, 0, 0] };

const configToMatrix = d => {
  switch (d.type) {
    case 'forbidden': return [0, 0, 0, 0];
    case 'combo': return [0, d.skey, d.key, d.key2];
    case 'ConfigMouse': return [...mouseKeyTable[d.key]];
    case 'ConfigFunction': return d.value !== undefined ? [...d.value] : [...specialBasicFnc[d.key]];
    case 'ConfigMacro': return [9, { repeat_times: 0, touch_repeat: 2, on_off: 1 }[d.macroType] ?? 0, d.macroIndex, 0];
    default: return [0, 0, 0, 0];
  }
};
const macroEventToByte = (d, e) => {
  const r = [], ft = e.value;
  if (d.type === 'keyboard' || d.type === 'mouse_button') {
    r.push(d.type === 'keyboard' ? d.value : mouseKeyTable[d.value][2]);
    ft <= 127 ? r.push(d.action === 'down' ? ft + 128 : ft) : (r.push(d.action === 'down' ? 128 : 0), r.push(ft & 255, ft >> 8));
  }
  return r;
};
const alambre = (d, bit7 = true) => {
  const dt = d.length < 8 ? [...d, ...new Array(8 - d.length).fill(0)] : [...d];
  if (bit7) dt[7] = 255 - (dt.slice(0, 7).reduce((a, b) => a + b, 0) & 255);
  while (dt.length < 64) dt.push(0);
  return dt.slice(0, 64);
};
const setKeyConfigSimple = (cfg, perfil, capa, ut) => {
  const Ft = configToMatrix(cfg), ct = new Array(64).fill(0);
  ct[0] = 10; ct[1] = perfil; ct[2] = ut; ct[5] = 1; ct[6] = capa; ct[8] = Ft[0]; ct[9] = Ft[1]; ct[10] = Ft[2]; ct[11] = Ft[3];
  return [alambre(ct)];
};
const setFnKeyConfigSimple = (cfg, perfil, so, dt) => {
  const ut = new Array(64).fill(0), ct = configToMatrix(cfg);
  ut[0] = 16; ut[1] = { win: 0, mac: 1, android: 2, ios: 3 }[so]; ut[2] = perfil; ut[3] = dt; ut[8] = ct[0]; ut[9] = ct[1]; ut[10] = ct[2]; ut[11] = ct[3];
  return [alambre(ut)];
};
const setMacro = (m, n) => {
  const dt = new Array(256).fill(0);
  let ut = 0;
  dt[0] = m.repeatCount & 255; dt[1] = m.repeatCount >> 8; ut += 2;
  for (let k = 0; k < m.macro.length; k += 2) { const b = macroEventToByte(m.macro[k], m.macro[k + 1]); b.forEach((x, j) => { dt[ut + j] = x; }); ut += b.length; }
  const ft = [11, n, 0, 0, 0, 0, 0, 0];
  let pags = 0;
  for (let p = 0; p < 5; p++) dt.slice(p * 56, 56 + p * 56).some(x => x !== 0) && pags++;
  const res = [];
  for (let p = 0; p < pags; p++) {
    ft[2] = p; ft[3] = 56; ft[4] = p === pags - 1 ? 1 : 0;
    let c = dt.slice(p * 56, 56 + p * 56);
    if (c.length < 56) c = c.concat(new Array(56 - c.length).fill(0));
    res.push(alambre([...ft, ...c]));
  }
  return res;
};
const simple = (sub, i, ult, datos) => alambre([101, sub, 0, i, ult ? 1 : 0, 0, 0, 0, ...datos]);
const modoNum = (o, f) => ({ normal: 0, dks: 2, mt: 3, tgl_hold: 4, tgl_dots: 5, snap: 7 }[o] | (f ? 128 : 0));
const setMagnetismInfoSimple = (e, et, ft, ut) => {
  const dt = [];
  if (et === undefined) {
    'travel' in e && dt.push(0); 'liftTravel' in e && dt.push(1); 'deadZoneTravel' in e && dt.push(6);
    'firePressTravel' in e && e.fire && dt.push(2); 'fireLiftTravel' in e && e.fire && dt.push(3);
    'dynamicTravel' in e && dt.push(4); 'triggerModes' in e && dt.push(8); 'mt_time' in e && dt.push(5); 'topDeadZoneTravel' in e && dt.push(251);
  } else {
    const dif = k => k in e && (!(k in et) || e[k] !== et[k]);
    dif('travel') && dt.push(0); dif('liftTravel') && dt.push(1); dif('deadZoneTravel') && dt.push(6);
    'firePressTravel' in e && 'firePressTravel' in et && e.firePressTravel !== et.firePressTravel && dt.push(2);
    'fireLiftTravel' in e && 'fireLiftTravel' in et && e.fireLiftTravel !== et.fireLiftTravel && dt.push(3);
    dif('dynamicTravel') && dt.push(4);
    'triggerModes' in e && (!('triggerModes' in et) || e.triggerModes.join() !== et.triggerModes.join()) && dt.push(8);
    dif('mt_time') && dt.push(5); dif('topDeadZoneTravel') && dt.push(251);
  }
  const res = [];
  if (e.option !== et?.option || e.fire !== et?.fire) res.push(simple(7, ft, dt.length === 0, [modoNum(e.option, e.fire)]));
  const u = v => [v & 255, v >> 8];
  dt.forEach((c, k) => {
    let ot = [];
    if (c === 0) ot = u(e.travel * ut); if (c === 1) ot = u(e.liftTravel * ut); if (c === 6) ot = u(e.deadZoneTravel * ut);
    if (c === 2) ot = u(e.firePressTravel * ut); if (c === 3) ot = u(e.fireLiftTravel * ut); if (c === 4) ot = u(e.dynamicTravel * ut);
    if (c === 8) ot = e.triggerModes; if (c === 5) ot = [e.mt_time / 10]; if (c === 251) ot = [e.topDeadZoneTravel * ut];
    res.push(simple(c, ft, k === dt.length - 1, ot));
  });
  return res;
};
const setSnapKeySimple = (e, et, ft, dt) => [simple(7, ft, false, [modoNum('snap', e.fire)]), simple(7, dt, false, [modoNum('snap', et?.fire)]), simple(9, ft, false, [dt]), simple(9, dt, true, [ft])];

const casos = [];
const caso = (nombre, tipo, entrada, paquetes) => casos.push({ nombre, tipo, entrada, paquetes });

[[0, 0, 0, { type: 'combo', skey: 0, key: 4, key2: 0 }], [1, 2, 45, { type: 'ConfigMouse', key: MouseKey.Left }], [3, 3, 125, { type: 'ConfigMouse', key: MouseKey.Back }], [0, 1, 7, { type: 'ConfigMouse', key: MouseKey.SCROLLDOWN }], [2, 0, 60, { type: 'ConfigFunction', key: '音量加' }], [0, 0, 18, { type: 'ConfigFunction', key: 'LEDBIRINC' }], [0, 0, 9, { type: 'combo', skey: 224, key: 6, key2: 0 }], [0, 0, 10, { type: 'combo', skey: 227, key: 225, key2: 22 }], [0, 0, 11, { type: 'ConfigMacro', macroType: 'on_off', macroIndex: 15 }], [0, 0, 12, { type: 'ConfigMacro', macroType: 'touch_repeat', macroIndex: 3 }], [0, 0, 13, { type: 'forbidden' }]].forEach(([perfil, capa, i, cfg]) => {
  caso('tecla ' + JSON.stringify(cfg), 'tecla', { perfil, capa, i, valor: configToMatrix(cfg) }, setKeyConfigSimple(cfg, perfil, capa, i));
  caso('fn ' + JSON.stringify(cfg), 'fn', { so: 0, perfil, i, valor: configToMatrix(cfg) }, setFnKeyConfigSimple(cfg, perfil, 'win', i));
});
caso('fn mac', 'fn', { so: 1, perfil: 2, i: 77, valor: [13, 3, 1, 0] }, setFnKeyConfigSimple({ type: 'ConfigFunction', value: [13, 3, 1, 0] }, 2, 'mac', 77));

const macro = (rep, evs) => {
  const ofi = [], yk = [];
  evs.forEach(([t, v, abajo, ms]) => {
    if (t === 'k') { ofi.push({ type: 'keyboard', action: abajo ? 'down' : 'up', value: v }); yk.push({ tipo: 'tecla', hid: v, abajo }); }
    else { ofi.push({ type: 'mouse_button', action: abajo ? 'down' : 'up', value: v[0] }); yk.push({ tipo: 'raton', boton: v[1], abajo }); }
    ofi.push({ type: 'delay', value: ms }); yk.push({ tipo: 'retraso', ms });
  });
  return { ofi: { repeatCount: rep, macro: ofi }, yk: { repeticiones: rep, eventos: yk } };
};
const m1 = macro(1, [['k', 4, true, 30], ['k', 4, false, 200], ['k', 225, true, 5], ['k', 30, true, 127], ['k', 30, false, 128], ['k', 225, false, 65535]]);
caso('macro corta', 'macro', { n: 0, ...m1.yk }, setMacro(m1.ofi, 0));
const m2 = macro(3, [['m', [MouseKey.Left, 0], true, 10], ['m', [MouseKey.Left, 0], false, 10], ['m', [MouseKey.Right, 1], true, 300], ['m', [MouseKey.Right, 1], false, 1], ['m', [MouseKey.Middle, 2], true, 2], ['m', [MouseKey.Middle, 2], false, 3], ['m', [MouseKey.Back, 3], true, 4], ['m', [MouseKey.Back, 3], false, 5], ['m', [MouseKey.Forward, 4], true, 6], ['m', [MouseKey.Forward, 4], false, 7]]);
caso('macro ratón', 'macro', { n: 7, ...m2.yk }, setMacro(m2.ofi, 7));
const largo = [];
for (let k = 0; k < 60; k++) largo.push(['k', 4 + (k % 26), k % 2 === 0, k % 3 === 0 ? 500 : 20]);
const m3 = macro(65535, largo);
caso('macro larga', 'macro', { n: 15, ...m3.yk }, setMacro(m3.ofi, 15));

const F = 200;
const ant = { option: 'normal', fire: false, travel: 2, liftTravel: 2, deadZoneTravel: 0.1, firePressTravel: 0.1, fireLiftTravel: 0.1, dynamicTravel: 1, triggerModes: [0, 0, 0, 0], mt_time: 100, topDeadZoneTravel: 0.05 };
const e1 = { option: 'normal', fire: false, travel: 1.5, liftTravel: 1.2, deadZoneTravel: 0.2, topDeadZoneTravel: 0.1 };
caso('mag recorrido', 'mag', { modos: { 30: 0 }, teclas: [{ i: 30, actuacion: 1.5, liberacion: 1.2, muertaAbajo: 0.2, muertaArriba: 0.1 }] }, setMagnetismInfoSimple(e1, ant, 30, F));
const e2 = { option: 'normal', fire: true, travel: 0.5, liftTravel: 0.5, deadZoneTravel: 0.15, firePressTravel: 0.3, fireLiftTravel: 0.25, topDeadZoneTravel: 0.1 };
caso('mag rt cambio de modo', 'mag', { modos: { 12: 0 }, teclas: [{ i: 12, rt: true, modo: 'normal', actuacion: 0.5, liberacion: 0.5, muertaAbajo: 0.15, rtPresion: 0.3, rtLiberacion: 0.25, muertaArriba: 0.1 }] }, setMagnetismInfoSimple(e2, undefined, 12, F));
const e3 = { option: 'dks', fire: false, dynamicTravel: 2, triggerModes: [1, 2, 3, 4] };
caso('mag dks', 'mag', { modos: { 50: 0 }, teclas: [{ i: 50, modo: 'dks', rt: false, dks: { recorrido: 2, filas: [1, 2, 3, 4] } }] }, setMagnetismInfoSimple(e3, { option: 'normal', fire: false }, 50, F));
const e4 = { option: 'mt', fire: true, mt_time: 200 };
caso('mag modtap', 'mag', { modos: { 51: 128 }, teclas: [{ i: 51, modo: 'modtap', rt: true, modtapMs: 200 }] }, setMagnetismInfoSimple(e4, { option: 'normal', fire: true }, 51, F));
caso('mag toggle', 'mag', { modos: { 52: 0 }, teclas: [{ i: 52, modo: 'toggle', rt: false }] }, setMagnetismInfoSimple({ option: 'tgl_hold', fire: false }, { option: 'normal', fire: false }, 52, F));
caso('mag snap', 'mag', { modos: { 15: 0, 21: 128 }, teclas: [{ i: 15, modo: 'snaptap', rt: false, snaptapPareja: 21 }] }, setSnapKeySimple({ fire: false }, { fire: true }, 15, 21));

global.App = { h: () => ({}) };
global.Paginas = {};
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../../ui/paginas/teclas.js'), 'utf8'));
const cat = Object.fromEntries(App.catalogoTeclas.map(t => [t.g + '/' + t.n, t.v]));
const verificados = {
  'Ratón/Clic izq': mouseKeyTable[MouseKey.Left], 'Ratón/Clic der': mouseKeyTable[MouseKey.Right], 'Ratón/Clic medio': mouseKeyTable[MouseKey.Middle], 'Ratón/Atrás': mouseKeyTable[MouseKey.Back], 'Ratón/Adelante': mouseKeyTable[MouseKey.Forward],
  'Ratón/Rueda ↑': mouseKeyTable[MouseKey.SCROLLUP], 'Ratón/Rueda ↓': mouseKeyTable[MouseKey.SCROLLDOWN], 'Ratón/Mover ↑': mouseKeyTable[MouseKey.YUP], 'Ratón/Mover ↓': mouseKeyTable[MouseKey.YDOWN], 'Ratón/Mover ←': mouseKeyTable[MouseKey.XUP], 'Ratón/Mover →': mouseKeyTable[MouseKey.XDOWN],
  'Multimedia/Vol +': specialBasicFnc.音量加, 'Multimedia/Vol −': specialBasicFnc.音量减, 'Multimedia/Silencio': specialBasicFnc.静音, 'Multimedia/Play/Pausa': specialBasicFnc.播放暂停, 'Multimedia/Siguiente': specialBasicFnc.下一曲, 'Multimedia/Anterior': specialBasicFnc.上一曲, 'Multimedia/Detener': specialBasicFnc.停止, 'Multimedia/Reproductor': specialBasicFnc.播放器, 'Multimedia/Calculadora': specialBasicFnc.计算器, 'Multimedia/Mi PC': specialBasicFnc.我的电脑, 'Multimedia/Correo': specialBasicFnc.邮件, 'Multimedia/Buscar': specialBasicFnc.搜索, 'Multimedia/Web inicio': specialBasicFnc.主页, 'Multimedia/Web atrás': specialBasicFnc.返回, 'Multimedia/Recargar': specialBasicFnc.刷新, 'Multimedia/Pantalla +': specialBasicFnc.亮度加, 'Multimedia/Pantalla −': specialBasicFnc.亮度减,
  'Luz/Brillo +': specialBasicFnc.LEDBIRINC, 'Luz/Brillo −': specialBasicFnc.LEDBIRDEC, 'Luz/On/Off': hidMapping.LEDONOFF, 'Sistema/Ahorro': hidMapping.Powersave, 'Sistema/Vol ↔ brillo': hidMapping['Vol-Bri'], 'Sistema/Fn': specialBasicFnc.fn, 'Sistema/Micrófono': specialBasicFnc.麦克风开关, 'Sistema/Apagar': specialBasicFnc.系统电源, 'Sistema/Suspender': specialBasicFnc.系统睡眠, 'Sistema/Despertar': specialBasicFnc.电脑唤醒,
  'Perfiles/Perfil 1': specialBasicFnc.profile_exchange, 'Perfiles/Perfil 2': specialBasicFnc.profile_exchange2, 'Perfiles/Perfil 3': specialBasicFnc.profile_exchange3, 'Perfiles/Perfil 4': specialBasicFnc.profile_exchange4, 'Perfiles/Perfil +': specialBasicFnc['Profile+'], 'Perfiles/Perfil −': specialBasicFnc['Profile-'], 'Perfiles/Ciclar': specialBasicFnc.profile_loop,
  'Atajos/Escritorio': mouseKeyTable[MouseKey.WIN_D], 'Atajos/Bloquear PC': specialBasicFnc.锁屏, 'Atajos/Zoom +': specialBasicFnc.放大, 'Atajos/Zoom −': specialBasicFnc.缩小,
  'Macros/M1': configToMatrix({ type: 'ConfigMacro', macroType: 'repeat_times', macroIndex: 0 }), 'Otros/Nada': configToMatrix({ type: 'forbidden' })
};
const errores = [];
for (const [k, v] of Object.entries(verificados)) if (!cat[k] || cat[k].join() !== v.join()) errores.push(k + ': ' + JSON.stringify(cat[k]) + ' ≠ ' + JSON.stringify(v));
const capaFn = { 0: [10, 2, 0, 0], 6: [3, 0, 112, 0], 9: [10, 5, 1, 0], 11: [10, 3, 0, 0], 12: [3, 0, 111, 0], 15: [10, 5, 0, 0], 16: [13, 8, 1, 0], 18: [0, 0, 227, 7], 22: [13, 8, 2, 0], 24: [10, 24, 227, 43], 28: [13, 8, 0, 0], 30: [0, 0, 227, 55], 34: [13, 8, 3, 0], 36: [0, 0, 70, 0], 42: [3, 0, 182, 0], 48: [3, 0, 205, 0], 54: [3, 0, 181, 0], 60: [3, 0, 226, 0], 66: [3, 0, 234, 0], 72: [3, 0, 233, 0], 74: [10, 12, 0, 0], 77: [13, 3, 1, 0], 80: [13, 1, 0, 0], 81: [13, 5, 0, 0], 82: [13, 2, 1, 0], 83: [13, 2, 2, 0], 89: [13, 3, 2, 0], 102: [19, 3, 2, 0], 103: [19, 3, 1, 0], 104: [19, 3, 3, 0] };
const nombres = Object.fromEntries(Object.entries(capaFn).map(([i, v]) => [i, App.nombreTecla(v)]));
for (const [i, n] of Object.entries(nombres)) if (/^Función|^HID/.test(n)) errores.push('sin nombre i' + i + ': ' + n);
fs.writeFileSync(path.join(__dirname, 'oficial.json'), JSON.stringify({ casos }));
console.log(JSON.stringify({ casos: casos.length, catalogoVerificado: Object.keys(verificados).length, nombres, errores }, null, 1));
process.exit(errores.length ? 1 : 0);
