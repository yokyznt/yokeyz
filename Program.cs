using System.Text.Json;

namespace YokisKeys;

static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        int ip = Array.IndexOf(args, "--sonda");
        if (ip >= 0) return Sonda.Correr(ip + 1 < args.Length ? args[ip + 1] : "sonda.json");
        ApplicationConfiguration.Initialize();
        Application.Run(new Form { Text = "YokisKeys" });
        return 0;
    }
}

static class Sonda
{
    public static int Correr(string salida)
    {
        var res = new Dictionary<string, object?>();
        using var t = Teclado.Abrir();
        if (t == null) { File.WriteAllText(salida, "{\"error\":\"sin teclado\"}"); return 1; }
        res["ruta"] = t.Ruta;
        res["pid"] = t.Pid;
        foreach (byte c in new byte[] { 0x8F, 0x80, 0x84, 0x87, 0x88, 0x83, 0x86, 0x89, 0x91, 0xE6 })
            res[c.ToString("X2")] = t.Pedir(new[] { c }) is { } r ? Convert.ToHexString(r[..24]) : null;
        File.WriteAllText(salida, JsonSerializer.Serialize(res, new JsonSerializerOptions { WriteIndented = true }));
        return 0;
    }
}
