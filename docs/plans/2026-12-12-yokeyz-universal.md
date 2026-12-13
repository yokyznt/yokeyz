# Yokeyz universal: plan de implementación

> **Para agentes:** sub-skill requerida: `executing-plans` (o `subagent-driven-development` con tareas acotadas, porque los subagentes largos se cortan por 429). Cada paso usa `- [ ]` para marcar avance.

**Meta:** que Yokeyz funcione con cualquier teclado, no solo con los RongYuan. Cada teclado muestra lo que su hardware permite y lo demás queda oculto.

**Arquitectura:** se agrega una capa de controladores. `IControlador` detecta los teclados de su familia y `IDispositivo` registra en el puente RPC solo los métodos que su hardware soporta, además de un descriptor `Capacidades`. La UI ya no supone un R85HE: lee `estado.modelo.caps` y oculta las secciones que no aplican. Las familias van de más control a menos:

| Familia | Qué se puede controlar |
|---|---|
| RongYuan (actual) | Todo |
| VIA/Vial (QMK) | Todo menos lo magnético |
| Windows Dynamic Lighting (LampArray) | Luces por tecla |
| OpenRGB | Luces por tecla |
| Genérico | Remapeo y macros por software, para cualquier teclado |

**Tecnología:** .NET 10 WinForms + WebView2, HID con P/Invoke (`Hid.cs`), WinRT `Windows.Devices.Lights` para LampArray, TCP para OpenRGB y xUnit para pruebas en C#.

**Spec:** el pedido del usuario (2026-12-12): «q el programa no sea solo de mi teclado, q sea universal para cualquier teclado». Contexto en el bloque «Para chat nuevo» y en `docs/CONTRATO.md`.

## Restricciones globales

- Código e identificadores en español, **sin comentarios**.
- La UI mantiene el estilo Nothing: Doto/Space Mono/Space Grotesk, fondo negro o blanco con puntos, rojo `#d71921` solo en detalles, color solo en los LEDs y barra de ventana propia.
- RongYuan no puede retroceder. El R85HE (id 3123) debe hacer exactamente lo mismo que en la 1.4.4, incluida la activación de `antiFantasma()`.
- Prohibido tocar firmware: nunca enviar VIA `0x0B` (bootloader_jump), `0x0A` (eeprom_reset) ni `0x06` (dynamic_keymap_reset) sin confirmación explícita del usuario dentro de la UI. Tampoco BOOT0.
- No incluir en el repo (es público) definiciones ni drivers de terceros con licencia incompatible. Las definiciones VIA se leen del teclado (Vial), se descargan en tiempo de ejecución o las importa el usuario.
- Nada de ventanas de consola visibles: `CREATE_NO_WINDOW` y PowerShell con `-WindowStyle Hidden`.
- Cada versión se publica: release en yokyznt/yokeyz y `node D:/Trabajos/APKs/_comun/publicar.js yokeyz-pc ...`. Después, commit, push de `app-v01` y PR a main. El merge lo hace el usuario.
- Versión final de este plan: **2.0.0**. Cada fase cerrada sube un minor de prueba: 1.5, 1.6, …
- Pruebas reales sin robar el foco: `--prueba --pasivo --at 0,-1080` y CDP en el puerto 9333.

## Puntos a revisar

1. **Dos teclados conectados a la vez** (por ejemplo el R85HE y uno VIA): `teclados.lista` devuelve los dos y la UI permite elegir. Se recuerda el último elegido (`datos` `teclado-elegido`).
2. **Teclado desconectado a mitad de una escritura:** el controlador lanza `DesconectadoException`, el puente responde `{ok:false,error:"desconectado"}`, se emite `conexion {conectado:false}` y la app no se cae.
3. **Teclado VIA sin definición** (no es Vial y no está en el índice): la UI muestra «Importa el JSON de VIA de tu teclado», con selector de archivo, y mientras tanto ofrece solo Luces si `custom_get_value` responde.
4. **OpenRGB cerrado o puerto 6742 sin servidor:** el controlador devuelve 0 candidatos en menos de 300 ms, sin excepción ni bloqueo del hilo de UI.
5. **Remapeo por software que se queda activo tras un crash o se retroalimenta** (SendInput → gancho → SendInput): el gancho ignora los eventos con `dwExtraInfo == 0x594B5A` («YKZ») y al cerrar o fallar el proceso se libera (`UnhookWindowsHookEx` en `finally` y `AppDomain.ProcessExit`).

