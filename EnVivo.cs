using System.Numerics;
using System.Runtime.InteropServices;
using System.Text.Json.Nodes;
using NAudio.Wave;

namespace Yokeyz;

static class EnVivo
{
    static byte[]? ultimoPkt;
    static long ultimoEnvio;

    static void Mandar(Teclado t, byte[] pkt)
    {
        long ahora = Environment.TickCount64;
        if (ultimoPkt != null && pkt.AsSpan().SequenceEqual(ultimoPkt) && ahora - ultimoEnvio < 1000) return;
        t.Enviar(pkt, Suma.Bit7);
        ultimoPkt = pkt;
        ultimoEnvio = ahora;
    }

    static Func<Teclado?> teclado = () => null;
    static (int modo, int vel, int brillo, int opcion, int r, int g, int b)? previo;
    static CancellationTokenSource? corte;
    static WasapiLoopbackCapture? captura;
    static readonly object muestrasBloqueo = new();
    static readonly float[] anillo = new float[2048];
    static int posAnillo;
    static double ganancia = 1;
    static string actual = "";
    static string zona = "todo";

    public static void Registrar(Dictionary<string, Func<JsonNode?, object?>> m, Func<Teclado?> t)
    {
        teclado = t;
        m["vivo.musica"] = a =>
        {
            bool activo = a?["activo"]?.GetValue<bool>() ?? false;
            ganancia = Math.Clamp(a?["ganancia"]?.GetValue<double>() ?? 1, 0.2, 4);
            int estilo = Math.Clamp(a?["estilo"]?.GetValue<int>() ?? 0, 0, 2);
            if (!activo) { Detener(); return new { }; }
            IniciarMusica(estilo);
            estiloMusica = estilo;
            return new { };
        };
        m["vivo.pantalla"] = a =>
        {
            bool activo = a?["activo"]?.GetValue<bool>() ?? false;
            zona = a?["zona"]?.GetValue<string>() == "centro" ? "centro" : "todo";
            if (!activo) { Detener(); return new { }; }
            IniciarPantalla();
            return new { };
        };
        m["vivo.animacion"] = a =>
        {
            bool activo = a?["activo"]?.GetValue<bool>() ?? false;
            if (!activo) { Detener(); return new { }; }
            var cuadros = a?["cuadros"]?.AsArray().Select(x => x!.AsArray().Select(y => y?.GetValue<string>() ?? "#000000").ToArray()).ToList() ?? throw new InvalidOperationException("Faltan cuadros");
            if (cuadros.Count == 0) throw new InvalidOperationException("La animación no tiene cuadros");
            int retraso = Math.Clamp(a?["retrasoMs"]?.GetValue<int>() ?? 80, 20, 5000);
            var canal = IniciarAnimacion(cuadros, retraso, a?["canal"]?.GetValue<string>() ?? "auto", Math.Clamp(a?["estilo"]?.GetValue<int>() ?? 0, 0, 2));
            return new { canal, colores = ultimosColores.Select(c => $"#{c.r:x2}{c.g:x2}{c.b:x2}").ToArray(), retrasoMs = retraso };
        };
        m["vivo.colores"] = a =>
        {
            var pasos = a?["pasos"]?.AsArray().Select(x => (c: Luces.DeHex(x?["c"]?.GetValue<string>() ?? "#000000"), ms: Math.Clamp(x?["ms"]?.GetValue<int>() ?? 500, 30, 20000))).ToList() ?? throw new InvalidOperationException("Faltan colores");
            if (pasos.Count == 0) throw new InvalidOperationException("La animación no tiene colores");
            IniciarColores(pasos, a?["fundido"]?.GetValue<bool>() ?? true);
            nombreAnim = a?["nombre"]?.GetValue<string>() ?? "";
            return new { };
        };
        m["vivo.parar"] = a =>
        {
            if (a?["restaurar"]?.GetValue<bool>() ?? true) Detener(); else Soltar();
            return new { };
        };
        m["vivo.estado"] = _ => new { musica = actual == "musica", pantalla = actual == "pantalla", animacion = actual == "animacion", estilo = estiloMusica, nombre = actual == "animacion" ? nombreAnim : "", ganancia, zona };
    }

