# Plan Yokeyz

## Etapa 1 — Base
- [x] Identificar el protocolo del R85HE (RongYuan RY5088, id 3123)
- [x] Transporte HID en C# probado con el teclado
- [x] Contrato UI ⇄ C# y datos del modelo
- [ ] Ventana WebView2 con puente RPC
- [ ] Instalador con accesos en Inicio y escritorio

## Etapa 2 — Luces y animaciones
- [ ] Efectos de luz principal y barra trasera
- [ ] Pintar teclas (5 capas)
- [ ] Motor de animaciones con generadores
- [ ] Editor de cuadros e importar GIF/imagen/video
- [ ] Subir animaciones al teclado
- [ ] Música y sincronía con pantalla en vivo

## Etapa 3 — Teclas y magnético
- [ ] Reasignar teclas por capa y capa Fn
- [ ] Macros
- [ ] Actuación, Rapid Trigger y zonas muertas por tecla
- [ ] DKS, Mod-Tap, Toggle y SnapTap
- [ ] Profundidad en vivo y calibración

## Etapa 4 — Ajustes
- [ ] Polling, sueño y opciones
- [ ] Respaldos y restaurar

## Etapa 5 — Universal (2.0)
- [x] Capacidades por teclado: la UI muestra solo lo que soporta (1.5)
- [x] QMK VIA/Vial: luces, teclas por capa, macros y respaldos (1.6)
- [x] Windows Dynamic Lighting y OpenRGB (1.7)
- [x] Modo básico por software para teclados sin protocolo (1.8)
- [x] Detección automática, selector solo con 2+ teclados, licencia MIT y SHA-256 (2.0)
- [x] Compilación pública en GitHub Actions
- [ ] Probar VIA, Dynamic Lighting y OpenRGB con teclados reales
