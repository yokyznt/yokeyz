# Yokeyz — contrato compartido

Programa de escritorio (Windows, .NET 10 WinForms + WebView2) para personalizar al 100 % el teclado **Attack Shark R85HE** (VID 0x3151, PID 0x5029, firmware RongYuan RY5088, id de dispositivo 3123 leído con 0x8F).

## Piezas y dueños

| Pieza | Archivos | Dueño |
|---|---|---|
| Transporte HID (hecho) | `Hid.cs` (`Teclado.Abrir()`, `Pedir`, `Enviar`, `Bajo`, evento `Evento`) | principal |
| Luces, pintar, animaciones, en vivo | `Luces.cs`, `EnVivo.cs` | subagente A1 |
| Teclas, Fn, macros, magnético, ajustes, respaldo | `Teclas.cs`, `Magnetico.cs`, `Ajustes.cs`, `Respaldo.cs` | subagente A2 |
| Ventana WebView2 + puente RPC | `Ventana.cs`, `Program.cs` | principal |
| Interfaz | `ui/index.html`, `ui/app.css`, `ui/app.js`, `ui/puente.js`, `ui/paginas/*.js` | subagente B |
| Motor de animaciones (JS puro) | `ui/anim/*.js`, `tests/anim.test.js` | subagente C |

Datos del modelo: `ui/data/r85he.json` (matriz de 126 posiciones, `i = columna*6 + fila`, mismo índice para teclas y LEDs; `teclas[]` con geometría en unidades de tecla; Fn supuesto en 65).
Protocolo de referencia: `docs/research/PROTOCOL.md` y el bundle oficial minificado `docs/research/ref-linux/protocol/hid_protocol_core.js` (clase del chip RY5088). Estructura flash/limitaciones en el mismo PROTOCOL.md.

## Reglas

