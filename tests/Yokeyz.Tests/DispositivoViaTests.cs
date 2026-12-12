using System.Text.Json.Nodes;
using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

sealed class TecladoViaFalso
{
    public const int Filas = 4, Cols = 4, NCapas = 2;
    public readonly ushort[,,] Mapa = new ushort[NCapas, Filas, Cols];
    public byte[] Macros = new byte[64];
    public readonly Dictionary<(int, int), byte[]> Valores = new() { [(3, 1)] = new byte[] { 128 }, [(3, 2)] = new byte[] { 1 }, [(3, 3)] = new byte[] { 64 }, [(3, 4)] = new byte[] { 0, 255 } };
    public readonly TransporteFalso T = new();

    public TecladoViaFalso()
    {
        for (int k = 0; k < NCapas; k++) for (int f = 0; f < Filas; f++) for (int c = 0; c < Cols; c++) Mapa[k, f, c] = (ushort)(k == 0 ? 4 + f * Cols + c : 0);
        Mapa[0, 3, 3] = 0x5220;
        T.Responder = Responder;
    }

    byte[]? Responder(byte[] d)
    {
        switch (d[0])
        {
            case 0x01: return new byte[] { 1, 0, 12 };
            case 0x11: return new byte[] { 0x11, NCapas };
            case 0x0C: return new byte[] { 0x0C, 4 };
            case 0x0D: return new byte[] { 0x0D, 0, (byte)Macros.Length };
            case 0xFE: return new byte[] { 0xFF };
            case 0x04: return new byte[] { 4, d[1], d[2], d[3], (byte)(Mapa[d[1], d[2], d[3]] >> 8), (byte)Mapa[d[1], d[2], d[3]] };
            case 0x05: Mapa[d[1], d[2], d[3]] = (ushort)(d[4] << 8 | d[5]); return null;
            case 0x12:
            {
                int o = d[1] << 8 | d[2], n = d[3];
                var r = new byte[32]; r[0] = 0x12;
                for (int i = 0; i < n; i++) { int b = o + i, q = b / 2; ushort w = Mapa[q / (Filas * Cols), q % (Filas * Cols) / Cols, q % Cols]; r[4 + i] = b % 2 == 0 ? (byte)(w >> 8) : (byte)w; }
                return r;
            }
            case 0x0E: { int o = d[1] << 8 | d[2]; var r = new byte[32]; r[0] = 0x0E; Array.Copy(Macros, o, r, 4, d[3]); return r; }
            case 0x0F: { int o = d[1] << 8 | d[2]; Array.Copy(d, 4, Macros, o, d[3]); return null; }
            case 0x08: return Valores.TryGetValue((d[1], d[2]), out var v) ? new byte[] { 8, d[1], d[2] }.Concat(v).ToArray() : new byte[] { 0xFF };
            case 0x07: Valores[(d[1], d[2])] = d.Skip(3).Take(2).ToArray(); return null;
        }
        return null;
    }
}

public class DispositivoViaTests
{
    static readonly JsonObject Def = JsonNode.Parse("{\"name\":\"Falso\",\"matrix\":{\"rows\":4,\"cols\":4},\"layouts\":{\"keymap\":[[\"0,0\",\"0,1\",\"0,2\",\"0,3\"],[\"1,0\",\"1,1\",\"1,2\",\"1,3\"],[\"2,0\",\"2,1\",\"2,2\",\"2,3\"],[\"3,0\",\"3,1\",{\"w\":2},\"3,2\",\"3,3\"]]},\"menus\":[{\"label\":\"L\",\"content\":[{\"label\":\"Efecto\",\"type\":\"dropdown\",\"content\":[\"id_qmk_rgb_matrix_effect\",3,2],\"options\":[[\"00. None\",0],[\"01. SOLID_COLOR\",1],[\"02. BREATHING\",2],[\"03. CYCLE_ALL\",3]]}]}]}")!.AsObject();

    static (DispositivoVia d, TecladoViaFalso k, Dictionary<string, Func<JsonNode?, object?>> m) Crear()
    {
        var k = new TecladoViaFalso();
        var d = new DispositivoVia(k.T, new Candidato("via", "via:1234:5678", "Falso", 0x1234, 0x5678), Def);
        var m = new Dictionary<string, Func<JsonNode?, object?>>();
        d.Registrar(m);
        return (d, k, m);
    }

    static JsonNode J(object? o) => System.Text.Json.JsonSerializer.SerializeToNode(o)!;

