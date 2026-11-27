using System.Text.Json.Nodes;

namespace Yokeyz;

static class Magnetico
{
    const int N = Teclas.N;
    static int factor = 200;

    public static int Factor(Teclado t)
    {
        int v = Teclas.Version(t);
        factor = v >= 1280 ? 200 : v >= 768 ? 100 : 10;
        return factor;
    }

    public static byte[] Sub(Teclado t, int sub, int paginas) => Teclas.Paginas(t, new byte[] { 0xE5, (byte)sub, 1, 0 }, 3, paginas);

    static int[] Doble(byte[] d) => Enumerable.Range(0, N).Select(i => d[i * 2] | d[i * 2 + 1] << 8).ToArray();

    static readonly string[] Modos = { "normal", "", "dks", "modtap", "toggle", "toggle2", "", "snaptap" };

    public static Dictionary<int, byte[]> LeerTodo(Teclado t)
    {
        var r = new Dictionary<int, byte[]>();
        foreach (var (s, p) in new[] { (7, 2), (0, 4), (1, 4), (2, 4), (3, 4), (6, 4), (4, 4), (10, 8), (5, 2), (9, 2), (251, 2) }) r[s] = Sub(t, s, p);
        return r;
    }

    static object Leer(Teclado t)
    {
        int f = Factor(t);
        var d = LeerTodo(t);
        var act = Doble(d[0]); var lib = Doble(d[1]); var rtp = Doble(d[2]); var rtl = Doble(d[3]); var abajo = Doble(d[6]); var dks = Doble(d[4]);
        var teclas = new List<object>();
        for (int i = 0; i < N; i++)
        {
            int modo = d[7][i];
            int b = modo & 127;
            teclas.Add(new
            {
                i,
                actuacion = act[i] / (double)f,
                liberacion = lib[i] / (double)f,
                rt = (modo & 128) != 0,
                rtPresion = rtp[i] / (double)f,
                rtLiberacion = rtl[i] / (double)f,
                muertaAbajo = abajo[i] / (double)f,
                muertaArriba = d[251][i] / (double)f,
                modo = b < Modos.Length && Modos[b] != "" ? Modos[b] : "normal",
                dks = new { recorrido = dks[i] / (double)f, filas = Enumerable.Range(0, 4).Select(k => (int)d[10][k * 128 + i]).ToArray() },
                modtapMs = d[5][i] * 10,
                snaptapPareja = (int)d[9][i]
            });
        }
        return new { paso = 1.0 / f, factor = f, teclas };
    }

    public static byte[] PaqueteSimple(int sub, int i, bool ultimo, byte[] datos)
    {
        var pkt = new byte[8 + datos.Length];
        pkt[0] = 0x65; pkt[1] = (byte)sub; pkt[2] = 0; pkt[3] = (byte)i; pkt[4] = (byte)(ultimo ? 1 : 0);
        datos.CopyTo(pkt, 8);
        return pkt;
    }

    static byte[] U16(double mm, double min, double max, int f)
    {
        int v = (int)Math.Round(Math.Clamp(mm, min, max) * f);
        return new[] { (byte)(v & 255), (byte)(v >> 8) };
    }

    static int ModoNum(string? m) => m switch { "dks" => 2, "modtap" => 3, "toggle" => 4, "toggle2" => 5, "snaptap" => 7, _ => 0 };

