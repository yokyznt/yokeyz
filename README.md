<p align="center">
  <img src="docs/banner.png" alt="Yokeyz" width="100%">
</p>

<p align="center">
  <b>Personaliza tu teclado: RongYuan (Attack Shark, Akko, MonsGeek y 900 más), QMK con VIA/Vial, Dynamic Lighting, OpenRGB o cualquier otro por software.</b><br>
  Sin el programa oficial, sin cuentas, sin internet.
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/badge/descargar-v2.2.0-000000?style=for-the-badge&labelColor=d71921" alt="Descargar"></a>
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-000000?style=for-the-badge" alt="Windows 10 y 11">
  <img src="https://img.shields.io/badge/.NET-10-000000?style=for-the-badge" alt=".NET 10">
</p>

<p align="center">
  <img src="docs/capturas/escenas-oscuro.png" alt="Luces de Yokeyz" width="100%">
</p>

## Qué hace

| | |
|---|---|
| **Luces** | Dos pestañas. *Efectos*: más de 60, separados en **Pasivos** (siempre se mueven solos, incluye 21 animaciones de color como Latido, Policía, Vela o Tormenta), **Reactivos** (se encienden al apretar teclas) y **Con tu PC** (siguen la música que suena o copian el color de tu pantalla). Un toque y cambian el teclado y la barra trasera; a un lado ajustas brillo, velocidad, dirección y color. También creas tus propias animaciones eligiendo colores, duración y transición. *Pintar*: un color por tecla con pincel, relleno, gotero y degradados. |
| **Teclas** | *Reasignar*: cualquier tecla en cada capa y en Fn, macros, multimedia y ratón. *Magnético*: punto de activación, Rapid Trigger, DKS, Mod-Tap, Toggle, SnapTap y calibración (solo en teclados de efecto Hall). |
| **Ajustes** | Polling hasta 8000 Hz, antirrebote, reposo, respaldos automáticos y **Evitar teclas fantasma**, que Yokeyz deja encendido: sin él, los teclados magnéticos con actuación muy baja (0.1 mm) se pulsan solos al cambiar las luces. El perfil activo (1–4) se cambia desde la barra lateral. |

<table>
  <tr>
    <td><img src="docs/capturas/escenas-claro.png" alt="Efectos en tema claro"></td>
    <td><img src="docs/capturas/pintar-oscuro.png" alt="Pintar"></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/magnetico-oscuro.png" alt="Magnético"></td>
    <td><img src="docs/capturas/teclas-oscuro.png" alt="Teclas"></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/pintar-claro.png" alt="Pintar en tema claro"></td>
    <td><img src="docs/capturas/ajustes-claro.png" alt="Ajustes en tema claro"></td>
  </tr>
</table>

## Instalar

1. Descarga **`Yokeyz-2.2.0-Setup.exe`** de [Releases](../../releases/latest) y ábrelo. No pide permisos de administrador.
2. Conecta tu teclado por cable y abre Yokeyz. Lo reconoce solo y dibuja su distribución.

¿Prefieres no instalar nada? Descarga **`Yokeyz-2.2.0-portable.zip`**, descomprímelo y abre `Yokeyz.exe`.

**Requisitos:** Windows 10 u 11 de 64 bits y Microsoft Edge WebView2 (ya viene en Windows 11; el instalador avisa si falta).

> Si Windows SmartScreen muestra «Windows protegió tu PC», pulsa **Más información → Ejecutar de todas formas**. El programa no está firmado.

## ¿Funciona con mi teclado?

| Familia | Cómo se detecta | Qué controla |
|---|---|---|
| **RongYuan** (Attack Shark, Akko, MonsGeek, VKMS, Ajazz…) | USB `3151`/`320F`… | Todo: luces, pintar, animaciones, teclas por capa y Fn, macros, magnético, ajustes y respaldos |
| **QMK con VIA o Vial** (Keychron, GMMK Pro, Vial…) | Interfaz HID `FF60:61`; el mapa se lee del teclado (Vial), de usevia.app o lo importas | Luces del firmware, teclas por capa, macros y respaldos |
| **Windows Dynamic Lighting** | Teclados LampArray de Windows 11 | Pintar tecla por tecla, color, brillo y animaciones (con Yokeyz al frente) |
| **OpenRGB** (Razer, Corsair, Logitech, SteelSeries…) | Servidor SDK de OpenRGB en `127.0.0.1:6742` | Pintar, color, brillo y animaciones |
| **Modo básico** | Solo si no se detecta ningún teclado compatible | Reasignar teclas, combos y macros por software mientras Yokeyz está abierto |

