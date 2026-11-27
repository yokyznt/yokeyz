param([string]$Destino = "$env:LOCALAPPDATA\Programs\YokisKeys")
$ErrorActionPreference = 'Continue'
$raiz = Split-Path $PSScriptRoot -Parent
Remove-Item "$raiz\publish" -Recurse -Force -EA 0
dotnet publish "$raiz\YokisKeys.csproj" -c Release -r win-x64 --self-contained false -o "$raiz\publish" -nologo -v q | Out-Null
if (-not (Test-Path "$raiz\publish\YokisKeys.exe")) { "No se pudo compilar"; exit 1 }
New-Item -ItemType Directory -Force $Destino | Out-Null
Get-ChildItem $Destino -Recurse -Filter "*.viejo" -EA 0 | Remove-Item -Force -EA 0
$origen = "$raiz\publish"
$fallidos = 0
foreach ($f in Get-ChildItem $origen -Recurse -File) {
    $rel = $f.FullName.Substring($origen.Length + 1)
    $dst = Join-Path $Destino $rel
    New-Item -ItemType Directory -Force (Split-Path $dst) | Out-Null
    try {
        Copy-Item $f.FullName $dst -Force -ErrorAction Stop
    } catch {
        try {
            Rename-Item $dst ("{0}.{1}.viejo" -f (Split-Path $dst -Leaf), [DateTime]::Now.Ticks) -ErrorAction Stop
            Copy-Item $f.FullName $dst -Force -ErrorAction Stop
        } catch { $fallidos++ }
    }
}
if ($fallidos -gt 0) { "No se pudieron copiar $fallidos archivos" }
$sh = New-Object -ComObject WScript.Shell
$accesos = @(
    "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\YokisKeys.lnk",
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'YokisKeys.lnk')
)
foreach ($lnk in $accesos) {
    $s = $sh.CreateShortcut($lnk)
    $s.TargetPath = "$Destino\YokisKeys.exe"
    $s.WorkingDirectory = $Destino
    $s.IconLocation = "$Destino\YokisKeys.exe,0"
    $s.Description = 'Personaliza tu teclado Attack Shark'
    $s.Save()
}
"Instalado en $Destino"