---

## Mapa de archivos

| Archivo | Responsabilidad |
|---|---|
| `Dispositivos/IControlador.cs` (nuevo) | `IControlador`, `IDispositivo`, `Candidato`, `Capacidades`, `TeclaFisica`, `DesconectadoException` |
| `Dispositivos/Detector.cs` (nuevo) | Recorre los controladores registrados, lista los candidatos y abre el elegido |
| `Dispositivos/RongYuan.cs` (nuevo) | Adapta el `Teclado` actual (`Hid.cs`) y `Modulos.Registrar` a `IDispositivo`, sin cambiar su lógica |
| `Dispositivos/Via.cs`, `Dispositivos/ViaProtocolo.cs`, `Dispositivos/Kle.cs`, `Dispositivos/Lzma.cs` (nuevos) | QMK VIA/Vial: transporte por reports de 32 bytes, comandos, distribución KLE y definición comprimida de Vial |
| `Dispositivos/LampArray.cs` (nuevo) | Windows Dynamic Lighting |
| `Dispositivos/OpenRgb.cs` (nuevo) | Cliente del SDK de OpenRGB |
| `Dispositivos/Generico.cs`, `Dispositivos/GanchoTeclas.cs` (nuevos) | Cualquier teclado HID: remapeo y macros con WH_KEYBOARD_LL + SendInput |
| `Hid.cs` | Agregar `Nativo.ListarTodo()` (cualquier usage page y nombre de producto) y lectura/escritura de reports de salida |
| `Ventana.cs` | `Actual` pasa a ser `IDispositivo?`; métodos `teclados.lista` y `teclados.elegir`; los métodos se registran de nuevo al cambiar de teclado |
| `Ajustes.cs` (`Modulos`) | Recibe `Func<Teclado?>` solo desde `RongYuan.cs` |
| `ui/app.js` | `cargarModelo` usa `estado.modelo` cuando `familia !== 'rongyuan'`; `subsVisibles` filtra por `caps`; selector de teclado |
| `ui/geometria.js` (o donde viva `Geometria`) | `Geometria.desdeTeclas(teclas)` para distribuciones que vienen de C# |
| `ui/paginas/escenas.js` | Efectos de firmware según `caps.efectos`; los efectos por software (`vivo.colores`) funcionan con `caps.lucesStream` |
| `ui/puente.js` | El simulador acepta `?familia=via\|lamparray\|openrgb\|generico` para probar la UI sin hardware |
| `docs/CONTRATO.md` | Documentar los métodos nuevos y `caps` |
| `tests/Yokeyz.Tests/` (nuevo, xUnit) | Pruebas de protocolo con transportes falsos |
| `README.md` | Tabla de compatibilidad |

---

## Fase 0: base multi-controlador (sin cambios visibles)

### Tarea 1: tipos comunes y proyecto de pruebas

**Archivos:** crear `Dispositivos/IControlador.cs` y `tests/Yokeyz.Tests/Yokeyz.Tests.csproj` (xUnit, `net10.0-windows`, `ProjectReference` a `../../Yokeyz.csproj`). Crear también `tests/Yokeyz.Tests/TiposTests.cs`.

