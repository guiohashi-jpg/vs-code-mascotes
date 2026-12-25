// Um gato: corpo, física e humor. As distâncias "de gato" são em pixels do desenho, vezes World.Z.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Text;
using System.Windows.Forms;

enum Mode { Idle, Go, Air, Held }

class Bit { public string Kind; public double X, Y, Age, Life; }

class Cat
{
    const int CW = 96, CH = 86, CX = 48, FY = 77; // janela do gato em células: tamanho, meio e linha do chão
    public readonly string Who; public readonly bool Cookie;
    public double X, Y, VX, VY, Timer = 3, PoseT;
    public int Dir = 1;
    public Mode Mode = Mode.Air;
    public string Pose = "sit", Spot, Script;
    public IntPtr On = IntPtr.Zero; // janela em que está; zero = chão
    public Layer Win_; public Cat Other;
    int seenL, seenT;
    double target, hopT = 1, hopLen = 0.5, hopH, bubbleT, sinceZ, fallFrom, grump, mouseVX, mouseVY;
    bool run, thrown; Action then; double stride, fadeAt = -9; string shown, before; bool beforeFlip;
    string bubble; bool bubbleLove; string lastSig;
    readonly List<Bit> bits = new List<Bit>();
    readonly List<DateTime> taps = new List<DateTime>(), wakes = new List<DateTime>();
    bool down, moved; Point downAt, lastMouse; double grabX, grabY;

    public Cat(string who) { Who = who; Cookie = who == "cookie"; MakeWindow(); }
    double Z { get { return World.Z; } }
    double R(double a, double b) { return a + World.Rnd.NextDouble() * (b - a); }
    static string Pick(params string[] a) { return a[World.Rnd.Next(a.Length)]; }
    public bool Asleep { get { return Mode == Mode.Idle && Pose == "sleep"; } }
    public bool Grumpy { get { return grump > 0; } }
    public bool Calm { get { return Mode == Mode.Idle && hopT >= 1; } }
    public double HeadY { get { return Y - 30 * Z; } }

    // ---------- janela e mouse ----------
    public void MakeWindow()
    {
        if (Win_ != null) Win_.Dispose();
        Win_ = new Layer((int)(CW * Z), (int)(CH * Z), World.Cfg.Through); Win_.Cursor = Cursors.Hand; lastSig = null;
        Win_.MouseDown += delegate(object o, MouseEventArgs e) {
            if (e.Button != MouseButtons.Left) return;
            down = true; moved = false; downAt = lastMouse = Cursor.Position; grabX = X - downAt.X; mouseVX = mouseVY = 0;
        };
        Win_.MouseUp += delegate(object o, MouseEventArgs e) {
            if (e.Button == MouseButtons.Right) { World.ShowMenu(Win_, e.Location); return; }
            if (!down) return;
            down = false;
            if (moved) Release(); else Pet();
        };
    }
    void Grab()
    {
        moved = true; Cancel(); Mode = Mode.Held; PoseT = 0; grabY = 28 * Z; grabX = 0; On = IntPtr.Zero;
        Say(Cookie ? Pick("!", "miau!?", "uiii!") : Pick("...", "mrrr", "hmpf"), 1.4);
    }
    void Release()
    {
        double k = 1500 * World.Zoom;
        VX = Math.Max(-k, Math.Min(k, mouseVX)); VY = Math.Max(-k, Math.Min(k, mouseVY));
        Mode = Mode.Air; thrown = true; fallFrom = Y; PoseT = 0;
    }

