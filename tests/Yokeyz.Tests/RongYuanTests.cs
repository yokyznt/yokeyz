using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

public class RongYuanTests
{
    [Fact]
    public void Catalogo_3123_es_magnetico_con_22_efectos()
    {
        var m = Catalogo.Modelo(3123);
        Assert.NotNull(m);
        Assert.True(m!.Mag);
        Assert.Equal(22, m.Efectos.Count);
        Assert.Equal(4, m.Capas);
    }

    [Fact]
    public void PorVidPid_ambiguo_es_null()
    {
        Assert.Null(Catalogo.PorVidPid(0x3151, 0x5029));
    }

    [Fact]
    public void Catalogo_id_desconocido_es_null()
    {
        Assert.Null(Catalogo.Modelo(-5));
    }

    [Fact]
    public void Caps_de_3123_tienen_todo_y_sin_teclas()
    {
        var c = DispositivoRongYuan.CapsDe(Catalogo.Modelo(3123));
        Assert.True(c.Magnetico && c.Lateral && c.LucesFirmware && c.Reasignar && c.Ajustes);
        Assert.Null(c.Teclas);
        Assert.Equal(4, c.Capas);
    }
}
