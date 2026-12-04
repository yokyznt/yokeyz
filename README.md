<p align="center">
  <img src="docs/banner.png" alt="Yokeyz" width="100%">
</p>

<p align="center">
  <b>Personaliza al 100 % tu teclado magnético Attack Shark R85HE.</b><br>
  Sin el programa oficial, sin cuentas, sin internet.
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/badge/descargar-v1.0.0-000000?style=for-the-badge&labelColor=d71921" alt="Descargar"></a>
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-000000?style=for-the-badge" alt="Windows 10 y 11">
  <img src="https://img.shields.io/badge/.NET-10-000000?style=for-the-badge" alt=".NET 10">
</p>

<p align="center">
  <img src="docs/capturas/inicio-oscuro.png" alt="Inicio de Yokeyz" width="100%">
</p>

## Qué hace

| | |
|---|---|
| **Escenas** | 24 combinaciones de luz listas (Gaming, Calma, Fiesta, Trabajo). Un toque y cambian el teclado y la barra trasera. Guarda las tuyas o pulsa *Sorpréndeme*. |
| **Luces** | Los 20 efectos del firmware con color, velocidad, brillo y dirección, más la barra de luz trasera. La vista previa imita lo que hace el teclado. |
| **Pintar** | Un color por tecla con pincel, relleno, gotero y degradados. Cinco imágenes guardadas en el teclado. |
| **En vivo** | Las luces siguen tu música o el color de tu pantalla. |
| **Teclas** | Reasigna cualquier tecla en cada capa y en Fn: combinaciones, multimedia, ratón, perfiles, funciones de luz. Graba macros. |
| **Magnético** | Punto de activación de 0.1 a 3.4 mm, Rapid Trigger, zonas muertas, DKS, Mod-Tap, Toggle y SnapTap por tecla. Profundidad en vivo y calibración. |
| **Ajustes** | Polling hasta 8000 Hz, antirrebote, reposo y respaldos automáticos antes de cada cambio. |

<table>
  <tr>
    <td><img src="docs/capturas/escenas-oscuro.png" alt="Escenas"></td>
    <td><img src="docs/capturas/luces-oscuro.png" alt="Luces"></td>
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

1. Descarga **`Yokeyz-1.0.0-Setup.exe`** de [Releases](../../releases/latest) y ábrelo. No pide permisos de administrador.
2. Conecta el R85HE por cable y abre Yokeyz.

¿Prefieres no instalar nada? Descarga **`Yokeyz-1.0.0-portable.zip`**, descomprímelo y abre `Yokeyz.exe`.

**Requisitos:** Windows 10 u 11 de 64 bits y Microsoft Edge WebView2 (ya viene en Windows 11; el instalador avisa si falta).

> Si Windows SmartScreen muestra «Windows protegió tu PC», pulsa **Más información → Ejecutar de todas formas**. El programa no está firmado.

## Compatibilidad

Hecho y probado con el **Attack Shark R85HE** (`VID 3151 · PID 5029`, firmware RongYuan RY5088 5.11). Otros teclados RY5088 de Akko, MonsGeek o Attack Shark comparten protocolo, pero pueden tener otra distribución y otros efectos.

Lo que el firmware del R85HE **no** permite, y por eso no está: animaciones propias guardadas en el teclado y los efectos Tren y Fuegos artificiales.

## Compilar

```powershell
dotnet build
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

## Créditos

Protocolo documentado por [monsgeek-akko-linux](https://github.com/echtzeit-solutions/monsgeek-akko-linux). Tipografía [Doto](https://github.com/oliverlalan/Doto) (SIL OFL 1.1) y [Geist](https://vercel.com/font). Estética inspirada en Nothing.

Yokeyz no está afiliado a Attack Shark, RongYuan ni Nothing.
