using System.Text.Json.Nodes;

namespace Yokeyz.Dispositivos;

static class Distribucion
{
    public static readonly string[] Tamanos = { "100", "tkl", "60" };

    static readonly string[] Principal =
    {
        "53 30 31 32 33 34 35 36 37 38 39 45 46 42:2",
        "43:1.5 20 26 8 21 23 28 24 12 18 19 47 48 49:1.5",
        "57:1.75 4 22 7 9 10 11 13 14 15 51 52 40:2.25",
        "225:2.25 29 27 6 25 5 17 16 54 55 56 229:2.75",
        "224:1.25 227:1.25 226:1.25 44:6.25 230:1.25 231:1.25 101:1.25 228:1.25"
    };
    static readonly string[] Navegacion = { "73 74 75", "76 77 78", "", "_1 82", "80 81 79" };
    static readonly string[] Numerico = { "83 84 85 86", "95 96 97 87:1:2", "92 93 94", "89 90 91 88:1:2", "98:2 99" };

    static void Fila(List<TeclaFisica> l, string fila, double x, double y)
    {
        foreach (var t in fila.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            if (t[0] == '_') { x += double.Parse(t[1..], System.Globalization.CultureInfo.InvariantCulture); continue; }
            var p = t.Split(':');
            double an = p.Length > 1 ? double.Parse(p[1], System.Globalization.CultureInfo.InvariantCulture) : 1;
            double al = p.Length > 2 ? double.Parse(p[2], System.Globalization.CultureInfo.InvariantCulture) : 1;
            l.Add(new TeclaFisica(l.Count, x, y, an, al, int.Parse(p[0]), ""));
            x += an;
        }
    }

    public static List<TeclaFisica> Teclas(string tam)
    {
        var l = new List<TeclaFisica>();
        bool sesenta = tam == "60";
        double y0 = sesenta ? 0 : 1.25;
        if (!sesenta)
        {
            Fila(l, "41 _1 58 59 60 61 _0.5 62 63 64 65 _0.5 66 67 68 69", 0, 0);
            Fila(l, "70 71 72", 15.25, 0);
        }
        for (int f = 0; f < 5; f++)
        {
            Fila(l, sesenta && f == 0 ? Principal[0].Replace("53 30", "41 30") : Principal[f], 0, y0 + f);
            if (!sesenta) Fila(l, Navegacion[f], 15.25, y0 + f);
            if (tam == "100") Fila(l, Numerico[f], 18.5, y0 + f);
        }
        return l;
    }
}

sealed class ControladorGenerico : IControlador
{
    public string Familia => "generico";
    public const string Clave = "generico:0";
    public IEnumerable<Candidato> Buscar() => new[] { new Candidato(Familia, Clave, "Cualquier teclado (por software)", 0, 0) };
    public IDispositivo? Abrir(Candidato c) => new DispositivoGenerico(c, Path.Combine(Ventana.Carpeta, "datos", "generico.json"));
}

sealed class DispositivoGenerico : IDispositivo
{
    public const int Macros = 16;
    public const string Aviso = "El remapeo funciona mientras Yokeyz está abierto. Algunos juegos con anticheat ignoran las teclas simuladas.";
    readonly string ruta;
    readonly JsonObject datos;
    readonly List<TeclaFisica> teclas;
    readonly Dictionary<int, int> vkDeHid = new(), hidDeVk = new();
    public Candidato Origen { get; }
    public Capacidades Caps { get; }
    public bool Activar { get; init; } = true;

    public DispositivoGenerico(Candidato c, string ruta, bool activar = true)
    {
        Origen = c;
        this.ruta = ruta;
        Activar = activar;
        JsonObject? d = null;
        try { if (File.Exists(ruta)) d = JsonNode.Parse(File.ReadAllText(ruta)) as JsonObject; } catch { }
        datos = d ?? new JsonObject();
        datos["tam"] ??= "tkl";
        datos["mapa"] ??= new JsonObject();
        datos["macros"] ??= new JsonArray();
        var tam = datos["tam"]!.GetValue<string>();
        teclas = Distribucion.Teclas(Distribucion.Tamanos.Contains(tam) ? tam : "tkl");
        foreach (var (vk, hid) in Lampara.Teclas()) { vkDeHid.TryAdd(hid, vk); hidDeVk.TryAdd(vk, hid); }
        Caps = new Capacidades(false, false, false, false, true, 1, false, true, false, false, false, Array.Empty<int>(), teclas);
        Aplicar();
    }

    int[] Valor(int i)
    {
        var v = datos["mapa"]![i.ToString()]?.AsArray().Select(x => x!.GetValue<int>()).ToArray();
        return v is { Length: 4 } ? v : new[] { 0, 0, teclas[i].Hid, 0 };
    }