    public static void Cerrar() => Detener();

    static Teclado T() => teclado() ?? throw new InvalidOperationException("Conecta el teclado");

    static void Guardar(Teclado t)
    {
        if (previo == null) previo = Luces.LeerCrudo(t, 0x87);
    }

    static void Detener()
    {
        nombreAnim = "";
        corte?.Cancel();
        corte = null;
        try { captura?.StopRecording(); } catch { }
        captura?.Dispose();
        captura = null;
        actual = "";
        Thread.Sleep(60);
        var t = teclado();
        if (previo is { } p && t != null)
        {
            try { Luces.Escribir(t, 0x07, p.modo, p.vel, p.brillo, p.opcion, p.r, p.g, p.b); } catch { }
        }
        previo = null;
    }

    static void IniciarMusica(int estilo)
    {
        if (actual != "") DetenerSinRestaurar();
        var t = T();
        Guardar(t);
        var p = Luces.LeerCrudo(t, 0x87);
        Luces.Escribir(t, 0x07, 22, p.vel, Math.Max(p.brillo, 1), estilo << 4, 255, 255, 255);
        captura = new WasapiLoopbackCapture();
        var formato = captura.WaveFormat;
        captura.DataAvailable += (_, e) => Recibir(e.Buffer, e.BytesRecorded, formato);
        captura.StartRecording();
        actual = "musica";
        var c = new CancellationTokenSource();
        corte = c;
        int tasa = formato.SampleRate;
        new Thread(() => BucleMusica(t, tasa, c.Token)) { IsBackground = true, Name = "musica" }.Start();
    }

    static string nombreAnim = "";
    static int estiloMusica;

    public static void Soltar()
    {
        if (actual == "") return;
        DetenerSinRestaurar();
        previo = null;
    }

    static void IniciarColores(List<((int r, int g, int b) c, int ms)> pasos, bool fundido)
    {
        if (actual != "") DetenerSinRestaurar();
        var t = T();
        Guardar(t);
        var p = Luces.LeerCrudo(t, 0x87);
        Luces.Escribir(t, 0x07, 21, p.vel, Math.Max(p.brillo, 1), 0, 0, 0, 0);
        actual = "animacion";
        var c = new CancellationTokenSource();
        corte = c;
        int total = pasos.Sum(x => x.ms);
        new Thread(() =>
        {
            var reloj = System.Diagnostics.Stopwatch.StartNew();
            while (!c.IsCancellationRequested)
            {
                long ms = (long)reloj.Elapsed.TotalMilliseconds % total;
                int k = 0;
                while (ms >= pasos[k].ms) { ms -= pasos[k].ms; k++; }
                var a1 = pasos[k].c;
                var a2 = pasos[(k + 1) % pasos.Count].c;
                double u = fundido ? (double)ms / pasos[k].ms : 0;
                try { Mandar(t, new byte[] { 0x0E, (byte)(a1.r + (a2.r - a1.r) * u), (byte)(a1.g + (a2.g - a1.g) * u), (byte)(a1.b + (a2.b - a1.b) * u) }); } catch { break; }
                Thread.Sleep(25);
            }
        }) { IsBackground = true, Name = "colores" }.Start();
    }

    static void DetenerSinRestaurar()
    {
        nombreAnim = "";
        corte?.Cancel();
        corte = null;
        try { captura?.StopRecording(); } catch { }
        captura?.Dispose();
        captura = null;
        actual = "";
        Thread.Sleep(60);
    }

    static void Recibir(byte[] b, int n, WaveFormat f)
    {
        if (f.Encoding != WaveFormatEncoding.IeeeFloat && f.Encoding != WaveFormatEncoding.Extensible) return;
        int canales = f.Channels;
        int cuadros = n / 4 / canales;
        lock (muestrasBloqueo)
        {
            for (int i = 0; i < cuadros; i++)
            {
                float s = 0;
                for (int c = 0; c < canales; c++) s += BitConverter.ToSingle(b, (i * canales + c) * 4);
                anillo[posAnillo] = s / canales;
                posAnillo = (posAnillo + 1) % anillo.Length;
            }
        }
    }

