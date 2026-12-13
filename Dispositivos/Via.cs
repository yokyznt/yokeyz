using System.Text;
using System.Text.Json.Nodes;

namespace Yokeyz.Dispositivos;

interface IVigilable
{
    bool Vivo();
}

static class CodigosVia
{
    public static int[] De(ushort q, bool nuevos)
    {
        int macro = nuevos ? 0x7700 : 0x5F12;
        if (q == 0) return new[] { 0, 0, 0, 0 };
        if (q >= 0x04 && q <= 0xE7) return new[] { 0, 0, (int)q, 0 };
        if (q >= macro && q < macro + 16) return new[] { 9, 0, q - macro, 0 };
        if (q >= 0x0100 && q <= 0x1FFF && (q & 0xFF) >= 0x04 && (q & 0xFF) <= 0xA4)
        {
            int m = q >> 8, k = q & 0xFF;
            var mods = Enumerable.Range(0, 4).Where(b => (m & (1 << b)) != 0).Select(b => ((m & 0x10) != 0 ? 228 : 224) + b).ToList();
            if (mods.Count == 1) return new[] { 0, mods[0], k, 0 };
            if (mods.Count == 2) return new[] { 0, mods[0], mods[1], k };
        }
        return new[] { 0xFE, q >> 8, q & 0xFF, 0 };
    }

    public static ushort A(int[] v, bool nuevos)
    {
        if (v.Length != 4) throw new InvalidOperationException("Valor de tecla inválido");
        if (v[0] == 0xFE) return (ushort)(v[1] << 8 | v[2]);
        if (v[0] == 9) return (ushort)((nuevos ? 0x7700 : 0x5F12) + Math.Clamp(v[2], 0, 15));
        if (v[0] != 0) throw new InvalidOperationException("Esa función no existe en teclados VIA");
        var l = v.Skip(1).Where(x => x != 0).ToList();
        if (l.Count == 0) return 0;
        if (l.Count == 1) return (ushort)l[0];
        int k = l[^1];
        var mods = l.Take(l.Count - 1).ToList();
        if (mods.Any(x => x < 224 || x > 231)) throw new InvalidOperationException("Combinación no válida en VIA");
        bool der = mods.All(x => x >= 228);
        if (!der && mods.Any(x => x >= 228)) throw new InvalidOperationException("VIA no mezcla modificadores izquierdos y derechos");
        int m = mods.Aggregate(0, (a, x) => a | 1 << ((x - 224) % 4)) | (der ? 0x10 : 0);
        return (ushort)(m << 8 | k);
    }
}

static class MacrosVia
{
    public static List<byte[]> Separar(byte[] buf, int n)
    {
        var res = new List<byte[]>();
        var act = new List<byte>();
        for (int i = 0; i < buf.Length && res.Count < n; i++)
        {
            if (buf[i] == 0) { res.Add(act.ToArray()); act.Clear(); }
            else act.Add(buf[i]);
        }
        while (res.Count < n) res.Add(Array.Empty<byte>());
        return res;
    }

    public static byte[] Unir(List<byte[]> l, int tam)
    {
        var d = new List<byte>();
        foreach (var m in l) { d.AddRange(m); d.Add(0); }
        if (d.Count > tam) throw new InvalidOperationException("Las macros no caben en la memoria del teclado");
        while (d.Count < tam) d.Add(0);
        return d.ToArray();
    }

    static int Ascii(byte c, out bool shift)
    {
        shift = false;
        if (c >= 'a' && c <= 'z') return 4 + c - 'a';
        if (c >= 'A' && c <= 'Z') { shift = true; return 4 + c - 'A'; }
        if (c >= '1' && c <= '9') return 30 + c - '1';
        if (c == '0') return 39;
        return c switch { (byte)' ' => 44, (byte)'\n' => 40, (byte)'\t' => 43, (byte)'-' => 45, (byte)'=' => 46, (byte)'.' => 55, (byte)',' => 54, (byte)'/' => 56, (byte)';' => 51, _ => 0 };
    }

