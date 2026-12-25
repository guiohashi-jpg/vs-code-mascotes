// O mundo dos gatos: as telas, as janelas abertas, os brinquedos e as ideias que eles têm.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;

struct Plat { public IntPtr H; public int A, B, Y; }                 // um trecho visível do topo de uma janela
struct Span { public double A, B, Room; }                            // até onde dá para andar

class Thing // bolinha, borboleta, potinho, coração
{
    public string Kind; public Layer L; public double X, Y, VX, VY, Age, Life, Turn; public bool Full = true; string shown; readonly double z;
    public Thing(string kind, double x, double y, double life, double zoom)
    {
        Kind = kind; X = x; Y = y; Life = life; z = zoom; int c = kind == "heart" ? 24 : kind == "bowl" ? 18 : kind == "fly" ? 16 : 12;
        L = new Layer((int)(c * z), (int)(c * z), World.Cfg.Through || kind == "heart"); L.Cursor = Cursors.Hand;
    }
    public void Draw()
    {
        double k = Math.Min(1, Math.Round((Life - Age) / 0.4 * 8) / 8), s = 1; string f;
        if (Kind == "ball") f = "bola-" + (((int)Math.Floor(Turn * 12) % 12 + 12) % 12).ToString("00");
        else if (Kind == "fly") f = "borboleta-0" + (int)(Age * 16) % 4;
        else if (Kind == "bowl") f = Full ? "pote-cheio" : "pote-vazio";
        else { f = "coracao"; s = Age < 0.4 ? 0.2 + 2 * Age * 1.05 : 1 + 0.05 * Math.Round(Math.Sin(Age * 5) * 3) / 3; s = Math.Round(s * 30) / 30; }
        bool flip = Kind == "fly" && VX < 0; string sig = f + k + s + flip; double floor = L.H - 4 * z; int wx = (int)Math.Round(X - L.W / 2.0), wy = (int)Math.Round(Y - floor - 0.8 * z);
        if (sig == shown) { L.Place(wx, wy); return; }
        shown = sig; Array.Clear(L.Px, 0, L.Px.Length); Sprite p = Art.Get(f, flip, z * s); Art.Blit(L, p, L.W / 2.0 + p.X * z * s, floor + p.Y * z * s - (1 - s) * 5 * z, Math.Max(0, k), Mix.Over); L.Send(wx, wy);
    }
}

static class World
{
    public static double Z = 4, Zoom = 1, G = 1300; public static double Now { get { return clock.Elapsed.TotalSeconds; } } public static bool Xmas;
    public static readonly Random Rnd = new Random();
    public static Config Cfg; public static Cat Cookie, Millie; public static Action<Control, Point> Menu;
    static readonly List<Thing> things = new List<Thing>();
    static List<Plat> plats = new List<Plat>();
    static readonly int me = Process.GetCurrentProcess().Id; static Screen[] screens; static readonly Timer timer = new Timer(); static readonly Stopwatch clock = Stopwatch.StartNew();
    static double last, scanT, slowT, kickT, huntT, nextFly = 400; static int kicks; static bool hidden; static Point mouse; static double mouseStill = 9;

    static double R(double a, double b) { return a + Rnd.NextDouble() * (b - a); }
    static bool Chance(double p) { return Rnd.NextDouble() < p; }
    static string Pick(params string[] a) { return a[Rnd.Next(a.Length)]; }
    static bool Night { get { int h = DateTime.Now.Hour; return h >= 22 || h < 7; } }
    static Thing Find(string k) { foreach (Thing t in things) if (t.Kind == k) return t; return null; }

