// Conversa com o Windows: janelas transparentes, lista de janelas abertas e DPI.
using System;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

[StructLayout(LayoutKind.Sequential)] struct PT { public int X, Y; public PT(int x, int y) { X = x; Y = y; } }
[StructLayout(LayoutKind.Sequential)] struct RC { public int L, T, R, B; public int W { get { return R - L; } } public int H { get { return B - T; } } }

static class Win
{
    [StructLayout(LayoutKind.Sequential, Pack = 1)] public struct Blend { public byte Op, Flags, Alpha, Format; }
    [StructLayout(LayoutKind.Sequential)] public struct BmpInfo { public int Size, Width, Height; public short Planes, Bits; public int Compression, SizeImage, XPpm, YPpm, Used, Important, Pad; }
    public delegate bool EnumProc(IntPtr h, IntPtr l);

    [DllImport("user32.dll")] public static extern bool UpdateLayeredWindow(IntPtr h, IntPtr dst, ref PT pos, ref PT size, IntPtr src, ref PT srcPos, int key, ref Blend blend, int flags);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string cls, string name);
    public static bool MenuOpen { get { IntPtr h = FindWindow("#32768", null); return h != IntPtr.Zero && IsWindowVisible(h); } } // algum menu aberto na tela
    [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int hh, int flags);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc p, IntPtr l);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RC r);
    [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
    [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr h, int i, int v);
    [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr h, out int pid);
    [DllImport("user32.dll")] public static extern IntPtr GetDC(IntPtr h);
    [DllImport("user32.dll")] public static extern int ReleaseDC(IntPtr h, IntPtr dc);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr v);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out RC r, int n);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int n);
    [DllImport("gdi32.dll")] public static extern IntPtr CreateCompatibleDC(IntPtr dc);
    [DllImport("gdi32.dll")] public static extern IntPtr CreateDIBSection(IntPtr dc, ref BmpInfo b, int use, out IntPtr bits, IntPtr sec, int off);
    [DllImport("gdi32.dll")] public static extern IntPtr SelectObject(IntPtr dc, IntPtr o);
    [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr o);
    [DllImport("gdi32.dll")] public static extern bool DeleteDC(IntPtr dc);
    [DllImport("gdi32.dll")] public static extern int GetDeviceCaps(IntPtr dc, int i);

    public static readonly IntPtr Topmost = new IntPtr(-1);
    public const int NoSize = 1, NoMove = 2, NoZ = 4, NoActivate = 16, ShowIt = 64, HideIt = 128;

    // sem isso o Windows estica o desenho e borra os pixels em telas com zoom
    public static void SharpPixels()
    {
        try { if (SetProcessDpiAwarenessContext(new IntPtr(-4))) return; } catch (Exception) { }
        try { SetProcessDPIAware(); } catch (Exception) { }
    }
    public static double Zoom()
    {
        IntPtr dc = GetDC(IntPtr.Zero);
        int d = GetDeviceCaps(dc, 88);
        ReleaseDC(IntPtr.Zero, dc);
        return d > 0 ? d / 96.0 : 1;
    }
    // a borda que se vê (o Windows 10/11 soma uma margem invisível ao tamanho da janela)
    public static bool Bounds(IntPtr h, out RC r)
    {
        try { if (DwmGetWindowAttribute(h, 9, out r, 16) == 0 && r.W > 0) return true; } catch (Exception) { }
        return GetWindowRect(h, out r);
    }
    public static bool Cloaked(IntPtr h)
    {
        int v = 0;
        try { DwmGetWindowAttribute(h, 14, out v, 4); } catch (Exception) { }
        return v != 0;
    }
    public static string ClassOf(IntPtr h) { StringBuilder s = new StringBuilder(128); GetClassName(h, s, 128); return s.ToString(); }
}

// Uma janela sem moldura, transparente pixel a pixel, sempre por cima e que nunca rouba o foco.
class Layer : Form
{
    public readonly int W, H;
    public int[] Px;
    IntPtr dc, bmp, old, bits;
    int px = int.MinValue, py;
    bool shown;
    readonly bool ghost;

    public Layer(int w, int h, bool ghost)
    {
        W = w; H = h; Px = new int[w * h]; this.ghost = ghost;
        FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; Text = "Cookie e Millie";
        Win.BmpInfo b = new Win.BmpInfo(); b.Size = 40; b.Width = w; b.Height = -h; b.Planes = 1; b.Bits = 32;
        dc = Win.CreateCompatibleDC(IntPtr.Zero);
        bmp = Win.CreateDIBSection(dc, ref b, 0, out bits, IntPtr.Zero, 0);
        old = Win.SelectObject(dc, bmp);
        CreateHandle();
    }
    protected override CreateParams CreateParams
    {
        get
        {
            CreateParams c = base.CreateParams;
            c.Style = unchecked((int)0x80000000);                       // popup
            c.ExStyle = 0x80000 | 0x80 | 0x8 | 0x08000000 | (ghost ? 0x20 : 0); // layered, toolwindow, topmost, noactivate, (transparente ao mouse)
            return c;
        }
    }
    protected override bool ShowWithoutActivation { get { return true; } }
    protected override void WndProc(ref Message m)
    {
        if (m.Msg == 0x21) { m.Result = new IntPtr(3); return; } // clicar no gato não tira o foco do que a pessoa está fazendo
        base.WndProc(ref m);
    }
    public void ClickThrough(bool on)
    {
        int s = Win.GetWindowLong(Handle, -20);
        Win.SetWindowLong(Handle, -20, on ? s | 0x20 : s & ~0x20);
    }
    public void Send(int x, int y)
    {
        Marshal.Copy(Px, 0, bits, Px.Length);
        PT pos = new PT(x, y), size = new PT(W, H), zero = new PT(0, 0);
        Win.Blend f = new Win.Blend(); f.Alpha = 255; f.Format = 1;
        Win.UpdateLayeredWindow(Handle, IntPtr.Zero, ref pos, ref size, dc, ref zero, 0, ref f, 2);
        px = x; py = y;
        if (!shown) Appear(true);
    }
    public void Place(int x, int y)
    {
        if (x == px && y == py) return;
        px = x; py = y;
        Win.SetWindowPos(Handle, IntPtr.Zero, x, y, 0, 0, Win.NoSize | Win.NoZ | Win.NoActivate);
    }
    public void Appear(bool on)
    {
        if (on == shown) return;
        shown = on;
        Win.SetWindowPos(Handle, Win.Topmost, 0, 0, 0, 0, Win.NoSize | Win.NoMove | Win.NoActivate | (on ? Win.ShowIt : Win.HideIt));
    }
    public void Raise() { if (shown) Win.SetWindowPos(Handle, Win.Topmost, 0, 0, 0, 0, Win.NoSize | Win.NoMove | Win.NoActivate); }
    protected override void Dispose(bool d)
    {
        if (dc != IntPtr.Zero) { Win.SelectObject(dc, old); Win.DeleteObject(bmp); Win.DeleteDC(dc); dc = IntPtr.Zero; }
        base.Dispose(d);
    }
}