    public static object Decodificar(byte[] m)
    {
        var ev = new List<object>();
        for (int i = 0; i < m.Length; i++)
        {
            byte c = m[i];
            if (c == 1 && i + 1 < m.Length)
            {
                byte op = m[++i];
                if (op is >= 1 and <= 3 && i + 1 < m.Length)
                {
                    int k = m[++i];
                    if (op != 3) ev.Add(new { tipo = "tecla", hid = k, abajo = true });
                    if (op != 2) ev.Add(new { tipo = "tecla", hid = k, abajo = false });
                }
                else if (op is >= 5 and <= 7 && i + 2 < m.Length)
                {
                    int k = m[i + 1] | m[i + 2] << 8; i += 2;
                    if (k <= 0xE7)
                    {
                        if (op != 7) ev.Add(new { tipo = "tecla", hid = k, abajo = true });
                        if (op != 6) ev.Add(new { tipo = "tecla", hid = k, abajo = false });
                    }
                }
                else if (op == 4)
                {
                    var sb = new StringBuilder();
                    while (i + 1 < m.Length && m[i + 1] != (byte)'|') sb.Append((char)m[++i]);
                    i++;
                    if (int.TryParse(sb.ToString(), out int ms) && ms > 0) ev.Add(new { tipo = "retraso", ms });
                }
                continue;
            }
            int h = Ascii(c, out bool shift);
            if (h == 0) continue;
            if (shift) ev.Add(new { tipo = "tecla", hid = 225, abajo = true });
            ev.Add(new { tipo = "tecla", hid = h, abajo = true });
            ev.Add(new { tipo = "tecla", hid = h, abajo = false });
            if (shift) ev.Add(new { tipo = "tecla", hid = 225, abajo = false });
        }
        return new { repeticiones = 1, eventos = ev };
    }

    public static byte[] Codificar(JsonNode? a)
    {
        var d = new List<byte>();
        foreach (var e in a?["eventos"]?.AsArray() ?? new JsonArray())
        {
            var tipo = e?["tipo"]?.GetValue<string>();
            if (tipo == "tecla")
            {
                int h = Math.Clamp(e!["hid"]!.GetValue<int>(), 4, 231);
                d.AddRange(new byte[] { 1, (byte)(e["abajo"]?.GetValue<bool>() == false ? 3 : 2), (byte)h });
            }
            else if (tipo == "retraso")
            {
                int ms = Math.Clamp(e!["ms"]?.GetValue<int>() ?? 0, 1, 99999);
                d.AddRange(new byte[] { 1, 4 });
                d.AddRange(Encoding.ASCII.GetBytes(ms.ToString()));
                d.Add((byte)'|');
            }
        }
        return d.ToArray();
    }
}

sealed class ControladorVia : IControlador
{
    public string Familia => "via";
    public static string ClaveDe(ushort vid, ushort pid) => $"via:{vid:x4}:{pid:x4}";
    static readonly Dictionary<string, bool> revisados = new();

    static IEnumerable<InfoHid> Interfaces() => Nativo.ListarTodo().Where(x => x.Up == 0xFF60 && x.U == 0x61);

    public IEnumerable<Candidato> Buscar()
    {
        foreach (var i in Interfaces())
        {
            bool ok;
            lock (revisados)
                if (!revisados.TryGetValue(i.Ruta, out ok))
                {
                    try { using var t = new TransporteHidVia(i.Ruta); ok = new ViaProtocolo(t).Version() >= 9; } catch { ok = false; }
                    revisados[i.Ruta] = ok;
                }
            if (ok) yield return new Candidato(Familia, ClaveDe(i.Vid, i.Pid), i.Producto.Length > 0 ? i.Producto : $"Teclado VIA {i.Vid:X4}:{i.Pid:X4}", i.Vid, i.Pid);
        }
    }

    public IDispositivo? Abrir(Candidato c)
    {
        var i = Interfaces().FirstOrDefault(x => ClaveDe(x.Vid, x.Pid) == c.Clave);
        if (i == null) return null;
        var t = new TransporteHidVia(i.Ruta);
        try { return new DispositivoVia(t, c); }
        catch { t.Dispose(); throw; }
    }
}

