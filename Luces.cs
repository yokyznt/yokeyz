using System.Text.Json.Nodes;

namespace Yokeyz;

static class Luces
{
    public const int Posiciones = 126;
    public const int CuadrosMax = 255;
    static readonly int[] Comunes = { 0xFF0000, 0xFF8000, 0xFFFF00, 0x00FF00, 0x00FFFF, 0x0000FF, 0xFF00FF };
    static readonly int[] LateralModos = { 0, 1, 2, 3, 4, 5, 6 };

    public static void Registrar(Dictionary<string, Func<JsonNode?, object?>> m, Func<Teclado?> teclado)
    {
        Teclado T() => teclado() ?? throw new InvalidOperationException("Conecta el teclado");
        m["luces.leer"] = _ => Leer(T());
        m["luces.poner"] = a => { Poner(T(), a); return new { }; };
        m["luces.lateral"] = a => { PonerLateral(T(), a); return new { }; };
        m["pintar.leer"] = a => new { colores = LeerImagen(T(), Capa(a)) };
        m["pintar.poner"] = a =>
        {
            var t = T();
            int capa = Capa(a);
            var col = a?["colores"]?.AsArray().Select(x => x?.GetValue<string>() ?? "#000000").ToArray() ?? throw new InvalidOperationException("Faltan colores");
            EscribirImagen(t, capa, col);
            var p = LeerCrudo(t, 0x87);
            Escribir(t, 0x07, 13, p.vel, p.brillo, capa << 4, 0, 200, 200);
            return new { };
        };
        m["anim.limites"] = _ => new { cuadrosMax = CuadrosMax, retrasoMinMs = 10, retrasoMaxMs = 5000 };
        m["anim.subir"] = a =>
        {
            var t = T();
            var cuadros = a?["cuadros"]?.AsArray() ?? throw new InvalidOperationException("Faltan cuadros");
            int retraso = Math.Clamp(a?["retrasoMs"]?.GetValue<int>() ?? 100, 10, 5000);
            var lista = cuadros.Select(c => c!.AsArray().Select(x => x?.GetValue<string>() ?? "#000000").ToArray()).ToList();
            SubirAnimacion(t, lista, retraso);
            return new { cuadros = lista.Count };
        };
    }

    static int Capa(JsonNode? a)
    {
        int c = a?["capa"]?.GetValue<int>() ?? 0;
        if (c < 0 || c > 4) throw new InvalidOperationException("Capa inválida");
        return c;
    }

    public static (int modo, int vel, int brillo, int opcion, int r, int g, int b) LeerCrudo(Teclado t, byte cmd)
    {
        var r = t.Pedir(new[] { cmd }) ?? throw new InvalidOperationException("El teclado no respondió");
        return (r[1], r[2], r[3], r[4], r[5], r[6], r[7]);
    }

    public static void Escribir(Teclado t, byte cmd, int modo, int vel, int brillo, int opcion, int r, int g, int b)
    {
        if (!t.Enviar(new byte[] { cmd, (byte)modo, (byte)vel, (byte)brillo, (byte)opcion, (byte)r, (byte)g, (byte)b }, Suma.Bit8))
            throw new InvalidOperationException("No se pudo cambiar la luz");
        Thread.Sleep(30);
    }

    static string Hex(int r, int g, int b) => $"#{r:x2}{g:x2}{b:x2}";

    public static (int r, int g, int b) DeHex(string? s)
    {
        if (string.IsNullOrEmpty(s)) return (0, 0, 0);
        s = s.TrimStart('#');
        if (s.Length == 3) s = string.Concat(s.Select(c => $"{c}{c}"));
        int v = Convert.ToInt32(s.Length >= 6 ? s[..6] : "000000", 16);
        return (v >> 16 & 255, v >> 8 & 255, v & 255);
    }

