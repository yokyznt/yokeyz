using System.Text.Json.Nodes;

namespace Yokeyz;

static class Teclas
{
    public const int N = 126;

    public static int Perfil(Teclado t) => (t.Pedir(new byte[] { 0x84 }) ?? throw new InvalidOperationException("El teclado no respondió"))[1] & 3;

    public static int Version(Teclado t)
    {
        var r = t.Pedir(new byte[] { 0x8F }) ?? throw new InvalidOperationException("El teclado no respondió");
        return r[8] << 8 | r[7];
    }

    public static byte[] Paginas(Teclado t, byte[] pedido, int indicePagina, int paginas)
    {
        var res = new List<byte>(paginas * 64);
        for (int p = 0; p < paginas; p++)
        {
            pedido[indicePagina] = (byte)p;
            var r = t.Pedir(pedido, Suma.Bit7, false) ?? throw new InvalidOperationException("El teclado no respondió");
            res.AddRange(r);
        }
        return res.ToArray();
    }

    public static byte[] LeerCapa(Teclado t, int perfil, int capa) => Paginas(t, new byte[] { 0x8A, (byte)perfil, 255, 0, (byte)capa }, 3, 8)[..(N * 4)];

    public static byte[] LeerFn(Teclado t, int so, int perfil) => Paginas(t, new byte[] { 0x90, (byte)so, (byte)perfil, 255, 0 }, 4, 8)[..(N * 4)];

    public static byte[] PaqueteTecla(int perfil, int capa, int i, byte[] v)
    {
        if (i < 0 || i >= N) throw new InvalidOperationException("Tecla inválida");
        var pkt = new byte[12];
        pkt[0] = 0x0A; pkt[1] = (byte)perfil; pkt[2] = (byte)i; pkt[5] = 1; pkt[6] = (byte)capa;
        Array.Copy(v, 0, pkt, 8, 4);
        return pkt;
    }

    public static byte[] PaqueteFn(int so, int perfil, int i, byte[] v)
    {
        if (i < 0 || i >= N) throw new InvalidOperationException("Tecla inválida");
        var pkt = new byte[12];
        pkt[0] = 0x10; pkt[1] = (byte)so; pkt[2] = (byte)perfil; pkt[3] = (byte)i;
        Array.Copy(v, 0, pkt, 8, 4);
        return pkt;
    }

    public static void PonerTecla(Teclado t, int perfil, int capa, int i, byte[] v)
    {
        if (!t.Enviar(PaqueteTecla(perfil, capa, i, v))) throw new InvalidOperationException("No se pudo cambiar la tecla");
        Thread.Sleep(15);
    }

    public static void PonerFn(Teclado t, int so, int perfil, int i, byte[] v)
    {
        if (!t.Enviar(PaqueteFn(so, perfil, i, v))) throw new InvalidOperationException("No se pudo cambiar la tecla Fn");
        Thread.Sleep(15);
    }