    public static double[] Bandas(float[] muestras, int tasa)
    {
        int n = muestras.Length;
        var x = new Complex[n];
        for (int i = 0; i < n; i++) x[i] = muestras[i] * (0.5 - 0.5 * Math.Cos(2 * Math.PI * i / (n - 1)));
        Fft(x);
        var bandas = new double[16];
        double fmin = 40, fmax = Math.Min(16000, tasa / 2.0);
        for (int k = 0; k < 16; k++)
        {
            double a = fmin * Math.Pow(fmax / fmin, k / 16.0), z = fmin * Math.Pow(fmax / fmin, (k + 1) / 16.0);
            int ia = Math.Max(1, (int)(a * n / tasa)), iz = Math.Max(ia + 1, (int)(z * n / tasa));
            double m = 0;
            for (int i = ia; i < iz && i < n / 2; i++) m = Math.Max(m, x[i].Magnitude);
            bandas[k] = m / (n / 4.0);
        }
        return bandas;
    }

    static void Fft(Complex[] x)
    {
        int n = x.Length;
        for (int i = 1, j = 0; i < n; i++)
        {
            int bit = n >> 1;
            for (; (j & bit) != 0; bit >>= 1) j ^= bit;
            j ^= bit;
            if (i < j) (x[i], x[j]) = (x[j], x[i]);
        }
        for (int len = 2; len <= n; len <<= 1)
        {
            var w = Complex.FromPolarCoordinates(1, -2 * Math.PI / len);
            for (int i = 0; i < n; i += len)
            {
                Complex u = 1;
                for (int k = 0; k < len / 2; k++)
                {
                    var a = x[i + k];
                    var b = x[i + k + len / 2] * u;
                    x[i + k] = a + b;
                    x[i + k + len / 2] = a - b;
                    u *= w;
                }
            }
        }
    }

    static void BucleMusica(Teclado t, int tasa, CancellationToken c)
    {
        var suave = new double[16];
        var pico = 0.02;
        var muestras = new float[2048];
        while (!c.IsCancellationRequested)
        {
            lock (muestrasBloqueo)
            {
                for (int i = 0; i < muestras.Length; i++) muestras[i] = anillo[(posAnillo + i) % anillo.Length];
            }
            var b = Bandas(muestras, tasa);
            double max = b.Max();
            pico = Math.Max(max, pico * 0.995);
            pico = Math.Max(pico, 0.004);
            var pkt = new byte[24];
            pkt[0] = 0x0D;
            for (int k = 0; k < 16; k++)
            {
                double v = Math.Clamp(Math.Pow(b[k] / pico, 0.7) * ganancia, 0, 1);
                suave[k] = v > suave[k] ? v : suave[k] * 0.82 + v * 0.18;
                pkt[8 + k] = (byte)Math.Round(suave[k] * 6);
            }
            try { Mandar(t, pkt); } catch { break; }
            Thread.Sleep(20);
        }
    }

    static void IniciarPantalla()
    {
        if (actual != "") DetenerSinRestaurar();
        var t = T();
        Guardar(t);
        var p = Luces.LeerCrudo(t, 0x87);
        Luces.Escribir(t, 0x07, 21, p.vel, Math.Max(p.brillo, 1), 0, 0, 0, 0);
        actual = "pantalla";
        var c = new CancellationTokenSource();
        corte = c;
        new Thread(() => BuclePantalla(t, c.Token)) { IsBackground = true, Name = "pantalla" }.Start();
    }

    [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr h);
    [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr h, IntPtr dc);
    [DllImport("user32.dll")] static extern int GetSystemMetrics(int i);
    [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr dc);
    [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleBitmap(IntPtr dc, int w, int h);
    [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr dc, IntPtr o);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr o);
    [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);
    [DllImport("gdi32.dll")] static extern int SetStretchBltMode(IntPtr dc, int m);
    [DllImport("gdi32.dll")] static extern bool StretchBlt(IntPtr d, int x, int y, int w, int h, IntPtr s, int sx, int sy, int sw, int sh, int op);
    [DllImport("gdi32.dll")] static extern int GetDIBits(IntPtr dc, IntPtr bmp, uint ini, uint lineas, byte[] bits, ref BITMAPINFO bi, uint uso);