**Interfaces que produce:**
```csharp
record Candidato(string Familia, string Clave, string Nombre, ushort Vid, ushort Pid);
record TeclaFisica(int I, double X, double Y, double An, double Al, int Hid, string Etiqueta);
record Capacidades(bool LucesFirmware, bool LucesPorTecla, bool LucesStream, bool Lateral, bool Reasignar, int Capas, bool Fn, bool Macros, bool Magnetico, bool Ajustes, bool Respaldos, IReadOnlyList<int> Efectos, IReadOnlyList<TeclaFisica>? Teclas);
interface IDispositivo : IDisposable { Candidato Origen { get; } Capacidades Caps { get; } object Modelo(); void Registrar(Dictionary<string, Func<JsonNode?, object?>> m); }
interface IControlador { string Familia { get; } IEnumerable<Candidato> Buscar(); IDispositivo? Abrir(Candidato c); }
sealed class DesconectadoException : Exception { }
```
`Teclas == null` significa «la UI usa su catálogo» (RongYuan). `Modelo()` devuelve el objeto que la UI pone en `modelo`: `{familia, id, nombre, modelo, magnetico, barra, efectos, lateral, capas, caps}`.

- [ ] **Paso 1:** prueba `Capacidades_serializa_en_camelCase`: `JsonSerializer.Serialize(caps, new JsonSerializerOptions(JsonSerializerDefaults.Web))` contiene `"lucesStream":true` y `"teclas":null`.
- [ ] **Paso 2:** `dotnet test tests/Yokeyz.Tests` falla porque los tipos no existen.
- [ ] **Paso 3:** crear los tipos. Agregar `<Compile Remove="tests/**" />` a `Yokeyz.csproj`.
- [ ] **Paso 4:** `dotnet test tests/Yokeyz.Tests` → PASS y `dotnet build -c Debug` → 0 errores.
- [ ] **Paso 5:** commit `feat: tipos de controladores y proyecto de pruebas`.

### Tarea 2: RongYuan como controlador

**Archivos:** crear `Dispositivos/RongYuan.cs`; modificar `Hid.cs` (`Teclado.Abrir()` se divide en `Teclado.Candidatos()` y `Teclado.Abrir(string rutaCfg)`).

**Interfaces que consume:** Tarea 1.
**Interfaces que produce:** `sealed class ControladorRongYuan : IControlador` con `Familia = "rongyuan"`; `sealed class DispositivoRongYuan : IDispositivo` envuelve `Teclado` y su `Registrar` llama a `Modulos.Registrar(m, () => teclado)`. Las capacidades salen de `ui/data/dispositivos.json` (`mag`, `lado`, `efectos`, `capas`), leído con `Catalogo.Modelo(int id)`. `Teclas = null`.

- [ ] **Paso 1:** prueba `Catalogo_3123_es_magnetico_con_22_efectos`: `Catalogo.Modelo(3123)` tiene `mag == true`, `efectos.Count == 22` y `capas == 4`.
- [ ] **Paso 2:** confirmar que falla.
- [ ] **Paso 3:** implementar sin cambiar los bytes que se envían. `Program.cs --sonda` sigue funcionando a través de `DispositivoRongYuan`.
- [ ] **Paso 4:** `dotnet test` → PASS. Con el R85HE conectado, `Yokeyz.exe --sonda` imprime lo mismo que la 1.4.4 (comparar con `git stash` y la salida anterior guardada en scratch).
- [ ] **Paso 5:** commit `refactor: RongYuan como IControlador`.

### Tarea 3: detector y elección de teclado

**Archivos:** crear `Dispositivos/Detector.cs`; modificar `Ventana.cs`.

**Interfaces que produce:**
- `static class Detector`, con `IReadOnlyList<IControlador> Controladores`, `List<Candidato> Listar()` (concatena `Buscar()` de cada controlador y descarta los fallos) e `IDispositivo? Abrir(Candidato c)`.
- Métodos RPC:
  - `teclados.lista` → `[{familia, clave, nombre, vid, pid, actual}]`;
  - `teclados.elegir {clave}` → `{}`. Cierra el actual, abre el nuevo, borra y vuelve a registrar los métodos de dispositivo y emite `conexion {conectado:true, ...}`.
- `estado` agrega `modelo` (resultado de `IDispositivo.Modelo()`).
- La clave elegida se guarda en `datos/teclado-elegido.json`. Al arrancar se prefiere esa clave y, si no hay, RongYuan.

