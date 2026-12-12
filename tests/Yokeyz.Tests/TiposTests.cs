using System.Text.Json;
using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

public class TiposTests
{
    [Fact]
    public void Capacidades_serializa_en_camelCase()
    {
        var caps = new Capacidades(true, true, true, false, true, 4, true, true, false, false, true, new List<int> { 1, 2 }, null);
        var json = JsonSerializer.Serialize(caps, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        Assert.Contains("\"lucesStream\":true", json);
        Assert.Contains("\"teclas\":null", json);
    }
}
