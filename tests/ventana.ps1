$ErrorActionPreference = "Continue"
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class W {
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
}
"@
$S = $env:TMPDIR_W
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = "--remote-debugging-port=9333"
$p = Start-Process "bin\Debug\net10.0-windows10.0.22621.0\Yokeyz.exe" -ArgumentList "--prueba","--pasivo","--at","300,-1000" -PassThru
Start-Sleep 9
$p.Refresh()
$h = $p.MainWindowHandle
$st = [W]::GetWindowLong($h, -16)
"caption=$(($st -band 0xC00000) -eq 0xC00000) sizebox=$(($st -band 0x40000) -ne 0) appwindow_taskbar=$((([W]::GetWindowLong($h, -20)) -band 0x80) -eq 0)"
& powershell -File "C:\Users\yokis\AppData\Local\hermes\skills\proyectos-yokis\scripts\shot_monitor.ps1" -out "$S\yk1.png" -x 290 -y -1010 -w 1300 -h 840
"max_antes=$([W]::IsZoomed($h))"
Set-Content "$S\pasos.txt" "document.querySelector('[data-ventana=max]').click(); 'ok'`n;;`n#sleep 1`n;;`ndocument.documentElement.classList.contains('max')`n;;`ndocument.querySelector('[data-ventana=max]').click(); 'ok'`n;;`n#sleep 1`n;;`ndocument.querySelector('[data-ventana=min]').click(); 'ok'"
& uv run --no-project --with websockets python "C:\Users\yokis\AppData\Local\hermes\skills\proyectos-yokis\scripts\cdp_app.py" "$S\pasos.txt" 9333 yokeyz 2>$null | Select-Object -Last 6
Start-Sleep 1
"minimizada=$([W]::IsIconic($h))"
[W]::ShowWindow($h, 9) | Out-Null
Start-Sleep 1
"restaurada=$(-not [W]::IsIconic($h)) zoomed=$([W]::IsZoomed($h))"
Stop-Process -Id $p.Id -Force
