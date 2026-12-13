using Microsoft.Win32.SafeHandles;

namespace Yokeyz.Dispositivos;

interface ITransporte : IDisposable
{
    byte[] Pedir(byte[] datos32);
}

sealed class TransporteHidVia : ITransporte
{
    readonly SafeFileHandle h;
    readonly FileStream fs;
    readonly object bloqueo = new();

    public TransporteHidVia(string ruta)
    {
        h = Nativo.AbrirAsincrono(ruta);
        if (h.IsInvalid) throw new DesconectadoException();
        fs = new FileStream(h, FileAccess.ReadWrite, 0, true);
    }

    public byte[] Pedir(byte[] datos32)
    {
        lock (bloqueo)
        {
            var sal = new byte[33];
            Array.Copy(datos32, 0, sal, 1, Math.Min(32, datos32.Length));
            try { fs.Write(sal, 0, sal.Length); fs.Flush(); }
            catch { throw new DesconectadoException(); }
            var limite = DateTime.UtcNow.AddMilliseconds(500);
            while (true)
            {
                var resto = limite - DateTime.UtcNow;
                if (resto <= TimeSpan.Zero) throw new DesconectadoException();
                var ent = new byte[33];
                var t = fs.ReadAsync(ent, 0, ent.Length);
                try
                {
                    if (!t.Wait(resto)) { Nativo.CancelIoEx(h, IntPtr.Zero); throw new DesconectadoException(); }
                }
                catch (AggregateException) { throw new DesconectadoException(); }
                if (t.Result <= 0) throw new DesconectadoException();
                var r = ent.Skip(1).Take(32).ToArray();
                if (r[0] == datos32[0] || r[0] == 0xFF) return r;
            }
        }
    }

    public void Dispose() { try { fs.Dispose(); } catch { } h.Dispose(); }
}

sealed class ViaProtocolo
{
    public const int CanalBacklight = 1, CanalRgbLight = 2, CanalRgbMatrix = 3;
    public const int Brillo = 1, Efecto = 2, Velocidad = 3, Color = 4;

    readonly ITransporte t;
    public ViaProtocolo(ITransporte t) => this.t = t;

    byte[] P(params byte[] d)
    {
        var b = new byte[32];
        Array.Copy(d, b, Math.Min(32, d.Length));
        return t.Pedir(b);
    }

    public static bool SinManejar(byte[] r) => r.Length > 0 && r[0] == 0xFF;

    public int Version() { var r = P(0x01); return SinManejar(r) ? 0 : r[1] << 8 | r[2]; }
    public int Capas() => P(0x11)[1];
    public ushort LeerTecla(int capa = 0, int fila = 0, int col = 0) { var r = P(0x04, (byte)capa, (byte)fila, (byte)col); return (ushort)(r[4] << 8 | r[5]); }
    public void PonerTecla(int capa = 0, int fila = 0, int col = 0, ushort codigo = 0) => P(0x05, (byte)capa, (byte)fila, (byte)col, (byte)(codigo >> 8), (byte)codigo);

    public byte[] LeerBuffer(int desde = 0, int n = 0)
    {
        var res = new List<byte>(n);
        while (res.Count < n)
        {
            int k = Math.Min(28, n - res.Count), o = desde + res.Count;
            var r = P(0x12, (byte)(o >> 8), (byte)o, (byte)k);
            res.AddRange(r.Skip(4).Take(k));
        }
        return res.ToArray();
    }

    public byte[] LeerValor(int canal = 0, int id = 0) => P(0x08, (byte)canal, (byte)id).Skip(3).ToArray();
    public byte[]? ProbarValor(int canal, int id) { var r = P(0x08, (byte)canal, (byte)id); return SinManejar(r) ? null : r.Skip(3).ToArray(); }
    public void PonerValor(int canal = 0, int id = 0, params byte[] v) => P(new byte[] { 0x07, (byte)canal, (byte)id }.Concat(v ?? Array.Empty<byte>()).ToArray());
    public void Guardar(int canal = 0) => P(0x09, (byte)canal);
    public int MacrosCantidad() => P(0x0C)[1];
    public int MacrosTamano() { var r = P(0x0D); return r[1] << 8 | r[2]; }

    public byte[] MacrosLeer()
    {
        int n = MacrosTamano();
        var res = new List<byte>(n);
        while (res.Count < n)
        {
            int k = Math.Min(28, n - res.Count), o = res.Count;
            var r = P(0x0E, (byte)(o >> 8), (byte)o, (byte)k);
            res.AddRange(r.Skip(4).Take(k));
        }
        return res.ToArray();
    }

    public void MacrosPoner(byte[]? b = null)
    {
        b ??= Array.Empty<byte>();
        for (int o = 0; o < b.Length; o += 28)
        {
            int k = Math.Min(28, b.Length - o);
            P(new byte[] { 0x0F, (byte)(o >> 8), (byte)o, (byte)k }.Concat(b.Skip(o).Take(k)).ToArray());
        }
    }

    public byte[] Vial(params byte[] d) => P(new byte[] { 0xFE }.Concat(d).ToArray());
}
