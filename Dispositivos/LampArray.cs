using System.Text.Json.Nodes;
using Windows.Devices.Enumeration;
using Windows.Devices.Lights;
using Windows.System;

namespace Yokeyz.Dispositivos;

interface ILamparas : IDisposable
{
    int Cantidad { get; }
    bool Conectado { get; }
    (double x, double y) Posicion(int i);
    IReadOnlyList<int> IndicesDeVk(int vk);
    void Poner(int[] indices, (byte r, byte g, byte b)[] colores);
    void Todo((byte r, byte g, byte b) c);
    double Brillo { get; set; }
    string Nombre(int i) => "•";
}

sealed class LamparasWinRt : ILamparas
{
    readonly LampArray a;
    public LamparasWinRt(LampArray a) => this.a = a;
    public int Cantidad => a.LampCount;
    public bool Conectado => a.IsConnected;
    public (double x, double y) Posicion(int i) { var p = a.GetLampInfo(i).Position; return (p.X, p.Y); }
    public IReadOnlyList<int> IndicesDeVk(int vk) => a.GetIndicesForKey((VirtualKey)vk);
    static Windows.UI.Color C((byte r, byte g, byte b) c) => Windows.UI.Color.FromArgb(255, c.r, c.g, c.b);
    public void Poner(int[] indices, (byte r, byte g, byte b)[] colores) => a.SetColorsForIndices(colores.Select(C).ToArray(), indices);
    public void Todo((byte r, byte g, byte b) c) => a.SetColor(C(c));
    public double Brillo { get => a.BrightnessLevel; set => a.BrightnessLevel = value; }
    public void Dispose() { }
}

static class Lampara
{
    public const double MetrosPorTecla = 0.019;
    public static double AUnidades(double metros) => Math.Round(metros / MetrosPorTecla, 2);

    static readonly int[] VkHid =
    {
        0x0D,40, 0x1B,41, 0x08,42, 0x09,43, 0x20,44, 0xBD,45, 0xBB,46, 0xDB,47, 0xDD,48, 0xDC,49, 0xBA,51, 0xDE,52, 0xC0,53, 0xBC,54, 0xBE,55, 0xBF,56, 0x14,57,
        0x2C,70, 0x91,71, 0x13,72, 0x2D,73, 0x24,74, 0x21,75, 0x2E,76, 0x23,77, 0x22,78, 0x27,79, 0x25,80, 0x28,81, 0x26,82, 0x90,83, 0x6F,84, 0x6A,85, 0x6D,86, 0x6B,87,
        0x60,98, 0x6E,99, 0xE2,100, 0x5D,101, 0xA2,224, 0xA0,225, 0xA4,226, 0x5B,227, 0xA3,228, 0xA1,229, 0xA5,230, 0x5C,231
    };

    public static IEnumerable<(int vk, int hid)> Teclas()
    {
        for (int k = 0; k < 26; k++) yield return (0x41 + k, 4 + k);
        for (int k = 1; k <= 9; k++) yield return (0x30 + k, 29 + k);
        yield return (0x30, 39);
        for (int k = 0; k < 12; k++) yield return (0x70 + k, 58 + k);
        for (int k = 1; k <= 9; k++) yield return (0x60 + k, 88 + k);
        for (int k = 0; k < VkHid.Length; k += 2) yield return (VkHid[k], VkHid[k + 1]);
    }

    public static (byte r, byte g, byte b) DeHex(string? s)
    {
        s = (s ?? "").TrimStart('#');
        if (s.Length != 6 || !int.TryParse(s, System.Globalization.NumberStyles.HexNumber, null, out int v)) return (0, 0, 0);
        return ((byte)(v >> 16), (byte)(v >> 8), (byte)v);
    }

    public static string AHex((byte r, byte g, byte b) c) => $"#{c.r:x2}{c.g:x2}{c.b:x2}";
}

sealed class ControladorLampArray : IControlador
{
    public string Familia => "lamparray";
    public static string ClaveDe(int vid, int pid) => $"lamparray:{vid:x4}:{pid:x4}";

    static List<(DeviceInformation d, LampArray a)> Todos() => Task.Run(async () =>
    {
        var res = new List<(DeviceInformation, LampArray)>();
        foreach (var d in await DeviceInformation.FindAllAsync(LampArray.GetDeviceSelector()))
        {
            try { var a = await LampArray.FromIdAsync(d.Id); if (a != null && a.LampArrayKind == LampArrayKind.Keyboard) res.Add((d, a)); } catch { }
        }
        return res;
    }).GetAwaiter().GetResult();

