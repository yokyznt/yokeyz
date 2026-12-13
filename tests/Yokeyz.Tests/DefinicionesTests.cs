using System.Text.Json.Nodes;
using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

public class DefinicionesTests
{
    static string Datos(string n) => Path.Combine(AppContext.BaseDirectory, "datos", n);

    [Fact]
    public void Kle_respeta_ancho_y_matriz()
    {
        var l = Kle.Parsear(JsonNode.Parse("[[\"0,0\",\"0,1\",{\"w\":2},\"0,2\"],[{\"x\":0.5,\"y\":0.25},\"1,0\"]]")!.AsArray());
        Assert.Equal(4, l.Count);
        Assert.Equal(new[] { 0.0, 1, 2 }, l.Take(3).Select(t => t.X));
        Assert.Equal(2, l[2].An);
        Assert.Equal(2, l[2].Col);
        Assert.Equal(new TeclaKle(0.5, 1.25, 1, 1, 1, 0), l[3]);
    }

    [Fact]
    public void Kle_ignora_opciones_de_layout_no_por_defecto()
    {
        var l = Kle.Parsear(JsonNode.Parse("[[\"0,0\\n\\n\\n\\n\\n\\n\\n\\n0,0\",\"0,1\\n\\n\\n\\n\\n\\n\\n\\n0,1\"]]")!.AsArray());
        Assert.Single(l);
    }

    [Theory]
    [InlineData("vial.xz")]
    [InlineData("vial.lzma")]
    public void Lzma_descomprime_como_python(string archivo)
    {
        var esperado = File.ReadAllText(Datos("vial.json"));
        var res = System.Text.Encoding.UTF8.GetString(Lzma.Descomprimir(File.ReadAllBytes(Datos(archivo))));
        Assert.Equal(esperado, res);
    }

    [Fact]
    public void Vial_arma_la_definicion_por_bloques()
    {
        var comp = File.ReadAllBytes(Datos("vial.xz"));
        var t = new TransporteFalso
        {
            Responder = d =>
            {
                if (d[0] != 0xFE) return null;
                if (d[1] == 0x00) return new byte[] { 6, 0, 0, 0, 1, 2, 3, 4 };
                if (d[1] == 0x01) return BitConverter.GetBytes(comp.Length);
                int b = BitConverter.ToInt32(d, 2);
                return comp.Skip(b * 32).Take(32).ToArray();
            }
        };
        var def = ViaDefiniciones.Vial(new ViaProtocolo(t));
        Assert.True(ViaDefiniciones.Valida(def));
        Assert.Equal("Prueba Vial", def!["name"]!.GetValue<string>());
    }
}
