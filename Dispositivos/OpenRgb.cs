using System.Net.Sockets;
using System.Text;

namespace Yokeyz.Dispositivos;

record ZonaRgb(string Nombre, int Tipo, int Leds, int Alto, int Ancho, uint[] Matriz);

record ControladorRgb(int Tipo, string Nombre, string Vendedor, List<ZonaRgb> Zonas, List<string> Leds, List<(byte r, byte g, byte b)> Colores)
{
    public string Ubicacion { get; init; } = "";

    public (ushort vid, ushort pid) Usb()
    {
        ushort Hex(string k)
        {
            int i = Ubicacion.IndexOf(k, StringComparison.OrdinalIgnoreCase);
            return i >= 0 && i + k.Length + 4 <= Ubicacion.Length && ushort.TryParse(Ubicacion.AsSpan(i + k.Length, 4), System.Globalization.NumberStyles.HexNumber, null, out var v) ? v : (ushort)0;
        }
        return (Hex("vid_"), Hex("pid_"));
    }
}

sealed class ClienteOpenRgb : IDisposable
{
    public const int Version = 3;
    public const int Teclado = 5;
    readonly TcpClient tcp;
    readonly NetworkStream s;
    readonly object bloqueo = new();
    public int Negociado { get; private set; }

    public ClienteOpenRgb(string host = "127.0.0.1", int puerto = 6742)
    {
        tcp = new TcpClient { NoDelay = true };
        try
        {
            if (!tcp.ConnectAsync(host, puerto).Wait(220) || !tcp.Connected) throw new DesconectadoException();
        }
        catch (AggregateException) { tcp.Dispose(); throw new DesconectadoException(); }
        catch (DesconectadoException) { tcp.Dispose(); throw; }
        s = tcp.GetStream();
        s.ReadTimeout = 2000;
        s.WriteTimeout = 2000;
    }

    public static byte[] Cabecera(int dev, int id, int tam)
    {
        var b = new byte[16];
        Encoding.ASCII.GetBytes("ORGB").CopyTo(b, 0);
        BitConverter.GetBytes(dev).CopyTo(b, 4);
        BitConverter.GetBytes(id).CopyTo(b, 8);
        BitConverter.GetBytes(tam).CopyTo(b, 12);
        return b;
    }

    void Mandar(int dev, int id, byte[] datos)
    {
        var p = Cabecera(dev, id, datos.Length).Concat(datos).ToArray();
        try { s.Write(p, 0, p.Length); } catch { throw new DesconectadoException(); }
    }

    void Leer(byte[] b)
    {
        int n = 0;
        try { while (n < b.Length) { int k = s.Read(b, n, b.Length - n); if (k <= 0) throw new DesconectadoException(); n += k; } }
        catch (IOException) { throw new DesconectadoException(); }
    }

    byte[] Pedir(int dev, int id, byte[] datos)
    {
        lock (bloqueo)
        {
            Mandar(dev, id, datos);
            while (true)
            {
                var c = new byte[16];
                Leer(c);
                if (Encoding.ASCII.GetString(c, 0, 4) != "ORGB") throw new DesconectadoException();
                var cuerpo = new byte[BitConverter.ToInt32(c, 12)];
                Leer(cuerpo);
                if (BitConverter.ToInt32(c, 8) == id) return cuerpo;
            }
        }
    }

    public int Protocolo() { Negociado = Math.Min(Version, BitConverter.ToInt32(Pedir(0, 40, BitConverter.GetBytes(Version)), 0)); return Negociado; }
    public void Nombre(string n) { lock (bloqueo) Mandar(0, 50, Encoding.ASCII.GetBytes(n + "\0")); }
    public int Cantidad() => BitConverter.ToInt32(Pedir(0, 0, Array.Empty<byte>()), 0);
    public ControladorRgb Datos(int i) => Parsear(Pedir(i, 1, Negociado > 0 ? BitConverter.GetBytes(Negociado) : Array.Empty<byte>()), Negociado);
    public void ModoDirecto(int dev) { lock (bloqueo) Mandar(dev, 1100, Array.Empty<byte>()); }

    public void PonerLeds(int dev, IReadOnlyList<(byte r, byte g, byte b)> c)
    {
        var d = new byte[4 + 2 + c.Count * 4];
        BitConverter.GetBytes(d.Length).CopyTo(d, 0);
        BitConverter.GetBytes((ushort)c.Count).CopyTo(d, 4);
        for (int k = 0; k < c.Count; k++) { d[6 + k * 4] = c[k].r; d[7 + k * 4] = c[k].g; d[8 + k * 4] = c[k].b; }
        lock (bloqueo) Mandar(dev, 1050, d);
    }