    static object Describir((int modo, int vel, int brillo, int opcion, int r, int g, int b) p, bool principal)
    {
        int bajo = p.opcion & 15;
        int dir = p.opcion >> 4;
        string color = Hex(p.r, p.g, p.b);
        if (bajo < 7 && bajo < Comunes.Length && !(principal && (p.modo == 20 || p.modo == 22)))
        {
            int c = Comunes[bajo];
            color = Hex(c >> 16 & 255, c >> 8 & 255, c & 255);
        }
        if (color == "#fafafa") color = "#ffffff";
        bool arcoiris = principal && (p.modo == 20 || p.modo == 22) ? bajo == 0 : bajo == 8;
        int vel = principal ? 4 - p.vel : p.vel;
        return new { modo = p.modo, velocidad = Math.Clamp(vel, 0, 4), brillo = p.brillo, color, arcoiris, direccion = dir };
    }

    static object Leer(Teclado t)
    {
        var p = LeerCrudo(t, 0x87);
        var s = LeerCrudo(t, 0x88);
        var d = (dynamic)Describir(p, true);
        return new
        {
            modo = (int)d.modo, velocidad = (int)d.velocidad, brillo = (int)d.brillo, color = (string)d.color, arcoiris = (bool)d.arcoiris, direccion = (int)d.direccion,
            capa = p.modo == 13 ? p.opcion >> 4 : 0,
            lateral = Describir(s, false)
        };
    }

    static void Poner(Teclado t, JsonNode? a)
    {
        var p = LeerCrudo(t, 0x87);
        var act = (dynamic)Describir(p, true);
        int modo = a?["modo"]?.GetValue<int>() ?? (int)act.modo;
        if (modo < 0 || modo > 25) throw new InvalidOperationException("Efecto inválido");
        int vel = Math.Clamp(a?["velocidad"]?.GetValue<int>() ?? (int)act.velocidad, 0, 4);
        int brillo = Math.Clamp(a?["brillo"]?.GetValue<int>() ?? (int)act.brillo, 0, 4);
        bool arcoiris = a?["arcoiris"]?.GetValue<bool>() ?? (bool)act.arcoiris;
        int dir = Math.Clamp(a?["direccion"]?.GetValue<int>() ?? (modo == p.modo ? (int)act.direccion : 0), 0, 15);
        var (r, g, b) = DeHex(a?["color"]?.GetValue<string>() ?? (string)act.color);
        if (r == 255 && g == 255 && b == 255) (r, g, b) = (0xFA, 0xFA, 0xFA);
        int opcion = dir << 4 | (arcoiris ? 8 : 7);
        if (modo == 13)
        {
            int capa = Math.Clamp(a?["capa"]?.GetValue<int>() ?? (p.modo == 13 ? p.opcion >> 4 : 0), 0, 4);
            opcion = capa << 4;
            (r, g, b) = (0, 200, 200);
        }
        else if (modo == 20 || modo == 22) opcion = Math.Clamp(dir, 0, 2) << 4 | (arcoiris ? 0 : 4);
        else if (modo == 21) opcion = 0;
        Escribir(t, 0x07, modo, 4 - vel, brillo, opcion, r, g, b);
    }

    static void PonerLateral(Teclado t, JsonNode? a)
    {
        var s = LeerCrudo(t, 0x88);
        var act = (dynamic)Describir(s, false);
        int modo = a?["modo"]?.GetValue<int>() ?? (int)act.modo;
        if (!LateralModos.Contains(modo)) throw new InvalidOperationException("Efecto de la barra inválido");
        int vel = Math.Clamp(a?["velocidad"]?.GetValue<int>() ?? (int)act.velocidad, 0, 4);
        int brillo = Math.Clamp(a?["brillo"]?.GetValue<int>() ?? (int)act.brillo, 0, 4);
        bool arcoiris = a?["arcoiris"]?.GetValue<bool>() ?? (bool)act.arcoiris;
        int dir = Math.Clamp(a?["direccion"]?.GetValue<int>() ?? (int)act.direccion, 0, 15);
        var (r, g, b) = DeHex(a?["color"]?.GetValue<string>() ?? (string)act.color);
        if (r == 255 && g == 255 && b == 255) (r, g, b) = (0xFA, 0xFA, 0xFA);
        int opcion = modo == 6 ? dir << 4 | (arcoiris ? 0 : 4) : dir << 4 | (arcoiris ? 8 : 7);
        Escribir(t, 0x08, modo, vel, brillo, opcion, r, g, b);
    }