    // ---------- comandos ----------
    public void Say(string t, double secs) { Say(t, secs, false); }
    public void Say(string t, double secs, bool love) { bubble = t; bubbleT = secs; bubbleLove = love; }
    public void Hearts(int n) { for (int i = 0; i < n; i++) { Bit b = new Bit(); b.Kind = "heart"; b.X = R(-11, 11); b.Y = i * 5; b.Life = 1.5 + i * 0.3; bits.Add(b); } }
    public void Cancel() { then = null; Script = null; Spot = null; hopT = 1; }
    public void Idle(string pose, double secs) { Idle(pose, secs, null); }
    public void Idle(string pose, double secs, string spot)
    {
        if (Mode == Mode.Air || Mode == Mode.Held) return;
        if (spot != null && World.Bounds(this).Room < (spot == "cushion" ? 40 : 46) * Z) spot = null;
        if (Pose != pose || Mode != Mode.Idle) PoseT = 0;
        Mode = Mode.Idle; Pose = pose; Timer = secs; Spot = spot; then = null;
    }
    public void Go(double x, bool fast, Action cb)
    {
        if (Mode == Mode.Air || Mode == Mode.Held) return;
        Span b = World.Bounds(this);
        target = Math.Max(b.A, Math.Min(b.B, x)); run = fast; then = cb; Spot = null;
        if (Mode != Mode.Go) PoseT = 0;
        Mode = Mode.Go;
    }
    public void Hop(double cells, double secs) { if (hopT >= 1) { hopT = 0; hopH = cells * Z; hopLen = secs; } }
    public void Face(double x) { if (Math.Abs(x - X) > 2) Dir = x > X ? 1 : -1; }
    // pulo em arco até um ponto (para cima ou para baixo)
    public void Leap(double tx, double ty)
    {
        if (Mode == Mode.Air || Mode == Mode.Held) return;
        double g = World.G, up = Math.Max(10 * Z, Y - ty + 12 * Z), dn = up - (Y - ty);
        VY = -Math.Sqrt(2 * g * up);
        VX = (tx - X) / (-VY / g + Math.Sqrt(2 * dn / g));
        Face(tx); Spot = null; hopT = 1; Mode = Mode.Air; On = IntPtr.Zero; thrown = false; fallFrom = ty; PoseT = 0;
    }
    public void Drop()
    {
        if (Mode == Mode.Air || Mode == Mode.Held) return;
        Cancel(); Mode = Mode.Air; On = IntPtr.Zero; VX = VY = 0; thrown = true; fallFrom = Y; PoseT = 0; Say("!", 1);
    }
    public void StandOn(IntPtr h) { On = h; RC r; if (h != IntPtr.Zero && Win.Bounds(h, out r)) { seenL = r.L; seenT = r.T; } }

    // ---------- carinho ----------
    void Pet()
    {
        World.CountPet(); DateTime now = DateTime.Now;
        if (Cookie)
        {
            taps.Add(now); taps.RemoveAll(delegate(DateTime t) { return (now - t).TotalSeconds > 4; });
            if (taps.Count >= 7) { taps.Clear(); World.Secret(); return; }
            Hearts(3);
            if (Asleep) { Say("prrr...", 1.6); return; }
            Say(Pick("miau!", "mrrp!", "prrr", "prrr prrr"), 1.6);
            if (Mode == Mode.Idle && Script == null) { Idle("happy", 2.4); if (World.Rnd.Next(4) == 0) Hop(9, 0.4); }
            return;
        }
        if (Grumpy) { Say(Pick("hmpf!", "...", "não."), 1.8); return; }
        Hearts(3);
        if (Asleep)
        {
            wakes.Add(now); wakes.RemoveAll(delegate(DateTime t) { return (now - t).TotalSeconds > 25; });
            if (wakes.Count >= 5) { wakes.Clear(); bits.Clear(); grump = 45; Idle("back", 45, Spot == null ? "cushion" : Spot); Say("hmpf!!", 2.4); return; }
            if (World.Rnd.Next(12) == 0) Say("zzz... te amo", 2.6, true); else Say(Pick("prrr...", "mrrr...", "zzz... prrr"), 1.8);
            return;
        }
        Say(Pick("prrr", "miau", "mrrr"), 1.6);
        if (Mode == Mode.Idle && Script == null) Idle(Pose == "loaf" ? "loaf" : "happy", 3, Spot);
    }

