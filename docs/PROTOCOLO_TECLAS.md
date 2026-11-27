# Protocolo de teclas (RY5088 · Attack Shark R85HE)

Fuente: `docs/research/CommonKBRY5088.js` y `ref-linux/protocol/hid_protocol_core.js` (`MatrixUtils`, `mouseKeyTable`, `specialBasicFnc`, `specialGamepadKeyValue`, `MacroUtils`, `HidMapping`). **V** = verificado en el driver oficial. **I** = inferido de la capa Fn de fábrica del R85HE (no aparece en el driver).

Cada tecla vale 4 bytes `[tipo, b1, b2, b3]`.

## Tipos

| Tipo | Forma | Significado | |
|---|---|---|---|
| 0 | `[0, k1, k2, k3]` | Hasta 3 códigos HID a la vez. Tecla sola `[0,0,k,0]`. Modificador = su código HID (224 Ctrl, 225 Shift, 226 Alt, 227 Win, 228–231 derechos), **no** máscara de bits | V |
| 0 | `[0,0,0,0]`, `[0,0,3,0]` | Desactivada | V |
| 1 | `[1,0,c,x]` | Ratón: 240 izq, 241 der, 242 medio, 243 atrás, 244 adelante; 245 rueda (x=1 arriba, 255 abajo); 246 eje X y 247 eje Y (x=251 −5, 5 +5) | V |
| 2 | `[2,0,c,0]` | Sistema: 129 apagar, 130 suspender, 131 despertar | V |
| 3 | `[3,0,lo,hi]` | Consumer (u16 LE) | V |
| 6 | `[6,128,0,n]` | Micrófono (n=0) / abrir programa n | V |
| 8 | `[8,0,op,n]` | Perfil: op 1 +, 2 −, 3 ciclar, 4 ir al perfil n (0–3) | V |
| 9 | `[9,modo,n,0]` | Macro n (0–15). modo 0 repetir N veces, 1 `on_off` (alternar), 2 `touch_repeat` (mantener) | V |
| 10 | `[10,f,a,b]` | Funciones del teclado (tabla abajo) | V/I |
| 13 | `[13,f,x,0]` | Luz (tabla abajo) | V/I |
| 19 | `[19,3,n,0]` | Tecla de capa n (1–3); el driver las excluye de los modos magnéticos | V |
| 20 | `[20,0,op,0]` | DPI (solo ratones) | V |
| 21 / 255 | `[21,g,n,0]`, `[255,255,255,n]` | Gamepad (ejes, botones, cruceta) | V |
| 22 | `[22,n,k,0]` | Snap / control de retroceso (1–3 cambiar arma, 4/6/7 modos con arma k) | V |

El modo de repetición de macro lo guarda la **tecla** (`b1`); el número de veces va en la macro (u16 LE, bytes 0–1). La tabla de lectura del driver (`hidMacroTypeMapUiMacroType`) intercambia los nombres de 1 y 2; Yokeyz sigue lo que el driver **escribe** (Alternar→1, Mantener→2).

## Consumer (tipo 3)

| Código | Acción | Código | Acción |
|---|---|---|---|
| 0xE9 | Vol + | 0x183 | Reproductor |
| 0xEA | Vol − | 0x18A | Correo |
| 0xE2 | Silencio | 0x192 | Calculadora |
| 0xCD | Play/Pausa | 0x194 | Mi PC |
| 0xB5 | Siguiente | 0x221 | Buscar |
| 0xB6 | Anterior | 0x223 | Web inicio |
| 0xB7 | Detener | 0x224 | Web atrás |
| 0x6F / 0x70 | Brillo de pantalla + / − | 0x227 | Recargar |

## Funciones (tipo 10 y 13)

| Valor | Acción | |
|---|---|---|
| `10,1,0,0` / `10,1,1,0` | Fn / Fn derecha | V |
| `10,2,0,0` | Restablecer (Fn+Esc) | I |
| `10,3,0,0` | Bloquear Win (Fn+Win) | I |
| `10,5,s,0` | Modo de sistema s (0 Win, 1 Mac) (Fn+S / Fn+A) | I |
| `10,9,0,0` | Luz on/off (`LEDONOFF`) | V |
| `10,12,0,0` | Ahorro de energía (`Powersave`, Fn+]) | V |
| `10,13,0,0` | Bloqueo de Fn | V |
| `10,14,0,0`, `10,15,0,0` | Perilla: volumen ↔ brillo | V |
| `10,24,k1,k2` | Atajo de 2 teclas (Fn+F4 = Win+Tab) | V/I |
| `13,1,0,0` | Siguiente efecto (Fn+\\) | I |
| `13,2,1,0` / `13,2,2,0` | Brillo + / − (Fn+↑/↓) | V |
| `13,3,1,0` / `13,3,2,0` | Velocidad − / + (Fn+← / →) | I |
| `13,5,x,0` | Color (Fn+Enter) | I |
| `13,8,0..3,0` | Barra de luz: efecto, +, −, color (Fn+C/Z/X/V) | I |

## Paquetes de escritura

Todos con checksum Bit7: `b[7] = 255 − (Σ b[0..6] & 255)`, relleno a 64 bytes.

| Comando | Bytes |
|---|---|
| Tecla `0x0A` | `[0x0A, perfil, índice(≤127), 0, 0, 1, capa, ck, v0, v1, v2, v3]` |
| Fn `0x10` | `[0x10, so(0 Win,1 Mac,2 Android,3 iOS), perfil, índice, 0, 0, 0, ck, v0..v3]` |
| Macro `0x0B` | por página p de 56 bytes: `[0x0B, n, p, 56, último, 0, 0, ck, datos[p·56 … +56]]`, páginas = bloques de 56 no nulos (máx. 5) |
| Magnético simple `0x65` | `[0x65, sub, 0, índice, último, 0, 0, ck, datos]`; orden: 7 modo, luego 0, 1, 6, 2, 3 (solo con RT), 4, 8, 5, 251 |
| SnapTap | `7(i)`, `7(j)`, `9(i)=j`, `9(j)=i` (este último con `último=1`) |

Lectura: tecla `[0x8A, perfil, 255, página, capa]`, Fn `[0x90, so, perfil, 255, página]` (8 páginas), macro `[0x8B, n, página]` hasta 4 páginas o 4 ceros seguidos.

### Datos de macro

`[rep_lo, rep_hi]` y luego por evento `código, r`: código 4–239 HID, 240–244 botones del ratón; `r` = retraso (1–127 ms) con bit 7 = pulsar. Si el retraso > 127: `código, 0x80 (pulsar) o 0x00 (soltar), lo, hi`. Movimiento del ratón: `249, r, dx, dy[, lo, hi]`. Fin = 4 ceros.
