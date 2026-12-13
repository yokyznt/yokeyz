using System.Runtime.InteropServices;
using System.Text.Json;

namespace Yokeyz;

static class Program
{
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);

    [STAThread]
    static int Main(string[] args)
    {
        int ip = Array.IndexOf(args, "--sonda");
        if (ip >= 0) return Sonda.Correr(ip + 1 < args.Length ? args[ip + 1] : "sonda.json");
        using var unico = new Mutex(true, args.Contains("--prueba") ? "Yokeyz.Prueba" : "Yokeyz.Unico", out bool nuevo);
        if (!nuevo)
        {
            foreach (var p in System.Diagnostics.Process.GetProcessesByName("Yokeyz"))
            {
                if (p.Id == Environment.ProcessId || p.MainWindowHandle == IntPtr.Zero) continue;
                ShowWindow(p.MainWindowHandle, 9);
                SetForegroundWindow(p.MainWindowHandle);
            }
            return 0;
        }
        ApplicationConfiguration.Initialize();
        Application.Run(new Ventana(args));
        return 0;
    }
}

static class Sonda
{
    public static int Correr(string salida)
    {
        var res = new Dictionary<string, object?>();
        var tec = Teclado.Abrir();
        if (tec == null) { File.WriteAllText(salida, "{\"error\":\"sin teclado\"}"); return 1; }
        using var d = new Dispositivos.DispositivoRongYuan(tec);
        var t = d.Teclado;
        res["ruta"] = t.Ruta;
        res["pid"] = t.Pid;
        foreach (byte c in new byte[] { 0x8F, 0x80, 0x84, 0x87, 0x88, 0x83, 0x86, 0x89, 0x91, 0xE6 })
            res[c.ToString("X2")] = t.Pedir(new[] { c }) is { } r ? Convert.ToHexString(r[..24]) : null;
        var m = new Dictionary<string, Func<System.Text.Json.Nodes.JsonNode?, object?>>();
        d.Registrar(m);
        foreach (var (k, a) in new (string, string?)[] { ("estado", null), ("luces.leer", null), ("pintar.leer", "{\"capa\":0}"), ("teclas.leer", "{\"capa\":0}"), ("fn.leer", "{\"so\":0}"), ("macros.leer", "{\"n\":0}"), ("mag.leer", null), ("ajustes.leer", null), ("anim.limites", null) })
        {
            try { res[k] = m[k](a == null ? null : System.Text.Json.Nodes.JsonNode.Parse(a)); }
            catch (Exception e) { res[k] = "ERROR " + e.Message; }
        }
        File.WriteAllText(salida, JsonSerializer.Serialize(res, new JsonSerializerOptions { WriteIndented = true }));
        return 0;
    }
}
