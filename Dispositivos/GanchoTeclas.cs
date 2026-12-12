using System.Runtime.InteropServices;

namespace Yokeyz.Dispositivos;

record Accion(string Tipo, int[] Teclas, int Macro);

record Entrada(int Vk, bool Abajo);

record PasoMacro(int Vk, bool Abajo, int Ms);

static class GanchoTeclas
{
    public const nuint Marca = 0x594B5A;
    const int WH_KEYBOARD_LL = 13, WM_KEYDOWN = 0x100, WM_SYSKEYDOWN = 0x104, WM_QUIT = 0x12;
    const uint INPUT_KEYBOARD = 1, KEYEVENTF_KEYUP = 2, KEYEVENTF_EXTENDEDKEY = 1;

    [StructLayout(LayoutKind.Sequential)] struct KBDLLHOOKSTRUCT { public uint vkCode, scanCode, flags, time; public nuint dwExtraInfo; }
    [StructLayout(LayoutKind.Sequential)] struct KEYBDINPUT { public ushort wVk, wScan; public uint dwFlags, time; public nuint dwExtraInfo; }
    [StructLayout(LayoutKind.Explicit, Size = 40)] struct INPUT { [FieldOffset(0)] public uint type; [FieldOffset(8)] public KEYBDINPUT ki; }
    [StructLayout(LayoutKind.Sequential)] struct MSG { public nint hwnd; public uint message; public nuint wParam; public nint lParam; public uint time; public int x, y; }
    delegate nint Proc(int code, nint w, nint l);

    [DllImport("user32.dll", SetLastError = true)] static extern nint SetWindowsHookEx(int id, Proc p, nint mod, uint hilo);
    [DllImport("user32.dll")] static extern bool UnhookWindowsHookEx(nint h);
    [DllImport("user32.dll")] static extern nint CallNextHookEx(nint h, int code, nint w, nint l);
    [DllImport("user32.dll")] static extern int GetMessage(out MSG m, nint hwnd, uint a, uint b);
    [DllImport("user32.dll")] static extern bool PostThreadMessage(uint hilo, uint msg, nuint w, nint l);
    [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, INPUT[] i, int tam);
    [DllImport("user32.dll")] static extern uint MapVirtualKey(uint c, uint t);
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    [DllImport("kernel32.dll")] static extern nint GetModuleHandle(string? n);

    static readonly object bloqueo = new();
    static IReadOnlyDictionary<int, Accion> mapa = new Dictionary<int, Accion>();
    static IReadOnlyList<IReadOnlyList<PasoMacro>> macros = Array.Empty<IReadOnlyList<PasoMacro>>();
    static Thread? hilo;
    static uint idHilo;
    static Proc? proc;
    static bool salidaRegistrada;
    public static bool Activo => hilo != null;

    public static (bool tragar, Entrada[] enviar, int macro) Decidir(int vk, bool abajo, nuint extra, IReadOnlyDictionary<int, Accion> m)
    {
        if (extra == Marca || !m.TryGetValue(vk, out var a)) return (false, Array.Empty<Entrada>(), -1);
        return a.Tipo switch
        {
            "tecla" when a.Teclas.Length > 0 => (true, new[] { new Entrada(a.Teclas[0], abajo) }, -1),
            "combo" when a.Teclas.Length > 0 => (true, abajo ? a.Teclas.Select(t => new Entrada(t, true)).ToArray() : a.Teclas.Reverse().Select(t => new Entrada(t, false)).ToArray(), -1),
            "macro" => (true, Array.Empty<Entrada>(), abajo ? a.Macro : -1),
            "nada" => (true, Array.Empty<Entrada>(), -1),
            _ => (false, Array.Empty<Entrada>(), -1)
        };
    }

    static readonly HashSet<int> Extendidas = new() { 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x2D, 0x2E, 0x5B, 0x5C, 0x5D, 0x6F, 0x90, 0xA3, 0xA5, 0x2C };

    public static void Enviar(IEnumerable<Entrada> e)
    {
        var l = e.Select(x => new INPUT
        {
            type = INPUT_KEYBOARD,
            ki = new KEYBDINPUT { wVk = (ushort)x.Vk, wScan = (ushort)MapVirtualKey((uint)x.Vk, 0), dwFlags = (x.Abajo ? 0 : KEYEVENTF_KEYUP) | (Extendidas.Contains(x.Vk) ? KEYEVENTF_EXTENDEDKEY : 0), dwExtraInfo = Marca }
        }).ToArray();
        if (l.Length > 0) SendInput((uint)l.Length, l, Marshal.SizeOf<INPUT>());
    }

    static void Reproducir(int n)
    {
        var ms = macros;
        if (n < 0 || n >= ms.Count) return;
        var pasos = ms[n];
        new Thread(() =>
        {
            var abajo = new HashSet<int>();
            try
            {
                foreach (var p in pasos)
                {
                    if (p.Ms > 0) { Thread.Sleep(Math.Min(p.Ms, 10000)); continue; }
                    Enviar(new[] { new Entrada(p.Vk, p.Abajo) });
                    if (p.Abajo) abajo.Add(p.Vk); else abajo.Remove(p.Vk);
                    Thread.Sleep(5);
                }
            }
            finally { Enviar(abajo.Select(v => new Entrada(v, false))); }
        }) { IsBackground = true }.Start();
    }

    static nint Llamada(int code, nint w, nint l)
    {
        if (code >= 0)
        {
            var k = Marshal.PtrToStructure<KBDLLHOOKSTRUCT>(l);
            bool abajo = w == WM_KEYDOWN || w == WM_SYSKEYDOWN;
            var (tragar, enviar, macro) = Decidir((int)k.vkCode, abajo, k.dwExtraInfo, mapa);
            if (tragar)
            {
                if (enviar.Length > 0) Enviar(enviar);
                if (macro >= 0) Reproducir(macro);
                return 1;
            }
        }
        return CallNextHookEx(0, code, w, l);
    }

    public static void Activar(IReadOnlyDictionary<int, Accion> m, IReadOnlyList<IReadOnlyList<PasoMacro>>? ms = null)
    {
        lock (bloqueo)
        {
            mapa = m;
            macros = ms ?? Array.Empty<IReadOnlyList<PasoMacro>>();
            if (m.Count == 0) { Desactivar(); return; }
            if (hilo != null) return;
            if (!salidaRegistrada) { AppDomain.CurrentDomain.ProcessExit += (_, _) => Desactivar(); salidaRegistrada = true; }
            var listo = new ManualResetEventSlim();
            hilo = new Thread(() =>
            {
                nint h = 0;
                try
                {
                    idHilo = GetCurrentThreadId();
                    proc = Llamada;
                    h = SetWindowsHookEx(WH_KEYBOARD_LL, proc, GetModuleHandle(null), 0);
                    listo.Set();
                    while (GetMessage(out _, 0, 0, 0) > 0) { }
                }
                finally { if (h != 0) UnhookWindowsHookEx(h); listo.Set(); }
            }) { IsBackground = true, Name = "GanchoTeclas" };
            hilo.Start();
            listo.Wait(2000);
        }
    }

    public static void Desactivar()
    {
        lock (bloqueo)
        {
            var t = hilo;
            if (t == null) return;
            PostThreadMessage(idHilo, WM_QUIT, 0, 0);
            t.Join(2000);
            hilo = null;
            mapa = new Dictionary<int, Accion>();
        }
    }
}