    [StructLayout(LayoutKind.Sequential)]
    struct BITMAPINFO
    {
        public int biSize, biWidth, biHeight; public short biPlanes, biBitCount; public int biCompression, biSizeImage, biX, biY, biClrUsed, biClrImportant;
        public int colores;
    }

    public static (int r, int g, int b) ColorPantalla(string zona)
    {
        const int W = 48, H = 27;
        int sw = GetSystemMetrics(0), sh = GetSystemMetrics(1);
        int x0 = 0, y0 = 0, ancho = sw, alto = sh;
        if (zona == "centro") { x0 = sw / 4; y0 = sh / 4; ancho = sw / 2; alto = sh / 2; }
        var pantalla = GetDC(IntPtr.Zero);
        var mem = CreateCompatibleDC(pantalla);
        var bmp = CreateCompatibleBitmap(pantalla, W, H);
        var viejo = SelectObject(mem, bmp);
        SetStretchBltMode(mem, 4);
        StretchBlt(mem, 0, 0, W, H, pantalla, x0, y0, ancho, alto, 0x00CC0020);
        SelectObject(mem, viejo);
        var bi = new BITMAPINFO { biSize = 40, biWidth = W, biHeight = -H, biPlanes = 1, biBitCount = 32 };
        var bits = new byte[W * H * 4];
        GetDIBits(mem, bmp, 0, H, bits, ref bi, 0);
        DeleteObject(bmp); DeleteDC(mem); ReleaseDC(IntPtr.Zero, pantalla);
        double sr = 0, sg = 0, sb = 0, peso = 0;
        for (int i = 0; i < W * H; i++)
        {
            int b = bits[i * 4], g = bits[i * 4 + 1], r = bits[i * 4 + 2];
            int mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
            double w = 0.15 + (mx - mn) / 255.0 * 2 + mx / 255.0 * 0.4;
            sr += r * w; sg += g * w; sb += b * w; peso += w;
        }
        return ((int)(sr / peso), (int)(sg / peso), (int)(sb / peso));
    }

    static void BuclePantalla(Teclado t, CancellationToken c)
    {
        double r = 0, g = 0, b = 0;
        while (!c.IsCancellationRequested)
        {
            try
            {
                var (cr, cg, cb) = ColorPantalla(zona);
                r += (cr - r) * 0.35; g += (cg - g) * 0.35; b += (cb - b) * 0.35;
                double mx = Math.Max(r, Math.Max(g, b));
                double k = mx > 8 ? Math.Min(255 / mx, 2.2) : 1;
                Mandar(t, new byte[] { 0x0E, (byte)Math.Min(255, r * k), (byte)Math.Min(255, g * k), (byte)Math.Min(255, b * k) });
            }
            catch { }
            Thread.Sleep(50);
        }
    }

    public static string Canal(List<(int r, int g, int b)[]> cuadros, out bool[] usados, out bool arcoiris, out (int r, int g, int b) dominante)
    {
        int n = cuadros[0].Length;
        usados = new bool[n];
        foreach (var f in cuadros)
            for (int i = 0; i < n; i++)
                if (Math.Max(f[i].r, Math.Max(f[i].g, f[i].b)) > 12) usados[i] = true;
        double cv = 0;
        double sx = 0, sy = 0, sr = 0, sg = 0, sb = 0, peso = 0;
        int cuenta = 0;
        foreach (var f in cuadros)
        {
            var lum = new List<double>();
            for (int i = 0; i < n; i++)
            {
                if (!usados[i]) continue;
                var (r, g, b) = f[i];
                int mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
                lum.Add(mx);
                if (mx > 40)
                {
                    double h = Tono(r, g, b), s = (mx - mn) / (double)mx;
                    sx += Math.Cos(h) * s; sy += Math.Sin(h) * s; cuenta++;
                    double w = s + 0.2;
                    sr += r * w; sg += g * w; sb += b * w; peso += w;
                }
            }
            if (lum.Count == 0) continue;
            double media = lum.Average();
            double desv = Math.Sqrt(lum.Sum(v => (v - media) * (v - media)) / lum.Count);
            cv += desv / (media + 20);
        }
        cv /= cuadros.Count;
        double r0 = cuenta > 0 ? Math.Sqrt(sx * sx + sy * sy) / cuenta : 1;
        arcoiris = cuenta > 0 && r0 < 0.55;
        dominante = peso > 0 ? ((int)(sr / peso), (int)(sg / peso), (int)(sb / peso)) : (255, 255, 255);
        return cv < 0.3 ? "color" : "barras";
    }