    // ---------- começo ----------
    public static void Start()
    {
        Zoom = Win.Zoom(); SetSize(Cfg.Size); screens = Screen.AllScreens; Xmas = DateTime.Now.Month == 12 && DateTime.Now.Day <= 26;
        Rectangle a = Screen.PrimaryScreen.WorkingArea;
        Millie = new Cat("millie"); Cookie = new Cat("cookie"); Cookie.Other = Millie; Millie.Other = Cookie;
        Millie.X = a.Left + a.Width * 0.72; Millie.Y = a.Bottom - 60 * Z; Cookie.X = a.Left + a.Width * 0.58; Cookie.Y = a.Bottom - 90 * Z;
        string hi = Greeting(); Cookie.Say(hi ?? "miau!", 3.5, hi != null);
        timer.Interval = 15; timer.Tick += delegate { Tick(); }; timer.Start();
    }
    static string Greeting()
    {
        switch (DateTime.Now.ToString("MM-dd"))
        {
            case "12-24": case "12-25": return "Feliz Natal!";
            case "12-31": case "01-01": return "Feliz Ano Novo!";
            case "06-12": return "Feliz Dia dos Namorados!";
        }
        return null;
    }
    static void SetSize(int n) { Z = (n == 1 ? 2.7 : n == 2 ? 3.8 : 5.2) * Zoom; G = 430 * Z; Art.Forget(); }
    public static void Resize(int n)
    {
        Cfg.Size = n; Cfg.Save(); SetSize(n); foreach (Thing t in things) t.L.Dispose(); things.Clear();
        Cookie.Cancel(); Millie.Cancel(); Millie.MakeWindow(); Cookie.MakeWindow(); Rescan();
    }
    public static void Through(bool on) { Cfg.Through = on; Cfg.Save(); Cookie.Win_.ClickThrough(on); Millie.Win_.ClickThrough(on); foreach (Thing t in things) t.L.ClickThrough(on || t.Kind == "heart"); }
    public static void Hide(bool on) { hidden = on; if (on) foreach (Thing t in things) t.L.Appear(false); ShowAll(); }
    public static bool Hidden { get { return hidden; } }
    public static void ShowMenu(Control c, Point p) { if (Menu != null) Menu(c, p); }
    public static void CountPet() { Cfg.Pet(); }