    // ---------- a cada instante ----------
    public void Step(double dt)
    {
        PoseT += dt; if (grump > 0) grump -= dt;
        if (bubble != null && (bubbleT -= dt) <= 0) bubble = null;
        for (int i = bits.Count - 1; i >= 0; i--) { Bit b = bits[i]; b.Age += dt; b.Y += dt * (b.Kind == "heart" ? 11 : 7); b.X += dt * (b.Kind == "zzz" ? 4 * Dir : 0); if (b.Age > b.Life) bits.RemoveAt(i); }
        if (Asleep && (sinceZ += dt) > 2.6) { sinceZ = 0; Bit b = new Bit(); b.Kind = "zzz"; b.X = 9 * Dir; b.Y = -6; b.Life = 2.8; bits.Add(b); }
        if (hopT < 1) hopT = Math.Min(1, hopT + dt / hopLen);

        if (down)
        {
            Point m = Cursor.Position;
            if (!moved && Math.Abs(m.X - downAt.X) + Math.Abs(m.Y - downAt.Y) > 6) Grab();
            if (dt > 0) { mouseVX = mouseVX * 0.6 + 0.4 * (m.X - lastMouse.X) / dt; mouseVY = mouseVY * 0.6 + 0.4 * (m.Y - lastMouse.Y) / dt; }
            lastMouse = m;
            if (Control.MouseButtons != MouseButtons.Left) { down = false; if (moved) Release(); }
        }
        if (Mode == Mode.Held) { X = lastMouse.X + grabX; Y = lastMouse.Y + grabY; if (Math.Abs(mouseVX) > 60) Dir = mouseVX > 0 ? 1 : -1; }
        else if (Mode == Mode.Air) Fly(dt);
        else
        {
            if (On != IntPtr.Zero)
            {
                RC r;
                if (!Win.IsWindowVisible(On) || Win.IsIconic(On) || !Win.Bounds(On, out r)) { Drop(); return; }
                if (r.L != seenL || r.T != seenT) { X += r.L - seenL; if (Mode == Mode.Go) target += r.L - seenL; Y = r.T; seenL = r.L; seenT = r.T; World.Rescan(); }
            }
            else
            {
                int f = World.Floor(X, Y);
                if (f > Y + 6) { Drop(); return; }
                Y = f;
            }
            if (Mode == Mode.Go) Walk(dt);
            else if ((Timer -= dt) <= 0 && Script == null) { if (Cookie) World.CookieThinks(); else World.MillieThinks(); }
        }
    }
    void Walk(double dt)
    {
        double sp = (Cookie ? (run ? 88 : 18) : (run ? 46 : 11)) * Z * dt, d = target - X;
        if (Math.Abs(d) <= sp + 0.5) { X = target; Action a = then; then = null; Idle("sit", R(1.5, 4)); if (a != null) a(); return; }
        Dir = d > 0 ? 1 : -1; X += sp * Dir; stride += sp / Z / (run ? 46 : 12.9);
        if (run && Cookie && hopT >= 1 && Script != "visita" && Other.Mode != Mode.Air && Math.Abs(Other.Y - Y) < 4)
        {   // correndo, ele pula por cima dela
            double ahead = (Other.X - X) * Dir;
            if (ahead > 16 * Z && ahead < 30 * Z && Math.Abs(d) > 60 * Z) Hop(32, 0.62);
        }
    }
    void Fly(double dt)
    {
        VY = Math.Min(VY + World.G * dt, 3200 * World.Zoom); X += VX * dt;
        Rectangle a = World.Area(X, Y); double half = 14 * Z;
        if (X < a.Left + half) { X = a.Left + half; VX = Math.Abs(VX) * 0.4; } if (X > a.Right - half) { X = a.Right - half; VX = -Math.Abs(VX) * 0.4; }
        double ny = Y + VY * dt;
        if (VY > 0)
        {
            Plat p; int f = World.Floor(X, Math.Min(ny, a.Bottom - 1));
            if (World.Under(X, Y, ny, out p) && p.Y <= f) { Y = p.Y; Land(p.H); return; }
            if (ny >= f) { Y = f; Land(IntPtr.Zero); return; }
        }
        Y = ny;
    }
    void Land(IntPtr h)
    {
        bool hard = thrown && Y - fallFrom > 20 * Z; Mode = Mode.Idle; StandOn(h); VX = VY = 0; hopT = 1;
        Action a = then; then = null;
        if (hard) { Script = null; Idle("stretch", 0.35); Say(Cookie ? Pick("mrrp!", "de novo!") : "hmpf!", 1.6); return; }
        if (Script == null) Idle(Cookie ? "sit" : "loaf", R(1.5, 3.5));
        if (a != null) a();
    }
    public void After(Action a) { then = a; }