    static double Tono(int r, int g, int b)
    {
        double R = r / 255.0, G = g / 255.0, B = b / 255.0;
        double mx = Math.Max(R, Math.Max(G, B)), mn = Math.Min(R, Math.Min(G, B)), d = mx - mn;
        if (d <= 0) return 0;
        double h = mx == R ? (G - B) / d % 6 : mx == G ? (B - R) / d + 2 : (R - G) / d + 4;
        return h / 6 * 2 * Math.PI;
    }

    public static double[] Alturas((int r, int g, int b)[] f, bool[] usados)
    {
        const int columnas = 21, filas = 6;
        var alt = new double[8];
        for (int k = 0; k < 8; k++)
        {
            int a = k * columnas / 8, z = Math.Max(a + 1, (k + 1) * columnas / 8);
            double mejor = 0;
            for (int c = a; c < z; c++)
            {
                double s = 0; int n = 0;
                for (int fila = 0; fila < filas; fila++)
                {
                    int i = c * filas + fila;
                    if (i >= f.Length || !usados[i]) continue;
                    s += Math.Max(f[i].r, Math.Max(f[i].g, f[i].b)) / 255.0; n++;
                }
                if (n > 0) mejor = Math.Max(mejor, s / n);
            }
            alt[k] = mejor;
        }
        return alt;
    }

    public static byte[] Bandas(double[] alt)
    {
        var v = new byte[16];
        for (int k = 0; k < 8; k++)
        {
            int h = (int)Math.Round(Math.Clamp(alt[k], 0, 1) * 8);
            int a = Math.Min(6, (h + 1) / 2), b = Math.Min(6, h - a);
            v[k * 2] = (byte)a; v[k * 2 + 1] = (byte)Math.Max(0, b);
        }
        return v;
    }

    static List<(int r, int g, int b)> ultimosColores = new();
    static (double x, double y)[]? posiciones;

    static (double x, double y)[] Posiciones()
    {
        if (posiciones != null) return posiciones;
        var p = new (double x, double y)[Luces.Posiciones];
        for (int i = 0; i < p.Length; i++) p[i] = (-1, -1);
        try
        {
            var ruta = Path.Combine(AppContext.BaseDirectory, "ui", "data", "r85he.json");
            var d = JsonNode.Parse(File.ReadAllText(ruta))!;
            double ancho = d["ancho"]!.GetValue<double>(), alto = d["alto"]!.GetValue<double>();
            foreach (var t in d["teclas"]!.AsArray())
            {
                int i = t!["i"]!.GetValue<int>();
                if (i < 0 || i >= p.Length) continue;
                p[i] = ((t["x"]!.GetValue<double>() + t["w"]!.GetValue<double>() / 2) / ancho, (t["y"]!.GetValue<double>() + t["h"]!.GetValue<double>() / 2) / alto);
            }
        }
        catch { }
        return posiciones = p;
    }

