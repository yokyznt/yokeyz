using System.Text.Json.Nodes;

namespace Yokeyz.Dispositivos;

static class ViaDefiniciones
{
    public static string Carpeta => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yokeyz", "via");
    public static string Cache(ushort vid, ushort pid) => Path.Combine(Carpeta, $"{vid:x4}_{pid:x4}.json");
    public static string Url(ushort vid, ushort pid) => $"https://usevia.app/definitions/v3/{(uint)(vid << 16 | pid)}.json";
    static readonly HttpClient http = new() { Timeout = TimeSpan.FromSeconds(4) };

    public static JsonObject? Obtener(ushort vid, ushort pid, ViaProtocolo? p)
    {
        if (p != null) { var v = Vial(p); if (Valida(v)) { Guardar(vid, pid, v!); return v; } }
        try { var c = JsonNode.Parse(File.ReadAllText(Cache(vid, pid))) as JsonObject; if (Valida(c)) return c; } catch { }
        try
        {
            var txt = http.GetStringAsync(Url(vid, pid)).GetAwaiter().GetResult();
            var d = JsonNode.Parse(txt) as JsonObject;
            if (Valida(d)) { Guardar(vid, pid, d!); return d; }
        }
        catch { }
        return null;
    }

    public static bool Valida(JsonObject? d) =>
        d?["matrix"]?["rows"] != null && d["matrix"]?["cols"] != null && d["layouts"]?["keymap"] is JsonArray;

    public static void Guardar(ushort vid, ushort pid, JsonObject d)
    {
        Directory.CreateDirectory(Carpeta);
        File.WriteAllText(Cache(vid, pid), d.ToJsonString());
    }

    public static JsonObject? Vial(ViaProtocolo p)
    {
        try
        {
            var id = p.Vial(0x00);
            if (ViaProtocolo.SinManejar(id)) return null;
            var t = p.Vial(0x01);
            int tam = BitConverter.ToInt32(t, 0);
            if (tam <= 0 || tam > 1 << 20) return null;
            var datos = new List<byte>(tam);
            for (uint b = 0; datos.Count < tam; b++)
            {
                var r = p.Vial(new byte[] { 0x02 }.Concat(BitConverter.GetBytes(b)).ToArray());
                datos.AddRange(r.Take(Math.Min(32, tam - datos.Count)));
            }
            var json = System.Text.Encoding.UTF8.GetString(Lzma.Descomprimir(datos.ToArray()));
            return JsonNode.Parse(json) as JsonObject;
        }
        catch { return null; }
    }
}