- Código sin comentarios. Nombres en español.
- Toda E/S HID pasa por `Teclado` (tiene mutex global `Global\YokeyzHid`; los paquetes son de 64 bytes, el reporte 0 lo agrega el transporte).
- Seguridad del teclado del usuario: ANTES de cualquier escritura, respaldo en `%LOCALAPPDATA%\Yokeyz\respaldos\`. Nunca `SET_RESET`, bootloader (`0x7F`, `0xC5`), `0xEB/0xEC`, ni ids fuera de rango (capa 0-5, macro 0-15, chunk ≤ 9, total ≤ 514 bytes).
- Cada módulo C# expone `public static void Registrar(Dictionary<string, Func<JsonNode?, object?>> m, Func<Teclado?> teclado)`; el puente llama esas funciones en un hilo de fondo. Lanzar `InvalidOperationException("mensaje en español")` para errores que ve el usuario.

## Puente UI ⇄ C#

UI → C#: `window.chrome.webview.postMessage({id, metodo, args})`.
C# → UI: `{id, ok, datos}` o `{id, ok:false, error}`; eventos sin id: `{evento, datos}`.
En `ui/puente.js`: `yk.llamar(metodo, args) → Promise<datos>` y `yk.on(evento, fn)`. Fuera de WebView2 usa un simulador en memoria con datos plausibles (para probar la UI en el navegador).

Colores siempre como `"#rrggbb"`. Distancias en milímetros (número). Índices `i` de la matriz (0-125).

### Métodos

| Método | args | devuelve |
|---|---|---|
| `estado` | — | `{conectado, modelo, version, perfil}` |
| `perfil.poner` | `{n}` 0-3 | `{}` |
| `luces.leer` | — | `{modo, velocidad, brillo, color, arcoiris, direccion, lateral:{modo, velocidad, brillo, color, arcoiris}}` velocidad/brillo 0-4 |
| `luces.poner` | mismos campos de la luz principal (parciales) | `{}` |
| `luces.lateral` | campos de la barra de luz trasera (parciales) | `{}` |
| `pintar.leer` | `{capa}` 0-4 | `{colores:[126 × "#rrggbb"]}` |
| `pintar.poner` | `{capa, colores}` | `{}` (deja el modo 13 con esa capa) |
| `anim.limites` | — | `{cuadrosMax, retrasoMinMs, retrasoMaxMs}` |
| `anim.subir` | `{cuadros:[[126 × "#rrggbb"]], retrasoMs}` | `{}` (deja el modo 25) |
| `vivo.musica` | `{activo, estilo:0-2, ganancia:0.2-4}` | `{}` |
| `vivo.pantalla` | `{activo, zona:"todo"|"centro"}` | `{}` |
| `vivo.estado` | — | `{musica, pantalla}` |
| `teclas.leer` | `{capa}` 0-3 | `{matriz:[126 × [b0,b1,b2,b3]]}` |
| `teclas.poner` | `{capa, cambios:[{i, valor:[4]}]}` | `{}` |
| `fn.leer` | `{so}` 0=Win | `{matriz:[126 × [4]]}` |
| `fn.poner` | `{so, cambios:[{i, valor:[4]}]}` | `{}` |
| `macros.leer` | `{n}` 0-15 | `{repeticiones, eventos:[{tipo:"tecla", hid, abajo, retrasoMs} | {tipo:"raton", boton, abajo, retrasoMs} | {tipo:"retraso", ms}]}` |
| `macros.poner` | `{n, repeticiones, eventos}` | `{}` |
| `mag.leer` | — | `{paso, teclas:[{i, actuacion, liberacion, rt, rtPresion, rtLiberacion, muertaAbajo, muertaArriba, modo:"normal"|"dks"|"modtap"|"toggle"|"snaptap", dks:{recorrido, filas:[4]}, modtapMs, snaptapPareja}]}` |
| `mag.poner` | `{teclas:[{i, ...campos parciales}]}` | `{}` |
| `mag.profundidad` | `{activo}` | `{}`; emite evento `profundidad {i, mm}` |
| `mag.calibrar` | `{fase:"min"|"max"|"fin"}` | `{}` |
| `ajustes.leer` | — | `{polling, debounceMs, sueno:{min, profundoMin}, wasd, rtEstabilidad, antiToque, bloqueoWin, perfil}` polling en Hz |
| `ajustes.poner` | campos parciales | `{}` |
| `respaldo.crear` | `{nombre?}` | `{archivo}` |
| `respaldo.lista` | — | `[{archivo, fecha}]` |
| `respaldo.restaurar` | `{archivo}` | `{}` |
| `datos.leer` | `{nombre}` | valor JSON o null (archivo `%LOCALAPPDATA%\Yokeyz\datos\<nombre>.json`) |
| `datos.guardar` | `{nombre, valor}` | `{}` |
| `teclados.lista` | — | `[{familia, clave, nombre, vid, pid, actual}]` (RongYuan, VIA, Dynamic Lighting, OpenRGB y al final el genérico) |
| `teclados.elegir` | `{clave, reabrir?}` | `{}`; guarda la elección y abre ese teclado |
| `teclados.openrgb` | — | `{activo}` (servidor SDK en 127.0.0.1:6742) |
| `via.importar` | `{json}` | `{clave}`; guarda la definición VIA en `%LOCALAPPDATA%\Yokeyz\via\<vid>_<pid>.json` |
| `generico.tam` | `{tam:"100"|"tkl"|"60"}` | `{clave}`; reinicia el mapa del modo genérico |
| `ventana.enlace` | `{url}` | `{}`; solo openrgb.org y the-via/keyboards |

`estado.modelo.caps` (todas las familias): `{lucesFirmware, lucesPorTecla, lucesStream, lateral, reasignar, capas, fn, macros, magnetico, ajustes, respaldos, efectos:[modos], teclas:[{i, x, y, an, al, hid, etiqueta}] | null}`. La UI oculta lo que valga `false`; `teclas` null = distribución del catálogo RongYuan. Teclas QMK sin equivalente viajan como `[254, hi, lo, 0]`.

### Eventos

`conexion {conectado}`, `perfil {n}`, `luces {campo, valor}` (cambios hechos con Fn en el teclado), `profundidad {i, mm}`, `guardando {activo}`.

## Formato de animación (motor JS → `anim.subir`)

`{nombre, retrasoMs, cuadros:[[126 × "#rrggbb"]]}`. El motor trabaja sobre las teclas de `ui/data/r85he.json` (posiciones `x,y`) y llena con negro las posiciones sin tecla.