    public static List<(int r, int g, int b)> ColoresUnicos(List<(int r, int g, int b)[]> cuadros, bool[] usados)
    {
        var pos = Posiciones();
        int n = cuadros[0].Length;
        double cobertura = 0;
        foreach (var f in cuadros)
        {
            int lit = 0, total = 0;
            for (int i = 0; i < n; i++)
            {
                if (pos[i].x < 0) continue;
                total++;
                if (Math.Max(f[i].r, Math.Max(f[i].g, f[i].b)) > 60) lit++;
            }
            cobertura += total > 0 ? lit / (double)total : 0;
        }
        cobertura /= cuadros.Count;
        bool disperso = cobertura < 0.35;
        var crudos = new List<(double r, double g, double b)>();
        foreach (var f in cuadros)
        {
            double sr = 0, sg = 0, sb = 0, w = 0, pico = 0;
            for (int i = 0; i < n; i++)
            {
                if (pos[i].x < 0) continue;
                var (r, g, b) = f[i];
                double v = Math.Max(r, Math.Max(g, b)) / 255.0;
                pico = Math.Max(pico, v);
                double k;
                if (disperso) k = Math.Pow(v, 4);
                else
                {
                    double dx = (pos[i].x - 0.5) / 0.07, dy = (pos[i].y - 0.55) / 0.18;
                    k = Math.Exp(-(dx * dx + dy * dy));
                }
                sr += r * k; sg += g * k; sb += b * k; w += k;
            }
            if (w <= 1e-9) { crudos.Add((0, 0, 0)); continue; }
            var c = (r: sr / w, g: sg / w, b: sb / w);
            if (disperso)
            {
                double m = Math.Max(c.r, Math.Max(c.g, c.b));
                double f2 = m > 0 ? pico * 255 / m : 0;
                c = (c.r * f2, c.g * f2, c.b * f2);
            }
            crudos.Add(c);
        }
        double maximo = crudos.Max(c => Math.Max(c.r, Math.Max(c.g, c.b)));
        double escala = maximo > 1 ? 255 / maximo : 1;
        return crudos.Select(c => ((int)Math.Min(255, c.r * escala), (int)Math.Min(255, c.g * escala), (int)Math.Min(255, c.b * escala))).ToList();
    }

    static string IniciarAnimacion(List<string[]> crudos, int retraso, string forzar, int estilo)
    {
        if (actual != "") DetenerSinRestaurar();
        var t = T();
        Guardar(t);
        var cuadros = crudos.Select(f => f.Select(Luces.DeHex).ToArray()).ToList();
        string canal = Canal(cuadros, out var usados, out _, out _);
        if (forzar == "color" || forzar == "barras") canal = forzar;
        var p = Luces.LeerCrudo(t, 0x87);
        int brillo = Math.Max(p.brillo, 1);
        if (canal == "color") Luces.Escribir(t, 0x07, 21, p.vel, brillo, 0, 0, 0, 0);
        else Luces.Escribir(t, 0x07, 22, p.vel, brillo, estilo << 4, 255, 255, 255);
        actual = "animacion";
        var c = new CancellationTokenSource();
        corte = c;
        var colores = ColoresUnicos(cuadros, usados);
        ultimosColores = colores;
        var alturas = cuadros.Select(f => Alturas(f, usados)).ToList();
        new Thread(() =>
        {
            var reloj = System.Diagnostics.Stopwatch.StartNew();
            int n = cuadros.Count;
            while (!c.IsCancellationRequested)
            {
                double pos = reloj.Elapsed.TotalMilliseconds / retraso;
                int k = (int)(pos % n), k2 = (k + 1) % n;
                double u = pos - Math.Floor(pos);
                byte[] pkt;
                if (canal == "color")
                {
                    var (r1, g1, b1) = colores[k]; var (r2, g2, b2) = colores[k2];
                    pkt = new byte[] { 0x0E, (byte)(r1 + (r2 - r1) * u), (byte)(g1 + (g2 - g1) * u), (byte)(b1 + (b2 - b1) * u) };
                }
                else
                {
                    var mezcla = new double[8];
                    for (int x = 0; x < 8; x++) mezcla[x] = alturas[k][x] + (alturas[k2][x] - alturas[k][x]) * u;
                    pkt = new byte[24];
                    pkt[0] = 0x0D;
                    Bandas(mezcla).CopyTo(pkt, 8);
                }
                try { Mandar(t, pkt); } catch { break; }
                Thread.Sleep(33);
            }
        }) { IsBackground = true, Name = "animacion" }.Start();
        return canal;
    }
}