    static int[][] AMatriz(byte[] d) => Enumerable.Range(0, N).Select(i => new int[] { d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3] }).ToArray();

    static IEnumerable<(int i, byte[] v)> Cambios(JsonNode? a)
    {
        foreach (var c in a?["cambios"]?.AsArray() ?? new JsonArray())
        {
            int i = c!["i"]!.GetValue<int>();
            var v = c["valor"]!.AsArray().Select(x => (byte)x!.GetValue<int>()).ToArray();
            if (v.Length != 4) throw new InvalidOperationException("Valor de tecla inválido");
            if (v[0] == 9 && (v[1] > 2 || v[2] > 15)) throw new InvalidOperationException("Macro fuera de rango");
            yield return (i, v);
        }
    }

    public static byte[] LeerMacroCruda(Teclado t, int n)
    {
        if (n < 0 || n > 15) throw new InvalidOperationException("Macro inválida");
        var res = new List<byte>();
        for (int p = 0; p < 4; p++)
        {
            var r = t.Pedir(new byte[] { 0x8B, (byte)n, (byte)p }, Suma.Bit7, false) ?? throw new InvalidOperationException("El teclado no respondió");
            res.AddRange(r);
            bool ceros = false;
            for (int k = 0; k + 3 < r.Length; k++) if (r[k] == 0 && r[k + 1] == 0 && r[k + 2] == 0 && r[k + 3] == 0) { ceros = true; break; }
            if (ceros) break;
        }
        return res.ToArray();
    }

    public static object DecodificarMacro(byte[] d)
    {
        var ev = new List<object>();
        if (d.Length < 6) return new { repeticiones = 0, eventos = ev };
        int rep = d[0] | d[1] << 8;
        int pos = 2;
        while (pos + 2 <= d.Length)
        {
            byte a = d[pos], b = d[pos + 1];
            if (a == 0 && b == 0 && (pos + 3 >= d.Length || d[pos + 2] == 0 && d[pos + 3] == 0)) break;
            int retraso;
            if (a == 249)
            {
                if (pos + 4 > d.Length) break;
                ev.Add(new { tipo = "mover", dx = (int)(sbyte)d[pos + 2], dy = (int)(sbyte)d[pos + 3] });
                if (b != 0) { retraso = b >> 1; pos += 4; }
                else { retraso = pos + 6 <= d.Length ? d[pos + 4] | d[pos + 5] << 8 : 0; pos += 6; }
                if (retraso > 0) ev.Add(new { tipo = "retraso", ms = retraso });
                continue;
            }
            bool abajo = b > 127;
            if ((b & 127) != 0) { retraso = b & 127; pos += 2; }
            else { retraso = pos + 4 <= d.Length ? d[pos + 2] | d[pos + 3] << 8 : 0; pos += 4; }
            if (a >= 4 && a <= 239) ev.Add(new { tipo = "tecla", hid = (int)a, abajo });
            else if (a >= 240 && a <= 244) ev.Add(new { tipo = "raton", boton = a - 240, abajo });
            if (retraso > 0) ev.Add(new { tipo = "retraso", ms = retraso });
        }
        return new { repeticiones = rep, eventos = ev };
    }

    public static byte[] CodificarMacro(JsonNode? a)
    {
        int rep = Math.Clamp(a?["repeticiones"]?.GetValue<int>() ?? 1, 0, 65535);
        var lista = a?["eventos"]?.AsArray() ?? new JsonArray();
        var d = new List<byte> { (byte)(rep & 255), (byte)(rep >> 8) };
        var evs = lista.Select(x => x!).ToList();
        for (int k = 0; k < evs.Count; k++)
        {
            var e = evs[k];
            var tipo = e["tipo"]?.GetValue<string>();
            if (tipo == "retraso") continue;
            int ms = 0;
            for (int j = k + 1; j < evs.Count && evs[j]["tipo"]?.GetValue<string>() == "retraso"; j++) ms += evs[j]["ms"]?.GetValue<int>() ?? 0;
            ms = Math.Clamp(ms, 1, 65535);
            byte codigo;
            if (tipo == "tecla") codigo = (byte)Math.Clamp(e["hid"]!.GetValue<int>(), 4, 239);
            else if (tipo == "raton") codigo = (byte)(240 + Math.Clamp(e["boton"]?.GetValue<int>() ?? 0, 0, 4));
            else continue;
            bool abajo = e["abajo"]?.GetValue<bool>() ?? true;
            d.Add(codigo);
            if (ms <= 127) d.Add((byte)(abajo ? ms + 128 : ms));
            else { d.Add((byte)(abajo ? 128 : 0)); d.Add((byte)(ms & 255)); d.Add((byte)(ms >> 8)); }
        }
        if (d.Count > 252) throw new InvalidOperationException("La macro es demasiado larga");
        var r = new byte[256];
        d.CopyTo(r);
        return r;
    }

    public static List<byte[]> PaquetesMacro(int n, byte[] datos)
    {
        if (n < 0 || n > 15) throw new InvalidOperationException("Macro inválida");
        var d = new byte[280];
        Array.Copy(datos, d, Math.Min(256, datos.Length));
        int paginas = 0;
        for (int p = 0; p < 5; p++) if (d.Skip(p * 56).Take(56).Any(x => x != 0)) paginas = p + 1;
        paginas = Math.Max(1, paginas);
        var res = new List<byte[]>();
        for (int p = 0; p < paginas; p++)
        {
            var pkt = new byte[64];
            pkt[0] = 0x0B; pkt[1] = (byte)n; pkt[2] = (byte)p; pkt[3] = 56; pkt[4] = (byte)(p == paginas - 1 ? 1 : 0);
            Array.Copy(d, p * 56, pkt, 8, 56);
            res.Add(pkt);
        }
        return res;
    }

    public static void EscribirMacro(Teclado t, int n, byte[] datos)
    {
        foreach (var pkt in PaquetesMacro(n, datos))
        {
            if (!t.Enviar(pkt)) throw new InvalidOperationException("No se pudo guardar la macro");
            Thread.Sleep(15);
        }
        Thread.Sleep(120);
    }

    public static void Registrar(Dictionary<string, Func<JsonNode?, object?>> m, Func<Teclado?> teclado)
    {
        Teclado T() => teclado() ?? throw new InvalidOperationException("Conecta el teclado");
        m["teclas.leer"] = a =>
        {
            var t = T();
            int capa = Math.Clamp(a?["capa"]?.GetValue<int>() ?? 0, 0, 3);
            return new { matriz = AMatriz(LeerCapa(t, Perfil(t), capa)) };
        };
        m["teclas.poner"] = a =>
        {
            var t = T();
            int capa = Math.Clamp(a?["capa"]?.GetValue<int>() ?? 0, 0, 3);
            int perfil = Perfil(t);
            Respaldo.Automatico(t);
            foreach (var (i, v) in Cambios(a)) PonerTecla(t, perfil, capa, i, v);
            return new { };
        };
        m["fn.leer"] = a =>
        {
            var t = T();
            int so = Math.Clamp(a?["so"]?.GetValue<int>() ?? 0, 0, 1);
            return new { matriz = AMatriz(LeerFn(t, so, Perfil(t))) };
        };
        m["fn.poner"] = a =>
        {
            var t = T();
            int so = Math.Clamp(a?["so"]?.GetValue<int>() ?? 0, 0, 1);
            int perfil = Perfil(t);
            Respaldo.Automatico(t);
            foreach (var (i, v) in Cambios(a)) PonerFn(t, so, perfil, i, v);
            return new { };
        };
        m["macros.leer"] = a => DecodificarMacro(LeerMacroCruda(T(), a?["n"]?.GetValue<int>() ?? 0));
        m["macros.poner"] = a =>
        {
            var t = T();
            int n = a?["n"]?.GetValue<int>() ?? -1;
            var datos = CodificarMacro(a);
            Respaldo.Automatico(t);
            EscribirMacro(t, n, datos);
            return new { };
        };
    }
}
