// Questbuch.exe - startet die App als eigenes Edge-Fenster.
// Die Verknuepfungen zeigen auf diese Datei statt direkt auf msedge.exe,
// damit Edge sie nicht umschreibt.
using System;
using System.Diagnostics;
using System.IO;
using Microsoft.Win32;

static class QuestbuchLauncher
{
    [STAThread]
    static void Main()
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        string html = Path.Combine(dir, "app", "index.html");
        string data = Path.Combine(dir, "Profil");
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