- [ ] **Paso 1:** prueba con dos controladores falsos (`ControladorFalso` en tests, uno lanza excepción en `Buscar`): `Listar()` devuelve solo los candidatos del que funciona.
- [ ] **Paso 2:** confirmar que falla.
- [ ] **Paso 3:** implementar. El reintento de conexión actual de `Ventana.cs` pasa a usar `Detector`. Los métodos de dispositivo se guardan aparte de los fijos (`datos.*`, `ventana.*`, `teclados.*`) para poder borrarlos.
- [ ] **Paso 4:** prueba `Desconexion_responde_error`: un dispositivo falso que lanza `DesconectadoException` produce `{ok:false,error:"desconectado"}` en `Ventana.Despachar` (extraer el despacho a un método estático probable si hace falta).
- [ ] **Paso 5:** con el R85HE real, por CDP, `App.llamar('teclados.lista')` devuelve 1 elemento `rongyuan` y todas las páginas funcionan como en la 1.4.4 (`tests/capturas.py` con `ERR []`).
- [ ] **Paso 6:** commit `feat: detector de teclados y teclados.lista/elegir`.

## Fase 1: UI según capacidades

### Tarea 4: la UI lee `modelo.caps`

**Archivos:** modificar `ui/app.js` (`cargarModelo`, `subsVisibles`, `GRUPOS`), la geometría de `Geometria`, `ui/paginas/escenas.js`, `ui/paginas/ajustes.js` y `ui/puente.js`.

**Interfaces que consume:** `estado.modelo` y `teclados.lista` de la Tarea 3.
**Interfaces que produce:**
- `App.caps` (objeto `caps` o, para RongYuan, uno derivado del catálogo).
- `Geometria.desdeTeclas(teclas) → modelo.teclas` en el mismo formato que `Geometria.crear`.
- Reglas de visibilidad:

  | Elemento | Se muestra si |
  |---|---|
  | Efectos | `caps.lucesFirmware \|\| caps.lucesStream` |
  | Pintar | `caps.lucesPorTecla` |
  | Reasignar | `caps.reasignar` |
  | Magnético | `caps.magnetico` |
  | Ajustes > interruptores de firmware | `caps.ajustes` |

- Escenas de firmware filtradas por `caps.efectos`. Las animaciones propias (`vivo.colores`) aparecen si `caps.lucesStream`.
- Selector de teclado: píldora en `.perfil-lat` cuando `teclados.lista` tiene más de 1 elemento.

- [ ] **Paso 1:** en `tests/anim.test.js` (o un `tests/caps.test.js` nuevo, con node), la prueba `subsVisibles` con `caps.magnetico=false` no incluye `magnetico`, y con `caps.lucesPorTecla=false` no incluye `pintar`.
- [ ] **Paso 2:** `node tests/caps.test.js` falla.
- [ ] **Paso 3:** implementar. `puente.js` simula `familia` desde `?familia=` con una `caps` fija por familia: `via` sin magnético; `lamparray` solo luces por tecla y stream; `generico` solo reasignar y macros.
- [ ] **Paso 4:** `node tests/caps.test.js` → PASS. Hacer capturas Playwright de `index.html?familia=generico` y `?familia=lamparray`, revisarlas a la vista (no debe haber secciones vacías ni textos de R85HE) y comprobar que la de `?familia=rongyuan` es igual a la 1.4.4.
- [ ] **Paso 5:** commit `feat: UI por capacidades y selector de teclado`. Publicar la **1.5.0**.

## Fase 2: QMK VIA/Vial (Keychron, NuPhy, GMMK, teclados custom)

### Tarea 5: transporte y protocolo VIA

**Archivos:** crear `Dispositivos/ViaProtocolo.cs`; modificar `Hid.cs` (`Nativo.ListarTodo()` devuelve también `usagePage`, `usage` y `producto` con `HidD_GetProductString`, y agregar `Nativo.Escribir(h, byte[33])` / `Nativo.Leer(h, byte[33], msTimeout)` con overlapped).

