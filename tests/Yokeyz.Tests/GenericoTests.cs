using System.Runtime.InteropServices;
using System.Text.Json.Nodes;
using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

public class GenericoTests
{
    static readonly Dictionary<int, Accion> AaB = new() { [0x41] = new Accion("tecla", new[] { 0x42 }, 0) };

    [Fact]
    public void Decidir_remapea()
    {
        var (t, e, m) = GanchoTeclas.Decidir(0x41, true, 0, AaB);
        Assert.True(t);
        Assert.Equal(new[] { new Entrada(0x42, true) }, e);
        Assert.Equal(-1, m);
    }

    [Fact]
    public void Decidir_ignora_lo_inyectado_y_lo_libre()
    {
        Assert.False(GanchoTeclas.Decidir(0x41, true, GanchoTeclas.Marca, AaB).tragar);
        Assert.Empty(GanchoTeclas.Decidir(0x41, true, GanchoTeclas.Marca, AaB).enviar);
        Assert.False(GanchoTeclas.Decidir(0x43, true, 0, AaB).tragar);
    }

    [Fact]
    public void Decidir_combo_y_macro()
    {
        var m = new Dictionary<int, Accion> { [0x70] = new Accion("combo", new[] { 0xA2, 0x43 }, 0), [0x71] = new Accion("macro", Array.Empty<int>(), 3) };
        Assert.Equal(new[] { new Entrada(0xA2, true), new Entrada(0x43, true) }, GanchoTeclas.Decidir(0x70, true, 0, m).enviar);
        Assert.Equal(new[] { new Entrada(0x43, false), new Entrada(0xA2, false) }, GanchoTeclas.Decidir(0x70, false, 0, m).enviar);
        Assert.Equal(3, GanchoTeclas.Decidir(0x71, true, 0, m).macro);
        Assert.Equal(-1, GanchoTeclas.Decidir(0x71, false, 0, m).macro);
    }

    [Fact]
    public void Distribuciones()
    {
        Assert.Equal(87, Distribucion.Teclas("tkl").Count);
        Assert.Equal(104, Distribucion.Teclas("100").Count);
        Assert.Equal(61, Distribucion.Teclas("60").Count);
        Assert.All(new[] { "tkl", "100", "60" }, t => Assert.Equal(Distribucion.Teclas(t).Count, Distribucion.Teclas(t).Select(x => x.Hid).Distinct().Count()));
    }

    [Fact]
    public void Dispositivo_guarda_y_traduce()
    {
        var ruta = Path.Combine(Path.GetTempPath(), "yk-gen-" + Guid.NewGuid() + ".json");
        try
        {
            var d = new DispositivoGenerico(new Candidato("generico", "generico:0", "G", 0, 0), ruta, false);
            var m = new Dictionary<string, Func<JsonNode?, object?>>();
            d.Registrar(m);
            int a = d.Caps.Teclas!.First(t => t.Hid == 4).I;
            int f1 = d.Caps.Teclas!.First(t => t.Hid == 58).I;
            m["teclas.poner"](JsonNode.Parse($"{{\"capa\":0,\"cambios\":[{{\"i\":{a},\"valor\":[0,0,5,0]}},{{\"i\":{f1},\"valor\":[0,224,6,0]}}]}}"));
            var mapa = d.Mapa();
            Assert.Equal(new Accion("tecla", new[] { 0x42 }, 0).Teclas, mapa[0x41].Teclas);
            Assert.Equal("combo", mapa[0x70].Tipo);
            Assert.Equal(new[] { 0xA2, 0x43 }, mapa[0x70].Teclas);
            var d2 = new DispositivoGenerico(new Candidato("generico", "generico:0", "G", 0, 0), ruta, false);
            Assert.Equal(2, d2.Mapa().Count);
            m["teclas.poner"](JsonNode.Parse($"{{\"capa\":0,\"cambios\":[{{\"i\":{a},\"valor\":[0,0,4,0]}}]}}"));
            Assert.Single(d.Mapa());
        }
        finally { File.Delete(ruta); }
    }
}

public class GanchoRealTests
{
    [StructLayout(LayoutKind.Sequential)] struct KB { public uint vk, scan, flags, time; public nuint extra; }
    [StructLayout(LayoutKind.Sequential)] struct MSG { public nint h; public uint m; public nuint w; public nint l; public uint t; public int x, y; }
    delegate nint Proc(int c, nint w, nint l);
    [DllImport("user32.dll")] static extern nint SetWindowsHookEx(int id, Proc p, nint mod, uint hilo);
    [DllImport("user32.dll")] static extern bool UnhookWindowsHookEx(nint h);
    [DllImport("user32.dll")] static extern nint CallNextHookEx(nint h, int c, nint w, nint l);
    [DllImport("user32.dll")] static extern int GetMessage(out MSG m, nint h, uint a, uint b);
    [DllImport("user32.dll")] static extern bool PostThreadMessage(uint t, uint m, nuint w, nint l);
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    [DllImport("kernel32.dll")] static extern nint GetModuleHandle(string? n);

    [Fact]
    public void F24_sale_como_F23()
    {
        var log = new List<(uint vk, bool arriba, nuint extra)>();
        uint id = 0;
        var listo = new ManualResetEventSlim();
        Proc p = (c, w, l) =>
        {
            var k = Marshal.PtrToStructure<KB>(l);
            if (k.vk is 0x86 or 0x87) lock (log) log.Add((k.vk, w == 0x101, k.extra));
            return k.vk is 0x86 or 0x87 && k.extra == GanchoTeclas.Marca ? 1 : CallNextHookEx(0, c, w, l);
        };
        var t = new Thread(() =>
        {
            id = GetCurrentThreadId();
            var h = SetWindowsHookEx(13, p, GetModuleHandle(null), 0);
            listo.Set();
            try { while (GetMessage(out _, 0, 0, 0) > 0) { } } finally { UnhookWindowsHookEx(h); }
        }) { IsBackground = true };
        t.Start();
        listo.Wait(2000);
        try
        {
            GanchoTeclas.Activar(new Dictionary<int, Accion> { [0x87] = new Accion("tecla", new[] { 0x86 }, 0) });
            Thread.Sleep(200);
            GanchoRealTestsEnviar.Crudo(0x87, true);
            GanchoRealTestsEnviar.Crudo(0x87, false);
            Thread.Sleep(500);
        }
        finally
        {
            GanchoTeclas.Desactivar();
            PostThreadMessage(id, 0x12, 0, 0);
            t.Join(2000);
        }
        GC.KeepAlive(p);
        lock (log)
        {
            Assert.DoesNotContain(log, x => x.vk == 0x87);
            Assert.Contains(log, x => x.vk == 0x86 && !x.arriba && x.extra == GanchoTeclas.Marca);
            Assert.Contains(log, x => x.vk == 0x86 && x.arriba && x.extra == GanchoTeclas.Marca);
        }
        Assert.False(GanchoTeclas.Activo);
    }
}

static class GanchoRealTestsEnviar
{
    [StructLayout(LayoutKind.Sequential)] struct KI { public ushort vk, scan; public uint flags, time; public nuint extra; }
    [StructLayout(LayoutKind.Explicit, Size = 40)] struct IN { [FieldOffset(0)] public uint type; [FieldOffset(8)] public KI ki; }
    [DllImport("user32.dll")] static extern uint SendInput(uint n, IN[] i, int tam);
    public static void Crudo(int vk, bool abajo) => SendInput(1, new[] { new IN { type = 1, ki = new KI { vk = (ushort)vk, flags = abajo ? 0u : 2u, extra = 7 } } }, Marshal.SizeOf<IN>());
}
