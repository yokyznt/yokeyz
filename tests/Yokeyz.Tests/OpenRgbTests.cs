using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.Json.Nodes;
using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

sealed class ServidorOpenRgbFalso : IDisposable
{
    readonly TcpListener l = new(IPAddress.Loopback, 0);
    public int Puerto => ((IPEndPoint)l.LocalEndpoint).Port;
    public readonly List<(int dev, int id, byte[] datos)> Recibido = new();
    public int Cantidad = 1;
    readonly CancellationTokenSource corte = new();

    public ServidorOpenRgbFalso()
    {
        l.Start();
        Task.Run(async () =>
        {
            while (!corte.IsCancellationRequested)
            {
                TcpClient c;
                try { c = await l.AcceptTcpClientAsync(corte.Token); } catch { return; }
                _ = Task.Run(() => Atender(c));
            }
        });
    }

    static void Leer(Stream s, byte[] b) { int n = 0; while (n < b.Length) { int k = s.Read(b, n, b.Length - n); if (k <= 0) throw new IOException(); n += k; } }

    void Atender(TcpClient c)
    {
        using var _ = c;
        var s = c.GetStream();
        try
        {
            while (true)
            {
                var h = new byte[16]; Leer(s, h);
                int dev = BitConverter.ToInt32(h, 4), id = BitConverter.ToInt32(h, 8);
                var d = new byte[BitConverter.ToInt32(h, 12)]; Leer(s, d);
                lock (Recibido) Recibido.Add((dev, id, d));
                byte[]? r = id switch { 40 => BitConverter.GetBytes(3), 0 => BitConverter.GetBytes(Cantidad), 1 => Controlador(), _ => null };
                if (r != null) { s.Write(ClienteOpenRgb.Cabecera(dev, id, r.Length)); s.Write(r); }
            }
        }
        catch { }
    }

    public static byte[] Controlador()
    {
        var m = new MemoryStream();
        var w = new BinaryWriter(m);
        void T(string x) { var b = Encoding.UTF8.GetBytes(x + "\0"); w.Write((ushort)b.Length); w.Write(b); }
        w.Write(0);
        w.Write(5); T("Teclado Falso"); T("Marca"); T("desc"); T("1.0"); T("serie"); T("HID");
        w.Write((ushort)1); w.Write(0);
        T("Direct"); w.Write(0); w.Write(0u); w.Write(0u); w.Write(0u); w.Write(0u); w.Write(0u); w.Write(0u); w.Write(0u); w.Write(0u); w.Write(0u); w.Write(0u); w.Write(0u); w.Write((ushort)0);
        w.Write((ushort)1);
        T("Teclas"); w.Write(2); w.Write(3u); w.Write(3u); w.Write(3u);
        w.Write((ushort)24); w.Write(2u); w.Write(2u); w.Write(0u); w.Write(1u); w.Write(0xFFFFFFFFu); w.Write(2u);
        w.Write((ushort)3);
        T("Key: Escape"); w.Write(0u); T("Key: A"); w.Write(1u); T("Key: Logo"); w.Write(2u);
        w.Write((ushort)3); for (int k = 0; k < 3; k++) w.Write(0u);
        var b = m.ToArray();
        BitConverter.GetBytes(b.Length).CopyTo(b, 0);
        return b;
    }

    public void Dispose() { corte.Cancel(); l.Stop(); }
}

public class OpenRgbTests
{
    [Fact]
    public void Cabecera_de_cantidad()
    {
        Assert.Equal(Convert.FromHexString("4F524742000000000000000000000000"), ClienteOpenRgb.Cabecera(0, 0, 0));
    }

    [Fact]
    public void Cantidad_con_servidor_falso()
    {
        using var srv = new ServidorOpenRgbFalso { Cantidad = 2 };
        using var c = new ClienteOpenRgb("127.0.0.1", srv.Puerto);
        Assert.Equal(3, c.Protocolo());
        Assert.Equal(2, c.Cantidad());
    }

    [Fact]
    public void Parsea_matriz_y_leds()
    {
        var d = ClienteOpenRgb.Parsear(ServidorOpenRgbFalso.Controlador(), 3);
        Assert.Equal(5, d.Tipo);
        Assert.Equal("Teclado Falso", d.Nombre);
        Assert.Single(d.Zonas);
        Assert.Equal(new uint[] { 0, 1, 0xFFFFFFFF, 2 }, d.Zonas[0].Matriz);
        Assert.Equal(new[] { "Key: Escape", "Key: A", "Key: Logo" }, d.Leds);
    }

    [Fact]
    public void Puerto_cerrado_responde_rapido()
    {
        var l = new TcpListener(IPAddress.Loopback, 0); l.Start(); int p = ((IPEndPoint)l.LocalEndpoint).Port; l.Stop();
        ControladorOpenRgb.Host = "127.0.0.1"; ControladorOpenRgb.Puerto = p;
        var sw = Stopwatch.StartNew();
        var r = new ControladorOpenRgb().Buscar().ToList();
        sw.Stop();
        Assert.Empty(r);
        Assert.True(sw.ElapsedMilliseconds < 300, sw.ElapsedMilliseconds + " ms");
        ControladorOpenRgb.Puerto = 6742;
    }

    [Fact]
    public void Buscar_abrir_y_pintar()
    {
        using var srv = new ServidorOpenRgbFalso();
        ControladorOpenRgb.Host = "127.0.0.1"; ControladorOpenRgb.Puerto = srv.Puerto;
        try
        {
            var ctrl = new ControladorOpenRgb();
            var c = Assert.Single(ctrl.Buscar());
            Assert.Equal("openrgb:Teclado Falso", c.Clave);
            using var d = ctrl.Abrir(c)!;
            Assert.Equal(new[] { 41, 4, 0 }, d.Caps.Teclas!.Select(t => t.Hid));
            Assert.Equal((1.0, 1.0), (d.Caps.Teclas![2].X, d.Caps.Teclas![2].Y));
            Assert.Equal("Logo", d.Caps.Teclas![2].Etiqueta);
            var m = new Dictionary<string, Func<JsonNode?, object?>>();
            d.Registrar(m);
            m["pintar.poner"](JsonNode.Parse("{\"colores\":[\"#ff0000\",\"#00ff00\",\"#0000ff\"]}"));
            Thread.Sleep(200);
            byte[] u;
            lock (srv.Recibido) u = srv.Recibido.Last(x => x.id == 1050).datos;
            Assert.Equal(3, BitConverter.ToUInt16(u, 4));
            Assert.Equal(new byte[] { 255, 0, 0, 0, 0, 255, 0, 0, 0, 0, 255, 0 }, u.Skip(6).ToArray());
            lock (srv.Recibido) Assert.Contains(srv.Recibido, x => x.id == 1100);
        }
        finally { ControladorOpenRgb.Puerto = 6742; }
    }
}
