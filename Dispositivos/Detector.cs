namespace Yokeyz.Dispositivos;

static class Detector
{
    public static readonly IReadOnlyList<IControlador> Controladores = new List<IControlador>
    {
        new ControladorRongYuan(),
        new ControladorVia()
    };

    public static List<Candidato> Listar() => Listar(Controladores);

    public static List<Candidato> Listar(IEnumerable<IControlador> ctrls)
    {
        var res = new List<Candidato>();
        foreach (var c in ctrls)
        {
            try { res.AddRange(c.Buscar()); } catch { }
        }
        return res;
    }

    public static Candidato? Preferido(List<Candidato> l, string? clave) =>
        l.FirstOrDefault(c => c.Clave == clave) ?? l.FirstOrDefault();

    public static IDispositivo? Abrir(Candidato c)
    {
        var ctrl = Controladores.FirstOrDefault(x => x.Familia == c.Familia);
        if (ctrl == null) return null;
        try { return ctrl.Abrir(c); } catch { return null; }
    }
}