sealed class DispositivoVia : IDispositivo, IVigilable
{
    static readonly (int modo, string[] claves)[] Mapa =
    {
        (1, new[] { "SOLID_COLOR", "SOLID" }), (2, new[] { "BREATHING" }), (3, new[] { "CYCLE_ALL", "RAINBOW_MOOD" }), (4, new[] { "CYCLE_LEFT_RIGHT", "RAINBOW_SWIRL" }),
        (5, new[] { "SOLID_REACTIVE_WIDE", "REACTIVE_WIDE" }), (6, new[] { "RAINDROPS" }), (7, new[] { "SNAKE" }), (8, new[] { "SOLID_REACTIVE_SIMPLE", "REACTIVE_SIMPLE", "SOLID_REACTIVE" }),
        (9, new[] { "CYCLE_OUT_IN" }), (11, new[] { "CYCLE_PINWHEEL", "RAINBOW_PINWHEELS" }), (12, new[] { "CYCLE_UP_DOWN" }), (15, new[] { "CYCLE_SPIRAL" }), (16, new[] { "PIXEL_RAIN", "JELLYBEAN_RAINDROPS", "TWINKLE" })
    };
    static readonly string[] MatrizPorDefecto = { "NONE", "SOLID_COLOR", "ALPHAS_MODS", "GRADIENT_UP_DOWN", "GRADIENT_LEFT_RIGHT", "BREATHING", "BAND_SAT", "BAND_VAL", "BAND_PINWHEEL_SAT", "BAND_PINWHEEL_VAL", "BAND_SPIRAL_SAT", "BAND_SPIRAL_VAL", "CYCLE_ALL", "CYCLE_LEFT_RIGHT", "CYCLE_UP_DOWN", "RAINBOW_MOVING_CHEVRON", "CYCLE_OUT_IN", "CYCLE_OUT_IN_DUAL", "CYCLE_PINWHEEL", "CYCLE_SPIRAL", "DUAL_BEACON", "RAINBOW_BEACON", "RAINBOW_PINWHEELS", "RAINDROPS", "JELLYBEAN_RAINDROPS" };

    readonly ITransporte t;
    readonly ViaProtocolo p;
    readonly bool nuevos;
    readonly JsonObject? def;
    readonly int filas, cols, capas, nMacros, canal;
    readonly Dictionary<int, int> efectoDeModo = new();
    public Candidato Origen { get; }
    public Capacidades Caps { get; }
    public int Version { get; }

    public DispositivoVia(ITransporte t, Candidato c, JsonObject? definicion = null)
    {
        this.t = t;
        p = new ViaProtocolo(t);
        Origen = c;
        Version = p.Version();
        if (Version < 9) throw new InvalidOperationException("No es un teclado VIA");
        int vial = 0;
        try { var r = p.Vial(0x00); if (!ViaProtocolo.SinManejar(r)) vial = BitConverter.ToInt32(r, 0); } catch { }
        nuevos = Version >= 11 || vial >= 6;
        def = definicion ?? ViaDefiniciones.Obtener(c.Vid, c.Pid, p);
        capas = Math.Clamp(p.Capas(), 1, 16);
        try { nMacros = p.MacrosCantidad(); } catch { nMacros = 0; }
        foreach (var k in new[] { ViaProtocolo.CanalRgbMatrix, ViaProtocolo.CanalRgbLight })
            if (p.ProbarValor(k, ViaProtocolo.Brillo) != null) { canal = k; break; }
        efectoDeModo[0] = 0;
        if (canal != 0) PrepararEfectos();
        if (def == null)
        {
            Caps = new Capacidades(false, false, false, false, false, 0, false, false, false, false, false, Array.Empty<int>(), Array.Empty<TeclaFisica>());
            return;
        }
        filas = def["matrix"]!["rows"]!.GetValue<int>();
        cols = def["matrix"]!["cols"]!.GetValue<int>();
        var base0 = LeerCapa(0);
        var teclas = Kle.Parsear(def["layouts"]!["keymap"]!.AsArray())
            .Where(k => k.Fila < filas && k.Col < cols)
            .Select(k =>
            {
                int i = k.Fila * cols + k.Col;
                ushort q = base0[i];
                return new TeclaFisica(i, k.X, k.Y, k.An, k.Al, q is >= 4 and <= 0xE7 ? q : 0, q is >= 4 and <= 0xE7 || q == 0 ? "" : "QMK");
            }).GroupBy(k => k.I).Select(g => g.First()).ToList();
        Caps = new Capacidades(canal != 0, false, false, false, true, capas, false, nMacros > 0, false, false, true, efectoDeModo.Keys.OrderBy(x => x).ToList(), teclas);
    }