    [Fact]
    public void Caps_salen_de_la_definicion()
    {
        var (d, _, _) = Crear();
        Assert.Equal(16, d.Caps.Teclas!.Count);
        Assert.Equal(2, d.Caps.Capas);
        Assert.False(d.Caps.Magnetico);
        Assert.True(d.Caps.Macros);
        Assert.Equal(new[] { 0, 1, 2, 3 }, d.Caps.Efectos);
        Assert.Equal(2, d.Caps.Teclas!.First(t => t.I == 14).An);
        Assert.Equal(4, d.Caps.Teclas!.First(t => t.I == 0).Hid);
    }

    [Fact]
    public void Teclas_leer_y_poner()
    {
        var (_, k, m) = Crear();
        var r = J(m["teclas.leer"](JsonNode.Parse("{\"capa\":1}")));
        Assert.Equal(16, r["matriz"]!.AsArray().Count);
        k.T.Enviado.Clear();
        m["teclas.poner"](JsonNode.Parse("{\"capa\":1,\"cambios\":[{\"i\":5,\"valor\":[0,0,4,0]}]}"));
        Assert.Equal(new byte[] { 0x05, 1, 1, 1, 0, 4 }, k.T.Enviado[0].Take(6));
        var cero = J(m["teclas.leer"](JsonNode.Parse("{\"capa\":0}")));
        Assert.Equal("[254,82,32,0]", cero["matriz"]![15]!.ToJsonString());
    }

    [Theory]
    [InlineData(new[] { 0, 0, 4, 0 }, 0x0004)]
    [InlineData(new[] { 0, 224, 6, 0 }, 0x0106)]
    [InlineData(new[] { 0, 224, 225, 6 }, 0x0306)]
    [InlineData(new[] { 0, 228, 6, 0 }, 0x1106)]
    [InlineData(new[] { 9, 0, 3, 0 }, 0x7703)]
    [InlineData(new[] { 254, 0x52, 0x20, 0 }, 0x5220)]
    public void Codigos_ida_y_vuelta(int[] v, int q)
    {
        Assert.Equal(q, CodigosVia.A(v, true));
        Assert.Equal(v, CodigosVia.De((ushort)q, true));
    }

    [Fact]
    public void Macros_ida_y_vuelta()
    {
        var (_, k, m) = Crear();
        m["macros.poner"](JsonNode.Parse("{\"n\":1,\"eventos\":[{\"tipo\":\"tecla\",\"hid\":4,\"abajo\":true},{\"tipo\":\"retraso\",\"ms\":50},{\"tipo\":\"tecla\",\"hid\":4,\"abajo\":false}]}"));
        Assert.Equal(0, k.Macros[0]);
        var r = J(m["macros.leer"](JsonNode.Parse("{\"n\":1}")));
        Assert.Equal(3, r["eventos"]!.AsArray().Count);
        Assert.Equal(50, r["eventos"]![1]!["ms"]!.GetValue<int>());
        Assert.Throws<InvalidOperationException>(() => m["macros.poner"](JsonNode.Parse("{\"n\":9}")));
    }

    [Fact]
    public void Luces_mapean_modos()
    {
        var (_, k, m) = Crear();
        var l = J(m["luces.leer"](null));
        Assert.Equal(1, l["modo"]!.GetValue<int>());
        Assert.Equal(2, l["brillo"]!.GetValue<int>());
        m["luces.poner"](JsonNode.Parse("{\"modo\":2,\"brillo\":4,\"color\":\"#ff0000\"}"));
        Assert.Equal(2, k.Valores[(3, 2)][0]);
        Assert.Equal(255, k.Valores[(3, 1)][0]);
        Assert.Equal(new byte[] { 0, 255 }, k.Valores[(3, 4)]);
        Assert.Throws<InvalidOperationException>(() => m["luces.poner"](JsonNode.Parse("{\"modo\":14}")));
    }

    [Fact]
    public void Sin_definicion_no_expone_teclas()
    {
        var k = new TecladoViaFalso();
        var d = new DispositivoVia(k.T, new Candidato("via", "via:ffff:fff0", "X", 0xFFFF, 0xFFF0), null);
        Assert.False(d.Caps.Reasignar);
        Assert.Empty(d.Caps.Teclas!);
        Assert.DoesNotContain(k.T.Enviado, e => e[0] is 0x06 or 0x0A or 0x0B);
    }
}
