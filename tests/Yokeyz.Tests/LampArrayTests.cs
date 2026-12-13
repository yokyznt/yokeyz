using System.Text.Json.Nodes;
using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

sealed class LamparasFalsas : ILamparas
{
    public readonly (byte r, byte g, byte b)[] Colores = new (byte, byte, byte)[4];
    public int Cantidad => 4;
    public bool Conectado => true;
    public (double x, double y) Posicion(int i) => (0.01 + i * 0.019, 0.03);
    public IReadOnlyList<int> IndicesDeVk(int vk) => vk switch { 0x41 => new[] { 0 }, 0x1B => new[] { 3 }, _ => Array.Empty<int>() };
    public void Poner(int[] indices, (byte r, byte g, byte b)[] c) { for (int k = 0; k < indices.Length; k++) Colores[indices[k]] = c[k]; }
    public void Todo((byte r, byte g, byte b) c) => Array.Fill(Colores, c);
    public double Brillo { get; set; } = 1;
    public void Dispose() { }
}

public class LampArrayTests
{
    [Fact]
    public void Posicion_a_unidades()
    {
        Assert.Equal(2, Lampara.AUnidades(0.038));
        Assert.Equal(1, Lampara.AUnidades(0.019));
    }

    [Fact]
    public void Teclas_y_pintar()
    {
        var f = new LamparasFalsas();
        var d = new DispositivoLampArray(f, new Candidato("lamparray", "lamparray:045e:0001", "DL", 0x045E, 1));
        Assert.Equal(new[] { 0.0, 1, 2, 3 }, d.Caps.Teclas!.Select(t => t.X));
        Assert.All(d.Caps.Teclas!, t => Assert.Equal(0, t.Y));
        Assert.Equal(4, d.Caps.Teclas![0].Hid);
        Assert.Equal(41, d.Caps.Teclas![3].Hid);
        Assert.True(d.Caps.LucesPorTecla);
        Assert.False(d.Caps.LucesFirmware || d.Caps.Reasignar || d.Caps.Magnetico);
        var m = new Dictionary<string, Func<JsonNode?, object?>>();
        d.Registrar(m);
        m["pintar.poner"](JsonNode.Parse("{\"capa\":0,\"colores\":[\"#ff0000\",\"#00ff00\",\"#0000ff\",\"#ffffff\",\"#123456\"]}"));
        Assert.Equal(((byte)0, (byte)255, (byte)0), f.Colores[1]);
        m["luces.poner"](JsonNode.Parse("{\"brillo\":2}"));
        Assert.Equal(0.5, f.Brillo);
    }

    [Fact]
    public void Detector_no_duplica_vid_pid()
    {
        var a = new ControladorFijo("rongyuan", new Candidato("rongyuan", "rongyuan:3151:5029", "R", 0x3151, 0x5029));
        var b = new ControladorFijo("lamparray", new Candidato("lamparray", "lamparray:3151:5029", "L", 0x3151, 0x5029), new Candidato("lamparray", "lamparray:045e:0001", "M", 0x045E, 1));
        var l = Detector.Listar(new IControlador[] { a, b });
        Assert.Equal(new[] { "rongyuan:3151:5029", "lamparray:045e:0001" }, l.Select(c => c.Clave));
    }

    [Fact]
    public void Modo_basico_solo_sin_teclados()
    {
        var g = new ControladorFijo("generico", new Candidato("generico", "generico:0", "B", 0, 0));
        var r = new ControladorFijo("rongyuan", new Candidato("rongyuan", "rongyuan:3151:5029", "R", 0x3151, 0x5029));
        Assert.Equal(new[] { "rongyuan:3151:5029" }, Detector.Listar(new IControlador[] { r, g }).Select(c => c.Clave));
        Assert.Equal(new[] { "generico:0" }, Detector.Listar(new IControlador[] { new ControladorFijo("rongyuan"), g }).Select(c => c.Clave));
    }

    sealed class ControladorFijo : IControlador
    {
        readonly Candidato[] c;
        public ControladorFijo(string f, params Candidato[] c) { Familia = f; this.c = c; }
        public string Familia { get; }
        public IEnumerable<Candidato> Buscar() => c;
        public IDispositivo? Abrir(Candidato x) => null;
    }
}
