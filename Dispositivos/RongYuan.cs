using System.Text.Json.Nodes;

namespace Yokeyz.Dispositivos;

record ModeloCatalogo(int Id, string N, string C, ushort Vid, ushort Pid, bool Mag, int Capas, bool Lado, IReadOnlyList<int> Efectos, IReadOnlyList<int> Lateral);

static class Catalogo
{
    static Dictionary<int, ModeloCatalogo>? modelos;
    static readonly object bloqueo = new();

    public static string Archivo => Path.Combine(AppContext.BaseDirectory, "ui", "data", "dispositivos.json");

    static Dictionary<int, ModeloCatalogo> Todos()
    {
        lock (bloqueo)
        {
            if (modelos != null) return modelos;
            var res = new Dictionary<int, ModeloCatalogo>();
            try
            {
                var raiz = JsonNode.Parse(File.ReadAllText(Archivo))?["dispositivos"]?.AsObject();
                if (raiz != null)
                    foreach (var (k, v) in raiz)
                    {
                        if (v == null || !int.TryParse(k, out int id)) continue;
                        List<int> Lista(string c) => v[c]?.AsArray().Select(x => x!.GetValue<int>()).ToList() ?? new List<int>();
                        res[id] = new ModeloCatalogo(id, v["n"]?.GetValue<string>() ?? "", v["c"]?.GetValue<string>() ?? "",
                            (ushort)(v["vid"]?.GetValue<int>() ?? 0), (ushort)(v["pid"]?.GetValue<int>() ?? 0),
                            v["mag"]?.GetValue<bool>() ?? false, v["capas"]?.GetValue<int>() ?? 4, v["lado"]?.GetValue<bool>() ?? false,
                            Lista("efectos"), Lista("lateral"));
                    }
            }
            catch { }
            return modelos = res;
        }
    }

    public static ModeloCatalogo? Modelo(int id) => Todos().TryGetValue(id, out var m) ? m : null;

    public static ModeloCatalogo? PorVidPid(ushort vid, ushort pid)
    {
        var l = Todos().Values.Where(m => m.Vid == vid && m.Pid == pid).Take(2).ToList();
        return l.Count == 1 ? l[0] : null;
    }
}

sealed class ControladorRongYuan : IControlador
{
    public string Familia => "rongyuan";

    public static string ClaveDe(ushort vid, ushort pid) => $"rongyuan:{vid:x4}:{pid:x4}";

    public IEnumerable<Candidato> Buscar()
    {
        foreach (var g in Teclado.Candidatos())
        {
            var m = Catalogo.PorVidPid(g.Vid, g.Pid);
            var nombre = m != null ? string.Join(" ", new[] { m.C, m.N }.Where(s => s.Length > 0)) : $"Teclado RongYuan {g.Vid:X4}:{g.Pid:X4}";
            yield return new Candidato(Familia, ClaveDe(g.Vid, g.Pid), nombre, g.Vid, g.Pid);
        }
    }

    public IDispositivo? Abrir(Candidato c)
    {
        var g = Teclado.Candidatos().FirstOrDefault(x => ClaveDe(x.Vid, x.Pid) == c.Clave);
        if (g == null) return null;
        var t = Teclado.Abrir(g);
        return t == null ? null : new DispositivoRongYuan(t, c);
    }
}

sealed class DispositivoRongYuan : IDispositivo
{
    public Teclado Teclado { get; }
    public Candidato Origen { get; }
    public Capacidades Caps { get; }
    readonly ModeloCatalogo? cat;

    public DispositivoRongYuan(Teclado t, Candidato? origen = null)
    {
        Teclado = t;
        cat = Catalogo.Modelo(t.Id);
        var nombre = cat != null ? string.Join(" ", new[] { cat.C, cat.N }.Where(s => s.Length > 0)) : "Teclado RongYuan " + t.Id;
        Origen = (origen ?? new Candidato("rongyuan", ControladorRongYuan.ClaveDe(t.Vid, t.Pid), nombre, t.Vid, t.Pid)) with { Nombre = nombre };
        Caps = CapsDe(cat ?? Catalogo.Modelo(3123));
    }

    public static Capacidades CapsDe(ModeloCatalogo? m) => new(
        LucesFirmware: true, LucesPorTecla: true, LucesStream: true, Lateral: m?.Lado ?? true, Reasignar: true,
        Capas: m?.Capas ?? 4, Fn: true, Macros: true, Magnetico: m?.Mag ?? true, Ajustes: true, Respaldos: true,
        Efectos: m?.Efectos ?? Array.Empty<int>(), Teclas: null);

    public object Modelo()
    {
        var r = cat ?? Catalogo.Modelo(3123);
        return new
        {
            familia = "rongyuan",
            id = Teclado.Id,
            nombre = cat?.N ?? "Teclado " + Teclado.Id,
            modelo = cat != null ? string.Join(" ", new[] { cat.C, cat.N }.Where(s => s.Length > 0)) : "Teclado RongYuan " + Teclado.Id,
            magnetico = Caps.Magnetico,
            barra = Caps.Lateral,
            efectos = Caps.Efectos,
            lateral = r?.Lateral ?? Array.Empty<int>(),
            capas = Caps.Capas,
            caps = Caps
        };
    }

    public void Registrar(Dictionary<string, Func<JsonNode?, object?>> m) => Modulos.Registrar(m, () => Teclado);

    public void Dispose() => Teclado.Dispose();
}