    public static List<byte[]> Plan(JsonNode? a, byte[] modos, int f)
    {
        var lista = a?["teclas"]?.AsArray() ?? throw new InvalidOperationException("Faltan teclas");
        var res = new List<byte[]>();
        foreach (var n in lista)
        {
            int i = n!["i"]!.GetValue<int>();
            if (i < 0 || i >= N) throw new InvalidOperationException("Tecla inválida");
            int previo = modos[i];
            bool rt = n["rt"]?.GetValue<bool>() ?? (previo & 128) != 0;
            var ops = new List<(int sub, byte[] d)>();
            if (n["actuacion"] is { } ac) ops.Add((0, U16(ac.GetValue<double>(), 0.1, 3.4, f)));
            if (n["liberacion"] is { } li) ops.Add((1, U16(li.GetValue<double>(), 0.1, 3.4, f)));
            if (n["muertaAbajo"] is { } ma) ops.Add((6, U16(ma.GetValue<double>(), 0, 1, f)));
            if (rt && n["rtPresion"] is { } rp) ops.Add((2, U16(rp.GetValue<double>(), 0.005, 2.5, f)));
            if (rt && n["rtLiberacion"] is { } rl) ops.Add((3, U16(rl.GetValue<double>(), 0.005, 2.5, f)));
            if (n["dks"]?["recorrido"] is { } dr) ops.Add((4, U16(dr.GetValue<double>(), 0.1, 3.4, f)));
            if (n["dks"]?["filas"] is JsonArray fs) ops.Add((8, fs.Select(x => (byte)x!.GetValue<int>()).Take(4).Concat(new byte[4]).Take(4).ToArray()));
            if (n["modtapMs"] is { } mt) ops.Add((5, new[] { (byte)Math.Clamp(mt.GetValue<int>() / 10, 1, 255) }));
            if (n["muertaArriba"] is { } mr) ops.Add((251, new[] { (byte)Math.Round(Math.Clamp(mr.GetValue<double>(), 0, 1) * f) }));
            int baseModo = n["modo"] is { } mo ? ModoNum(mo.GetValue<string>()) : previo & 127;
            int nuevo = baseModo | (rt ? 128 : 0);
            if (n["snaptapPareja"] is { } sp && baseModo == 7)
            {
                int j = sp.GetValue<int>();
                if (j < 0 || j >= N || j == i) throw new InvalidOperationException("Pareja de SnapTap inválida");
                byte otro = (byte)(7 | (modos[j] & 128));
                res.Add(PaqueteSimple(7, i, false, new[] { (byte)nuevo }));
                res.Add(PaqueteSimple(7, j, false, new[] { otro }));
                res.Add(PaqueteSimple(9, i, false, new[] { (byte)j }));
                res.Add(PaqueteSimple(9, j, ops.Count == 0, new[] { (byte)i }));
                modos[i] = (byte)nuevo; modos[j] = otro;
            }
            else if (nuevo != previo)
            {
                res.Add(PaqueteSimple(7, i, ops.Count == 0, new[] { (byte)nuevo }));
                modos[i] = (byte)nuevo;
            }
            for (int k = 0; k < ops.Count; k++) res.Add(PaqueteSimple(ops[k].sub, i, k == ops.Count - 1, ops[k].d));
        }
        return res;
    }

    static void Poner(Teclado t, JsonNode? a)
    {
        int f = Factor(t);
        if (a?["teclas"] is not JsonArray) throw new InvalidOperationException("Faltan teclas");
        Respaldo.Automatico(t);
        foreach (var pkt in Plan(a, Sub(t, 7, 2), f))
        {
            if (!t.Enviar(pkt)) throw new InvalidOperationException("No se pudo ajustar la tecla");
            Thread.Sleep(8);
        }
        Thread.Sleep(120);
    }

    public static void Registrar(Dictionary<string, Func<JsonNode?, object?>> m, Func<Teclado?> teclado)
    {
        Teclado T() => teclado() ?? throw new InvalidOperationException("Conecta el teclado");
        m["mag.leer"] = _ => Leer(T());
        m["mag.poner"] = a => { Poner(T(), a); return new { }; };
        m["mag.profundidad"] = a =>
        {
            bool on = a?["activo"]?.GetValue<bool>() ?? false;
            T().Enviar(new byte[] { 0x1B, (byte)(on ? 1 : 0) });
            return new { };
        };
        m["mag.calibrar"] = a =>
        {
            var t = T();
            switch (a?["fase"]?.GetValue<string>())
            {
                case "min": t.Enviar(new byte[] { 0x1C, 1 }); Thread.Sleep(2000); t.Enviar(new byte[] { 0x1C, 0 }); break;
                case "max": t.Enviar(new byte[] { 0x1E, 1 }); break;
                case "fin": t.Enviar(new byte[] { 0x1E, 0 }); break;
                default: throw new InvalidOperationException("Fase inválida");
            }
            return new { };
        };
    }
}