    public static byte[] LeerImagenCruda(Teclado t, int capa)
    {
        var datos = new List<byte>(384);
        for (int p = 0; p < 6; p++)
        {
            var r = t.Pedir(new byte[] { 0x8C, (byte)capa, 255, (byte)p }, Suma.Bit7, false) ?? throw new InvalidOperationException("El teclado no respondió");
            datos.AddRange(r);
        }
        return datos.Take(Posiciones * 3).ToArray();
    }

    static string[] LeerImagen(Teclado t, int capa)
    {
        var d = LeerImagenCruda(t, capa);
        return Enumerable.Range(0, Posiciones).Select(i => Hex(d[i * 3], d[i * 3 + 1], d[i * 3 + 2])).ToArray();
    }

    public static byte[] ABytes(string[] colores)
    {
        var d = new byte[Posiciones * 3];
        for (int i = 0; i < Math.Min(Posiciones, colores.Length); i++)
        {
            var (r, g, b) = DeHex(colores[i]);
            d[i * 3] = (byte)r; d[i * 3 + 1] = (byte)g; d[i * 3 + 2] = (byte)b;
        }
        return d;
    }

    static void EscribirImagen(Teclado t, int capa, string[] colores) => EscribirImagenCruda(t, capa, ABytes(colores));

    public static void EscribirImagenCruda(Teclado t, int capa, byte[] d)
    {
        for (int p = 0; p < 7; p++)
        {
            var pkt = new byte[64];
            pkt[0] = 0x0C; pkt[1] = (byte)capa; pkt[2] = 255; pkt[3] = (byte)p;
            pkt[4] = (byte)(p == 6 ? 378 - 56 * 6 : 56); pkt[5] = (byte)(p == 6 ? 1 : 0);
            int n = Math.Min(56, d.Length - p * 56);
            if (n > 0) Array.Copy(d, p * 56, pkt, 8, n);
            if (!t.Enviar(pkt, Suma.Bit7)) throw new InvalidOperationException("No se pudo guardar la imagen");
            Thread.Sleep(10);
        }
        Thread.Sleep(80);
    }

    public static void SubirAnimacion(Teclado t, List<string[]> cuadros, int retraso, Action<double>? avance = null)
    {
        if (cuadros.Count < 1) throw new InvalidOperationException("La animación no tiene cuadros");
        if (cuadros.Count > CuadrosMax) throw new InvalidOperationException($"Máximo {CuadrosMax} cuadros");
        var p0 = LeerCrudo(t, 0x87);
        int brillo = Math.Clamp(p0.brillo, 1, 4);
        Escribir(t, 0x07, 25, p0.vel, brillo, 7, p0.r, p0.g, p0.b);
        Thread.Sleep(300);
        t.Bajo(() =>
        {
            if (!t.Enviar(new byte[] { 0x12, 0, 0, 0 }, Suma.Bit7)) throw new InvalidOperationException("No se pudo iniciar la subida");
            Thread.Sleep(900);
            for (int f = 0; f < cuadros.Count; f++)
            {
                var d = ABytes(cuadros[f]);
                for (int p = 0; p < 7; p++)
                {
                    var pkt = new byte[64];
                    pkt[0] = 0x12; pkt[1] = (byte)f; pkt[2] = (byte)p; pkt[3] = 1;
                    pkt[4] = (byte)cuadros.Count; pkt[5] = (byte)(retraso & 255); pkt[6] = (byte)(retraso >> 8 & 255);
                    int n = Math.Min(56, d.Length - p * 56);
                    if (n > 0) Array.Copy(d, p * 56, pkt, 8, n);
                    if (!t.Enviar(pkt, Suma.Bit7)) throw new InvalidOperationException("Se cortó la subida");
                    Thread.Sleep(6);
                }
                Thread.Sleep(8);
                avance?.Invoke((f + 1) / (double)cuadros.Count);
            }
            return true;
        });
        Thread.Sleep(400);
        Escribir(t, 0x07, 25, p0.vel, brillo, 7, p0.r, p0.g, p0.b);
    }
}