**Interfaces que produce:**
- `interface ITransporte { byte[] Pedir(byte[] datos32); }`
- `sealed class TransporteHidVia(string ruta) : ITransporte`. El report es de 33 bytes con id 0, se lee la respuesta y, si no llega en 500 ms, lanza `DesconectadoException`.
- `sealed class ViaProtocolo(ITransporte t)`:

  | Método | Comando VIA |
  |---|---|
  | `int Version()` | `0x01` |
  | `int Capas()` | `0x11` |
  | `ushort LeerTecla(int capa, int fila, int col)` | `0x04` |
  | `void PonerTecla(int capa, int fila, int col, ushort codigo)` | `0x05` |
  | `byte[] LeerBuffer(int desde, int n)` | `0x12`, en trozos de 28 |
  | `byte[] LeerValor(int canal, int id)` | `0x08` |
  | `void PonerValor(int canal, int id, params byte[] v)` | `0x07` |
  | `void Guardar(int canal)` | `0x09` |
  | `int MacrosCantidad()` | `0x0C` |
  | `int MacrosTamano()` | `0x0D` |
  | `byte[] MacrosLeer()` | `0x0E` |
  | `void MacrosPoner(byte[] b)` | `0x0F` |

- Constantes: `CanalRgbMatrix = 3`, `CanalRgbLight = 2`, `CanalBacklight = 1`; ids `Brillo = 1`, `Efecto = 2`, `Velocidad = 3`, `Color = 4` (h, s).
- `ViaProtocolo` **no expone** `0x06`, `0x0A` ni `0x0B`.

- [ ] **Paso 1:** pruebas con `TransporteFalso` (diccionario de pedido → respuesta, más un registro de lo enviado):
  - `Version` envía `[0x01, 0…]` y devuelve 12 si la respuesta es `[0x01, 0x00, 0x0C]`;
  - `LeerTecla(1, 2, 3)` envía `[0x04, 1, 2, 3]` y devuelve el `ushort` big-endian de los bytes 4 y 5;
  - `PonerValor(3, 4, 170, 255)` envía `[0x07, 3, 4, 170, 255]`;
  - reflexión: ningún método público envía `0x06`, `0x0A` ni `0x0B` (se recorren todos los métodos con argumentos por defecto y se revisa el registro).
- [ ] **Paso 2:** `dotnet test` falla.
- [ ] **Paso 3:** implementar.
- [ ] **Paso 4:** `dotnet test` → PASS.
- [ ] **Paso 5:** commit `feat: protocolo VIA con transporte inyectable`.

### Tarea 6: definición y distribución (Vial, índice VIA, archivo del usuario)

**Archivos:** crear `Dispositivos/Kle.cs` y `Dispositivos/Lzma.cs` (o NuGet `SharpCompress`, MIT, si el tamaño del instalador sube menos de 1 MB) y `Dispositivos/ViaDefiniciones.cs`.

**Interfaces que produce:**
- `static List<TeclaKle> Kle.Parsear(JsonArray filas)`, donde `record TeclaKle(double X, double Y, double An, double Al, int Fila, int Col)`. La fila y la columna salen de la etiqueta `"f,c"` y se respetan `x`, `y`, `w` y `h` de KLE.
- `ViaDefiniciones.Obtener(ushort vid, ushort pid, ViaProtocolo p) → JsonObject?`, en este orden:
  1. Vial: `[0xFE, 0x01]` da el tamaño y `[0xFE, 0x02, bloque]` los bloques; se descomprime LZMA.
  2. Caché en `%LOCALAPPDATA%\Yokeyz\via\<vid>_<pid>.json`.
  3. Descarga del índice público de definiciones VIA. **Primer paso de la tarea:** averiguar la URL estable actual de las definiciones v3 de the-via/keyboards y anotarla en `references/yokeyz.md`; si no existe una estable, se omite esta opción.
  4. `null`.
- RPC `via.importar {json}` guarda el archivo en la caché y reabre el teclado.