    public static ControladorRgb Parsear(byte[] b, int prot)
    {
        int p = 4;
        int I() { int v = BitConverter.ToInt32(b, p); p += 4; return v; }
        uint U() { uint v = BitConverter.ToUInt32(b, p); p += 4; return v; }
        int H() { int v = BitConverter.ToUInt16(b, p); p += 2; return v; }
        string T() { int n = H(); var r = n > 0 ? Encoding.UTF8.GetString(b, p, n).TrimEnd('\0') : ""; p += n; return r; }
        int tipo = I();
        string nombre = T();
        string vendedor = prot >= 1 ? T() : "";
        T(); T(); T(); string ubicacion = T();
        int modos = H(); I();
        for (int m = 0; m < modos; m++)
        {
            T(); I(); U(); U(); U();
            if (prot >= 3) { U(); U(); }
            U(); U(); U();
            if (prot >= 3) U();
            U(); U();
            int nc = H(); p += nc * 4;
        }
        var zonas = new List<ZonaRgb>();
        int nz = H();
        for (int z = 0; z < nz; z++)
        {
            string zn = T(); int zt = I(); U(); U(); int leds = (int)U();
            int ml = H();
            int alto = 0, ancho = 0; var mat = Array.Empty<uint>();
            if (ml > 0)
            {
                alto = (int)U(); ancho = (int)U();
                mat = new uint[alto * ancho];
                for (int k = 0; k < mat.Length; k++) mat[k] = U();
            }
            if (prot >= 4) { int ns = H(); for (int k = 0; k < ns; k++) { T(); I(); U(); U(); } }
            zonas.Add(new ZonaRgb(zn, zt, leds, alto, ancho, mat));
        }
        var nombres = new List<string>();
        int nl = H();
        for (int k = 0; k < nl; k++) { nombres.Add(T()); U(); }
        var colores = new List<(byte, byte, byte)>();
        int ncol = H();
        for (int k = 0; k < ncol; k++) { colores.Add((b[p], b[p + 1], b[p + 2])); p += 4; }
        return new ControladorRgb(tipo, nombre, vendedor, zonas, nombres, colores) { Ubicacion = ubicacion };
    }

    public void Dispose() { try { s?.Dispose(); } catch { } tcp.Dispose(); }
}

sealed class LamparasOpenRgb : ILamparas
{
    readonly ClienteOpenRgb c;
    readonly int dev;
    readonly (double x, double y)[] pos;
    readonly string[] nombres;
    readonly int[] hids;
    readonly (byte r, byte g, byte b)[] base0;
    double brillo = 1;

    public LamparasOpenRgb(ClienteOpenRgb c, int dev, ControladorRgb d)
    {
        this.c = c;
        this.dev = dev;
        int n = d.Leds.Count;
        pos = new (double, double)[n];
        var puesto = new bool[n];
        nombres = d.Leds.Select(x => x.StartsWith("Key: ") ? x[5..] : x).ToArray();
        hids = nombres.Select(HidDe).ToArray();
        base0 = new (byte, byte, byte)[n];
        double filaLibre = 0;
        int inicio = 0;
        foreach (var z in d.Zonas)
        {
            if (z.Ancho > 0)
            {
                for (int k = 0; k < z.Matriz.Length; k++)
                {
                    uint v = z.Matriz[k];
                    if (v == 0xFFFFFFFF) continue;
                    int i = inicio + (int)v;
                    if (i < n && !puesto[i]) { pos[i] = (k % z.Ancho * Lampara.MetrosPorTecla, (filaLibre + k / z.Ancho) * Lampara.MetrosPorTecla); puesto[i] = true; }
                }
                filaLibre += z.Alto;
            }
            inicio += z.Leds;
        }
        int col = 0;
        for (int i = 0; i < n; i++) if (!puesto[i]) pos[i] = (col++ * Lampara.MetrosPorTecla, filaLibre * Lampara.MetrosPorTecla);
        try { c.ModoDirecto(dev); } catch { }
    }

