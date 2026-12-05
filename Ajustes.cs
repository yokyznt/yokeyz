using System.Text.Json;
using System.Text.Json.Nodes;

namespace Yokeyz;

static class Ajustes
{
    static readonly int[] Tasas = { 8000, 4000, 2000, 1000, 500, 250, 125 };

    static byte[] P(Teclado t, byte c) => t.Pedir(new[] { c }) ?? throw new InvalidOperationException("El teclado no respondió");

    static object Leer(Teclado t)
    {
        var rr = P(t, 0x83);
        var kb = P(t, 0x89);
        var su = P(t, 0x91);
        return new
        {
            polling = rr[2] < Tasas.Length ? Tasas[rr[2]] : 1000,
            debounceMs = (int)P(t, 0x86)[1],
            sueno = new { min = (su[11] << 8 | su[10]) / 60, profundoMin = (su[15] << 8 | su[14]) / 60 },
            wasd = kb[5] == 1,
            rtEstabilidad = kb[4] > 5 ? 0 : kb[4] * 25,
            antiToque = kb[3] != 0,
            capaFn = (int)kb[2],
            perfil = P(t, 0x84)[1] & 3
        };
    }

    static void Poner(Teclado t, JsonNode? a)
    {
        if (a?["polling"] is { } po)
        {
            int idx = Array.IndexOf(Tasas, po.GetValue<int>());
            if (idx < 0) throw new InvalidOperationException("Polling inválido");
            t.Enviar(new byte[] { 0x03, 0, (byte)idx });
            Thread.Sleep(100);
        }
        if (a?["debounceMs"] is { } db)
        {
            t.Enviar(new byte[] { 0x06, (byte)Math.Clamp(db.GetValue<int>(), 0, 20) });
            Thread.Sleep(80);
        }
        if (a?["wasd"] != null || a?["rtEstabilidad"] != null || a?["antiToque"] != null)
        {
            var kb = P(t, 0x89);
            byte wasd = a?["wasd"] is { } w ? (byte)(w.GetValue<bool>() ? 1 : 0) : kb[5];
            byte rt = a?["rtEstabilidad"] is { } r ? (byte)Math.Clamp(r.GetValue<int>() / 25, 0, 5) : kb[4];
            byte at = a?["antiToque"] is { } x ? (byte)(x.GetValue<bool>() ? 1 : 0) : kb[3];
            t.Enviar(new byte[] { 0x09, 0, kb[2], at, rt, wasd });
            Thread.Sleep(80);
        }
        if (a?["sueno"] is { } s)
        {
            var su = P(t, 0x91);
            int Campo(int o) => su[o + 1] << 8 | su[o];
            int min = s["min"] is { } mn ? Math.Clamp(mn.GetValue<int>(), 0, 1080) * 60 : Campo(10);
            int prof = s["profundoMin"] is { } pf ? Math.Clamp(pf.GetValue<int>(), 0, 1080) * 60 : Campo(14);
            var pkt = new byte[16];
            pkt[0] = 0x11;
            void W(int o, int v) { pkt[o] = (byte)(v & 255); pkt[o + 1] = (byte)(v >> 8); }
            W(8, min); W(10, min); W(12, prof); W(14, prof);
            t.Enviar(pkt);
            Thread.Sleep(80);
        }
    }

    public static void Registrar(Dictionary<string, Func<JsonNode?, object?>> m, Func<Teclado?> teclado)
    {
        Teclado T() => teclado() ?? throw new InvalidOperationException("Conecta el teclado");
        m["estado"] = _ =>
        {
            var t = teclado();
            if (t == null) return new { conectado = false, modelo = "", id = 0, vid = 0, pid = 0, version = "", perfil = 0 };
            int v = Teclas.Version(t);
            return new { conectado = true, modelo = "", id = t.Id, vid = (int)t.Vid, pid = (int)t.Pid, version = $"{v >> 8}.{v & 255:x2}", perfil = Teclas.Perfil(t) };
        };
        m["ajustes.leer"] = _ => Leer(T());
        m["ajustes.poner"] = a => { var t = T(); Respaldo.Automatico(t); Poner(t, a); return new { }; };
        m["perfil.poner"] = a =>
        {
            EnVivo.Soltar();
            int n = a?["n"]?.GetValue<int>() ?? -1;
            if (n < 0 || n > 3) throw new InvalidOperationException("Perfil inválido");
            T().Enviar(new byte[] { 0x04, (byte)n });
            Thread.Sleep(300);
            return new { };
        };
    }
}