Yokeyz elige solo el teclado que tienes conectado. Si hay varios, aparece un selector en la barra lateral.

## Compatibilidad

Yokeyz detecta el teclado al conectarlo y se adapta a él: dibuja su distribución, muestra solo los efectos de luz que trae su firmware, esconde la barra de luz si no tiene y la página **Magnético** si no es de efecto Hall.

- **917 teclados** con chip RongYuan (RY5088, RY1086 y similares), de **Attack Shark, Akko, MonsGeek, VKMS, Ajazz, YUNZII, Womier, Epomaker** y otras marcas que usan el mismo driver web.
- Probado a fondo en el **Attack Shark R85HE** (`3151:5029`, firmware 5.11). En los demás la distribución y los efectos salen del catálogo oficial del fabricante; si algo no coincide, abre un *issue* con el modelo.
- Si tu teclado no está en el catálogo, Yokeyz lo abre igual con la distribución del R85HE.

Límites del firmware (no de Yokeyz): muchos modelos no guardan animaciones propias dentro del teclado, por eso las animaciones de color y los efectos **Con tu PC** necesitan la app abierta.

## Compilar

```powershell
dotnet build
python scripts/dispositivos.py
powershell -ExecutionPolicy Bypass -File scripts/empaquetar.ps1
```

El segundo comando deja en `dist/` el instalador (Inno Setup 6) y el `.zip` portátil, ambos autocontenidos: tus amigos no necesitan instalar .NET.

```
Hid.cs          transporte HID (feature reports de 64 bytes)
Luces.cs        efectos, barra trasera e imágenes por tecla
Teclas.cs       capas, Fn y macros
Magnetico.cs    actuación, Rapid Trigger, DKS, SnapTap
EnVivo.cs       música y color de pantalla
Ajustes.cs      polling, reposo y respaldos
ui/             interfaz HTML/CSS/JS dentro de WebView2
```

Pruebas: `node --test tests/anim.test.js` y `tests/teclas` (paquetes idénticos byte a byte a los del driver oficial).

## Código abierto

Todo el código de Yokeyz está en este repositorio bajo licencia [MIT](LICENSE): cualquiera puede leerlo, compilarlo y comprobar qué hace.

- **Sin telemetría ni cuentas.** Solo se conecta a internet para buscar actualizaciones en GitHub y, en teclados VIA, para descargar el mapa del teclado desde usevia.app.
- **Verifica tu descarga.** Cada release trae el SHA-256 de sus archivos. En PowerShell: `Get-FileHash .\Yokeyz-2.2.0-Setup.exe`.
- **Análisis de VirusTotal** del instalador 2.0.1: **0 de 68 antivirus lo detectan** ([ver reporte](https://www.virustotal.com/gui/file/f588277ecb2c5c0895ba83631f93327e5f7e9dea791f0c83568699a5d976a9d3)).
- **Compilado en público:** cada release se construye también en [GitHub Actions](https://github.com/yokyznt/yokeyz/actions) y trae `SHA256-github.txt`.
- **Compílalo tú mismo** con los pasos de abajo y obtendrás el mismo programa.
- El aviso de SmartScreen aparece porque el programa no tiene firma de pago, no porque tenga algo malo.

## Créditos

Protocolo documentado por [monsgeek-akko-linux](https://github.com/echtzeit-solutions/monsgeek-akko-linux). Tipografía [Doto](https://github.com/oliverlalan/Doto) (SIL OFL 1.1) y [Geist](https://vercel.com/font). Estética inspirada en Nothing.

Teclados VIA: definiciones de [the-via/keyboards](https://github.com/the-via/keyboards), descargadas al usarse.

Yokeyz no está afiliado a Attack Shark, RongYuan, Keychron, OpenRGB ni Nothing.