    // ---------- desenho ----------
    string At(string pose, double turns) { int n = Art.Frames(Who, pose), i = (int)Math.Floor(turns * n) % n; return Who + "." + pose + "." + (i < 0 ? i + n : i); }
    string Frame()
    {
        if (Mode == Mode.Held) return At("held", PoseT / 1.7);
        if (Mode == Mode.Air) return thrown ? At("held", PoseT / 0.6) : At(VY < 150 ? "jumpUp" : "jumpDown", 0);
        if (hopT < 1) return Pose == "play" && Mode == Mode.Idle ? At("play", hopT < 0.75 ? 0.25 : 0.4) : At(hopT < 0.5 ? "jumpUp" : "jumpDown", 0);
        if (Mode == Mode.Go) return At(run ? "run" : "walk", stride);
        switch (Pose)
        {
            case "sit": return At("sit", PoseT / 4.0);
            case "loaf": return At("loaf", PoseT / 4.6);
            case "sleep": return At("sleep", PoseT / 4.4);
            case "happy": return At("happy", PoseT / 1.8);
            case "groom": return PoseT % 3.6 > 2.7 ? At("groom", 0.75) : At("groom", PoseT / 1.0);
            case "play": return At("play", PoseT / 0.8);
            case "eat": return At("eat", PoseT / 0.6);
            case "back": return At("back", PoseT / 2.6);
            case "stretch": return At("stretch", Math.Min(0.95, 0.12 + PoseT / 2.0));
        }
        return At(Pose, 0);
    }
    public void Draw()
    {
        string f = Frame(); bool flip = Dir < 0, hat = World.Xmas; string spot = Mode == Mode.Idle ? Spot : null; double now = World.Now;
        string fam = f.Substring(0, f.LastIndexOf('.'));
        if (shown != null && shown.Substring(0, shown.LastIndexOf('.')) != fam) { before = shown; beforeFlip = flip; fadeAt = now; }
        shown = f;
        double k = Math.Min(1, Math.Round((now - fadeAt) / 0.14 * 8) / 8), lift = hopT < 1 ? 4 * hopH * hopT * (1 - hopT) : 0, air = Math.Max(0, 1 - Math.Round(lift / Z) / 7);
        StringBuilder q = new StringBuilder(); q.Append(f).Append(flip).Append(hat).Append(spot).Append(bubble).Append(bubbleLove).Append(k).Append(air);
        foreach (Bit b in bits) q.Append(b.Kind[0]).Append((int)(b.X * 3)).Append(',').Append((int)(b.Y * 3));
        int wx = (int)Math.Round(X - CX * Z), wy = (int)Math.Round(Y - lift - (FY + 0.8) * Z);
        string sig = q.ToString();
        if (sig == lastSig) { Win_.Place(wx, wy); return; }
        lastSig = sig; Array.Clear(Win_.Px, 0, Win_.Px.Length);
        double up = spot == "cushion" ? 6.9 : spot == "box" ? 3.4 : 0, ox = CX * Z, fl = FY * Z, oy = fl - up * Z; Sprite s = Art.Get(f, flip, Z);
        if (k < 1) Put(before, beforeFlip, ox, oy, 1 - k, Mix.Add);
        Put(f, flip, ox, oy, k, k < 1 ? Mix.Add : Mix.Over);
        if (spot != "box") Put(f + ".sombra", flip, ox, oy + lift, 0.9 * air * k, Mix.Under);
        if (k < 1 && spot != "box") Put(before + ".sombra", beforeFlip, ox, oy + lift, 0.9 * air * (1 - k), Mix.Under);
        if (spot == "cushion") Put("almofada", flip, ox + 1.0 * Dir * Z, fl + 0.8 * Z, 1, Mix.Under, 1.3);
        if (spot == "box") { Put("caixa-tras", false, ox, fl, 1, Mix.Under, 1.2); Put("caixa-frente", false, ox, fl, 1, Mix.Over, 1.2); }
        if (hat) { if (k < 1) Put(before + ".gorro", beforeFlip, ox, oy, 1 - k, Mix.Over); Put(f + ".gorro", flip, ox, oy, k, Mix.Over); }
        double hx = ox + s.HeadX * Z, hy = oy + s.HeadY * Z, over = (hat && Pose != "back" ? 15.5 : 12) * Z;
        foreach (Bit b in bits)
        {
            bool h = b.Kind == "heart"; double grow = Math.Min(1, 0.35 + b.Age * 4), a = Math.Min(1, (b.Life - b.Age) / 0.5); Sprite c = h ? Art.Get("coracao", false, Z * 0.32 * (Math.Round(grow * 6) / 6)) : Art.Zed(Z * (2.6 + 2.2 * Math.Min(1, b.Age / b.Life)));
            Art.Blit(Win_, c, hx + b.X * Z - c.W / 2.0, hy - (h ? over : 6 * Z) - b.Y * Z - c.H / 2.0, a, Mix.Over);
        }
        if (bubble != null) Art.Bubble(Win_, bubble, bubbleLove, hx, hy - over, Z);
        Win_.Send(wx, wy);
    }
    void Put(string key, bool flip, double x, double y, double k, Mix how, double big = 1) { double z = Z * big; Sprite s = Art.Get(key, flip, z); if (s != null) Art.Blit(Win_, s, x + s.X * z, y + s.Y * z, k, how); }
}
