using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;

namespace Yokeyz;

enum Suma { Bit7, Bit8, Ninguna }

sealed class Teclado : IDisposable
{
    public const ushort Vid = 0x3151;
    public static readonly ushort[] Pids = { 0x5029 };
    static readonly Mutex candado = new(false, @"Global\YokeyzHid");
    readonly SafeFileHandle cfg;
    readonly SafeFileHandle? eventos;
    readonly object bloqueo = new();
    public string Ruta { get; }
    public ushort Pid { get; }
    public int Retraso { get; set; } = 12;
    public event Action<byte[]>? Evento;
    Thread? lector;
    volatile bool vivo = true;

    Teclado(string ruta, ushort pid, SafeFileHandle h, SafeFileHandle? ev)
    {
        Ruta = ruta;
        Pid = pid;
        cfg = h;
        eventos = ev;
    }

    public static Teclado? Abrir()
    {
        string? rutaCfg = null, rutaEv = null;
        ushort pid = 0;
        foreach (var (ruta, vid, p, up, u) in Nativo.Listar())
        {
            if (vid != Vid || !Pids.Contains(p)) continue;
            if (up == 0xFFFF && u == 0x02) { rutaCfg = ruta; pid = p; }
            else if (up == 0xFFFF && u == 0x01) rutaEv = ruta;
        }
        if (rutaCfg == null) return null;
        var h = Nativo.Abrir(rutaCfg);
        if (h.IsInvalid) return null;
        SafeFileHandle? ev = null;
        if (rutaEv != null)
        {
            ev = Nativo.Abrir(rutaEv, true);
            if (ev.IsInvalid) ev = null;
        }
        var t = new Teclado(rutaCfg, pid, h, ev);
        if (ev != null) t.IniciarLector();
        return t;
    }

    public static byte[] Armar(ReadOnlySpan<byte> datos, Suma suma)
    {
        var b = new byte[64];
        datos[..Math.Min(datos.Length, 64)].CopyTo(b);
        if (suma == Suma.Bit7)
        {
            int s = 0;
            for (int i = 0; i < 7; i++) s += b[i];
            b[7] = (byte)(255 - (s & 255));
        }
        else if (suma == Suma.Bit8)
        {
            int s = 0;
            for (int i = 0; i < 8; i++) s += b[i];
            b[8] = (byte)(255 - (s & 255));
        }
        return b;
    }

    public bool Enviar(ReadOnlySpan<byte> datos, Suma suma = Suma.Bit7)
    {
        var pkt = Armar(datos, suma);
        return Bajo(() => EnviarCrudo(pkt));
    }

    public byte[]? Pedir(ReadOnlySpan<byte> datos, Suma suma = Suma.Bit7, bool eco = true)
    {
        var pkt = Armar(datos, suma);
        return Bajo(() =>
        {
            for (int i = 0; i < 6; i++)
            {
                if (!EnviarCrudo(pkt)) return null;
                Thread.Sleep(Retraso + i * 15);
                var r = LeerCrudo();
                if (r == null) continue;
                if (!eco && r.AsSpan().SequenceEqual(pkt)) continue;
                if (!eco || r[0] == pkt[0]) return r;
            }
            return null;
        });
    }

    public T Bajo<T>(Func<T> f)
    {
        lock (bloqueo)
        {
            bool tomado = false;
            try
            {
                try { tomado = candado.WaitOne(3000); } catch (AbandonedMutexException) { tomado = true; }
                return f();
            }
            finally
            {
                if (tomado) candado.ReleaseMutex();
            }
        }
    }

    bool EnviarCrudo(byte[] pkt)
    {
        var buf = new byte[65];
        pkt.CopyTo(buf, 1);
        return Nativo.HidD_SetFeature(cfg, buf, buf.Length);
    }

    byte[]? LeerCrudo()
    {
        var buf = new byte[65];
        if (!Nativo.HidD_GetFeature(cfg, buf, buf.Length)) return null;
        return buf[1..];
    }

    void IniciarLector()
    {
        lector = new Thread(() =>
        {
            var buf = new byte[65];
            while (vivo && eventos != null)
            {
                if (!Nativo.ReadFile(eventos, buf, buf.Length, out int n, IntPtr.Zero) || n <= 0)
                {
                    if (!vivo) break;
                    Thread.Sleep(200);
                    continue;
                }
                try { Evento?.Invoke(buf[..n]); } catch { }
            }
        }) { IsBackground = true, Name = "eventos-hid" };
        lector.Start();
    }

    public void Dispose()
    {
        vivo = false;
        Nativo.CancelIoEx(eventos, IntPtr.Zero);
        eventos?.Dispose();
        cfg.Dispose();
    }
}

static class Nativo
{
    [StructLayout(LayoutKind.Sequential)]
    struct SpDid { public int cbSize; public Guid g; public int flags; public IntPtr r; }