- [ ] **Paso 1:** pruebas:
  - `Kle.Parsear` de una fila `[["0,0","0,1",{"w":2},"0,2"]]` da 3 teclas con X = 0, 1 y 2, An de la tercera = 2 y Col = 2;
  - `Lzma` descomprime un fixture generado con `python -c "import lzma; ..."` (formato `FORMAT_ALONE`, el que usa Vial) y devuelve el JSON original.
- [ ] **Paso 2:** confirmar que fallan.
- [ ] **Paso 3:** implementar.
- [ ] **Paso 4:** `dotnet test` → PASS.
- [ ] **Paso 5:** commit `feat: definiciones VIA/Vial y parser KLE`.

### Tarea 7: dispositivo VIA completo

**Archivos:** crear `Dispositivos/Via.cs` y registrarlo en `Detector`.

**Interfaces que consume:** Tareas 5 y 6.
**Interfaces que produce:**
- `ControladorVia.Buscar()`: interfaces con `usagePage == 0xFF60 && usage == 0x61` que respondan a `Version() >= 9`.
- `DispositivoVia.Registrar` implementa sobre VIA los métodos del contrato:
  - `luces.leer` / `luces.poner`: canal 3 o, si no responde, canal 2. Brillo 0–255 ↔ 0–4. Color `#rrggbb` ↔ (h, s) de QMK 0–255 con brillo aparte.
  - `teclas.leer` / `teclas.poner`: capa, `i` → (fila, col) con la definición; valor = keycode QMK de 16 bits.
  - `macros.leer` / `macros.poner`: formato de buffer VIA, con eventos `tecla` y `retraso`.
  - `vivo.colores`: solo se registra si existe el comando de color directo de Vial RGB (`0x07` canal `0x80`). Si no, `caps.lucesStream = false`.
- `Caps`: `Magnetico=false`, `Ajustes=false`, `Respaldos=true` (respaldo = JSON con el keymap leído), `Teclas` desde KLE.
- Tabla `ui/data/qmk-keycodes.json` (keycode QMK ↔ HID básico) para que Reasignar muestre nombres. Solo códigos básicos `0x0004–0x00E7` y capas `MO/TG`. Lo demás aparece como «QMK 0x…».

- [ ] **Paso 1:** prueba con `TransporteFalso` que simula 2 capas de 4×4: `teclas.leer {capa:1}` devuelve 16 elementos y `teclas.poner` con `i=5` envía `[0x05, 1, 1, 1, hi, lo]`.
- [ ] **Paso 2:** confirmar que falla.
- [ ] **Paso 3:** implementar.
- [ ] **Paso 4:** `dotnet test` → PASS. **Prueba real:** solo si el usuario tiene o consigue un teclado VIA. Si no, la tarea queda «verificada con simulador» y se lista como pendiente en el reporte final.
- [ ] **Paso 5:** commit `feat: soporte QMK VIA/Vial`. Publicar la **1.6.0**.

## Fase 3: Windows Dynamic Lighting (LampArray)

### Tarea 8: luces por tecla vía LampArray

**Archivos:** crear `Dispositivos/LampArray.cs`; modificar `Yokeyz.csproj` (`TargetFramework` a `net10.0-windows10.0.22621.0` para WinRT).

**Interfaces que produce:**
- `ControladorLampArray.Buscar()`: `DeviceInformation.FindAllAsync(LampArray.GetDeviceSelector())` filtrado por `LampArrayKind.Keyboard`.
- `DispositivoLampArray`:
  - `Caps(LucesPorTecla=true, LucesStream=true, resto false)`;
  - `Teclas` desde `LampInfo.Position` (metros → unidades de tecla, dividiendo por 0.019) y `LampInfo` / `GetIndicesForPurposes`;
  - métodos `pintar.poner` (`SetColorsForIndices`), `luces.poner` (solo `color` y `brillo` → `SetColor` y `BrightnessLevel`) y `vivo.colores` (reutiliza el hilo de `EnVivo` con una función de envío inyectada).
