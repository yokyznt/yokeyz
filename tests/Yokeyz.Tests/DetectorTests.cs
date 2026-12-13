using System.Text.Json.Nodes;
using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

sealed class ControladorFalso : IControlador
{
    public string Familia { get; init; } = "falso";
    public bool Falla { get; init; }
    public List<Candidato> Lista { get; init; } = new();
    public IEnumerable<Candidato> Buscar() => Falla ? throw new InvalidOperationException("roto") : Lista;
    public IDispositivo? Abrir(Candidato c) => null;
}

public class DetectorTests
{
    [Fact]
    public void Listar_descarta_controladores_que_fallan()
    {
        var bueno = new ControladorFalso { Familia = "a", Lista = { new Candidato("a", "a:1", "Uno", 1, 2) } };
        var malo = new ControladorFalso { Familia = "b", Falla = true };
        var r = Detector.Listar(new IControlador[] { malo, bueno });
        Assert.Single(r);
        Assert.Equal("a:1", r[0].Clave);
    }

    [Fact]
    public void Elegir_prefiere_la_clave_guardada()
    {
        var l = new List<Candidato> { new("rongyuan", "r", "R", 1, 1), new("via", "v", "V", 2, 2) };
        Assert.Equal("v", Detector.Preferido(l, "v")!.Clave);
        Assert.Equal("r", Detector.Preferido(l, "x")!.Clave);
        Assert.Null(Detector.Preferido(new List<Candidato>(), null));
    }

    [Fact]
    public void Desconexion_responde_error()
    {
        bool perdido = false;
        Func<JsonNode?, object?> f = _ => throw new DesconectadoException();
        var res = Ventana.Despachar("7", "luces.leer", null, m => m == "luces.leer" ? f : null, true, () => perdido = true);
        var n = JsonNode.Parse(res)!;
        Assert.False(n["ok"]!.GetValue<bool>());
        Assert.Equal("desconectado", n["error"]!.GetValue<string>());
        Assert.Equal(7, n["id"]!.GetValue<int>());
        Assert.True(perdido);
    }

    [Fact]
    public void Sin_dispositivo_pide_conectar()
    {
        Func<JsonNode?, object?> f = _ => 1;
        var res = Ventana.Despachar("1", "luces.leer", null, m => f, false, () => { });
        Assert.Contains("Conecta el teclado", res);
        var ok = Ventana.Despachar("1", "datos.leer", null, m => f, false, () => { });
        Assert.Contains("\"ok\":true", ok);
    }
}
