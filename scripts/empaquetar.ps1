$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$version = '2.0.1'
$dist = Join-Path $raiz 'dist'
$carpeta = Join-Path $dist 'Yokeyz'
$iscc = @("$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe", "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe", "$env:ProgramFiles\Inno Setup 6\ISCC.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { throw 'Falta Inno Setup 6: winget install --id JRSoftware.InnoSetup -e' }

Remove-Item $dist -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $dist | Out-Null

& dotnet publish (Join-Path $raiz 'Yokeyz.csproj') -c Release -p:Distribucion=true -o $carpeta -nologo -v q | Out-Null
if (-not (Test-Path (Join-Path $carpeta 'Yokeyz.exe'))) { throw 'No se pudo compilar Yokeyz' }
Get-ChildItem $carpeta -Filter *.pdb -Recurse | Remove-Item -Force
Get-ChildItem $carpeta -Filter *.xml | Remove-Item -Force

$leeme = @"
YOKEYZ $version
Personaliza tu teclado: luces, pintar teclas, animaciones, reasignar teclas,
macros, Rapid Trigger y ajustes, segun lo que permita tu teclado.

COMO ABRIR
  Doble clic en Yokeyz.exe (no hace falta instalar nada).

REQUISITOS
  Windows 10 u 11 de 64 bits y Microsoft Edge WebView2 (ya viene en Windows 11).
  Si no abre, instala WebView2: https://go.microsoft.com/fwlink/p/?LinkId=2124703

TECLADOS
  Yokeyz detecta tu teclado y muestra solo lo que se puede cambiar:
  RongYuan (Attack Shark, Akko, MonsGeek...): todo.
  QMK con VIA o Vial: luces, teclas, macros y respaldos.
  Windows Dynamic Lighting y OpenRGB: luces tecla por tecla.
  Cualquier otro: reasignar teclas y macros por software.

Antes de cada cambio importante Yokeyz guarda un respaldo en
%LOCALAPPDATA%\Yokeyz\respaldos (se restaura desde Ajustes).

https://github.com/yokyznt/yokeyz
"@
Set-Content -Path (Join-Path $carpeta 'LEEME.txt') -Value $leeme -Encoding UTF8

$zip = Join-Path $dist "Yokeyz-$version-portable.zip"
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($carpeta, $zip, [IO.Compression.CompressionLevel]::Optimal, $true)

if (-not (Test-Path $zip)) { throw 'No se pudo crear el zip' }

& $iscc /Q (Join-Path $raiz 'instalador\yokeyz.iss') | Out-Null
$setup = Join-Path $dist "Yokeyz-$version-Setup.exe"
if (-not (Test-Path $setup)) { throw 'Inno Setup no generó el instalador' }

Get-ChildItem $dist -File | ForEach-Object { '{0}  {1:N1} MB' -f $_.Name, ($_.Length / 1MB) }
