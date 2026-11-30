using System.Text.Json.Nodes;

namespace Yokeyz;

static class Respaldo
{
    public static void Automatico(Teclado t) { }
}

static class Prueba
{
    static byte[] B(JsonNode n) => n.AsArray().Select(x => (byte)x!.GetValue<int>()).ToArray();

    static int Main(string[] args)
    {
        var raiz = JsonNode.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "../../../oficial.json")))!;
        int bien = 0, mal = 0, paquetes = 0;
        foreach (var c in raiz["casos"]!.AsArray())
        {
            var e = c!["entrada"]!;
            var tipo = c["tipo"]!.GetValue<string>();
            List<byte[]> nuestros = tipo switch
            {
                "tecla" => new() { Teclas.PaqueteTecla(e["perfil"]!.GetValue<int>(), e["capa"]!.GetValue<int>(), e["i"]!.GetValue<int>(), B(e["valor"]!)) },
                "fn" => new() { Teclas.PaqueteFn(e["so"]!.GetValue<int>(), e["perfil"]!.GetValue<int>(), e["i"]!.GetValue<int>(), B(e["valor"]!)) },
                "macro" => Teclas.PaquetesMacro(e["n"]!.GetValue<int>(), Teclas.CodificarMacro(e)),
                "mag" => Magnetico.Plan(e, Modos(e["modos"]!), 200),
                _ => throw new InvalidOperationException(tipo)
            };
            var wire = nuestros.Select(p => Teclado.Armar(p, Suma.Bit7)).ToList();
            var oficial = c["paquetes"]!.AsArray().Select(p => B(p!)).ToList();
            string? error = null;
            if (wire.Count != oficial.Count) error = $"paquetes {wire.Count} ≠ {oficial.Count}";
            else for (int k = 0; k < wire.Count && error == null; k++)
                for (int j = 0; j < 64; j++)
                    if (wire[k][j] != oficial[k][j]) { error = $"paquete {k} byte {j}: {wire[k][j]} ≠ {oficial[k][j]}\n  nuestro {Convert.ToHexString(wire[k][..24])}\n  oficial {Convert.ToHexString(oficial[k][..24])}"; break; }
            paquetes += oficial.Count;
            if (error == null) bien++; else { mal++; Console.WriteLine($"FALLA {c["nombre"]}: {error}"); }
        }
        var ida = Teclas.DecodificarMacro(Teclas.CodificarMacro(JsonNode.Parse("{\"repeticiones\":2,\"eventos\":[{\"tipo\":\"tecla\",\"hid\":4,\"abajo\":true},{\"tipo\":\"retraso\",\"ms\":300},{\"tipo\":\"raton\",\"boton\":3,\"abajo\":false},{\"tipo\":\"retraso\",\"ms\":9}]}")));
        var texto = System.Text.Json.JsonSerializer.Serialize(ida);
        bool vuelta = texto == "{\"repeticiones\":2,\"eventos\":[{\"tipo\":\"tecla\",\"hid\":4,\"abajo\":true},{\"tipo\":\"retraso\",\"ms\":300},{\"tipo\":\"raton\",\"boton\":3,\"abajo\":false},{\"tipo\":\"retraso\",\"ms\":9}]}";
        if (!vuelta) { mal++; Console.WriteLine("FALLA ida y vuelta de macro: " + texto); }
        Console.WriteLine($"{bien} casos idénticos ({paquetes} paquetes de 64 bytes), {mal} fallas, ida y vuelta de macro {(vuelta ? "ok" : "mal")}");
        return mal == 0 ? 0 : 1;
    }

    static byte[] Modos(JsonNode m)
    {
        var r = new byte[Teclas.N];
        foreach (var (k, v) in m.AsObject()) r[int.Parse(k)] = (byte)v!.GetValue<int>();
        return r;
    }
}
