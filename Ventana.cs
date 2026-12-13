using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Yokeyz.Dispositivos;

namespace Yokeyz;

sealed class Ventana : Form
{
    public static readonly string Carpeta = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Yokeyz");
    readonly WebView2 web = new() { Dock = DockStyle.Fill };
    readonly Dictionary<string, Func<JsonNode?, object?>> fijos = new();
    volatile Dictionary<string, Func<JsonNode?, object?>> deDispositivo = new();
    readonly System.Windows.Forms.Timer reloj = new() { Interval = 2000 };
    readonly string[] args;
    readonly bool dev;
    IDispositivo? disp;
    Teclado? teclado => (disp as DispositivoRongYuan)?.Teclado;
    bool listo, conectadoAvisado;
    int perfil = -1;

    public static Func<int, double> ProfundidadMm = c => c / 100.0;

    public Ventana(string[] args)
    {
        this.args = args;
        dev = args.Contains("--dev");
        var hilo = SynchronizationContext.Current;
        if (!dev && !args.Contains("--prueba")) Actualizador.Iniciar("yokeyz-pc", () => hilo?.Post(_ => Application.Exit(), null));
        Text = "Yokeyz";
        try { Icon = Icon.ExtractAssociatedIcon(Environment.ProcessPath!); } catch { }
        AutoScaleMode = AutoScaleMode.Dpi;
        AutoScaleDimensions = new SizeF(96, 96);
        ClientSize = new Size(1280, 820);
        MinimumSize = new Size(1000, 700);
        BackColor = Color.FromArgb(10, 10, 10);
        web.DefaultBackgroundColor = BackColor;
        StartPosition = FormStartPosition.CenterScreen;
        int ia = Array.IndexOf(args, "--at");
        if (ia >= 0 && ia + 1 < args.Length)
        {
            var p = args[ia + 1].Split(',');
            StartPosition = FormStartPosition.Manual;
            Location = new Point(int.Parse(p[0]), int.Parse(p[1]));
        }
        Controls.Add(web);
        Registrar();
        reloj.Tick += (_, _) => Vigilar();
        Load += async (_, _) => await Iniciar();
    }

    protected override bool ShowWithoutActivation => args.Contains("--pasivo");

