using System.Diagnostics;
using System.IO.Compression;

namespace Yokeyz.Dispositivos;

static class ServidorOpenRgb
{
    public const string Url = "https://codeberg.org/OpenRGB/OpenRGB/releases/download/release_1.0/OpenRGB_1.0_Windows_64_81bbe18.zip";
    public static readonly string Carpeta = Path.Combine(Ventana.Carpeta, "openrgb");
    static Process? propio;
    static volatile bool descargando;
    static volatile int progreso;
    static volatile string? error;
    static DateTime ultimoArranque = DateTime.MinValue;

    public static string? Ruta()
    {
        try
        {
            if (Directory.Exists(Carpeta))
            {
                var p = Directory.EnumerateFiles(Carpeta, "OpenRGB.exe", SearchOption.AllDirectories).FirstOrDefault();
                if (p != null) return p;
            }
        }
        catch { }
        foreach (var b in new[] { Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.ProgramFilesX86 })
        {
            var p = Path.Combine(Environment.GetFolderPath(b), "OpenRGB", "OpenRGB.exe");
            if (File.Exists(p)) return p;
        }
        return null;
    }

    public static object Estado() => new
    {
        activo = ControladorOpenRgb.Activo(),
        instalado = Ruta() != null,
        descargando,
        progreso,
        error
    };

    public static bool Arrancar()
    {
        if (propio is { HasExited: false }) return true;
        if (DateTime.Now - ultimoArranque < TimeSpan.FromSeconds(30)) return false;
        ultimoArranque = DateTime.Now;
        if (ControladorOpenRgb.Activo()) return true;
        var exe = Ruta();
        if (exe == null) return false;
        try
        {
            propio = Process.Start(new ProcessStartInfo(exe, "--server --server-port " + ControladorOpenRgb.Puerto)
            {
                UseShellExecute = false,
                CreateNoWindow = true,
                WindowStyle = ProcessWindowStyle.Hidden,
                WorkingDirectory = Path.GetDirectoryName(exe)!
            });
            return true;
        }
        catch { return false; }
    }

    public static void Instalar()
    {
        if (descargando) return;
        descargando = true;
        progreso = 0;
        error = null;
        Task.Run(async () =>
        {
            var zip = Path.Combine(Path.GetTempPath(), "yokeyz-openrgb.zip");
            try
            {
                using var http = new HttpClient { Timeout = TimeSpan.FromMinutes(10) };
                http.DefaultRequestHeaders.UserAgent.ParseAdd("Yokeyz");
                using var r = await http.GetAsync(Url, HttpCompletionOption.ResponseHeadersRead);
                r.EnsureSuccessStatusCode();
                long total = r.Content.Headers.ContentLength ?? 22_000_000;
                await using (var o = File.Create(zip))
                await using (var s = await r.Content.ReadAsStreamAsync())
                {
                    var b = new byte[81920];
                    long n = 0;
                    int k;
                    while ((k = await s.ReadAsync(b)) > 0)
                    {
                        await o.WriteAsync(b.AsMemory(0, k));
                        n += k;
                        progreso = (int)Math.Min(99, n * 100 / total);
                    }
                }
                var tmp = Carpeta + ".nuevo";
                if (Directory.Exists(tmp)) Directory.Delete(tmp, true);
                ZipFile.ExtractToDirectory(zip, tmp);
                if (Directory.Exists(Carpeta)) Directory.Delete(Carpeta, true);
                Directory.Move(tmp, Carpeta);
                progreso = 100;
                ultimoArranque = DateTime.MinValue;
                Arrancar();
            }
            catch (Exception e) { error = "No se pudo descargar OpenRGB: " + e.Message; }
            finally
            {
                try { File.Delete(zip); } catch { }
                descargando = false;
            }
        });
    }

    public static void Cerrar()
    {
        try { if (propio is { HasExited: false }) propio.Kill(true); } catch { }
        propio = null;
    }

    public static List<object> Desconocidos(IEnumerable<Candidato> conocidos)
    {
        var usados = conocidos.Where(c => c.Vid != 0).Select(c => (c.Vid, c.Pid)).ToHashSet();
        return Nativo.ListarTodo()
            .Where(x => x.Up == 0x01 && x.U == 0x06 && x.Vid != 0 && !usados.Contains((x.Vid, x.Pid)) && !Teclado.Vids.Contains(x.Vid) && !x.Producto.Contains("mouse", StringComparison.OrdinalIgnoreCase))
            .GroupBy(x => (x.Vid, x.Pid))
            .Select(g => (object)new { vid = g.Key.Vid.ToString("x4"), pid = g.Key.Pid.ToString("x4"), nombre = g.Select(x => x.Producto).FirstOrDefault(p => p.Length > 0) ?? "Teclado USB" })
            .ToList();
    }
}
