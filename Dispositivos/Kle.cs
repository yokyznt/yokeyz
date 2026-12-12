using System.Text.Json.Nodes;

namespace Yokeyz.Dispositivos;

record TeclaKle(double X, double Y, double An, double Al, int Fila, int Col);

static class Kle
{
    public static List<TeclaKle> Parsear(JsonArray filas)
    {
        var res = new List<TeclaKle>();
        double y = 0;
        foreach (var fila in filas)
        {
            if (fila is not JsonArray f) continue;
            double x = 0, w = 1, h = 1;
            bool decal = false;
            foreach (var e in f)
            {
                if (e is JsonObject o)
                {
                    x += Num(o, "x"); y += Num(o, "y");
                    if (o["w"] != null) w = Num(o, "w");
                    if (o["h"] != null) h = Num(o, "h");
                    if (o["d"] != null) decal = o["d"]!.GetValue<bool>();
                    continue;
                }
                var etiqueta = e?.GetValue<string>() ?? "";
                var partes = etiqueta.Split('\n');
                bool opcionExtra = partes.Length > 8 && partes[8].Contains(',') && !partes[8].Trim().EndsWith(",0");
                if (!decal && !opcionExtra && Matriz(partes[0], out int r, out int c)) res.Add(new TeclaKle(x, y, w, h, r, c));
                x += w; w = 1; h = 1; decal = false;
            }
            y += 1;
        }
        return res;
    }

    static double Num(JsonObject o, string k) => o[k] == null ? 0 : o[k]!.GetValue<double>();

    static bool Matriz(string s, out int r, out int c)
    {
        r = c = 0;
        var p = s.Split(',');
        return p.Length == 2 && int.TryParse(p[0].Trim(), out r) && int.TryParse(p[1].Trim(), out c);
    }
}
