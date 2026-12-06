using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net.Http;
using System.Text.Json;
using System.Threading.Tasks;

static class Actualizador
{
    const string Base = "https://raw.githubusercontent.com/yokyznt/apps/main/";

    public static void Iniciar(string id, Action? alSalir = null, int segundos = 15, string argumentos = "")
    {
        _ = Task.Run(async () =>
        {
            await Task.Delay(TimeSpan.FromSeconds(segundos));
            while (true)
            {
                try { if (await Revisar(id, alSalir, argumentos)) return; } catch { }
                await Task.Delay(TimeSpan.FromHours(3));
            }
        });
    }

    public static async Task<bool> Revisar(string id, Action? alSalir, string argumentos = "")
    {
        using var http = new HttpClient { Timeout = TimeSpan.FromMinutes(10) };
        http.DefaultRequestHeaders.UserAgent.ParseAdd("actualizador-yokis");
        var json = await http.GetStringAsync(Base + id + ".json?t=" + DateTime.UtcNow.Ticks);
        using var doc = JsonDocument.Parse(json);
        var r = doc.RootElement;
        var nueva = Version.Parse(r.GetProperty("version").GetString()!);
        var actual = Actual();
        if (nueva <= actual) return false;
        var url = r.GetProperty("url").GetString()!;
        var args = r.TryGetProperty("args", out var a) ? a.GetString() ?? "" : "";
        var dir = Path.Combine(Path.GetTempPath(), "actualizador-" + id);
        if (Directory.Exists(dir)) Directory.Delete(dir, true);
        Directory.CreateDirectory(dir);
        var archivo = Path.Combine(dir, Path.GetFileName(new Uri(url).LocalPath));
        await using (var s = await http.GetStreamAsync(url))
        await using (var f = File.Create(archivo)) await s.CopyToAsync(f);
        if (r.TryGetProperty("tam", out var t) && t.GetInt64() > 0 && new FileInfo(archivo).Length != t.GetInt64()) return false;
        var exe = Environment.ProcessPath!;
        var carpeta = AppContext.BaseDirectory.TrimEnd('\\');
        var pid = Environment.ProcessId;
        var relanzar = argumentos.Length > 0 ? $"Start-Process '{exe}' -ArgumentList '{argumentos.Replace("'", "''")}'" : $"Start-Process '{exe}'";
        string ps;
        if (archivo.EndsWith(".zip", StringComparison.OrdinalIgnoreCase))
        {
            var ex = Path.Combine(dir, "x");
            ZipFile.ExtractToDirectory(archivo, ex);
            ps = $"Wait-Process -Id {pid} -Timeout 60 -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 800; robocopy '{ex}' '{carpeta}' /E /R:5 /W:1 /NFL /NDL /NJH /NJS | Out-Null; {relanzar}";
        }
        else
        {
            ps = $"Wait-Process -Id {pid} -Timeout 60 -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 800; Start-Process '{archivo}' {(args.Length > 0 ? $"-ArgumentList '{args.Replace("'", "''")}' " : "")}-Wait; if (Test-Path '{exe}') {{ {relanzar} }}";
        }
        Process.Start(new ProcessStartInfo("powershell.exe", $"-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command \"{ps.Replace("\"", "\\\"")}\"")
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            WindowStyle = ProcessWindowStyle.Hidden,
        });
        if (alSalir != null) alSalir(); else Environment.Exit(0);
        return true;
    }

    static Version Actual()
    {
        var v = System.Reflection.Assembly.GetEntryAssembly()?.GetName().Version ?? new Version(0, 0);
        return new Version(v.Major, v.Minor, Math.Max(0, v.Build));
    }
}