    public Dictionary<int, Accion> Mapa()
    {
        var r = new Dictionary<int, Accion>();
        for (int i = 0; i < teclas.Count; i++)
        {
            var v = Valor(i);
            if (!vkDeHid.TryGetValue(teclas[i].Hid, out int origen)) continue;
            if (v[0] == 0 && v[1] == 0 && v[2] == teclas[i].Hid && v[3] == 0) continue;
            if (v.All(x => x == 0)) r[origen] = new Accion("nada", Array.Empty<int>(), 0);
            else if (v[0] == 9) r[origen] = new Accion("macro", Array.Empty<int>(), v[2]);
            else if (v[0] == 0)
            {
                var vks = v.Skip(1).Where(x => x != 0).Select(h => vkDeHid.TryGetValue(h, out int k) ? k : 0).ToArray();
                if (vks.Length == 0 || vks.Contains(0)) continue;
                r[origen] = vks.Length == 1 ? new Accion("tecla", vks, 0) : new Accion("combo", vks, 0);
            }
        }
        return r;
    }

    List<IReadOnlyList<PasoMacro>> PasosMacros() => datos["macros"]!.AsArray().Select(m => (IReadOnlyList<PasoMacro>)(m?["eventos"]?.AsArray() ?? new JsonArray()).Select(e =>
        e?["tipo"]?.GetValue<string>() == "retraso" ? new PasoMacro(0, false, e["ms"]?.GetValue<int>() ?? 0)
        : new PasoMacro(vkDeHid.GetValueOrDefault(e?["hid"]?.GetValue<int>() ?? 0), e?["abajo"]?.GetValue<bool>() ?? true, 0)).Where(p => p.Ms > 0 || p.Vk != 0).ToList()).ToList();

    static DispositivoGenerico? vigente;

    void Aplicar() { if (!Activar) return; vigente = this; GanchoTeclas.Activar(Mapa(), PasosMacros()); }

    void Guardar()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(ruta)!);
        File.WriteAllText(ruta, datos.ToJsonString());
        Aplicar();
    }

    public object Modelo() => new
    {
        familia = "generico", id = 0, nombre = Origen.Nombre, modelo = "Teclado genérico",
        magnetico = false, barra = false, efectos = Array.Empty<int>(), lateral = Array.Empty<int>(), capas = 1,
        aviso = Aviso, tam = datos["tam"]!.GetValue<string>(), caps = Caps
    };

    public void Registrar(Dictionary<string, Func<JsonNode?, object?>> m)
    {
        m["estado"] = _ => new { conectado = true, id = 0, vid = 0, pid = 0, version = "Software", perfil = 0 };
        m["teclas.leer"] = _ => new { matriz = Enumerable.Range(0, teclas.Count).Select(Valor).ToArray() };
        m["teclas.poner"] = a =>
        {
            var mp = datos["mapa"]!.AsObject();
            foreach (var c in a?["cambios"]?.AsArray() ?? new JsonArray())
            {
                int i = c!["i"]!.GetValue<int>();
                if (i < 0 || i >= teclas.Count) throw new InvalidOperationException("Tecla fuera del teclado");
                var v = c["valor"]!.AsArray().Select(x => x!.GetValue<int>()).ToArray();
                if (v.Length != 4) throw new InvalidOperationException("Valor de tecla inválido");
                if (v[0] == 0 && v[1] == 0 && v[2] == teclas[i].Hid && v[3] == 0) mp.Remove(i.ToString());
                else mp[i.ToString()] = new JsonArray(v.Select(x => (JsonNode)x).ToArray());
            }
            Guardar();
            return new { };
        };
        m["macros.leer"] = a =>
        {
            int n = a?["n"]?.GetValue<int>() ?? 0;
            var ms = datos["macros"]!.AsArray();
            return n >= 0 && n < ms.Count && ms[n] != null ? ms[n]!.DeepClone() : new JsonObject { ["repeticiones"] = 1, ["eventos"] = new JsonArray() };
        };
        m["macros.poner"] = a =>
        {
            int n = a?["n"]?.GetValue<int>() ?? -1;
            if (n < 0 || n >= Macros) throw new InvalidOperationException($"Hay {Macros} macros");
            var ms = datos["macros"]!.AsArray();
            while (ms.Count <= n) ms.Add(null);
            ms[n] = new JsonObject { ["repeticiones"] = a?["repeticiones"]?.GetValue<int>() ?? 1, ["eventos"] = a?["eventos"]?.DeepClone() ?? new JsonArray() };
            Guardar();
            return new { };
        };
        m["generico.tam"] = a =>
        {
            var t = a?["tam"]?.GetValue<string>() ?? "";
            if (!Distribucion.Tamanos.Contains(t)) throw new InvalidOperationException("Tamaño no válido");
            datos["tam"] = t;
            datos["mapa"] = new JsonObject();
            Guardar();
            return new { clave = Origen.Clave };
        };
    }

    public void Dispose() { if (Activar && vigente == this) { vigente = null; GanchoTeclas.Desactivar(); } }
}