    static readonly Dictionary<string, int> Especiales = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Escape"] = 41, ["Enter"] = 40, ["Backspace"] = 42, ["Tab"] = 43, ["Space"] = 44, ["Caps Lock"] = 57, ["Left Shift"] = 225, ["Right Shift"] = 229,
        ["Left Control"] = 224, ["Right Control"] = 228, ["Left Alt"] = 226, ["Right Alt"] = 230, ["Left Windows"] = 227, ["Right Windows"] = 231,
        ["Insert"] = 73, ["Home"] = 74, ["Page Up"] = 75, ["Delete"] = 76, ["End"] = 77, ["Page Down"] = 78, ["Right Arrow"] = 79, ["Left Arrow"] = 80, ["Down Arrow"] = 81, ["Up Arrow"] = 82,
        ["-"] = 45, ["="] = 46, ["["] = 47, ["]"] = 48, ["\\ (ANSI)"] = 49, [";"] = 51, ["'"] = 52, ["`"] = 53, [","] = 54, ["."] = 55, ["/"] = 56, ["Print Screen"] = 70, ["Scroll Lock"] = 71, ["Pause/Break"] = 72, ["Menu"] = 101
    };

    static int HidDe(string n)
    {
        if (n.Length == 1 && char.IsLetter(n[0])) return 4 + char.ToUpperInvariant(n[0]) - 'A';
        if (n.Length == 1 && char.IsDigit(n[0])) return n[0] == '0' ? 39 : 29 + n[0] - '0';
        if (n.Length >= 2 && n[0] == 'F' && int.TryParse(n[1..], out int f) && f is >= 1 and <= 12) return 57 + f;
        return Especiales.TryGetValue(n, out int h) ? h : 0;
    }

    public int Cantidad => pos.Length;
    public bool Conectado { get { try { return c.Cantidad() > dev; } catch { return false; } } }
    public (double x, double y) Posicion(int i) => pos[i];
    public string Nombre(int i) => nombres[i];

    public IReadOnlyList<int> IndicesDeVk(int vk)
    {
        int h = Lampara.Teclas().FirstOrDefault(t => t.vk == vk).hid;
        return h == 0 ? Array.Empty<int>() : Enumerable.Range(0, hids.Length).Where(i => hids[i] == h).ToList();
    }

    void Enviar() => c.PonerLeds(dev, base0.Select(x => ((byte)(x.r * brillo), (byte)(x.g * brillo), (byte)(x.b * brillo))).ToList());
    public void Poner(int[] indices, (byte r, byte g, byte b)[] colores) { for (int k = 0; k < indices.Length; k++) base0[indices[k]] = colores[k]; Enviar(); }
    public void Todo((byte r, byte g, byte b) col) { Array.Fill(base0, col); Enviar(); }
    public double Brillo { get => brillo; set { brillo = Math.Clamp(value, 0, 1); Enviar(); } }
    public void Dispose() => c.Dispose();
}

sealed class ControladorOpenRgb : IControlador
{
    public string Familia => "openrgb";
    public static string Host = "127.0.0.1";
    public static int Puerto = 6742;
    public static string ClaveDe(string nombre) => "openrgb:" + nombre;

    static ClienteOpenRgb Conectar()
    {
        var c = new ClienteOpenRgb(Host, Puerto);
        try { c.Protocolo(); c.Nombre("Yokeyz"); return c; }
        catch { c.Dispose(); throw; }
    }

    public static bool Activo() { try { using var c = new ClienteOpenRgb(Host, Puerto); return true; } catch { return false; } }

    public IEnumerable<Candidato> Buscar()
    {
        var res = new List<Candidato>();
        try
        {
            using var c = Conectar();
            int n = c.Cantidad();
            for (int i = 0; i < n; i++)
            {
                var d = c.Datos(i);
                if (d.Tipo == ClienteOpenRgb.Teclado) { var (v, p) = d.Usb(); res.Add(new Candidato(Familia, ClaveDe(d.Nombre), d.Nombre + " (OpenRGB)", v, p)); }
            }
        }
        catch { }
        return res;
    }

    public IDispositivo? Abrir(Candidato cand)
    {
        var c = Conectar();
        try
        {
            int n = c.Cantidad();
            for (int i = 0; i < n; i++)
            {
                var d = c.Datos(i);
                if (d.Tipo == ClienteOpenRgb.Teclado && ClaveDe(d.Nombre) == cand.Clave)
                    return new DispositivoLampArray(new LamparasOpenRgb(c, i, d), cand, "Las luces se controlan con OpenRGB abierto");
            }
        }
        catch { c.Dispose(); throw; }
        c.Dispose();
        return null;
    }
}
