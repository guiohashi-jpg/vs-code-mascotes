// Cookie e Millie soltos na área de trabalho do Windows.
// Não usa internet. Guarda só o tamanho, as opções e a conta de carinhos em %APPDATA%\CookieMillie.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.Versioning;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Cookie e Millie")]
[assembly: AssemblyProduct("Cookie e Millie")]
[assembly: AssemblyDescription("Dois gatinhos que moram na área de trabalho")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]
[assembly: TargetFramework(".NETFramework,Version=v4.5")]

class Config
{
    public int Size = 1, Pets; public bool Climb = true, Through, Seen; string day = "";
    static string Folder { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "CookieMillie"); } }
    static string FilePath { get { return Path.Combine(Folder, "config.txt"); } }
    static string Today { get { return DateTime.Now.ToString("yyyy-MM-dd"); } }
    public static Config Load()
    {
        Config c = new Config();
        if (Screen.PrimaryScreen.Bounds.Height / Win.Zoom() >= 1000) c.Size = 2;
        try
        {
            foreach (string l in File.ReadAllLines(FilePath))
            {
                string[] p = l.Split(new char[] { '=' }, 2); if (p.Length < 2) continue;
                if (p[0] == "tamanho") c.Size = Math.Max(1, Math.Min(3, int.Parse(p[1])));
                if (p[0] == "subir") c.Climb = p[1] == "1"; if (p[0] == "atravessar") c.Through = p[1] == "1"; if (p[0] == "visto") c.Seen = p[1] == "1";
                if (p[0] == "dia") c.day = p[1]; if (p[0] == "carinhos") c.Pets = int.Parse(p[1]);
            }
        }
        catch (Exception) { }
        return c;
    }
    public void Save()
    {
        try { Directory.CreateDirectory(Folder); File.WriteAllLines(FilePath, new string[] { "tamanho=" + Size, "subir=" + (Climb ? 1 : 0), "atravessar=" + (Through ? 1 : 0), "visto=" + (Seen ? 1 : 0), "dia=" + day, "carinhos=" + Pets }); } catch (Exception) { }
    }
    public int PetsToday { get { return day == Today ? Pets : 0; } }
    public void Pet() { if (day != Today) { day = Today; Pets = 0; } Pets++; Save(); }
    public static void Log(Exception e) { try { Directory.CreateDirectory(Folder); File.WriteAllText(Path.Combine(Folder, "erro.txt"), DateTime.Now + "\r\n" + e); } catch (Exception) { } }
}

// Janelinha invisível de 1 pixel: o Windows só abre o menu a partir de uma janela visível.
class Anchor : Form
{
    static Anchor one;
    Anchor() { FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual; Opacity = 0; MinimumSize = new Size(1, 1); Size = new Size(1, 1); TopMost = true; Text = "Cookie e Millie: menu"; }
    protected override CreateParams CreateParams { get { CreateParams c = base.CreateParams; c.ExStyle |= 0x80; return c; } }
    public static void Show(ContextMenu m)
    {
        if (one == null) one = new Anchor(); one.Location = Cursor.Position; one.Show(); one.Activate();
        try { m.Show(one, Point.Empty); } finally { one.Hide(); }
    }
}

