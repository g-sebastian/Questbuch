// Questbuch.exe - startet die App als eigenes Edge-Fenster.
// Die Verknuepfungen zeigen auf diese Datei statt direkt auf msedge.exe,
// damit Edge sie nicht umschreibt.
// Vor dem Start wird auf GitHub nach einer neuen Version gesucht und der Ordner
// app\ ersetzt. Ohne Internet oder bei Fehlern startet die vorhandene Version.
// Achtung: Der Compiler aus .NET Framework kann nur C# 5.
using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Threading;
using Microsoft.Win32;

static class QuestbuchLauncher
{
    const string Repo = "g-sebastian/Questbuch";
    const int MaxWaitMs = 6000; // laenger haelt ein Update den Start nicht auf

    [STAThread]
    static void Main()
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        string html = Path.Combine(dir, "app", "index.html");
        string data = Path.Combine(dir, "Profil");

        // Vordergrund-Thread: Dauert der Download laenger, startet die App schon mal,
        // das Update wird fertig eingespielt und gilt ab dem naechsten Start.
        var update = new Thread(delegate() { TryUpdate(dir); });
        update.Start();
        update.Join(MaxWaitMs);

        if (!File.Exists(html))
        {
            Fail("Die App-Dateien fehlen:\n" + html + "\n\nBitte Installieren.cmd erneut ausfuehren.");
            return;
        }
        string url = new Uri(html).AbsoluteUri;
        string edge = FindEdge();
        if (edge == null) { Process.Start(html); return; }

        var psi = new ProcessStartInfo(edge,
            "--app=\"" + url + "\" --user-data-dir=\"" + data + "\" --no-first-run --no-default-browser-check --window-size=1320,860");
        psi.UseShellExecute = false;
        Process.Start(psi);
    }

    static void TryUpdate(string dir)
    {
        using (var mutex = new Mutex(false, "QuestbuchUpdate"))
        {
            bool mine;
            try { mine = mutex.WaitOne(0); } catch (AbandonedMutexException) { mine = true; }
            if (!mine) return;
            try { Update(dir); }
            catch (Exception e)
            {
                try { File.WriteAllText(Path.Combine(dir, "update-fehler.log"), DateTime.Now + "\r\n" + e); } catch { }
            }
            finally { mutex.ReleaseMutex(); }
        }
    }

    static void Update(string dir)
    {
        string app = Path.Combine(dir, "app");
        string old = Path.Combine(dir, "app-alt");
        string tmp = Path.Combine(dir, "update-tmp");
        string versionFile = Path.Combine(dir, "version.txt");

        // Wurde ein frueheres Update mitten im Tausch abgebrochen? Alte Version zurueckholen.
        if (!Directory.Exists(app) && Directory.Exists(old)) Directory.Move(old, app);

        ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; // TLS 1.2
        string latest;
        using (var r = Get("https://api.github.com/repos/" + Repo + "/commits/main", "application/vnd.github.sha", 4000))
        using (var s = new StreamReader(r.GetResponseStream())) latest = s.ReadToEnd().Trim();
        if (latest.Length != 40) throw new Exception("Unerwartete Antwort von GitHub");
        if (File.Exists(versionFile) && File.ReadAllText(versionFile).Trim() == latest) return;

        if (Directory.Exists(tmp)) Directory.Delete(tmp, true);
        Directory.CreateDirectory(tmp);
        string zip = Path.Combine(tmp, "questbuch.zip");
        using (var r = Get("https://codeload.github.com/" + Repo + "/zip/" + latest, "*/*", 30000))
        using (var f = File.Create(zip)) r.GetResponseStream().CopyTo(f);
        ZipFile.ExtractToDirectory(zip, tmp);
        string neu = Path.Combine(Path.Combine(tmp, "Questbuch-" + latest), "app");
        if (!File.Exists(Path.Combine(neu, "index.html")) || !File.Exists(Path.Combine(neu, "app.js")))
            throw new Exception("Download unvollstaendig");

        // Erst jetzt tauschen; das Profil mit den Daten liegt daneben und bleibt unberuehrt
        if (Directory.Exists(old)) Directory.Delete(old, true);
        if (Directory.Exists(app)) Directory.Move(app, old);
        try { Directory.Move(neu, app); }
        catch { if (!Directory.Exists(app) && Directory.Exists(old)) Directory.Move(old, app); throw; }
        File.WriteAllText(versionFile, latest);

        try { File.Delete(Path.Combine(dir, "update-fehler.log")); } catch { }
        try { Directory.Delete(old, true); } catch { }
        try { Directory.Delete(tmp, true); } catch { }
    }

    static WebResponse Get(string url, string accept, int timeoutMs)
    {
        var q = (HttpWebRequest)WebRequest.Create(url);
        q.UserAgent = "Questbuch-Updater"; // GitHub verlangt einen User-Agent
        q.Accept = accept;
        q.Timeout = timeoutMs;
        q.ReadWriteTimeout = timeoutMs;
        return q.GetResponse();
    }

    static string FindEdge()
    {
        foreach (RegistryKey root in new[] { Registry.LocalMachine, Registry.CurrentUser })
        {
            using (var k = root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe"))
            {
                var p = k == null ? null : k.GetValue("") as string;
                if (!string.IsNullOrEmpty(p) && File.Exists(p)) return p;
            }
        }
        foreach (var env in new[] { "ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA" })
        {
            var b = Environment.GetEnvironmentVariable(env);
            if (string.IsNullOrEmpty(b)) continue;
            var p = Path.Combine(b, @"Microsoft\Edge\Application\msedge.exe");
            if (File.Exists(p)) return p;
        }
        return null;
    }

    static void Fail(string msg)
    {
        System.Windows.Forms.MessageBox.Show(msg, "Questbuch");
    }
}
