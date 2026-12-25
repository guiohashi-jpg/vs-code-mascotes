// Os desenhos 3D: lê os quadros que vão dentro do programa, ajusta o tamanho e pinta com transparência suave.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;

// X, Y = canto em "células", contado do meio do gato e do chão. Px = cor já multiplicada pela transparência.
class Sprite { public double X, Y, HeadX, HeadY; public int W, H; public int[] Px; }
enum Mix { Over, Under, Add }

static class Art
{
    class Raw { public double X, Y, HeadX, HeadY, Scale; public int W, H, Jo, Jl, Ao, Al; }
    static readonly Dictionary<string, Raw> raw = new Dictionary<string, Raw>();
    static readonly Dictionary<string, Sprite> ready = new Dictionary<string, Sprite>();
    static readonly Dictionary<string, int> count = new Dictionary<string, int>();
    static byte[] all; static int data;
    public static void Load()
    {
        using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("desenhos.bin")) { all = new byte[s.Length]; int n = 0, k; while (n < all.Length && (k = s.Read(all, n, all.Length - n)) > 0) n += k; }
        int len = BitConverter.ToInt32(all, 0); data = 4 + len;
        foreach (string l in Encoding.UTF8.GetString(all, 4, len).Split('\n'))
        {
            string[] p = l.Split(' '); Raw r = new Raw(); r.X = D(p[1]); r.Y = D(p[2]); r.W = int.Parse(p[3]); r.H = int.Parse(p[4]); r.Scale = D(p[5]); r.HeadX = D(p[6]); r.HeadY = D(p[7]); r.Jo = int.Parse(p[8]); r.Jl = int.Parse(p[9]); r.Ao = int.Parse(p[10]); r.Al = int.Parse(p[11]);
            raw[p[0]] = r; string[] q = p[0].Split('.'); if (q.Length == 3) { string a = q[0] + "." + q[1]; int c; count.TryGetValue(a, out c); count[a] = Math.Max(c, int.Parse(q[2]) + 1); }
        }
    }
    static double D(string s) { return double.Parse(s, CultureInfo.InvariantCulture); }
    public static int Frames(string who, string pose) { int c; return count.TryGetValue(who + "." + pose, out c) ? c : 1; }
    public static void Forget() { ready.Clear(); kept = 0; } static long kept; // pontos guardados na memória
    // z = pixels da tela por célula. Cada quadro é aberto só quando aparece pela primeira vez.
    public static Sprite Get(string k, bool flip, double z)
    {
        string id = k + (flip ? "<" : ">") + (int)(z * 100); Sprite s; if (ready.TryGetValue(id, out s)) return s;
        Raw r; if (!raw.TryGetValue(k, out r)) { ready[id] = null; return null; }
        int[] a = Pixels(r.Ao, r.Al), c = r.Jl > 0 ? Pixels(r.Jo, r.Jl) : null; float[] f = new float[r.W * r.H * 4];
        for (int i = 0; i < r.W * r.H; i++)
        {
            float al = (a[i] & 255) / 255f; int j = i * 4; f[j + 3] = al * 255;
            if (c != null) { f[j] = (c[i] & 255) * al; f[j + 1] = (c[i] >> 8 & 255) * al; f[j + 2] = (c[i] >> 16 & 255) * al; } else { f[j] = 4 * al; f[j + 1] = 3 * al; f[j + 2] = 4 * al; }
        }
        double m = z / r.Scale; int w = Math.Max(1, (int)Math.Round(r.W * m)), h = Math.Max(1, (int)Math.Round(r.H * m)); f = Resize(f, r.W, r.H, w, true); f = Resize(f, w, r.H, h, false);
        s = new Sprite(); s.W = w; s.H = h; s.Px = new int[w * h];
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int j = (y * w + (flip ? w - 1 - x : x)) * 4; int al = B(f[j + 3], 255); s.Px[y * w + x] = al << 24 | B(f[j + 2], al) << 16 | B(f[j + 1], al) << 8 | B(f[j], al); }
        s.X = flip ? -r.X - r.W / r.Scale : r.X; s.Y = r.Y; s.HeadX = flip ? -r.HeadX : r.HeadX; s.HeadY = r.HeadY; if ((kept += w * h) > 20000000) { Forget(); kept = w * h; } // no máximo uns 80 MB de quadros prontos
        ready[id] = s; return s;
    }
    static int B(float v, int max) { int i = (int)(v + 0.5f); return i < 0 ? 0 : i > max ? max : i; }
    static int[] Pixels(int off, int len)
    {
        using (MemoryStream m = new MemoryStream(all, data + off, len)) using (Bitmap b0 = new Bitmap(m)) using (Bitmap b = new Bitmap(b0.Width, b0.Height, PixelFormat.Format32bppRgb))
        {
            using (Graphics g = Graphics.FromImage(b)) g.DrawImage(b0, new Rectangle(0, 0, b.Width, b.Height), 0, 0, b.Width, b.Height, GraphicsUnit.Pixel);
            return Read(b, PixelFormat.Format32bppRgb);
        }
    }
    static int[] Read(Bitmap b, PixelFormat pf)
    {
        BitmapData d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, pf); int[] p = new int[b.Width * b.Height];
        for (int y = 0; y < b.Height; y++) Marshal.Copy(new IntPtr(d.Scan0.ToInt64() + (long)y * d.Stride), p, y * b.Width, b.Width);
        b.UnlockBits(d); return p;
    }
    // muda o tamanho numa direção por vez, sem serrilhar e sem borrar
    static float[] Resize(float[] s, int w, int h, int n, bool horiz)
    {
        int old = horiz ? w : h, nw = horiz ? n : w, nh = horiz ? h : n, other = horiz ? h : w; float[] d = new float[nw * nh * 4]; if (n == old) return s;
        double k = old / (double)n, sup = 2 * Math.Max(1, k);
        for (int i = 0; i < n; i++)
        {
            double mid = (i + 0.5) * k - 0.5; int a = (int)Math.Ceiling(mid - sup), b = (int)Math.Floor(mid + sup); float[] wt = new float[b - a + 1]; double sum = 0;
            for (int j = a; j <= b; j++) { double t = Math.Abs(j - mid) / Math.Max(1, k), v = t < 1 ? (1.5 * t - 2.5) * t * t + 1 : t < 2 ? ((-0.5 * t + 2.5) * t - 4) * t + 2 : 0; wt[j - a] = (float)v; sum += v; }
            for (int j = 0; j < wt.Length; j++) wt[j] /= (float)sum;
            for (int o = 0; o < other; o++)
            {
                float p0 = 0, p1 = 0, p2 = 0, p3 = 0;
                for (int j = Math.Max(a, 0); j <= b && j < old; j++) { int q = (horiz ? o * w + j : j * w + o) * 4; float v = wt[j - a]; p0 += s[q] * v; p1 += s[q + 1] * v; p2 += s[q + 2] * v; p3 += s[q + 3] * v; }
                int e = (horiz ? o * nw + i : i * nw + o) * 4; d[e] = p0; d[e + 1] = p1; d[e + 2] = p2; d[e + 3] = p3;
            }
        }
        return d;
    }

    // pinta um desenho; k = força (0 a 1)
    public static void Blit(Layer l, Sprite s, double cx, double cy, double k, Mix how)
    {
        if (s == null || k <= 0) return; int x0 = (int)Math.Round(cx), y0 = (int)Math.Round(cy), f = (int)Math.Round(Math.Min(1, k) * 256); int xa = Math.Max(0, -x0), xb = Math.Min(s.W, l.W - x0);
        for (int y = Math.Max(0, -y0); y < s.H && y + y0 < l.H; y++)
        {
            int o = (y + y0) * l.W + x0, q = y * s.W;
            for (int x = xa; x < xb; x++)
            {
                int c = s.Px[q + x]; if (c == 0) continue; if (f != 256) c = Scale(c, f); int d = l.Px[o + x];
                if (d == 0) { l.Px[o + x] = c; continue; }
                if (how == Mix.Over) { int a = (int)((uint)c >> 24); l.Px[o + x] = a == 255 ? c : c + Scale(d, 256 - a - (a >> 7)); }
                else if (how == Mix.Under) { int a = (int)((uint)d >> 24); if (a != 255) l.Px[o + x] = d + Scale(c, 256 - a - (a >> 7)); }
                else l.Px[o + x] = Sum(d, c);
            }
        }
    }
    static int Scale(int c, int f) { uint u = (uint)c; return (int)((((u & 0xFF00FF) * (uint)f >> 8) & 0xFF00FF) | (((u >> 8) & 0xFF00FF) * (uint)f & 0xFF00FF00)); }
    static int Sum(int a, int b) { uint r = 0; for (int s = 0; s < 32; s += 8) { uint v = ((uint)a >> s & 255) + ((uint)b >> s & 255); r |= (v > 255 ? 255 : v) << s; } return (int)r; }
    static Sprite FromBitmap(Bitmap b) { Sprite s = new Sprite(); s.W = b.Width; s.H = b.Height; s.Px = Read(b, PixelFormat.Format32bppPArgb); return s; }

    static GraphicsPath Round(float x, float y, float w, float h, float r)
    {
        GraphicsPath p = new GraphicsPath(); r *= 2; p.AddArc(x, y, r, r, 180, 90); p.AddArc(x + w - r, y, r, r, 270, 90); p.AddArc(x + w - r, y + h - r, r, r, 0, 90); p.AddArc(x, y + h - r, r, r, 90, 90); p.CloseFigure(); return p;
    }
    // balão de fala. midX = onde fica a pontinha; a base do desenho é a ponta
    static Sprite bub; static string bubKey; static int bubTip;
    public static void Bubble(Layer l, string text, bool love, double midX, double bottom, double z)
    {
        string key = text + love + (int)(z * 100);
        if (key != bubKey)
        {
            float px = (float)Math.Max(12, Math.Min(26, 4.6 * z)), pad = px * 0.62f, tail = px * 0.48f, sh = px * 0.22f; Sprite heart = love ? Get("coracao", false, px / 13.0) : null; float hw = heart != null ? heart.W + px * 0.3f : 0;
            using (Font f = new Font("Segoe UI", px, FontStyle.Bold, GraphicsUnit.Pixel)) using (Bitmap m = new Bitmap(8, 8)) using (Graphics g0 = Graphics.FromImage(m))
            {
                SizeF sz = g0.MeasureString(text, f, 2000, StringFormat.GenericTypographic); float w = sz.Width + hw + 2 * pad, h = Math.Max(sz.Height, px * 1.25f) + pad * 0.7f;
                using (Bitmap b = new Bitmap((int)Math.Ceiling(w + 2 * sh + 2), (int)Math.Ceiling(h + tail + 2 * sh + 2), PixelFormat.Format32bppPArgb))
                {
                    using (Graphics g = Graphics.FromImage(b))
                    {
                        g.SmoothingMode = SmoothingMode.AntiAlias; float x = sh + 1, y = 1, mx = x + w / 2;
                        for (int i = 3; i >= 1; i--) using (GraphicsPath p = Round(x - sh * i / 3, y + sh * 0.6f - sh * i / 6, w + 2 * sh * i / 3, h + sh * i / 2, Math.Min(h / 2, px * 0.75f) + sh * i / 3)) using (SolidBrush q = new SolidBrush(Color.FromArgb(22, 20, 12, 24))) g.FillPath(q, p);
                        using (SolidBrush paper = new SolidBrush(Color.FromArgb(255, 255, 253, 249))) using (GraphicsPath p = Round(x, y, w, h, Math.Min(h / 2, px * 0.75f)))
                        { g.FillPath(paper, p); g.FillPolygon(paper, new PointF[] { new PointF(mx - tail * 0.95f, y + h - 1), new PointF(mx + tail * 0.95f, y + h - 1), new PointF(mx, y + h + tail) }); }
                        g.TextRenderingHint = TextRenderingHint.AntiAlias; using (SolidBrush ink = new SolidBrush(Color.FromArgb(255, 58, 40, 34))) g.DrawString(text, f, ink, x + pad, y + (h - sz.Height) / 2, StringFormat.GenericTypographic);
                    }
                    bub = FromBitmap(b);
                    if (heart != null) Over(bub, heart, (int)(sh + 1 + pad + sz.Width + px * 0.3f), (int)(1 + (h - heart.H) / 2));
                    bubTip = (int)Math.Round(sh + 1 + w / 2); bubKey = key;
                }
            }
        }
        double bx = Math.Max(0, Math.Min(l.W - bub.W, midX - bubTip)); Blit(l, bub, bx, Math.Max(0, bottom - bub.H), 1, Mix.Over);
    }
    static void Over(Sprite d, Sprite s, int x0, int y0)
    {
        for (int y = 0; y < s.H; y++) for (int x = 0; x < s.W; x++) { int X = x + x0, Y = y + y0; if (X < 0 || Y < 0 || X >= d.W || Y >= d.H) continue; int c = s.Px[y * s.W + x], a = (int)((uint)c >> 24); if (a > 0) d.Px[Y * d.W + X] = a == 255 ? c : c + Scale(d.Px[Y * d.W + X], 256 - a - (a >> 7)); }
    }
    // o "z" do soninho: branco com contorno, para aparecer em qualquer fundo
    static readonly Dictionary<int, Sprite> zs = new Dictionary<int, Sprite>();
    public static Sprite Zed(double size)
    {
        int n = Math.Max(8, (int)size); Sprite s; if (zs.TryGetValue(n, out s)) return s;
        using (Bitmap b = new Bitmap(n + 6, n + 6, PixelFormat.Format32bppPArgb))
        {
            using (Graphics g = Graphics.FromImage(b)) using (GraphicsPath p = new GraphicsPath())
            {
                float a = 3 + n * 0.16f, c = 3 + n * 0.84f, k = Math.Max(1.6f, n * 0.17f); g.SmoothingMode = SmoothingMode.AntiAlias; p.AddLines(new PointF[] { new PointF(a, a), new PointF(c, a), new PointF(a, c), new PointF(c, c) });
                using (Pen o = new Pen(Color.FromArgb(150, 44, 52, 92), k + Math.Max(2f, n * 0.13f))) { o.LineJoin = LineJoin.Round; o.StartCap = o.EndCap = LineCap.Round; g.DrawPath(o, p); }
                using (Pen o = new Pen(Color.White, k)) { o.LineJoin = LineJoin.Round; o.StartCap = o.EndCap = LineCap.Round; g.DrawPath(o, p); }
            }
            s = FromBitmap(b);
        }
        zs[n] = s; return s;
    }
}
