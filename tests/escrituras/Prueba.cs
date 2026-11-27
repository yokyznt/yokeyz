using System.Text.Json;
using System.Text.Json.Nodes;

namespace Yokeyz;

static class Ventana
{
    public static string Carpeta = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yokeyz");
}

static class Prueba
{
    static Teclado t = null!;
    static readonly Dictionary<string, Func<JsonNode?, object?>> m = new();
    static readonly string salida = Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "salida");
    static readonly List<string> log = new();
    static int fallos;

    static void L(string s) { Console.WriteLine(s); log.Add(s); }
    static string H(byte[] b) => Convert.ToHexString(b);
    static void Ok(string nombre, bool ok, string extra = "") { if (!ok) fallos++; L($"[{(ok ? "OK" : "FALLA")}] {nombre} {extra}"); }
    static JsonNode? J(string s) => JsonNode.Parse(s);
    static byte[] P(byte c) => t.Pedir(new[] { c }) ?? throw new InvalidOperationException("sin respuesta " + c.ToString("X2"));

    static Dictionary<string, string> Foto()
    {
        var d = new Dictionary<string, string>();
        foreach (byte c in new byte[] { 0x84, 0x87, 0x88, 0x83, 0x86, 0x89, 0x91 }) d[c.ToString("X2")] = H(P(c));
        int perfil = Teclas.Perfil(t);
        for (int c = 0; c < 5; c++) d["imagen" + c] = H(Luces.LeerImagenCruda(t, c));
        for (int c = 0; c < 4; c++) d["capa" + c] = H(Teclas.LeerCapa(t, perfil, c));
        for (int so = 0; so < 2; so++) d["fn" + so] = H(Teclas.LeerFn(t, so, perfil));
        for (int n = 0; n < 16; n++) d["macro" + n] = H(Teclas.LeerMacroCruda(t, n));
        foreach (var (s, v) in Magnetico.LeerTodo(t)) d["mag" + s] = H(v);
        return d;
    }

    static List<string> Comparar(Dictionary<string, string> a, Dictionary<string, string> b)
    {
        var r = new List<string>();
        foreach (var k in a.Keys.Union(b.Keys))
        {
            a.TryGetValue(k, out var x); b.TryGetValue(k, out var y);
            if (x == y) continue;
            int i = 0;
            while (x != null && y != null && i < Math.Min(x.Length, y.Length) && x[i] == y[i]) i++;
            r.Add($"{k}@byte{i / 2}: {x?.Substring(Math.Max(0, i - 4), Math.Min(24, Math.Max(0, (x?.Length ?? 0) - i + 4)))} -> {y?.Substring(Math.Max(0, i - 4), Math.Min(24, Math.Max(0, (y?.Length ?? 0) - i + 4)))}");
        }
        return r;
    }

    static bool Igual87(byte[] orig) => P(0x87)[..8].SequenceEqual(orig);

    static void Prueba1()
    {
        var img0 = Luces.LeerImagenCruda(t, 0);
        Luces.EscribirImagenCruda(t, 0, img0);
        var re0 = Luces.LeerImagenCruda(t, 0);
        Ok("1a imagen capa0 identica", re0.SequenceEqual(img0), re0.SequenceEqual(img0) ? "" : H(re0[..48]) + " vs " + H(img0[..48]));
        var img4 = Luces.LeerImagenCruda(t, 4);
        L("   capa4 original vacia=" + img4.All(x => x == 0));
        var patron = Enumerable.Range(0, img4.Length).Select(i => (byte)(i * 7 + 1)).ToArray();
        try
        {
            Luces.EscribirImagenCruda(t, 4, patron);
            var re4 = Luces.LeerImagenCruda(t, 4);
            int dif = Enumerable.Range(0, patron.Length).FirstOrDefault(i => re4[i] != patron[i], -1);
            Ok("1b imagen capa4 patron", dif < 0, dif < 0 ? "" : $"primer byte distinto {dif}: {re4[dif]:X2} vs {patron[dif]:X2}");
        }
        finally
        {
            Luces.EscribirImagenCruda(t, 4, img4);
            Ok("1c capa4 restaurada", Luces.LeerImagenCruda(t, 4).SequenceEqual(img4));
        }
    }

    static void Prueba2()
    {
        var o87 = P(0x87)[..8];
        var o88 = P(0x88)[..8];
        L("   0x87 original " + H(o87) + "  0x88 original " + H(o88));
        try
        {
            m["luces.poner"](J("{\"modo\":4,\"velocidad\":3,\"brillo\":4,\"color\":\"#00ff00\",\"arcoiris\":false}"));
            var r = P(0x87)[..8];
            var esp = new byte[] { 0x87, 4, 1, 4, 7, 0, 255, 0 };
            Ok("2a luces.poner modo4", r.SequenceEqual(esp), H(r) + " esperado " + H(esp));
            var leido = JsonSerializer.Serialize(m["luces.leer"](null));
            L("   luces.leer = " + leido);
            Thread.Sleep(1500);
        }
        finally
        {
            Luces.Escribir(t, 0x07, o87[1], o87[2], o87[3], o87[4], o87[5], o87[6], o87[7]);
            Ok("2b 0x87 restaurado", Igual87(o87), H(P(0x87)[..8]));
        }
        try
        {
            m["luces.lateral"](J("{\"modo\":1,\"velocidad\":2,\"brillo\":3,\"color\":\"#ffffff\",\"arcoiris\":false}"));
            var r = P(0x88)[..8];
            var esp = new byte[] { 0x88, 1, 2, 3, (byte)(o88[4] & 0xF0 | 7), 0xFA, 0xFA, 0xFA };
            Ok("2c luces.lateral modo1", r.SequenceEqual(esp), H(r) + " esperado " + H(esp));
            Thread.Sleep(1500);
        }
        finally
        {
            Luces.Escribir(t, 0x08, o88[1], o88[2], o88[3], o88[4], o88[5], o88[6], o88[7]);
            var r = P(0x88)[..8];
            Ok("2d 0x88 restaurado", r.SequenceEqual(o88), H(r));
        }
    }

    static void Prueba3()
    {
        var o87 = P(0x87)[..8];
        try
        {
            var cuadros = new List<string[]>();
            string[] col = { "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#00ffff", "#ff00ff" };
            for (int f = 0; f < 6; f++) cuadros.Add(Enumerable.Range(0, Luces.Posiciones).Select(i => i % 6 == f ? "#ffffff" : col[f]).ToArray());
            var sw = System.Diagnostics.Stopwatch.StartNew();
            Luces.SubirAnimacion(t, cuadros, 80);
            var r = P(0x87)[..8];
            Ok("3a anim.subir -> modo 25", r[1] == 25, H(r) + $" ({sw.ElapsedMilliseconds} ms)");
            Thread.Sleep(2000);
        }
        finally
        {
            Luces.Escribir(t, 0x07, o87[1], o87[2], o87[3], o87[4], o87[5], o87[6], o87[7]);
            Ok("3b 0x87 restaurado", Igual87(o87), H(P(0x87)[..8]));
        }
    }

    static void Prueba9()
    {
        var archivo = Environment.GetEnvironmentVariable("YK_ANIM") ?? throw new InvalidOperationException("Falta YK_ANIM");
        var nodo = JsonNode.Parse(File.ReadAllText(archivo))!;
        var cuadros = nodo["cuadros"]!.AsArray().Select(c => c!.AsArray().Select(x => x!.GetValue<string>()).ToArray()).ToList();
        int retraso = nodo["retrasoMs"]?.GetValue<int>() ?? 60;
        var sw = System.Diagnostics.Stopwatch.StartNew();
        Luces.SubirAnimacion(t, cuadros, retraso);
        var r = P(0x87)[..8];
        Ok("9 animación subida y corriendo", r[1] == 25, H(r) + $" ({cuadros.Count} cuadros, {sw.ElapsedMilliseconds} ms)");
    }

    static (double envio, double total) Cuadro(int capa, byte[] d, bool ultimo)
    {
        var sw = System.Diagnostics.Stopwatch.StartNew();
        for (int pg = 0; pg < 7; pg++)
        {
            var pkt = new byte[64];
            pkt[0] = 0x0C; pkt[1] = (byte)capa; pkt[2] = 255; pkt[3] = (byte)pg;
            pkt[4] = (byte)(pg == 6 ? 42 : 56); pkt[5] = (byte)(pg == 6 && ultimo ? 1 : 0);
            int n = Math.Min(56, d.Length - pg * 56);
            if (n > 0) Array.Copy(d, pg * 56, pkt, 8, n);
            t.Enviar(pkt, Suma.Bit7);
        }
        double envio = sw.Elapsed.TotalMilliseconds;
        var r = t.Pedir(new byte[] { 0x8F });
        return (envio, sw.Elapsed.TotalMilliseconds);
    }

    static byte[] Columna(int c, byte r, byte g, byte b)
    {
        var d = new byte[378];
        for (int f = 0; f < 6; f++) { int i = c * 6 + f; d[i * 3] = r; d[i * 3 + 1] = g; d[i * 3 + 2] = b; }
        return d;
    }

    static void Prueba12()
    {
        var o87 = P(0x87)[..8];
        var o4 = Luces.LeerImagenCruda(t, 4);
        try
        {
            Luces.Escribir(t, 0x07, 13, 0, 4, 4 << 4, 0, 200, 200);
            Thread.Sleep(300);
            foreach (var (ultimo, nombre, r, g, b) in new[] { (false, "rojo sin guardar", (byte)255, (byte)0, (byte)0), (true, "verde guardando", (byte)0, (byte)255, (byte)0), (false, "azul sin guardar", (byte)0, (byte)0, (byte)255) })
            {
                var tiempos = new List<(double envio, double total)>();
                var reloj = System.Diagnostics.Stopwatch.StartNew();
                for (int k = 0; k < 84; k++)
                {
                    tiempos.Add(Cuadro(4, Columna(k % 21, r, g, b), ultimo));
                    Thread.Sleep(50);
                }
                var envio = tiempos.Select(x => x.envio).ToList();
                var total = tiempos.Select(x => x.total).ToList();
                L($"{nombre}: {reloj.ElapsedMilliseconds} ms 63 cuadros; envio medio {envio.Average():F1} ms max {envio.Max():F1}; con lectura medio {total.Average():F1} max {total.Max():F1}");
                var leida = Luces.LeerImagenCruda(t, 4);
                var ult = Columna(83 % 21, r, g, b);
                L($"  lectura 0x8C capa 4 = ultimo cuadro: {leida.Take(378).SequenceEqual(ult)}");
                Luces.EscribirImagenCruda(t, 4, new byte[378]);
                Thread.Sleep(2500);
            }
        }
        finally
        {
            Luces.EscribirImagenCruda(t, 4, o4.Take(378).ToArray());
            Luces.Escribir(t, 0x07, o87[1], o87[2], o87[3], o87[4], o87[5], o87[6], o87[7]);
            Ok("12 restaurado", P(0x87)[..8].SequenceEqual(o87) && Luces.LeerImagenCruda(t, 4).Take(378).SequenceEqual(o4.Take(378)), H(P(0x87)[..8]));
        }
    }

    static void Sostener(double[] alt, int segundos)
    {
        var pkt = new byte[24];
        pkt[0] = 0x0D;
        EnVivo.Bandas(alt).CopyTo(pkt, 8);
        var fin = DateTime.Now.AddSeconds(segundos);
        while (DateTime.Now < fin) { t.Enviar(pkt, Suma.Bit7); Thread.Sleep(20); }
    }

    static void Prueba13()
    {
        var o87 = P(0x87)[..8];
        try
        {
            Luces.Escribir(t, 0x07, 22, 0, 4, 0, 255, 255, 255);
            Sostener(new double[] { 1, 0, 1, 0, 1, 0, 1, 0 }, 90);
            Sostener(new double[] { 1.0 / 8, 2.0 / 8, 3.0 / 8, 4.0 / 8, 5.0 / 8, 6.0 / 8, 7.0 / 8, 1 }, 90);
        }
        finally
        {
            Luces.Escribir(t, 0x07, o87[1], o87[2], o87[3], o87[4], o87[5], o87[6], o87[7]);
            L("13 restaurado " + H(P(0x87)[..8]));
        }
    }

    static void Prueba11()
    {
        Luces.Escribir(t, 0x07, 16, 0, 4, 8, 255, 0, 0);
        Ok("11 luz del usuario devuelta", P(0x87)[..8].SequenceEqual(new byte[] { 0x87, 16, 0, 4, 8, 255, 0, 0 }), H(P(0x87)[..8]));
    }

    static void Prueba10()
    {
        var antes = P(0x87)[..8];
        var archivo = Environment.GetEnvironmentVariable("YK_ANIM") ?? throw new InvalidOperationException("Falta YK_ANIM");
        var nodo = JsonNode.Parse(File.ReadAllText(archivo))!;
        var r = m["vivo.animacion"](JsonNode.Parse("{\"activo\":true,\"canal\":\"color\",\"retrasoMs\":60,\"cuadros\":" + nodo["cuadros"]!.ToJsonString() + "}"));
        var durante = P(0x87)[..8];
        Thread.Sleep(6000);
        m["vivo.animacion"](JsonNode.Parse("{\"activo\":false}"));
        var despues = P(0x87)[..8];
        Ok("10 vivo.animacion " + JsonSerializer.Serialize(r), durante[1] == 21 || durante[1] == 22, H(durante));
        Ok("10b restaurado al detener", despues.SequenceEqual(antes), H(despues));
    }

    static string Dif(byte[] a, byte[] b)
    {
        if (a.SequenceEqual(b)) return "";
        int i = Enumerable.Range(0, Math.Min(a.Length, b.Length)).FirstOrDefault(k => a[k] != b[k], Math.Min(a.Length, b.Length));
        int n = Enumerable.Range(0, Math.Min(a.Length, b.Length)).Count(k => a[k] != b[k]);
        return $"len {a.Length}/{b.Length} difs {n} primer {i}: {H(a[Math.Max(0, i - 8)..Math.Min(a.Length, i + 16)])} vs {H(b[Math.Max(0, i - 8)..Math.Min(b.Length, i + 16)])}";
    }

    static void Prueba4()
    {
        int perfil = Teclas.Perfil(t);
        var c0 = Teclas.LeerCapa(t, perfil, 0);
        Teclas.PonerTecla(t, perfil, 0, 0, c0[0..4]);
        var r0 = Teclas.LeerCapa(t, perfil, 0);
        Thread.Sleep(300);
        var r0b = Teclas.LeerCapa(t, perfil, 0);
        Ok("4a PonerTecla capa0 Esc mismo valor", r0.SequenceEqual(c0) && r0b.SequenceEqual(c0), H(c0[0..4]) + " inmediata: " + Dif(c0, r0) + " | tras300ms: " + Dif(c0, r0b));
        var c1 = Teclas.LeerCapa(t, perfil, 1);
        int i1 = Enumerable.Range(0, Teclas.N).First(i => c1[i * 4] == 0 && c1[i * 4 + 1] == 0 && c1[i * 4 + 2] == 0 && c1[i * 4 + 3] == 0);
        Teclas.PonerTecla(t, perfil, 1, i1, c1[(i1 * 4)..(i1 * 4 + 4)]);
        var r1 = Teclas.LeerCapa(t, perfil, 1);
        Ok($"4b PonerTecla capa1 i={i1} [0,0,0,0]", r1.SequenceEqual(c1), Dif(c1, r1));
        var f0 = Teclas.LeerFn(t, 0, perfil);
        Teclas.PonerFn(t, 0, perfil, 0, f0[0..4]);
        var rf = Teclas.LeerFn(t, 0, perfil);
        Ok("4c PonerFn so0 i=0 mismo valor", rf.SequenceEqual(f0), H(f0[0..4]) + " " + Dif(f0, rf));
    }

    static void Prueba5()
    {
        var m0 = Teclas.LeerMacroCruda(t, 0);
        var dec = Teclas.DecodificarMacro(m0);
        var nodo = JsonSerializer.SerializeToNode(dec);
        L("   M1 cruda " + H(m0[..Math.Min(64, m0.Length)]));
        L("   M1 decodificada " + nodo?.ToJsonString());
        var enc = Teclas.CodificarMacro(nodo);
        int n = Math.Min(256, m0.Length);
        var a = m0[..n]; var b = enc[..n];
        bool igual = a.SequenceEqual(b);
        int dif = igual ? -1 : Enumerable.Range(0, n).First(i => a[i] != b[i]);
        Ok("5a recodificar M1 = cruda", igual, igual ? "" : $"byte {dif}: cruda {H(a[Math.Max(0, dif - 4)..Math.Min(n, dif + 12)])} recod {H(b[Math.Max(0, dif - 4)..Math.Min(n, dif + 12)])}");
        if (!igual) { L("   M1 NO se escribe"); return; }
        Teclas.EscribirMacro(t, 0, enc);
        var re = Teclas.LeerMacroCruda(t, 0);
        Ok("5b EscribirMacro M1 relectura", re.SequenceEqual(m0), re.SequenceEqual(m0) ? "" : H(re[..32]));
    }

    static void Prueba6()
    {
        var antes = Magnetico.LeerTodo(t);
        int f = Magnetico.Factor(t);
        int act = antes[0][0] | antes[0][1] << 8, muerta = antes[6][0] | antes[6][1] << 8;
        L($"   factor {f} Esc actuacion {act} muerta {muerta} modo {antes[7][0]:X2}; A modo {antes[7][9]:X2} pareja {antes[9][9]}; D modo {antes[7][21]:X2} pareja {antes[9][21]}");
        bool rangoOk = act >= 0.1 * f && act <= 3.4 * f && muerta <= f;
        if (rangoOk)
        {
            m["mag.poner"](J($"{{\"teclas\":[{{\"i\":0,\"actuacion\":{(act / (double)f).ToString(System.Globalization.CultureInfo.InvariantCulture)},\"muertaAbajo\":{(muerta / (double)f).ToString(System.Globalization.CultureInfo.InvariantCulture)}}}]}}"));
            L("   via RPC mag.poner");
        }
        else
        {
            t.Enviar(new byte[] { 0x65, 0, 0, 0, 0, 0, 0, 0, antes[0][0], antes[0][1] }); Thread.Sleep(8);
            t.Enviar(new byte[] { 0x65, 6, 0, 0, 1, 0, 0, 0, antes[6][0], antes[6][1] }); Thread.Sleep(120);
            L("   via 0x65 crudo (fuera de rango del RPC)");
        }
        var d1 = Magnetico.LeerTodo(t);
        var dif1 = antes.Keys.Where(k => !antes[k].SequenceEqual(d1[k])).ToList();
        Ok("6a Esc actuacion+muerta mismo valor", dif1.Count == 0, string.Join(",", dif1));
        bool st = (antes[7][9] & 127) == 7 && antes[9][9] == 21 && (antes[7][21] & 127) == 7 && antes[9][21] == 9;
        if (st)
        {
            m["mag.poner"](J($"{{\"teclas\":[{{\"i\":9,\"modo\":\"snaptap\",\"rt\":{((antes[7][9] & 128) != 0 ? "true" : "false")},\"snaptapPareja\":21}}]}}"));
            L("   via RPC mag.poner snaptap A<->D");
        }
        else
        {
            t.Enviar(new byte[] { 0x65, 7, 0, 9, 1, 0, 0, 0, antes[7][9] }); Thread.Sleep(120);
            L("   via 0x65 sub7 crudo");
        }
        var d2 = Magnetico.LeerTodo(t);
        var dif2 = antes.Keys.Where(k => !antes[k].SequenceEqual(d2[k])).ToList();
        Ok("6b modo tecla A mismo valor", dif2.Count == 0, string.Join(",", dif2));
    }

    static void Prueba7()
    {
        var kb = P(0x89)[..8];
        var rr = P(0x83)[..8];
        int[] tasas = { 8000, 4000, 2000, 1000, 500, 250, 125 };
        if (kb[3] <= 1 && kb[4] <= 5 && kb[5] <= 1)
            m["ajustes.poner"](J($"{{\"wasd\":{(kb[5] == 1 ? "true" : "false")},\"antiToque\":{(kb[3] != 0 ? "true" : "false")},\"rtEstabilidad\":{kb[4] * 25}}}"));
        else { t.Enviar(new byte[] { 0x09, 0, kb[2], kb[3], kb[4], kb[5] }); Thread.Sleep(80); }
        var kb2 = P(0x89)[..8];
        Ok("7a 0x09 mismo valor", kb2.SequenceEqual(kb), H(kb) + " -> " + H(kb2));
        if (rr[2] < tasas.Length) m["ajustes.poner"](J($"{{\"polling\":{tasas[rr[2]]}}}"));
        else { t.Enviar(new byte[] { 0x03, 0, rr[2] }); Thread.Sleep(100); }
        Thread.Sleep(500);
        byte[]? rr2 = t.Pedir(new byte[] { 0x83 });
        if (rr2 == null) { L("   sin respuesta tras 0x03, reabriendo"); Reabrir(); rr2 = P(0x83); }
        Ok("7b 0x03 mismo polling", rr2[..8].SequenceEqual(rr), H(rr) + " -> " + H(rr2[..8]));
    }

    static void Reabrir()
    {
        for (int k = 0; k < 20; k++)
        {
            Thread.Sleep(500);
            try { t.Dispose(); } catch { }
            var n = Teclado.Abrir();
            if (n != null && n.Pedir(new byte[] { 0x84 }) != null) { t = n; return; }
            n?.Dispose();
        }
        throw new InvalidOperationException("No se pudo reabrir");
    }

    static void Prueba8(string respaldo)
    {
        var antes = Foto();
        m["respaldo.restaurar"](J($"{{\"archivo\":\"{Path.GetFileName(respaldo)}\"}}"));
        Thread.Sleep(300);
        if (t.Pedir(new byte[] { 0x84 }) == null) Reabrir();
        var d = Comparar(antes, Foto());
        Ok("8 Respaldo.Restaurar sin cambios", d.Count == 0, string.Join(" | ", d));
    }

    static int Main(string[] args)
    {
        Directory.CreateDirectory(salida);
        t = Teclado.Abrir() ?? throw new InvalidOperationException("sin teclado");
        Modulos.Registrar(m, () => t);
        var pruebas = args.Length > 0 ? args[0].Split(',').Select(int.Parse).ToList() : new List<int> { 1, 2, 3, 4, 6, 5, 7, 8 };
        if (pruebas.Count == 1 && pruebas[0] == 13) { Prueba13(); Console.WriteLine(string.Join("\n", log)); return 0; }
        if (pruebas.Count == 1 && pruebas[0] == 12) { Prueba12(); Console.WriteLine(string.Join("\n", log)); return 0; }
        if (pruebas.Count == 1 && pruebas[0] == 11) { Prueba11(); Console.WriteLine(string.Join("\n", log)); return 0; }
        var refArchivo = Path.Combine(salida, "foto-referencia.json");
        var inicio = Foto();
        if (!File.Exists(refArchivo)) File.WriteAllText(refArchivo, JsonSerializer.Serialize(inicio));
        var referencia = JsonSerializer.Deserialize<Dictionary<string, string>>(File.ReadAllText(refArchivo))!;
        var previo = Comparar(referencia, inicio);
        L("Estado al iniciar vs referencia: " + (previo.Count == 0 ? "idéntico" : string.Join(" | ", previo)));
        var respArchivo = Path.Combine(salida, "respaldo.txt");
        if (!File.Exists(respArchivo)) File.WriteAllText(respArchivo, Respaldo.Crear(t, "manual"));
        var respaldo = File.ReadAllText(respArchivo).Trim();
        L("Respaldo: " + respaldo);
        if (pruebas.Contains(0)) return 0;
        foreach (var p in pruebas)
        {
            L($"== Prueba {p}");
            try
            {
                switch (p)
                {
                    case 1: Prueba1(); break;
                    case 2: Prueba2(); break;
                    case 3: Prueba3(); break;
                    case 4: Prueba4(); break;
                    case 5: Prueba5(); break;
                    case 6: Prueba6(); break;
                    case 7: Prueba7(); break;
                    case 8: Prueba8(respaldo); break;
                    case 9: Prueba9(); break;
                    case 10: Prueba10(); break;
                    case 11: Prueba11(); break;
                }
            }
            catch (Exception e) { fallos++; L($"[EXCEPCION] prueba {p}: {e.GetType().Name} {e.Message}\n{e.StackTrace}"); }
        }
        if (t.Pedir(new byte[] { 0x84 }) == null) Reabrir();
        var fin = Comparar(referencia, Foto());
        L("FINAL vs referencia: " + (fin.Count == 0 ? "IDENTICO" : string.Join(" | ", fin)));
        L($"Fallos: {fallos}");
        File.AppendAllLines(Path.Combine(salida, "resultado.txt"), log.Prepend($"--- {DateTime.Now:s} pruebas {string.Join(",", pruebas)}"));
        t.Dispose();
        return fin.Count == 0 && fallos == 0 ? 0 : 1;
    }
}