    public IEnumerable<Candidato> Buscar() =>
        Todos().Select(x => new Candidato(Familia, ClaveDe(x.a.HardwareVendorId, x.a.HardwareProductId), x.d.Name.Length > 0 ? x.d.Name : "Teclado Dynamic Lighting", x.a.HardwareVendorId, x.a.HardwareProductId)).ToList();

    public IDispositivo? Abrir(Candidato c)
    {
        var x = Todos().FirstOrDefault(t => ClaveDe(t.a.HardwareVendorId, t.a.HardwareProductId) == c.Clave);
        return x.a == null ? null : new DispositivoLampArray(new LamparasWinRt(x.a), c);
    }
}

sealed class DispositivoLampArray : IDispositivo, IVigilable
{
    public const string AvisoFondo = "Las luces se controlan mientras Yokeyz está al frente";
    readonly ILamparas l;
    readonly (byte r, byte g, byte b)[] actuales;
    (byte r, byte g, byte b) color = (255, 255, 255);
    CancellationTokenSource? corte;
    string nombreAnim = "";
    public Candidato Origen { get; }
    public Capacidades Caps { get; }

    readonly string aviso;

    public DispositivoLampArray(ILamparas l, Candidato c, string aviso = AvisoFondo)
    {
        this.l = l;
        this.aviso = aviso;
        Origen = c;
        int n = l.Cantidad;
        actuales = new (byte, byte, byte)[n];
        var hid = new int[n];
        foreach (var (vk, h) in Lampara.Teclas())
            foreach (var i in l.IndicesDeVk(vk))
                if (i >= 0 && i < n && hid[i] == 0) hid[i] = h;
        var pos = Enumerable.Range(0, n).Select(i => l.Posicion(i)).ToArray();
        double mx = n > 0 ? pos.Min(p => p.x) : 0, my = n > 0 ? pos.Min(p => p.y) : 0;
        var teclas = Enumerable.Range(0, n).Select(i => new TeclaFisica(i, Lampara.AUnidades(pos[i].x - mx), Lampara.AUnidades(pos[i].y - my), 1, 1, hid[i], hid[i] == 0 ? l.Nombre(i) : "")).ToList();
        Caps = new Capacidades(false, true, true, false, false, 0, false, false, false, false, false, Array.Empty<int>(), teclas);
    }

    public bool Vivo() { try { return l.Conectado; } catch { return false; } }

    public object Modelo() => new
    {
        familia = Origen.Familia, id = Origen.Vid << 16 | Origen.Pid, nombre = Origen.Nombre, modelo = Origen.Nombre,
        magnetico = false, barra = false, efectos = Array.Empty<int>(), lateral = Array.Empty<int>(), capas = 0,
        aviso, caps = Caps
    };

    void Parar() { corte?.Cancel(); corte = null; nombreAnim = ""; }

    void PonerTodos(string[] col)
    {
        var idx = new List<int>();
        var c = new List<(byte, byte, byte)>();
        for (int i = 0; i < Math.Min(col.Length, actuales.Length); i++) { actuales[i] = Lampara.DeHex(col[i]); idx.Add(i); c.Add(actuales[i]); }
        if (idx.Count > 0) l.Poner(idx.ToArray(), c.ToArray());
    }

    void Animar(List<((byte r, byte g, byte b) c, int ms)> pasos, bool fundido)
    {
        Parar();
        var cs = new CancellationTokenSource();
        corte = cs;
        var tk = cs.Token;
        new Thread(() =>
        {
            try
            {
                for (int k = 0; !tk.IsCancellationRequested; k = (k + 1) % pasos.Count)
                {
                    var a = pasos[k].c; var b = pasos[(k + 1) % pasos.Count].c;
                    int ms = pasos[k].ms;
                    var inicio = Environment.TickCount64;
                    while (!tk.IsCancellationRequested)
                    {
                        double t = (Environment.TickCount64 - inicio) / (double)ms;
                        if (t >= 1) break;
                        double f = fundido ? t : 0;
                        l.Todo(((byte)(a.r + (b.r - a.r) * f), (byte)(a.g + (b.g - a.g) * f), (byte)(a.b + (b.b - a.b) * f)));
                        Thread.Sleep(fundido ? 33 : Math.Min(ms, 100));
                    }
                }
            }
            catch { }
        }) { IsBackground = true }.Start();
    }