static class Respaldo
{
    public static string Carpeta => Path.Combine(Ventana.Carpeta, "respaldos");
    static DateTime ultimo = DateTime.MinValue;

    public static void Automatico(Teclado t)
    {
        if ((DateTime.Now - ultimo).TotalMinutes < 20) return;
        Crear(t, "auto");
        foreach (var f in new DirectoryInfo(Carpeta).GetFiles("auto-*.json").OrderByDescending(f => f.Name).Skip(15)) f.Delete();
    }

    public static string Crear(Teclado t, string nombre)
    {
        Directory.CreateDirectory(Carpeta);
        int perfil = Teclas.Perfil(t);
        var d = new Dictionary<string, string>
        {
            ["perfil"] = perfil.ToString(),
            ["luz"] = Convert.ToHexString(t.Pedir(new byte[] { 0x87 })![..8]),
            ["lateral"] = Convert.ToHexString(t.Pedir(new byte[] { 0x88 })![..8]),
            ["kb"] = Convert.ToHexString(t.Pedir(new byte[] { 0x89 })![..8]),
            ["polling"] = Convert.ToHexString(t.Pedir(new byte[] { 0x83 })![..8]),
            ["debounce"] = Convert.ToHexString(t.Pedir(new byte[] { 0x86 })![..8]),
        };
        for (int c = 0; c < 5; c++) d["imagen" + c] = Convert.ToHexString(Luces.LeerImagenCruda(t, c));
        for (int c = 0; c < 4; c++) d["capa" + c] = Convert.ToHexString(Teclas.LeerCapa(t, perfil, c));
        d["fn0"] = Convert.ToHexString(Teclas.LeerFn(t, 0, perfil));
        for (int n = 0; n < 16; n++) d["macro" + n] = Convert.ToHexString(Teclas.LeerMacroCruda(t, n));
        foreach (var (s, v) in Magnetico.LeerTodo(t)) d["mag" + s] = Convert.ToHexString(v);
        var archivo = Path.Combine(Carpeta, $"{(nombre == "auto" ? "auto" : "manual")}-{DateTime.Now:yyyyMMdd-HHmmss}.json");
        File.WriteAllText(archivo, JsonSerializer.Serialize(new { nombre, fecha = DateTime.Now, datos = d }));
        ultimo = DateTime.Now;
        return archivo;
    }

