using System.Text.Json.Nodes;

namespace Yokeyz.Dispositivos;

record Candidato(string Familia, string Clave, string Nombre, ushort Vid, ushort Pid);

record TeclaFisica(int I, double X, double Y, double An, double Al, int Hid, string Etiqueta);

record Capacidades(bool LucesFirmware, bool LucesPorTecla, bool LucesStream, bool Lateral, bool Reasignar, int Capas, bool Fn, bool Macros, bool Magnetico, bool Ajustes, bool Respaldos, IReadOnlyList<int> Efectos, IReadOnlyList<TeclaFisica>? Teclas);

interface IDispositivo : IDisposable
{
    Candidato Origen { get; }
    Capacidades Caps { get; }
    object Modelo();
    void Registrar(Dictionary<string, Func<JsonNode?, object?>> m);
}

interface IControlador
{
    string Familia { get; }
    IEnumerable<Candidato> Buscar();
    IDispositivo? Abrir(Candidato c);
}

sealed class DesconectadoException : Exception
{
    public DesconectadoException() : base("desconectado") { }
}