    static string Normal(string s)
    {
        var n = new string(s.ToUpperInvariant().Select(ch => char.IsLetterOrDigit(ch) ? ch : '_').ToArray()).Trim('_');
        int k = 0;
        while (k < n.Length && (char.IsDigit(n[k]) || n[k] == '_')) k++;
        return n[k..];
    }

    void PrepararEfectos()
    {
        var nombres = new Dictionary<int, string>();
        var id = canal == ViaProtocolo.CanalRgbMatrix ? "id_qmk_rgb_matrix_effect" : "id_qmk_rgblight_effect";
        var nodo = Buscar(def?["menus"], id);
        if (nodo?["options"] is JsonArray ops)
            for (int i = 0; i < ops.Count; i++)
            {
                if (ops[i] is JsonArray par && par.Count >= 2) nombres[par[1]!.GetValue<int>()] = Normal(par[0]!.GetValue<string>());
                else if (ops[i] is JsonValue v && v.TryGetValue<string>(out var s)) nombres[i] = Normal(s);
            }
        else if (canal == ViaProtocolo.CanalRgbMatrix)
            for (int i = 0; i < MatrizPorDefecto.Length; i++) nombres[i] = MatrizPorDefecto[i];
        else nombres[1] = "SOLID_COLOR";
        foreach (var (modo, claves) in Mapa)
        {
            var hit = nombres.Where(kv => claves.Any(cl => kv.Value == cl || (cl != "SOLID" && kv.Value.StartsWith(cl)))).Select(kv => (int?)kv.Key).FirstOrDefault();
            if (hit != null && !efectoDeModo.ContainsValue(hit.Value)) efectoDeModo[modo] = hit.Value;
        }
    }

    static JsonNode? Buscar(JsonNode? n, string id)
    {
        if (n is JsonObject o)
        {
            if (o["content"] is JsonArray c && c.Count > 0 && c[0] is JsonValue v && v.TryGetValue<string>(out var s) && s == id) return o;
            foreach (var (_, x) in o) { var r = Buscar(x, id); if (r != null) return r; }
        }
        else if (n is JsonArray a)
            foreach (var x in a) { var r = Buscar(x, id); if (r != null) return r; }
        return null;
    }

    ushort[] LeerCapa(int capa)
    {
        int n = filas * cols;
        var b = p.LeerBuffer(capa * n * 2, n * 2);
        return Enumerable.Range(0, n).Select(i => (ushort)(b[i * 2] << 8 | b[i * 2 + 1])).ToArray();
    }

    public bool Vivo() { try { return p.Version() >= 9; } catch { return false; } }

    public object Modelo() => new
    {
        familia = "via",
        id = Origen.Vid << 16 | Origen.Pid,
        nombre = Origen.Nombre,
        modelo = Origen.Nombre,
        magnetico = false,
        barra = false,
        efectos = Caps.Efectos,
        lateral = Array.Empty<int>(),
        capas = Caps.Capas,
        sinDefinicion = def == null,
        version = Version,
        caps = Caps
    };

    void SinDef() { if (def == null) throw new InvalidOperationException("Importa el JSON de VIA de tu teclado"); }