    static void Restaurar(Teclado t, string archivo)
    {
        var ruta = Path.Combine(Carpeta, Path.GetFileName(archivo));
        if (!File.Exists(ruta)) throw new InvalidOperationException("No existe ese respaldo");
        var d = JsonNode.Parse(File.ReadAllText(ruta))!["datos"]!.AsObject().ToDictionary(k => k.Key, k => k.Value!.GetValue<string>());
        byte[] H(string k) => Convert.FromHexString(d[k]);
        Crear(t, "auto");
        int perfil = Teclas.Perfil(t);
        for (int c = 0; c < 5; c++)
        {
            var img = H("imagen" + c);
            if (!img.SequenceEqual(Luces.LeerImagenCruda(t, c))) Luces.EscribirImagenCruda(t, c, img);
        }
        for (int c = 0; c < 4; c++)
        {
            var v = H("capa" + c); var a = Teclas.LeerCapa(t, perfil, c);
            for (int i = 0; i < Teclas.N; i++) if (!v.AsSpan(i * 4, 4).SequenceEqual(a.AsSpan(i * 4, 4))) Teclas.PonerTecla(t, perfil, c, i, v[(i * 4)..(i * 4 + 4)]);
        }
        {
            var v = H("fn0"); var a = Teclas.LeerFn(t, 0, perfil);
            for (int i = 0; i < Teclas.N; i++) if (!v.AsSpan(i * 4, 4).SequenceEqual(a.AsSpan(i * 4, 4))) Teclas.PonerFn(t, 0, perfil, i, v[(i * 4)..(i * 4 + 4)]);
        }
        for (int n = 0; n < 16; n++)
        {
            var v = H("macro" + n);
            if (!v.SequenceEqual(Teclas.LeerMacroCruda(t, n))) Teclas.EscribirMacro(t, n, v.Length >= 256 ? v[..256] : v.Concat(new byte[256 - v.Length]).ToArray());
        }
        var actual = Magnetico.LeerTodo(t);
        foreach (var (s, ancho) in new[] { (0, 2), (1, 2), (2, 2), (3, 2), (6, 2), (4, 2), (5, 1), (251, 1) })
        {
            if (!d.ContainsKey("mag" + s)) continue;
            var v = H("mag" + s); var a = actual[s];
            for (int i = 0; i < Teclas.N; i++)
            {
                if (v.AsSpan(i * ancho, ancho).SequenceEqual(a.AsSpan(i * ancho, ancho))) continue;
                var pkt = new byte[8 + ancho];
                pkt[0] = 0x65; pkt[1] = (byte)s; pkt[3] = (byte)i; pkt[4] = 1;
                Array.Copy(v, i * ancho, pkt, 8, ancho);
                t.Enviar(pkt);
                Thread.Sleep(8);
            }
        }
        {
            var v = H("mag7"); var a = actual[7];
            var pareja = H("mag9");
            for (int i = 0; i < Teclas.N; i++)
            {
                if (v[i] != a[i]) { t.Enviar(new byte[] { 0x65, 7, 0, (byte)i, 1, 0, 0, 0, v[i] }); Thread.Sleep(8); }
                if (pareja[i] != actual[9][i]) { t.Enviar(new byte[] { 0x65, 9, 0, (byte)i, 1, 0, 0, 0, pareja[i] }); Thread.Sleep(8); }
            }
            var filas = H("mag10"); var fa = actual[10];
            for (int i = 0; i < Teclas.N; i++)
            {
                var nv = Enumerable.Range(0, 4).Select(k => filas[k * 128 + i]).ToArray();
                var av = Enumerable.Range(0, 4).Select(k => fa[k * 128 + i]).ToArray();
                if (!nv.SequenceEqual(av)) { t.Enviar(new byte[] { 0x65, 8, 0, (byte)i, 1, 0, 0, 0, nv[0], nv[1], nv[2], nv[3] }); Thread.Sleep(8); }
            }
        }
        var kb = H("kb");
        t.Enviar(new byte[] { 0x09, 0, kb[2], kb[3], kb[4], kb[5] }); Thread.Sleep(80);
        var pol = H("polling");
        t.Enviar(new byte[] { 0x03, 0, pol[2] }); Thread.Sleep(80);
        var lat = H("lateral");
        Luces.Escribir(t, 0x08, lat[1], lat[2], lat[3], lat[4], lat[5], lat[6], lat[7]);
        var luz = H("luz");
        Luces.Escribir(t, 0x07, luz[1], luz[2], luz[3], luz[4], luz[5], luz[6], luz[7]);
    }

    public static void Registrar(Dictionary<string, Func<JsonNode?, object?>> m, Func<Teclado?> teclado)
    {
        Teclado T() => teclado() ?? throw new InvalidOperationException("Conecta el teclado");
        m["respaldo.crear"] = a => new { archivo = Path.GetFileName(Crear(T(), a?["nombre"]?.GetValue<string>() ?? "manual")) };
        m["respaldo.lista"] = _ =>
        {
            Directory.CreateDirectory(Carpeta);
            return new DirectoryInfo(Carpeta).GetFiles("*.json").OrderByDescending(f => f.LastWriteTime)
                .Select(f => new { archivo = f.Name, fecha = f.LastWriteTime, auto = f.Name.StartsWith("auto") }).ToArray();
        };
        m["respaldo.restaurar"] = a => { Restaurar(T(), a?["archivo"]?.GetValue<string>() ?? ""); return new { }; };
    }
}

static class Modulos
{
    public static void Registrar(Dictionary<string, Func<JsonNode?, object?>> m, Func<Teclado?> t)
    {
        Ajustes.Registrar(m, t);
        Luces.Registrar(m, t);
        EnVivo.Registrar(m, t);
        Teclas.Registrar(m, t);
        Magnetico.Registrar(m, t);
        Respaldo.Registrar(m, t);
    }

    public static void Cerrar() => EnVivo.Cerrar();
}
