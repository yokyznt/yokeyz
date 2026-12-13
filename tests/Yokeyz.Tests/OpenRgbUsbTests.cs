using Yokeyz.Dispositivos;

namespace Yokeyz.Tests;

public class OpenRgbUsbTests
{
    [Fact]
    public void LeeVidPidDeLaUbicacion()
    {
        var d = new ControladorRgb(5, "X", "", new(), new(), new()) { Ubicacion = "HID: \\\\?\\hid#vid_3151&pid_5029&mi_02#7&abc" };
        Assert.Equal(((ushort)0x3151, (ushort)0x5029), d.Usb());
    }

    [Fact]
    public void SinUbicacionDaCero()
    {
        Assert.Equal(((ushort)0, (ushort)0), new ControladorRgb(5, "X", "", new(), new(), new()).Usb());
    }

    [Fact]
    public void ElDuplicadoDeOpenRgbSeDescarta()
    {
        var a = new ControladorFalso { Familia = "rongyuan", Lista = { new Candidato("rongyuan", "rongyuan:3151:5029", "R85HE", 0x3151, 0x5029) } };
        var b = new ControladorFalso { Familia = "openrgb", Lista = { new Candidato("openrgb", "openrgb:Skyloong", "Skyloong (OpenRGB)", 0x3151, 0x5029) } };
        Assert.Single(Detector.Listar(new IControlador[] { a, b }));
    }
}