    bool maxAvisado;
    long ultimoMover;

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        int on = 1;
        DwmSetWindowAttribute(Handle, 20, ref on, 4);
        SetWindowPos(Handle, IntPtr.Zero, 0, 0, 0, 0, 0x37);
    }

    protected override void OnResize(EventArgs e)
    {
        base.OnResize(e);
        bool max = WindowState == FormWindowState.Maximized;
        if (max == maxAvisado) return;
        maxAvisado = max;
        Emitir("maximizada", max);
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == 0x83 && m.WParam != IntPtr.Zero)
        {
            var antes = Marshal.PtrToStructure<RECT>(m.LParam);
            base.WndProc(ref m);
            var r = Marshal.PtrToStructure<RECT>(m.LParam);
            if (IsZoomed(Handle))
            {
                int b = r.Left - antes.Left;
                r = new RECT { Left = antes.Left + b, Top = antes.Top + b, Right = antes.Right - b, Bottom = antes.Bottom - b };
            }
            else r.Top = antes.Top;
            Marshal.StructureToPtr(r, m.LParam, false);
            m.Result = IntPtr.Zero;
            return;
        }
        base.WndProc(ref m);
    }

    void AccionVentana(string? accion, bool presionado)
    {
        switch (accion)
        {
            case "min": WindowState = FormWindowState.Minimized; break;
            case "max": WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized; break;
            case "cerrar": Close(); break;
            case "mover":
                if (!presionado) break;
                long ahora = Environment.TickCount64;
                if (ahora - ultimoMover < SystemInformation.DoubleClickTime)
                {
                    ultimoMover = 0;
                    WindowState = WindowState == FormWindowState.Maximized ? FormWindowState.Normal : FormWindowState.Maximized;
                }
                else
                {
                    ultimoMover = ahora;
                    var cur = Cursor.Position;
                    ReleaseCapture();
                    PostMessage(Handle, 0xA1, (IntPtr)2, (IntPtr)((cur.Y << 16) | (cur.X & 0xFFFF)));
                }
                break;
        }
    }

    [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left, Top, Right, Bottom; }
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr d, int x, int y, int cx, int cy, uint f);
    [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
    [DllImport("user32.dll")] static extern bool ReleaseCapture();
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int vk);

    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int s);

    static readonly JsonSerializerOptions Web = new(JsonSerializerDefaults.Web);

    void PonerTabla(IDispositivo? d)
    {
        var t = new Dictionary<string, Func<JsonNode?, object?>>();
        if (d != null) d.Registrar(t);
        else Modulos.Registrar(t, () => null);
        deDispositivo = t;
    }

    void Poner(IDispositivo d)
    {
        disp = d;
        if (d is DispositivoRongYuan r) r.Teclado.Evento += EventoTeclado;
        PonerTabla(d);
        conectadoAvisado = false;
        if (listo)
        {
            conectadoAvisado = true;
            Emitir("conexion", new { conectado = true, familia = d.Origen.Familia, clave = d.Origen.Clave });
        }
    }

    static IDispositivo? Preparar(IDispositivo? d)
    {
        if (d is DispositivoRongYuan r) try { r.Teclado.Enviar(new byte[] { 0x1B, 0 }); } catch { }
        return d;
    }

    void CerrarActual()
    {
        try { Modulos.Cerrar(); } catch { }
        try { teclado?.Enviar(new byte[] { 0x1B, 0 }); } catch { }
        Soltar();
    }

    static string? LeerElegido()
    {
        try
        {
            var f = ArchivoDatos("teclado-elegido");
            return File.Exists(f) ? JsonNode.Parse(File.ReadAllText(f))?["clave"]?.GetValue<string>() : null;
        }
        catch { return null; }
    }

    static void GuardarElegido(string clave)
    {
        try
        {
            var f = ArchivoDatos("teclado-elegido");
            Directory.CreateDirectory(Path.GetDirectoryName(f)!);
            File.WriteAllText(f, new JsonObject { ["clave"] = clave }.ToJsonString());
        }
        catch { }
    }

    void Registrar()
    {
        fijos["datos.leer"] = a =>
        {
            var f = ArchivoDatos(a?["nombre"]?.GetValue<string>());
            return File.Exists(f) ? JsonNode.Parse(File.ReadAllText(f)) : null;
        };
        fijos["datos.guardar"] = a =>
        {
            var f = ArchivoDatos(a?["nombre"]?.GetValue<string>());
            Directory.CreateDirectory(Path.GetDirectoryName(f)!);
            var tmp = f + ".tmp";
            File.WriteAllText(tmp, a?["valor"]?.ToJsonString() ?? "null");
            File.Move(tmp, f, true);
            return new { };
        };
        fijos["ventana.accion"] = a =>
        {
            var accion = a?["accion"]?.GetValue<string>();
            bool presionado = (GetAsyncKeyState(SystemInformation.MouseButtonsSwapped ? 2 : 1) & 0x8000) != 0;
            BeginInvoke(() => AccionVentana(accion, presionado));
            return new { };
        };
        fijos["ventana.tema"] = a =>
        {
            bool oscuro = a?["tema"]?.GetValue<string>() != "claro";
            BeginInvoke(() =>
            {
                int on = oscuro ? 1 : 0;
                DwmSetWindowAttribute(Handle, 20, ref on, 4);
                BackColor = oscuro ? Color.FromArgb(10, 10, 10) : Color.FromArgb(238, 238, 238);
            });
            return new { };
        };
        fijos["estado"] = a =>
        {
            var d = disp;
            var tabla = deDispositivo;
            JsonObject r;
            if (tabla.TryGetValue("estado", out var f))
                r = JsonSerializer.SerializeToNode(f(a)) as JsonObject ?? new JsonObject();
            else if (d == null)
                r = new JsonObject { ["conectado"] = false, ["id"] = 0, ["vid"] = 0, ["pid"] = 0, ["version"] = "", ["perfil"] = 0 };
            else
                r = new JsonObject { ["conectado"] = true, ["id"] = 0, ["vid"] = d.Origen.Vid, ["pid"] = d.Origen.Pid, ["version"] = "", ["perfil"] = 0 };
            r["modelo"] = d == null ? null : JsonSerializer.SerializeToNode(d.Modelo(), Web);
            r["familia"] = d?.Origen.Familia;
            r["clave"] = d?.Origen.Clave;
            return r;
        };
        fijos["teclados.lista"] = _ =>
        {
            var actual = disp?.Origen.Clave;
            var l = Detector.Listar().Where(c => c.Clave != actual).ToList();
            if (disp != null) l.Insert(0, disp.Origen);
            return l.Select(c => new { familia = c.Familia, clave = c.Clave, nombre = c.Nombre, vid = (int)c.Vid, pid = (int)c.Pid, actual = c.Clave == actual }).ToList();
        };
        fijos["teclados.openrgb"] = _ => ServidorOpenRgb.Estado();
        fijos["teclados.openrgb.instalar"] = _ => { ServidorOpenRgb.Instalar(); return ServidorOpenRgb.Estado(); };
        fijos["teclados.desconocidos"] = _ => ServidorOpenRgb.Desconocidos(Detector.Listar());
        fijos["ventana.enlace"] = a =>
        {
            var url = a?["url"]?.GetValue<string>() ?? "";
            if (url != "https://openrgb.org" && !url.StartsWith("https://github.com/the-via/keyboards") && !url.StartsWith("https://github.com/yokyznt/yokeyz-comunidad")) throw new InvalidOperationException("Enlace no permitido");
            System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(url) { UseShellExecute = true });
            return new { };
        };
        fijos["teclados.elegir"] = a =>
        {
            var clave = a?["clave"]?.GetValue<string>() ?? throw new InvalidOperationException("Falta la clave");
            if (disp?.Origen.Clave == clave && a?["reabrir"]?.GetValue<bool>() != true) return new { };
            var c = Detector.Listar().FirstOrDefault(x => x.Clave == clave) ?? throw new InvalidOperationException("Ese teclado ya no está conectado");
            Invoke(() => { CerrarActual(); });
            var nuevo = Preparar(Detector.Abrir(c)) ?? throw new InvalidOperationException("No se pudo abrir " + c.Nombre);
            GuardarElegido(clave);
            Invoke(() => Poner(nuevo));
            return new { };
        };
        PonerTabla(null);
    }

    static string ArchivoDatos(string? nombre)
    {
        if (string.IsNullOrWhiteSpace(nombre) || nombre.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0 || nombre.Contains(".."))
            throw new InvalidOperationException("Nombre de datos inválido");
        return Path.Combine(Carpeta, "datos", nombre + ".json");
    }

    async Task Iniciar()
    {
        var udf = Path.Combine(Carpeta, args.Contains("--prueba") ? "WebView2-prueba" : "WebView2");
        var env = await CoreWebView2Environment.CreateAsync(null, udf);
        await web.EnsureCoreWebView2Async(env);
        var c = web.CoreWebView2;
        c.Settings.AreDevToolsEnabled = dev;
        c.Settings.AreDefaultContextMenusEnabled = dev;
        c.Settings.IsStatusBarEnabled = false;
        c.Settings.IsZoomControlEnabled = false;
        c.Settings.AreBrowserAcceleratorKeysEnabled = dev;
        c.Settings.IsPinchZoomEnabled = false;
        c.SetVirtualHostNameToFolderMapping("yokeyz.local", Path.Combine(AppContext.BaseDirectory, "ui"), CoreWebView2HostResourceAccessKind.Allow);
        c.WebMessageReceived += (_, e) => Recibir(e.WebMessageAsJson);
        c.NewWindowRequested += (_, e) => e.Handled = true;
        c.NavigationCompleted += (_, _) => { listo = true; conectadoAvisado = false; Vigilar(); };
        c.Navigate("https://yokeyz.local/index.html");
        reloj.Start();
    }

    bool vigilando;

    void Vigilar()
    {
        if (vigilando) return;
        vigilando = true;
        var actual = disp;
        Task.Run(() =>
        {
            IDispositivo? nuevo = null;
            bool perdido = false;
            if (actual == null)
            {
                var lista = Detector.Listar();
                if (!lista.Any(x => x.Familia != "generico")) ServidorOpenRgb.Arrancar();
                var c = Detector.Preferido(lista, LeerElegido());
                if (c != null) nuevo = Preparar(Detector.Abrir(c));
            }
            else if (actual is DispositivoRongYuan r && r.Teclado.Pedir(new byte[] { 0x84 }) == null) perdido = true;
            else if (actual is IVigilable v && !v.Vivo()) perdido = true;
            else if (actual is DispositivoGenerico)
            {
                var lista = Detector.Listar();
                if (!lista.Any(x => x.Familia != "generico")) ServidorOpenRgb.Arrancar();
                var c = Detector.Preferido(lista, LeerElegido());
                if (c != null && c.Familia != "generico") { nuevo = Preparar(Detector.Abrir(c)); perdido = nuevo != null; }
            }
            BeginInvoke(() =>
            {
                vigilando = false;
                if (perdido && disp == actual) Soltar();
                if (nuevo != null && disp == null) Poner(nuevo);
                else nuevo?.Dispose();
                if (listo && !conectadoAvisado)
                {
                    conectadoAvisado = true;
                    Emitir("conexion", new { conectado = disp != null });
                }
            });
        });
    }

    void Soltar()
    {
        var d = disp;
        disp = null;
        try { d?.Dispose(); } catch { }
        PonerTabla(null);
        conectadoAvisado = false;
    }

    void EventoTeclado(byte[] b)
    {
        if (b.Length < 3 || b[0] != 0x05) return;
        switch (b[1])
        {
            case 0x01: perfil = b[2]; Emitir("perfil", new { n = (int)b[2] }); break;
            case 0x04: Emitir("luces", new { campo = "modo", valor = (int)b[2] }); break;
            case 0x05: Emitir("luces", new { campo = "velocidad", valor = (int)b[2] }); break;
            case 0x06: Emitir("luces", new { campo = "brillo", valor = (int)b[2] }); break;
            case 0x07: Emitir("luces", new { campo = "color", valor = (int)b[2] }); break;
            case 0x0F: Emitir("guardando", new { activo = b[2] == 1 }); break;
            case 0x1B when b.Length >= 5: Emitir("profundidad", new { i = (int)b[4], mm = ProfundidadMm(b[2] | b[3] << 8) }); break;
        }
    }

    void Emitir(string evento, object datos)
    {
        var json = JsonSerializer.Serialize(new { evento, datos });
        if (IsDisposed || !IsHandleCreated) return;
        BeginInvoke(() => { if (listo) web.CoreWebView2?.PostWebMessageAsJson(json); });
    }

    void Recibir(string json)
    {
        JsonNode? n;
        try { n = JsonNode.Parse(json); } catch { return; }
        var id = n?["id"]?.ToJsonString() ?? "null";
        var metodo = n?["metodo"]?.GetValue<string>() ?? "";
        var a = n?["args"];
        _ = Task.Run(() =>
        {
            var tabla = deDispositivo;
            var res = Despachar(id, metodo, a?.DeepClone(), m => fijos.TryGetValue(m, out var f) ? f : tabla.TryGetValue(m, out var g) ? g : null, disp != null, () => BeginInvoke(Soltar));
            if (!IsDisposed) BeginInvoke(() => web.CoreWebView2?.PostWebMessageAsJson(res));
        });
    }

    public static string Despachar(string id, string metodo, JsonNode? a, Func<string, Func<JsonNode?, object?>?> buscar, bool hayDispositivo, Action alPerder)
    {
        try
        {
            bool libre = metodo == "estado" || metodo.StartsWith("datos.") || metodo.StartsWith("ventana.") || metodo.StartsWith("teclados.") || metodo.StartsWith("respaldo.lista");
            if (!libre && !hayDispositivo) throw new InvalidOperationException("Conecta el teclado");
            var f = buscar(metodo) ?? throw new InvalidOperationException("Función no disponible: " + metodo);
            var datos = f(a);
            return "{\"id\":" + id + ",\"ok\":true,\"datos\":" + JsonSerializer.Serialize(datos) + "}";
        }
        catch (Exception ex)
        {
            var msg = ex is DesconectadoException ? "desconectado" : ex is InvalidOperationException ? ex.Message : "Error: " + ex.Message;
            if (ex is DesconectadoException || ex is IOException || ex is ObjectDisposedException) alPerder();
            return "{\"id\":" + id + ",\"ok\":false,\"error\":" + JsonSerializer.Serialize(msg) + "}";
        }
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        reloj.Stop();
        CerrarActual();
        ServidorOpenRgb.Cerrar();
        base.OnFormClosing(e);
    }
}