- Si el controlador encuentra un teclado que ya es RongYuan o VIA (mismo vid/pid), lo descarta para no duplicarlo.

- [ ] **Paso 1 (spike, obligatorio):** probar en esta PC si `LampArray` funciona desde una app de escritorio **sin paquete MSIX** con la ventana en primer plano y también en segundo plano. Si en segundo plano exige identidad de paquete o el ajuste «Controlador de luces en segundo plano» de Windows, anotarlo en `references/yokeyz.md` y mostrar en la UI el aviso «Las luces se controlan mientras Yokeyz está al frente».
- [ ] **Paso 2:** prueba `Posicion_a_unidades`: una lámpara en (0.038, 0.019) m da X=2, Y=1.
- [ ] **Paso 3:** confirmar que falla, implementar y confirmar que pasa con `dotnet test`.
- [ ] **Paso 4:** prueba real si hay algún dispositivo LampArray, aunque sea otro periférico, filtrando por `Kind`. Si no hay, se verifica con el simulador `?familia=lamparray`.
- [ ] **Paso 5:** commit `feat: luces con Windows Dynamic Lighting`.

## Fase 4: OpenRGB (Razer, Corsair, Logitech, SteelSeries, HyperX, Redragon…)

### Tarea 9: cliente del SDK de OpenRGB

**Archivos:** crear `Dispositivos/OpenRgb.cs`.

**Interfaces que produce:**
- `sealed class ClienteOpenRgb(string host = "127.0.0.1", int puerto = 6742)`. Cabecera: `"ORGB"` + `dev u32` + `id u32` + `tam u32`, little-endian.

  | Método | Paquete |
  |---|---|
  | `int Cantidad()` | 0 |
  | `ControladorRgb Datos(int i)` | 1 |
  | `void Nombre(string)` | 50 |
  | `int Protocolo()` | 40 |
  | `void PonerLeds(int dev, IReadOnlyList<(byte r, byte g, byte b)>)` | 1050 |

  El tiempo de conexión es de 300 ms como máximo.
- `ControladorOpenRgb.Buscar()`: dispositivos con `tipo == 5` (keyboard). `Teclas` desde la matriz de la zona tipo matriz; si no hay matriz, se ponen en fila.
- `Caps(LucesPorTecla=true, LucesStream=true, resto false)`.
- Si OpenRGB no está instalado, la UI muestra en Ajustes la opción «Usar OpenRGB (gratis) para más teclados» con un enlace a openrgb.org. **No se empaqueta OpenRGB** (GPL-2).

- [ ] **Paso 1:** pruebas:
  - `Cabecera` serializa `Cantidad()` como `4F 52 47 42 00000000 00000000 00000000`;
  - con un `TcpListener` falso que responde `Cantidad = 2`, `Cantidad()` devuelve 2;
  - con el puerto cerrado, `Buscar()` devuelve una lista vacía en menos de 300 ms (punto a revisar 4).
- [ ] **Paso 2:** confirmar que fallan, implementar y confirmar que pasan.
- [ ] **Paso 3:** commit `feat: luces vía OpenRGB`. Publicar la **1.7.0**.

## Fase 5: cualquier teclado (genérico)

### Tarea 10: remapeo y macros por software

**Archivos:** crear `Dispositivos/GanchoTeclas.cs` y `Dispositivos/Generico.cs`.

**Interfaces que produce:**
- `static class GanchoTeclas`:
  - `Activar(IReadOnlyDictionary<int, Accion> mapa)` y `Desactivar()`;
  - `record Accion(string Tipo, int[] Teclas, int Macro)`, con `Tipo` igual a `"tecla"`, `"combo"`, `"macro"` o `"nada"`;
  - WH_KEYBOARD_LL en un hilo propio con bucle de mensajes;
  - SendInput con `dwExtraInfo = 0x594B5A`; se ignoran los eventos que ya traen esa marca;
  - liberación en `finally` y en `AppDomain.CurrentDomain.ProcessExit` (punto a revisar 5).