    // ---------- telas e janelas ----------
    static Screen ScreenAt(double x, double y)
    {
        Screen best = screens[0]; double d = double.MaxValue;
        foreach (Screen s in screens)
        {
            Rectangle b = s.Bounds; double dx = Math.Max(0, Math.Max(b.Left - x, x - b.Right + 1)), dy = Math.Max(0, Math.Max(b.Top - y, y - b.Bottom)), k = dx * dx + dy * dy;
            if (k < d) { d = k; best = s; }
        }
        return best;
    }
    public static Rectangle Area(double x, double y)
    {
        Screen s = ScreenAt(x, y - 1); Rectangle a = s.WorkingArea; if (a.Bottom >= s.Bounds.Bottom) a.Height -= (int)(2.5 * Z); // sem barra de tarefas embaixo, sobra espaço para as patas
        return a;
    }
    public static int Floor(double x, double y) { return Area(x, y).Bottom; }
    public static void Rescan() { scanT = 0; }
    public static Span Bounds(Cat c)
    {
        double a, b, half = 17 * Z; Rectangle r = Area(c.X, c.Y); a = r.Left; b = r.Right;
        if (c.On != IntPtr.Zero) foreach (Plat p in plats) if (p.H == c.On && c.X >= p.A - 8 && c.X <= p.B + 8) { a = Math.Max(a, p.A); b = Math.Min(b, p.B); break; }
        Span s = new Span(); s.Room = b - a; s.A = a + half; s.B = b - half; if (s.A > s.B) s.A = s.B = (a + b) / 2;
        return s;
    }
    public static bool Under(double x, double y0, double y1, out Plat hit)
    {
        hit = new Plat(); bool ok = false;
        foreach (Plat p in plats) if (x >= p.A && x <= p.B && p.Y >= y0 - 1 && p.Y <= y1 && (!ok || p.Y < hit.Y)) { hit = p; ok = true; }
        return ok;
    }
    static void Scan()
    {
        List<Plat> found = new List<Plat>(); List<RC> above = new List<RC>(); 
        if (Cfg.Climb) Win.EnumWindows(delegate(IntPtr h, IntPtr l)
        {
            if (!Win.IsWindowVisible(h) || Win.IsIconic(h)) return true;
            int pid; Win.GetWindowThreadProcessId(h, out pid); if (pid == me) return true;
            RC r; if (!Win.Bounds(h, out r) || r.W < 60 || r.H < 40 || (Win.GetWindowLong(h, -20) & 0x20) != 0 || Win.Cloaked(h)) return true;
            string c = Win.ClassOf(h);
            if (c == "Progman" || c == "WorkerW") return true;
            bool bar = c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd", tool = (Win.GetWindowLong(h, -20) & 0x80) != 0;
            Rectangle a = Area((r.L + r.R) / 2.0, r.T + 1);
            if (!bar && !tool && r.W > 70 * Z && r.T - a.Top > 40 * Z && a.Bottom - r.T > 24 * Z)
            {
                List<Plat> seg = new List<Plat>(); Plat w = new Plat(); w.H = h; w.A = Math.Max(r.L, a.Left); w.B = Math.Min(r.R, a.Right); w.Y = r.T; seg.Add(w);
                foreach (RC o in above)
                {
                    if (o.T > r.T || o.B <= r.T) continue;
                    List<Plat> cut = new List<Plat>();
                    foreach (Plat p in seg)
                    {
                        if (o.R <= p.A || o.L >= p.B) { cut.Add(p); continue; }
                        if (o.L > p.A) { Plat q = p; q.B = o.L; cut.Add(q); }
                        if (o.R < p.B) { Plat q = p; q.A = o.R; cut.Add(q); }
                    }
                    seg = cut;
                }
                foreach (Plat p in seg) if (p.B - p.A > 34 * Z) found.Add(p);
            }
            above.Add(r);
            return true;
        }, IntPtr.Zero);
        plats = found;
        foreach (Cat c in new Cat[] { Millie, Cookie })
        {
            if (c.On == IntPtr.Zero || c.Mode == Mode.Air || c.Mode == Mode.Held) continue;
            bool ok = false; foreach (Plat p in plats) if (p.H == c.On && c.X >= p.A - 8 && c.X <= p.B + 8) ok = true;
            if (!ok) c.Drop(); // a janela sumiu, foi coberta ou maximizada
        }
    }
    // jogo ou vídeo em tela cheia: eles somem daquela tela
    static bool FullScreen(Screen s)
    {
        IntPtr h = Win.GetForegroundWindow(); RC r; if (h == IntPtr.Zero || !Win.GetWindowRect(h, out r)) return false;
        string c = Win.ClassOf(h); if (c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd") return false;
        Rectangle b = s.Bounds; return r.L <= b.Left && r.T <= b.Top && r.R >= b.Right && r.B >= b.Bottom && (Win.GetWindowLong(h, -16) & 0xC00000) != 0xC00000;
    }
    static void ShowAll() { foreach (Cat c in new Cat[] { Millie, Cookie }) c.Win_.Appear(!hidden && !FullScreen(ScreenAt(c.X, c.Y - 1))); }

    // ---------- o relógio ----------
    static void Tick()
    {
        double now = clock.Elapsed.TotalSeconds, dt = Math.Min(0.1, now - last); last = now; if (hidden) return;
        if ((scanT -= dt) <= 0) { scanT = 0.3; Scan(); }
        if ((slowT -= dt) <= 0)
        {
            slowT = 1; screens = Screen.AllScreens; Xmas = DateTime.Now.Month == 12 && DateTime.Now.Day <= 26; ShowAll();
            if (!Win.MenuOpen) { Millie.Win_.Raise(); foreach (Thing t in things) t.L.Raise(); Cookie.Win_.Raise(); }
            if ((nextFly -= 1) <= 0) { nextFly = R(600, 1500); if (!Night && Find("ball") == null) Butterfly(); }
        }
        Point m = Cursor.Position; mouseStill = m == mouse ? mouseStill + dt : 0; mouse = m;
        for (int i = things.Count - 1; i >= 0; i--) { Thing t = things[i]; t.Age += dt; Move(t, dt); if (t.Age > t.Life) { t.L.Dispose(); things.RemoveAt(i); Gone(t); } }
        Scripts(dt);
        Millie.Step(dt); Cookie.Step(dt);
        Millie.Draw(); foreach (Thing t in things) t.Draw(); Cookie.Draw();
        int want = Millie.Calm && Cookie.Calm && things.Count == 0 ? 60 : 15; if (timer.Interval != want) timer.Interval = want;
    }
    static void Move(Thing t, double dt)
    {
        if (t.Kind == "ball")
        {
            Rectangle a = Area(t.X, Math.Min(t.Y, Area(t.X, t.Y).Bottom)); double y0 = t.Y; t.VY += G * 0.8 * dt; t.X += t.VX * dt; t.Y += t.VY * dt; t.Turn += t.VX * dt / (2 * Math.PI * 2.7 * Z); int f = a.Bottom; Plat p;
            if (t.VY > 0 && Under(t.X, y0, t.Y, out p)) f = Math.Min(f, p.Y);
            if (t.Y >= f) { t.Y = f; t.VY = t.VY > 60 * Z ? -t.VY * 0.55 : 0; t.VX *= t.VY == 0 ? Math.Exp(-1.1 * dt) : 0.92; }
            if (t.X < a.Left + 6 * Z) { t.X = a.Left + 6 * Z; t.VX = Math.Abs(t.VX) * 0.7; } if (t.X > a.Right - 6 * Z) { t.X = a.Right - 6 * Z; t.VX = -Math.Abs(t.VX) * 0.7; }
        }
        else if (t.Kind == "fly")
        {
            Rectangle a = Area(t.X, t.Y); bool leave = t.Age > t.Life - 3; double k = t.Age;
            t.VX = (Math.Sin(k * 0.9) * 34 + Math.Sin(k * 2.3) * 22) * Z; t.X += t.VX * dt; double wantY = leave ? a.Top - 90 * Z : a.Bottom - (46 + 14 * Math.Sin(k * 1.7)) * Z;
            t.Y += Math.Max(-70 * Z * dt, Math.Min(70 * Z * dt, wantY - t.Y)); t.X = Math.Max(a.Left + 20 * Z, Math.Min(a.Right - 20 * Z, t.X));
        }
    }
    static void Gone(Thing t)
    {
        if (t.Kind == "ball" && Cookie.Script == "bola") { Cookie.Script = null; Cookie.Idle("sit", 3); }
        if (t.Kind == "fly" && Cookie.Script == "borboleta") { Cookie.Script = null; Cookie.Idle("sit", 4); Cookie.Say("...", 1.5); }
        if (t.Kind == "heart") { Cookie.Script = Millie.Script = null; Millie.Timer = Cookie.Timer = 0.5; }
        if (t.Kind == "bowl") { Cookie.Script = Millie.Script = null; Cookie.Timer = Millie.Timer = 0.2; }
    }

    // ---------- brincadeiras do menu ----------
    static Thing Put(string kind, double x, double y, double life, double z) { Thing old = Find(kind); if (old != null) { old.L.Dispose(); things.Remove(old); } Thing t = new Thing(kind, x, y, life, z); things.Add(t); return t; }
    static void Free(Cat c) { c.Cancel(); if (c.Mode == Mode.Idle || c.Mode == Mode.Go) c.Idle(c.Pose == "sleep" ? "sit" : c.Pose, 0.5); }
    public static void Ball()
    {
        Rectangle a = Area(Cookie.X, Cookie.Y); Thing t = Put("ball", Math.Max(a.Left + 20 * Z, Math.Min(a.Right - 20 * Z, Cookie.X + R(-200, 200) * Zoom)), a.Top + a.Height * 0.35, 40, Z);
        t.VX = R(-90, 90) * Z / 3.0; kicks = Rnd.Next(4, 9); kickT = 0; Free(Cookie); Cookie.Script = "bola"; Cookie.Say(Pick("!", "mrrp!", "miau!"), 1);
        t.L.MouseDown += delegate { Kick(t, mouse.X < t.X ? 1 : -1); t.Age = 0; kicks = Math.Max(kicks, 3); if (Cookie.Mode != Mode.Held) { Cookie.Script = "bola"; } };
    }
    static void Kick(Thing t, int d) { t.VX = d * R(60, 150) * Z; t.VY = -R(70, 190) * Z; }
    public static void Butterfly() { Rectangle a = Area(Cookie.X, Cookie.Y); Put("fly", a.Left + a.Width * R(0.2, 0.8), a.Top + a.Height * 0.3, R(18, 26), Z * 0.95); Free(Cookie); Cookie.Script = "borboleta"; Cookie.Say("!", 1.2); }
    public static void Treat()
    {
        Rectangle a = Area(Millie.X, Millie.Y); double x = Math.Max(a.Left + 60 * Z, Math.Min(a.Right - 60 * Z, (Millie.X + Cookie.X) / 2)); Put("bowl", x, a.Bottom, 22, Z);
        Free(Cookie); Free(Millie); Cookie.Script = Millie.Script = "petisco"; Cookie.Say("miau!!", 1.4); Millie.Say("!", 1.4);
    }
    public static void Call()
    {
        Rectangle a = Area(mouse.X, mouse.Y + 1); double x = Math.Max(a.Left + 50 * Z, Math.Min(a.Right - 50 * Z, mouse.X));
        foreach (Cat c in new Cat[] { Cookie, Millie })
        {
            Cat k = c; double tx = x + (k.Cookie ? -22 : 22) * Z; Free(k); if (k.Mode == Mode.Air || k.Mode == Mode.Held) continue;
            Action come = delegate { k.Go(tx, true, delegate { k.Face(x); k.Idle("happy", 5); k.Hearts(2); k.Say(k.Cookie ? "miau!" : "prrr", 1.8); }); };
            if (!a.Contains((int)k.X, (int)k.Y - 2)) { k.X = tx; k.Y = a.Top + a.Height * 0.4; k.On = IntPtr.Zero; k.Drop(); }
            else if (k.On != IntPtr.Zero) { k.Leap(k.X + (tx > k.X ? 1 : -1) * 30 * Z, a.Bottom); k.After(come); }
            else come();
        }
    }
    public static void Secret()
    {
        Free(Cookie); Free(Millie); Cookie.Script = Millie.Script = "segredo"; huntT = 0; Cookie.Idle("happy", 30); Cookie.Hearts(4);
    }

    // ---------- roteiros que duram vários segundos ----------
    static bool Reach(Cat c, double x, double near, bool fast)
    {   // leva o gato até x no chão; true quando chegou
        if (c.Mode == Mode.Air || c.Mode == Mode.Held) return false;
        if (c.On != IntPtr.Zero) { c.Leap(c.X + (x > c.X ? 1 : -1) * 34 * Z, Floor(c.X, c.Y)); return false; }
        Span b = Bounds(c); x = Math.Max(b.A, Math.Min(b.B, x));
        if (Math.Abs(x - c.X) <= near) return true;
        c.Go(x, fast, null); return false;
    }
    static void Scripts(double dt)
    {
        kickT -= dt; huntT += dt;
        if (Cookie.Script == "bola")
        {
            Thing t = Find("ball"); if (t == null) { Cookie.Script = null; return; }
            if (kickT <= 0 && Math.Abs(t.X - Cookie.X) < 22 * Z && Cookie.Y - t.Y < 30 * Z && Cookie.Y - t.Y > -8 && Cookie.Mode != Mode.Air && Cookie.Mode != Mode.Held)
            {
                Cookie.Face(t.X); kickT = 0.7;
                if (--kicks <= 0) { Cookie.Script = null; Cookie.Idle("play", 1.6); Cookie.Say(Pick("prrr", "mrrp!", "ganhei!"), 1.8); t.Life = Math.Min(t.Life, t.Age + 6); return; }
                Cookie.Idle("play", 9); Kick(t, Cookie.Dir);
            }
            else if (kickT < 0.35) Reach(Cookie, t.X - 12 * Z * Cookie.Dir, 5 * Z, true);
        }
        else if (Cookie.Script == "borboleta")
        {
            Thing t = Find("fly"); if (t == null) { Cookie.Script = null; return; }
            if (Reach(Cookie, t.X, 10 * Z, Math.Abs(t.X - Cookie.X) > 50 * Z) && kickT <= 0) { kickT = R(0.8, 1.6); Cookie.Face(t.X); Cookie.Idle("play", 9); Cookie.Hop(R(14, 26), 0.55); }
        }
        else if (Cookie.Script == "mouse")
        {
            if (huntT > 6 || mouseStill > 2.5) { Cookie.Script = null; Cookie.Idle("sit", 3); if (huntT > 6) Cookie.Say(Pick("mrrp!", "prrr"), 1.4); }
            else if (Reach(Cookie, mouse.X, 9 * Z, true) && kickT <= 0) { kickT = R(0.7, 1.3); Cookie.Face(mouse.X); Cookie.Idle("play", 9); double up = (Cookie.Y - mouse.Y) / Z - 24; if (up > 4) Cookie.Hop(Math.Min(46, up), 0.6); }
        }
        if (Cookie.Script == "petisco" || Millie.Script == "petisco")
        {
            Thing t = Find("bowl"); if (t == null) { Cookie.Script = Millie.Script = null; return; }
            foreach (Cat c in new Cat[] { Cookie, Millie })
            {
                if (c.Script != "petisco" || (c.Mode == Mode.Idle && c.Pose == "eat")) continue;
                double side = (c.Cookie ? -1 : 1) * 25 * Z;
                if (Reach(c, t.X + side, 3, true)) { c.Face(t.X); c.Idle("eat", 99); c.Say("nhac!", 1.4); if (t.VX == 0) t.VX = t.Age; }
            }
            if (t.Full && t.VX > 0 && t.Age - t.VX > 8) { t.Full = false; t.Life = t.Age + 4; foreach (Cat c in new Cat[] { Cookie, Millie }) if (c.Script == "petisco") { c.Script = null; c.Idle(c.Cookie ? "groom" : "happy", 6); c.Hearts(2); if (!c.Cookie) c.Say("prrr", 1.6); } }
        }
        if (Cookie.Script == "segredo" && Find("heart") == null && Cookie.Mode == Mode.Idle)
        {
            Rectangle a = Area(Cookie.X, Cookie.Y); int side = Cookie.X + 60 * Z < a.Right ? 1 : -1; double gx = Cookie.X + side * 38 * Z; bool there = false;
            if (Cookie.On != IntPtr.Zero) { Cookie.Leap(Cookie.X + 30 * Z * side, a.Bottom); return; }
            if (Millie.Mode != Mode.Held) there = Reach(Millie, gx, 4, true);
            if (there || huntT > 7)
            {
                Cookie.Face(gx); Millie.Face(Cookie.X); Cookie.Idle("happy", 30); if (there) Millie.Idle("happy", 30);
                Put("heart", Cookie.X + side * 19 * Z, Cookie.Y - (Xmas ? 57 : 53) * Z, 9, Z * 1.25); Cookie.Say("te amo", 8.5, true); Millie.Say("eu também", 6);
            }
        }
    }

    // ---------- ideias do Cookie ----------
    static double Beside(Cat c, Cat o, double gap)
    {
        Span b = Bounds(o); double l = o.X - gap * Z, r = o.X + gap * Z; if (l < b.A) return r; if (r > b.B) return l; return Math.Abs(c.X - l) < Math.Abs(c.X - r) ? l : r;
    }
    static bool Climb(bool toMillie)
    {
        List<Plat> ok = new List<Plat>(); Rectangle a = Area(Cookie.X, Cookie.Y);
        foreach (Plat p in plats) if (p.H != Cookie.On && a.Contains((p.A + p.B) / 2, p.Y) && (!toMillie || (p.H == Millie.On && Millie.X >= p.A && Millie.X <= p.B))) ok.Add(p);
        if (ok.Count == 0) return false;
        Plat go = ok[Rnd.Next(ok.Count)]; double h = 16 * Z, land = Math.Max(go.A + h, Math.Min(go.B - h, toMillie ? Beside(Cookie, Millie, 38) : Cookie.X + R(-90, 90) * Z)), from = land + (Cookie.X < land ? -1 : 1) * R(18, 40) * Z;
        Cookie.Go(from, true, delegate
        {
            bool still = false; foreach (Plat p in plats) if (p.H == go.H && p.Y == go.Y && land >= p.A && land <= p.B) still = true;
            if (!still) return;
            Cookie.Face(land); Cookie.Leap(land, go.Y); if (toMillie) Cookie.After(VisitMillie);
        });
        return true;
    }
    public static void ClimbNow() { Free(Cookie); if (!Climb(false)) Cookie.Say("?", 1); }
    static void VisitMillie()
    {
        if (Millie.Mode == Mode.Held || Millie.Mode == Mode.Air || Millie.Script != null || Cookie.Mode == Mode.Air) { Cookie.Idle("sit", 2); return; }
        if (Millie.On != Cookie.On)
        {
            if (Millie.On != IntPtr.Zero) { if (!Climb(true)) Cookie.Idle("sit", 3); return; }
            Cookie.Leap(Cookie.X + (Millie.X > Cookie.X ? 34 : -34) * Z, Floor(Cookie.X, Cookie.Y)); Cookie.After(VisitMillie); return;
        }
        bool nap = Millie.Asleep; Cookie.Script = "visita";
        Cookie.Go(Beside(Cookie, Millie, Millie.Spot != null ? 42 : 35), Chance(0.5), delegate { Cookie.Script = null; Cookie.Face(Millie.X); if (nap && Millie.Asleep) VisitAsleep(); else VisitAwake(); });
    }
    static void VisitAsleep()
    {
        double r = Rnd.NextDouble();
        if (r < (Night ? 0.9 : 0.4)) { Cookie.Idle("sleep", R(25, 60)); Millie.Hearts(2); Millie.Timer = Math.Max(Millie.Timer, 30); if (Chance(0.12)) Millie.Say("zzz... te amo", 3, true); else Millie.Say("prrr...", 2); }
        else if (r < 0.8) { Cookie.Idle("play", 1.4); Millie.Say(Pick("mrrr...", "zzz... hmpf", "..."), 2); }
        else { Cookie.Idle("sit", 3); Cookie.Say("miau!", 1.4); Millie.Idle("loaf", 8, Millie.Spot); Millie.Say("hmpf!", 1.8); }
    }
    static void VisitAwake()
    {
        double r = Rnd.NextDouble();
        if (Millie.Grumpy) { Cookie.Idle("sit", 3); Cookie.Say("...", 1.5); Millie.Say("hmpf!", 1.5); }
        else if (r < 0.4) { Millie.Face(Cookie.X); Millie.Idle("happy", 4); Cookie.Idle("happy", 4); Cookie.Hearts(3); Cookie.Say("prrr", 1.6); }
        else if (r < 0.8 && Millie.Mode == Mode.Idle)
        {   // briguinha de mentira
            Cookie.Go(Beside(Cookie, Millie, 34), false, delegate { Cookie.Face(Millie.X); Millie.Face(Cookie.X); Cookie.Idle("play", 3.4); Millie.Idle("play", 3); Cookie.Say("rawr!", 1.4); Millie.Say("hss!", 1.6); });
        }
        else { Cookie.Say("mrrp!", 1.2); Span b = Bounds(Cookie); Cookie.Go(Cookie.X < Millie.X ? b.B : b.A, true, null); Millie.Say(Pick("hmpf!", "ai, Cookie..."), 1.8); }
    }
    static bool Wake(Cat c) { if (c.Pose != "sleep") return false; c.Idle("stretch", 1.8); if (Chance(0.5)) c.Say(c.Cookie ? "miaaau" : "*bocejo*", 1.6); return true; }
    public static void CookieThinks()
    {
        if (Wake(Cookie)) return;
        Span b = Bounds(Cookie); double r = Rnd.NextDouble();
        if (Night && r < 0.7) { if (Millie.Asleep && Chance(0.7)) VisitMillie(); else Cookie.Idle("sleep", R(40, 120)); return; }
        if (mouseStill < 1.5 && Math.Abs(mouse.X - Cookie.X) < 260 * Z && Math.Abs(mouse.Y - Cookie.Y) < 110 * Z && Chance(0.45)) { Cookie.Script = "mouse"; huntT = 0; Cookie.Say("!", 0.8); return; }
        r = Rnd.NextDouble();
        if (r < 0.2) Cookie.Go(R(b.A, b.B), false, null);
        else if (r < 0.3) Cookie.Go(R(b.A, b.B), true, null);
        else if (r < 0.47) VisitMillie();
        else if (r < 0.62) { if (!Climb(false)) Cookie.Go(R(b.A, b.B), true, null); }
        else if (r < 0.68 && Cookie.On != IntPtr.Zero) Cookie.Leap(Cookie.X + (Chance(0.5) ? 40 : -40) * Z, Floor(Cookie.X, Cookie.Y));
        else if (r < 0.78) Cookie.Idle("sit", R(3, 8));
        else if (r < 0.88) Cookie.Idle("groom", R(4, 9));
        else if (r < 0.92) { Cookie.Idle("sit", 1.5); Cookie.Hop(12, 0.45); }
        else if (r < 0.96) Cookie.Idle(Chance(0.5) ? "sit" : "loaf", R(8, 18), Chance(0.5) ? "box" : null);
        else Cookie.Idle("sleep", R(20, 45));
    }

    // ---------- ideias da Millie ----------
    public static void MillieThinks()
    {
        double r = Rnd.NextDouble();
        if (Millie.Grumpy) { Millie.Idle("back", 10, "cushion"); return; }
        if (Millie.Asleep && r < (Night ? 0.97 : 0.62)) { Millie.Idle("sleep", R(30, 80), Millie.Spot); return; }
        if (Wake(Millie)) return;
        if (Night || r < 0.5) Millie.Idle("sleep", R(45, 120), Chance(0.8) ? "cushion" : null);
        else if (r < 0.66) Millie.Idle("loaf", R(12, 30), Chance(0.75) ? "box" : null);
        else if (r < 0.76) Millie.Idle("sit", R(5, 12));
        else if (r < 0.84) Millie.Idle("groom", R(5, 10));
        else if (r < 0.93 || Cookie.On != Millie.On || Cookie.Script != null || Cookie.Mode != Mode.Idle) { Span b = Bounds(Millie); Millie.Go(Math.Max(b.A, Math.Min(b.B, Millie.X + R(-120, 120) * Z)), false, null); }
        else Millie.Go(Beside(Millie, Cookie, 36), false, delegate { Millie.Face(Cookie.X); if (Cookie.Asleep) { Millie.Idle("sleep", R(40, 90)); Cookie.Hearts(2); } else { Millie.Idle("happy", 4); Millie.Say("prrr", 1.6); Cookie.Hearts(2); } });
    }
}