    void Reproducir(List<(byte r, byte g, byte b)[]> cuadros, int retraso, bool fundido)
    {
        Parar();
        var cs = new CancellationTokenSource();
        corte = cs;
        var tk = cs.Token;
        int n = actuales.Length;
        var idx = Enumerable.Range(0, n).ToArray();
        new Thread(() =>
        {
            try
            {
                var reloj = System.Diagnostics.Stopwatch.StartNew();
                var buf = new (byte, byte, byte)[n];
                while (!tk.IsCancellationRequested)
                {
                    double pos = reloj.Elapsed.TotalMilliseconds / retraso;
                    int k = (int)(pos % cuadros.Count), k2 = (k + 1) % cuadros.Count;
                    double u = fundido ? pos - Math.Floor(pos) : 0;
                    var a = cuadros[k]; var b = cuadros[k2];
                    for (int i = 0; i < n; i++)
                    {
                        (byte r, byte g, byte b) x = i < a.Length ? a[i] : ((byte)0, (byte)0, (byte)0);
                        (byte r, byte g, byte b) y = i < b.Length ? b[i] : x;
                        buf[i] = ((byte)(x.r + (y.r - x.r) * u), (byte)(x.g + (y.g - x.g) * u), (byte)(x.b + (y.b - x.b) * u));
                    }
                    l.Poner(idx, buf);
                    Thread.Sleep(fundido ? 33 : Math.Min(retraso, 50));
                }
            }
            catch { }
        }) { IsBackground = true }.Start();
    }

    public void Registrar(Dictionary<string, Func<JsonNode?, object?>> m)
    {
        m["estado"] = _ => new { conectado = true, id = Origen.Vid << 16 | Origen.Pid, vid = Origen.Vid, pid = Origen.Pid, version = Origen.Familia == "openrgb" ? "OpenRGB" : "Dynamic Lighting", perfil = 0 };
        m["luces.leer"] = _ => new { modo = 1, velocidad = 2, brillo = (int)Math.Round(l.Brillo * 4), color = Lampara.AHex(color), arcoiris = false, direccion = 0, capa = 0, lateral = new { } };
        m["luces.poner"] = a =>
        {
            Parar();
            if (a?["brillo"] != null) l.Brillo = Math.Clamp(a["brillo"]!.GetValue<int>(), 0, 4) / 4.0;
            if (a?["color"] != null) { color = Lampara.DeHex(a["color"]!.GetValue<string>()); Array.Fill(actuales, color); l.Todo(color); }
            return new { };
        };
        m["pintar.leer"] = _ => new { colores = actuales.Select(Lampara.AHex).ToArray() };
        m["pintar.poner"] = a =>
        {
            Parar();
            PonerTodos(a?["colores"]?.AsArray().Select(x => x?.GetValue<string>() ?? "#000000").ToArray() ?? throw new InvalidOperationException("Faltan colores"));
            return new { };
        };
        m["vivo.colores"] = a =>
        {
            var pasos = a?["pasos"]?.AsArray().Select(x => (c: Lampara.DeHex(x?["c"]?.GetValue<string>()), ms: Math.Clamp(x?["ms"]?.GetValue<int>() ?? 500, 30, 20000))).ToList() ?? throw new InvalidOperationException("Faltan colores");
            if (pasos.Count == 0) throw new InvalidOperationException("La animación no tiene colores");
            Animar(pasos, a?["fundido"]?.GetValue<bool>() ?? true);
            nombreAnim = a?["nombre"]?.GetValue<string>() ?? "";
            return new { };
        };
        m["vivo.animacion"] = a =>
        {
            if (!(a?["activo"]?.GetValue<bool>() ?? false)) { Parar(); return new { }; }
            var cuadros = a?["cuadros"]?.AsArray().Select(x => x!.AsArray().Select(y => Lampara.DeHex(y?.GetValue<string>())).ToArray()).ToList() ?? throw new InvalidOperationException("Faltan cuadros");
            if (cuadros.Count == 0) throw new InvalidOperationException("La animación no tiene cuadros");
            int retraso = Math.Clamp(a?["retrasoMs"]?.GetValue<int>() ?? 80, 20, 5000);
            Reproducir(cuadros, retraso, a?["fundido"]?.GetValue<bool>() ?? true);
            nombreAnim = a?["nombre"]?.GetValue<string>() ?? "";
            return new { canal = "teclas", retrasoMs = retraso };
        };
        m["vivo.parar"] = a =>
        {
            Parar();
            if (a?["restaurar"]?.GetValue<bool>() ?? true) PonerTodos(actuales.Select(Lampara.AHex).ToArray());
            return new { };
        };
        m["vivo.estado"] = _ => new { musica = false, pantalla = false, animacion = nombreAnim.Length > 0, estilo = 0, nombre = nombreAnim, ganancia = 1, zona = "todo" };
        m["anim.limites"] = _ => new { cuadrosMax = 0, retrasoMinMs = 30, retrasoMaxMs = 20000 };
    }

    public void Dispose() { Parar(); l.Dispose(); }
}