static class Programa
{
    const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run", RunName = "CookieMillie";
    static bool WithWindows
    {
        get { try { using (RegistryKey k = Registry.CurrentUser.OpenSubKey(RunKey)) return k != null && k.GetValue(RunName) != null; } catch (Exception) { return false; } }
        set
        {
            try { using (RegistryKey k = Registry.CurrentUser.CreateSubKey(RunKey)) { if (value) k.SetValue(RunName, "\"" + Application.ExecutablePath + "\""); else k.DeleteValue(RunName, false); } }
            catch (Exception) { MessageBox.Show("O Windows não deixou mudar essa opção neste computador.", "Cookie e Millie"); }
        }
    }
    static MenuItem Item(string t, Action a) { return new MenuItem(t, delegate { a(); }); }
    static ContextMenu Build()
    {
        ContextMenu m = new ContextMenu(); MenuItem pets = new MenuItem("carinhos"); pets.Enabled = false;
        MenuItem size = new MenuItem("Tamanho"); string[] names = { "Pequeno", "Médio", "Grande" };
        for (int i = 0; i < 3; i++) { int n = i + 1; MenuItem s = Item(names[i], delegate { World.Resize(n); }); s.RadioCheck = true; size.MenuItems.Add(s); }
        MenuItem climb = Item("Subir nas janelas", delegate { World.Cfg.Climb = !World.Cfg.Climb; World.Cfg.Save(); World.Rescan(); });
        MenuItem through = Item("Não atrapalhar os cliques", delegate { World.Through(!World.Cfg.Through); });
        MenuItem boot = Item("Abrir junto com o Windows", delegate { WithWindows = !WithWindows; });
        MenuItem hide = Item("Esconder", delegate { World.Hide(!World.Hidden); });
        m.MenuItems.AddRange(new MenuItem[] { pets, new MenuItem("-"), Item("Jogar bolinha", World.Ball), Item("Dar petisco", World.Treat), Item("Soltar borboleta", World.Butterfly), Item("Chamar os dois", World.Call), new MenuItem("-"), size, climb, through, boot, new MenuItem("-"), hide, Item("Sair", Application.Exit) });
        m.Popup += delegate
        {
            int n = World.Cfg.PetsToday; pets.Text = n == 0 ? "Nenhum carinho hoje ainda" : n == 1 ? "1 carinho hoje" : n + " carinhos hoje";
            for (int i = 0; i < 3; i++) size.MenuItems[i].Checked = World.Cfg.Size == i + 1;
            climb.Checked = World.Cfg.Climb; through.Checked = World.Cfg.Through; boot.Checked = WithWindows; hide.Text = World.Hidden ? "Mostrar" : "Esconder";
        };
        return m;
    }

    [STAThread]
    static void Main(string[] args)
    {
        bool first;
        using (Mutex one = new Mutex(true, "CookieMillie.AreaDeTrabalho", out first))
        {
            if (!first) return; // já estão na tela
            Win.SharpPixels(); Application.EnableVisualStyles();
            Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
            Application.ThreadException += delegate(object o, ThreadExceptionEventArgs e) { Config.Log(e.Exception); };
            Art.Load(); World.Cfg = Config.Load(); ContextMenu menu = Build();
            using (NotifyIcon tray = new NotifyIcon())
            {
                tray.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); tray.Text = "Cookie e Millie"; tray.ContextMenu = menu; tray.Visible = true;
                tray.MouseDoubleClick += delegate { if (World.Hidden) World.Hide(false); else World.Call(); };
                World.Menu = delegate { Anchor.Show(menu); };
                World.Start();
                if (WithWindows) WithWindows = true; // se o arquivo mudou de pasta, conserta o atalho
                if (!World.Cfg.Seen) { World.Cfg.Seen = true; World.Cfg.Save(); tray.ShowBalloonTip(8000, "Cookie e Millie chegaram!", "Clique para fazer carinho, arraste para pegar no colo. Botão direito abre o menu.", ToolTipIcon.None); }
                foreach (string a in args) Try(a);
                Application.Run();
                tray.Visible = false;
            }
        }
    }
    // para testar: CookieMillie.exe bolinha | petisco | borboleta | subir | segredo
    static void Try(string a)
    {
        Dictionary<string, Action> d = new Dictionary<string, Action>(); d["bolinha"] = World.Ball; d["petisco"] = World.Treat; d["borboleta"] = World.Butterfly; d["subir"] = World.ClimbNow; d["segredo"] = World.Secret; d["chamar"] = World.Call;
        Action act; if (!d.TryGetValue(a, out act)) return;
        System.Windows.Forms.Timer t = new System.Windows.Forms.Timer(); t.Interval = 2500; t.Tick += delegate { t.Stop(); act(); }; t.Start();
    }
}