- `ControladorGenerico.Buscar()`: un solo candidato «Cualquier teclado (por software)», siempre presente y al final de la lista.
- `DispositivoGenerico`:
  - `Caps(Reasignar=true, Capas=1, Macros=true, resto false)`;
  - `Teclas` desde la distribución estándar elegida (`ui/data/distribuciones/{ansi,iso,latam}.json`, 100% / TKL / 75% / 65% / 60%);
  - `teclas.leer` / `teclas.poner` y `macros.*` guardan en `datos/generico.json` y vuelven a activar el gancho.
- El remapeo solo funciona con Yokeyz abierto o en la bandeja; la UI lo dice con una línea fija en Reasignar.
- Advertencia en la UI: algunos juegos con anticheat ignoran o bloquean teclas simuladas.

- [ ] **Paso 1:** prueba `Traducir`, aislando la decisión pura `GanchoTeclas.Decidir(vk, abajo, extra, mapa) → (tragar, enviar[])`:
  - vk 0x41 (A) mapeada a 0x42 da `tragar=true` y `enviar=[B↓]`;
  - un evento con `extra == 0x594B5A` da `tragar=false` y `enviar=[]`;
  - una tecla sin mapa da `tragar=false`.
- [ ] **Paso 2:** confirmar que falla, implementar y confirmar que pasa.
- [ ] **Paso 3:** prueba real sin escribir en las ventanas del usuario. Se mapea F24 a F23, se inyecta F24 con SendInput y `scratch/teclas_log.ps1 -tragar 1` debe registrar F23 inyectado y F24 tragado. Después, `Desactivar()` y matar el proceso: en el log no queda ninguna tecla trabada.
- [ ] **Paso 4:** commit `feat: modo genérico con remapeo y macros por software`. Publicar la **1.8.0**.

## Fase 6: cierre 2.0

### Tarea 11: documentación, compatibilidad y release

**Archivos:** modificar `docs/CONTRATO.md` (agregar `teclados.lista`, `teclados.elegir`, `via.importar` y `modelo.caps`), `README.md`, `PLAN.md`, `references/yokeyz.md` (skill `proyectos-yokis`), y los archivos de versión (`Yokeyz.csproj`, `instalador/yokeyz.iss`, `scripts/empaquetar.ps1`).

- [ ] **Paso 1:** tabla «¿Funciona con mi teclado?» en el README, con una fila por familia, qué se controla en cada una y cómo se detecta. Regenerar las capturas con `tests/capturas.py` para `rongyuan` y `generico`.
- [ ] **Paso 2:** `dotnet test`, `node tests/anim.test.js`, `node tests/caps.test.js` y `dotnet build -c Release` → todo en verde. Con el R85HE real, por CDP: cambiar 13 efectos sin teclas fantasma (`teclas_log.ps1 -tragar 1` con 0 eventos no inyectados).
- [ ] **Paso 3:** versión **2.0.0**: empaquetar, instalar en silencio, comprobar ProductVersion 2.0.0, `gh release create v2.0.0`, borrar el release anterior, correr `publicar.js yokeyz-pc` y hacer commit, push y PR.
- [ ] **Paso 4:** roadmap: `node D:/Trabajos/Proyectos/roadmap/estado.js paso yokeyz "v2.0: universal"`.

---

## Qué es difícil o de pago

- **Hardware para probar:** el usuario solo tiene el R85HE. VIA, LampArray y OpenRGB se verifican con simuladores y pruebas unitarias. Un teclado VIA barato (unos 30–50 USD, cualquiera con «VIA compatible») permitiría la prueba real de la Fase 2.
- **Wooting y teclados magnéticos de otras marcas:** su configuración de actuación no tiene API pública. Solo se cubren sus luces con OpenRGB o LampArray.
- **Razer, Corsair y Logitech** sin OpenRGB ni Dynamic Lighting: sus SDK propios exigen tener instalados Synapse, iCUE o G HUB. Queda fuera de este plan.
- **LampArray en segundo plano** puede exigir empaquetar la app como MSIX (lo resuelve el spike de la Tarea 8).