    static (int h, int s, int v) AHsv(string hex)
    {
        hex = hex.TrimStart('#');
        if (hex.Length != 6) return (0, 0, 255);
        double r = Convert.ToInt32(hex[..2], 16) / 255.0, g = Convert.ToInt32(hex[2..4], 16) / 255.0, b = Convert.ToInt32(hex[4..], 16) / 255.0;
        double mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b)), d = mx - mn;
        double h = d == 0 ? 0 : mx == r ? ((g - b) / d % 6 + 6) % 6 : mx == g ? (b - r) / d + 2 : (r - g) / d + 4;
        return ((int)Math.Round(h / 6 * 255) % 256, (int)Math.Round(mx == 0 ? 0 : d / mx * 255), (int)Math.Round(mx * 255));
    }

    static string AHex(int h, int s)
    {
        double hh = h / 255.0 * 6, ss = s / 255.0;
        int i = (int)Math.Floor(hh) % 6;
        double f = hh - Math.Floor(hh), pp = 1 - ss, q = 1 - ss * f, tt = 1 - ss * (1 - f);
        (double r, double g, double b) = i switch { 0 => (1.0, tt, pp), 1 => (q, 1.0, pp), 2 => (pp, 1.0, tt), 3 => (pp, q, 1.0), 4 => (tt, pp, 1.0), _ => (1.0, pp, q) };
        return $"#{(int)Math.Round(r * 255):x2}{(int)Math.Round(g * 255):x2}{(int)Math.Round(b * 255):x2}";
    }

    object LeerLuces()
    {
        if (canal == 0) throw new InvalidOperationException("Este teclado no tiene luces controlables por VIA");
        int brillo = p.LeerValor(canal, ViaProtocolo.Brillo)[0];
        int efecto = p.LeerValor(canal, ViaProtocolo.Efecto)[0];
        int vel = p.LeerValor(canal, ViaProtocolo.Velocidad)[0];
        var col = p.LeerValor(canal, ViaProtocolo.Color);
        int modo = efectoDeModo.FirstOrDefault(kv => kv.Value == efecto, new KeyValuePair<int, int>(1, 1)).Key;
        return new { modo, velocidad = (int)Math.Round(vel / 255.0 * 4), brillo = (int)Math.Round(brillo / 255.0 * 4), color = AHex(col[0], col[1]), arcoiris = false, direccion = 0, capa = 0, lateral = new { } };
    }

    void PonerLuces(JsonNode? a)
    {
        if (canal == 0) throw new InvalidOperationException("Este teclado no tiene luces controlables por VIA");
        if (a?["modo"] != null)
        {
            int modo = a["modo"]!.GetValue<int>();
            if (!efectoDeModo.TryGetValue(modo, out int ef)) throw new InvalidOperationException("Tu teclado no tiene ese efecto");
            p.PonerValor(canal, ViaProtocolo.Efecto, (byte)ef);
        }
        if (a?["brillo"] != null) p.PonerValor(canal, ViaProtocolo.Brillo, (byte)Math.Round(Math.Clamp(a["brillo"]!.GetValue<int>(), 0, 4) / 4.0 * 255));
        if (a?["velocidad"] != null) p.PonerValor(canal, ViaProtocolo.Velocidad, (byte)Math.Round(Math.Clamp(a["velocidad"]!.GetValue<int>(), 0, 4) / 4.0 * 255));
        if (a?["color"] != null) { var (h, s, _) = AHsv(a["color"]!.GetValue<string>()); p.PonerValor(canal, ViaProtocolo.Color, (byte)h, (byte)s); }
        p.Guardar(canal);
    }

    static string CarpetaRespaldos(Candidato c) => Path.Combine(Ventana.Carpeta, "respaldos-via", $"{c.Vid:x4}_{c.Pid:x4}");

    string CrearRespaldo(string nombre)
    {
        SinDef();
        var dir = CarpetaRespaldos(Origen);
        Directory.CreateDirectory(dir);
        var o = new JsonObject
        {
            ["familia"] = "via", ["vid"] = Origen.Vid, ["pid"] = Origen.Pid, ["filas"] = filas, ["cols"] = cols,
            ["capas"] = new JsonArray(Enumerable.Range(0, capas).Select(k => (JsonNode)new JsonArray(LeerCapa(k).Select(x => (JsonNode)(int)x).ToArray())).ToArray()),
            ["macros"] = nMacros > 0 ? Convert.ToBase64String(p.MacrosLeer()) : ""
        };
        var limpio = new string(nombre.Where(char.IsLetterOrDigit).ToArray());
        var ruta = Path.Combine(dir, $"{(limpio.Length > 0 ? limpio : "manual")}-{DateTime.Now:yyyyMMdd-HHmmss}.json");
        File.WriteAllText(ruta, o.ToJsonString());
        return ruta;
    }

    void Restaurar(string archivo)
    {
        SinDef();
        var ruta = Path.Combine(CarpetaRespaldos(Origen), Path.GetFileName(archivo));
        var o = JsonNode.Parse(File.ReadAllText(ruta))!;
        if (o["filas"]!.GetValue<int>() != filas || o["cols"]!.GetValue<int>() != cols) throw new InvalidOperationException("Ese respaldo es de otro teclado");
        var cs = o["capas"]!.AsArray();
        for (int k = 0; k < Math.Min(capas, cs.Count); k++)
        {
            var actual = LeerCapa(k);
            var nuevo = cs[k]!.AsArray().Select(x => (ushort)x!.GetValue<int>()).ToArray();
            for (int i = 0; i < Math.Min(actual.Length, nuevo.Length); i++)
                if (actual[i] != nuevo[i]) p.PonerTecla(k, i / cols, i % cols, nuevo[i]);
        }
        var m = o["macros"]?.GetValue<string>() ?? "";
        if (m.Length > 0 && nMacros > 0) p.MacrosPoner(Convert.FromBase64String(m));
    }

    public void Registrar(Dictionary<string, Func<JsonNode?, object?>> m)
    {
        m["estado"] = _ => new { conectado = true, id = Origen.Vid << 16 | Origen.Pid, vid = Origen.Vid, pid = Origen.Pid, version = "VIA " + Version, perfil = 0 };
        m["luces.leer"] = _ => LeerLuces();
        m["luces.poner"] = a => { PonerLuces(a); return new { }; };
        m["teclas.leer"] = a =>
        {
            SinDef();
            int capa = Math.Clamp(a?["capa"]?.GetValue<int>() ?? 0, 0, capas - 1);
            return new { matriz = LeerCapa(capa).Select(q => CodigosVia.De(q, nuevos)).ToArray() };
        };
        m["teclas.poner"] = a =>
        {
            SinDef();
            int capa = Math.Clamp(a?["capa"]?.GetValue<int>() ?? 0, 0, capas - 1);
            foreach (var c in a?["cambios"]?.AsArray() ?? new JsonArray())
            {
                int i = c!["i"]!.GetValue<int>();
                if (i < 0 || i >= filas * cols) throw new InvalidOperationException("Tecla fuera del teclado");
                var v = c["valor"]!.AsArray().Select(x => x!.GetValue<int>()).ToArray();
                p.PonerTecla(capa, i / cols, i % cols, CodigosVia.A(v, nuevos));
            }
            return new { };
        };
        m["macros.leer"] = a =>
        {
            int n = a?["n"]?.GetValue<int>() ?? 0;
            if (n < 0 || n >= nMacros) return new { repeticiones = 1, eventos = Array.Empty<object>() };
            return MacrosVia.Decodificar(MacrosVia.Separar(p.MacrosLeer(), nMacros)[n]);
        };
        m["macros.poner"] = a =>
        {
            int n = a?["n"]?.GetValue<int>() ?? -1;
            if (n < 0 || n >= nMacros) throw new InvalidOperationException($"Este teclado tiene {nMacros} macros");
            var l = MacrosVia.Separar(p.MacrosLeer(), nMacros);
            l[n] = MacrosVia.Codificar(a);
            p.MacrosPoner(MacrosVia.Unir(l, p.MacrosTamano()));
            return new { };
        };
        m["respaldo.crear"] = a => new { archivo = Path.GetFileName(CrearRespaldo(a?["nombre"]?.GetValue<string>() ?? "manual")) };
        m["respaldo.lista"] = _ =>
        {
            var dir = CarpetaRespaldos(Origen);
            Directory.CreateDirectory(dir);
            return new DirectoryInfo(dir).GetFiles("*.json").OrderByDescending(f => f.LastWriteTime).Select(f => new { archivo = f.Name, fecha = f.LastWriteTime, auto = false }).ToArray();
        };
        m["respaldo.restaurar"] = a => { Restaurar(a?["archivo"]?.GetValue<string>() ?? ""); return new { }; };
        m["via.importar"] = a =>
        {
            var d = JsonNode.Parse(a?["json"]?.GetValue<string>() ?? "") as JsonObject;
            if (!ViaDefiniciones.Valida(d)) throw new InvalidOperationException("Ese archivo no es una definición VIA v3");
            ViaDefiniciones.Guardar(Origen.Vid, Origen.Pid, d!);
            return new { clave = Origen.Clave };
        };
    }

    public void Dispose() => t.Dispose();
}
