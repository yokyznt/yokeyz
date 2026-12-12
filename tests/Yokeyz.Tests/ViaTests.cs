using System.Reflection;
using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

sealed class TransporteFalso : ITransporte
{
    public readonly List<byte[]> Enviado = new();
    public Func<byte[], byte[]?> Responder = _ => null;

    public byte[] Pedir(byte[] d)
    {
        Enviado.Add(d.ToArray());
        var r = Responder(d);
        if (r != null) { var b = new byte[32]; Array.Copy(r, b, r.Length); return b; }
        var eco = new byte[32];
        Array.Copy(d, eco, 4);
        return eco;
    }

    public void Dispose() { }
}

public class ViaTests
{
    [Fact]
    public void Version_envia_01_y_lee_big_endian()
    {
        var t = new TransporteFalso { Responder = d => d[0] == 0x01 ? new byte[] { 0x01, 0x00, 0x0C } : null };
        Assert.Equal(12, new ViaProtocolo(t).Version());
        Assert.Equal(new byte[] { 0x01, 0, 0 }, t.Enviado[0].Take(3));
    }

    [Fact]
    public void LeerTecla_envia_04_y_devuelve_bytes_4_y_5()
    {
        var t = new TransporteFalso { Responder = d => d[0] == 0x04 ? new byte[] { 0x04, d[1], d[2], d[3], 0x12, 0x34 } : null };
        Assert.Equal(0x1234, new ViaProtocolo(t).LeerTecla(1, 2, 3));
        Assert.Equal(new byte[] { 0x04, 1, 2, 3 }, t.Enviado[0].Take(4));
    }

    [Fact]
    public void PonerValor_envia_07()
    {
        var t = new TransporteFalso();
        new ViaProtocolo(t).PonerValor(3, 4, 170, 255);
        Assert.Equal(new byte[] { 0x07, 3, 4, 170, 255 }, t.Enviado[0].Take(5));
    }

    [Fact]
    public void Ningun_metodo_publico_envia_comandos_peligrosos()
    {
        var t = new TransporteFalso();
        var p = new ViaProtocolo(t);
        foreach (var m in typeof(ViaProtocolo).GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.DeclaredOnly))
        {
            var args = m.GetParameters().Select(x => x.HasDefaultValue ? x.DefaultValue : x.ParameterType.IsArray ? Array.CreateInstance(x.ParameterType.GetElementType()!, 0) : x.ParameterType.IsValueType ? Activator.CreateInstance(x.ParameterType) : null).ToArray();
            m.Invoke(p, args);
        }
        Assert.NotEmpty(t.Enviado);
        Assert.DoesNotContain(t.Enviado, d => d[0] is 0x06 or 0x0A or 0x0B);
    }
}