    [StructLayout(LayoutKind.Sequential)]
    struct Atributos { public int Size; public ushort VendorID; public ushort ProductID; public ushort Version; }

    [StructLayout(LayoutKind.Sequential)]
    struct Caps
    {
        public ushort Usage, UsagePage, InLen, OutLen, FeatLen;
        [MarshalAs(UnmanagedType.ByValArray, SizeConst = 17)] public ushort[] r;
        public ushort a, b, c, d, e, f, g, h, i, j;
    }

    [DllImport("hid.dll")] static extern void HidD_GetHidGuid(out Guid g);
    [DllImport("hid.dll")] static extern bool HidD_GetAttributes(SafeFileHandle h, ref Atributos a);
    [DllImport("hid.dll")] static extern bool HidD_GetPreparsedData(SafeFileHandle h, out IntPtr p);
    [DllImport("hid.dll")] static extern bool HidD_FreePreparsedData(IntPtr p);
    [DllImport("hid.dll")] static extern int HidP_GetCaps(IntPtr p, ref Caps c);
    [DllImport("hid.dll", SetLastError = true)] public static extern bool HidD_SetFeature(SafeFileHandle h, byte[] b, int n);
    [DllImport("hid.dll", SetLastError = true)] public static extern bool HidD_GetFeature(SafeFileHandle h, byte[] b, int n);
    [DllImport("setupapi.dll", SetLastError = true)] static extern IntPtr SetupDiGetClassDevs(ref Guid g, IntPtr e, IntPtr w, int f);
    [DllImport("setupapi.dll", SetLastError = true)] static extern bool SetupDiEnumDeviceInterfaces(IntPtr s, IntPtr d, ref Guid g, int i, ref SpDid did);
    [DllImport("setupapi.dll", SetLastError = true, CharSet = CharSet.Unicode)] static extern bool SetupDiGetDeviceInterfaceDetail(IntPtr s, ref SpDid did, IntPtr det, int sz, out int req, IntPtr dev);
    [DllImport("setupapi.dll")] static extern bool SetupDiDestroyDeviceInfoList(IntPtr s);
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)] static extern SafeFileHandle CreateFile(string n, uint a, uint s, IntPtr sec, uint c, uint f, IntPtr t);
    [DllImport("kernel32.dll", SetLastError = true)] public static extern bool ReadFile(SafeFileHandle h, byte[] b, int n, out int leidos, IntPtr o);
    [DllImport("kernel32.dll")] public static extern bool CancelIoEx(SafeFileHandle? h, IntPtr o);

    public static SafeFileHandle Abrir(string ruta, bool leer = false) =>
        CreateFile(ruta, leer ? 0xC0000000 : 0xC0000000, 3, IntPtr.Zero, 3, 0, IntPtr.Zero);

    public static List<(string ruta, ushort vid, ushort pid, ushort up, ushort u)> Listar()
    {
        var res = new List<(string, ushort, ushort, ushort, ushort)>();
        HidD_GetHidGuid(out var g);
        var set = SetupDiGetClassDevs(ref g, IntPtr.Zero, IntPtr.Zero, 0x12);
        try
        {
            var did = new SpDid { cbSize = Marshal.SizeOf<SpDid>() };
            for (int i = 0; SetupDiEnumDeviceInterfaces(set, IntPtr.Zero, ref g, i, ref did); i++)
            {
                SetupDiGetDeviceInterfaceDetail(set, ref did, IntPtr.Zero, 0, out int req, IntPtr.Zero);
                var det = Marshal.AllocHGlobal(req);
                try
                {
                    Marshal.WriteInt32(det, IntPtr.Size == 8 ? 8 : 6);
                    if (!SetupDiGetDeviceInterfaceDetail(set, ref did, det, req, out _, IntPtr.Zero)) continue;
                    var ruta = Marshal.PtrToStringUni(det + 4)!;
                    if (!ruta.Contains("vid_3151", StringComparison.OrdinalIgnoreCase)) continue;
                    using var h = CreateFile(ruta, 0, 3, IntPtr.Zero, 3, 0, IntPtr.Zero);
                    if (h.IsInvalid) continue;
                    var at = new Atributos { Size = Marshal.SizeOf<Atributos>() };
                    if (!HidD_GetAttributes(h, ref at)) continue;
                    ushort up = 0, u = 0;
                    if (HidD_GetPreparsedData(h, out var pp))
                    {
                        var c = new Caps { r = new ushort[17] };
                        if (HidP_GetCaps(pp, ref c) == 0x110000) { up = c.UsagePage; u = c.Usage; }
                        HidD_FreePreparsedData(pp);
                    }
                    res.Add((ruta, at.VendorID, at.ProductID, up, u));
                }
                finally { Marshal.FreeHGlobal(det); }
            }
        }
        finally { SetupDiDestroyDeviceInfoList(set); }
        return res;
    }
}
