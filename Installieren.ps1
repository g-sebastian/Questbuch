# Questbuch - Installation fuer Windows
# Kopiert die App nach %LOCALAPPDATA%\Questbuch, baut den Starter Questbuch.exe
# und legt Verknuepfungen auf dem Desktop und im Startmenue an.
# Die App laeuft als eigenes Fenster (Microsoft Edge im App-Modus, eigenes Profil).

$ErrorActionPreference = 'Stop'
$src     = Join-Path $PSScriptRoot 'app'
# Bewusst NICHT unter AppData: Schreibt eine paketierte App (z. B. aus einem
# Store-Programm heraus) dorthin, leitet Windows das unsichtbar um.
$base    = Join-Path $env:USERPROFILE 'Questbuch'
$appDir  = Join-Path $base 'app'
$dataDir = Join-Path $base 'Profil'
$exe     = Join-Path $base 'Questbuch.exe'

# Laufendes Questbuch-Fenster schliessen, damit die Dateien ersetzt werden koennen
Get-Process msedge -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -like '*Questbuch*' } |
  ForEach-Object { $null = $_.CloseMainWindow() }
Start-Sleep -Milliseconds 800

# Dateien kopieren (Daten liegen im Profil und bleiben bei Updates erhalten)
New-Item -ItemType Directory -Force $appDir | Out-Null
Copy-Item (Join-Path $src '*') $appDir -Recurse -Force
$icon = Join-Path $appDir 'icon.ico'

# Stand merken, auf dem diese Kopie beruht. Questbuch.exe aktualisiert sich, sobald GitHub
# weiter ist. Ohne Git (ZIP-Download) holt der erste Start einfach die neueste Version.
$versionFile = Join-Path $base 'version.txt'
Remove-Item $versionFile -Force -ErrorAction SilentlyContinue
try {
  if (Test-Path (Join-Path $PSScriptRoot '.git')) {
    $commit = git -C $PSScriptRoot merge-base HEAD origin/main
    if ($LASTEXITCODE -eq 0 -and $commit) { [IO.File]::WriteAllText($versionFile, "$commit") }
  }
} catch {}

# Starter-EXE mit Icon bauen (C#-Compiler aus .NET Framework, ist in Windows enthalten)
$code = Get-Content (Join-Path $PSScriptRoot 'tools\Launcher.cs') -Raw
$cp = New-Object System.CodeDom.Compiler.CompilerParameters
$cp.GenerateExecutable = $true
$cp.OutputAssembly = $exe
$cp.CompilerOptions = "/target:winexe /win32icon:`"$icon`" /optimize"
[void]$cp.ReferencedAssemblies.Add('System.dll')
[void]$cp.ReferencedAssemblies.Add('System.Windows.Forms.dll')
[void]$cp.ReferencedAssemblies.Add('System.IO.Compression.dll')
[void]$cp.ReferencedAssemblies.Add('System.IO.Compression.FileSystem.dll')
if (Test-Path $exe) { Remove-Item $exe -Force }
Add-Type -TypeDefinition $code -Language CSharp -CompilerParameters $cp

# Icon unter einem Namen mit Inhalts-Hash ablegen: Windows cached Icons pro Pfad,
# ein neuer Pfad zwingt Explorer, das Icon neu zu laden.
$hash = (Get-FileHash $icon -Algorithm SHA1).Hash.Substring(0, 8).ToLower()
$linkIcon = Join-Path $base "Questbuch-$hash.ico"
if (-not (Test-Path $linkIcon)) { Copy-Item $icon $linkIcon -Force }
Get-ChildItem $base -Filter 'Questbuch-*.ico' -ErrorAction SilentlyContinue | Where-Object { $_.FullName -ne $linkIcon } |
  Remove-Item -Force -ErrorAction SilentlyContinue

# Verknuepfungen neu anlegen (zeigen auf Questbuch.exe, nicht auf msedge.exe)
$shell = New-Object -ComObject WScript.Shell
$links = @(
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Questbuch.lnk'),
  (Join-Path ([Environment]::GetFolderPath('Programs')) 'Questbuch.lnk')
)
foreach ($lnk in $links) {
  if (Test-Path $lnk) { Remove-Item $lnk -Force }
  $s = $shell.CreateShortcut($lnk)
  $s.TargetPath = $exe
  $s.Arguments = ''
  $s.IconLocation = "$linkIcon,0"
  $s.WorkingDirectory = $base
  $s.Description = 'Questbuch - Zeit fuer das, was zaehlt'
  $s.Save()
}
# Windows-Icon-Cache auffrischen und Explorer ueber die Aenderung informieren
try { Start-Process ie4uinit.exe -ArgumentList '-ClearIconCache' -WindowStyle Hidden -Wait } catch {}
try { Start-Process ie4uinit.exe -ArgumentList '-show' -WindowStyle Hidden -Wait } catch {}
try {
  Add-Type -Namespace QB -Name Shell -MemberDefinition '[DllImport("shell32.dll")] public static extern void SHChangeNotify(int e, uint f, IntPtr a, IntPtr b);'
  foreach ($lnk in $links) {
    $p = [Runtime.InteropServices.Marshal]::StringToHGlobalUni($lnk)
    [QB.Shell]::SHChangeNotify(0x00002000, 0x0005, $p, [IntPtr]::Zero)   # SHCNE_UPDATEITEM, SHCNF_PATHW
    [Runtime.InteropServices.Marshal]::FreeHGlobal($p)
  }
  [QB.Shell]::SHChangeNotify(0x08000000, 0, [IntPtr]::Zero, [IntPtr]::Zero) # SHCNE_ASSOCCHANGED
} catch {}

Write-Host ''
Write-Host 'Questbuch ist installiert.' -ForegroundColor Green
Write-Host "  App:    $base"
Write-Host "  Daten:  $dataDir"
Write-Host '  Start:  Verknuepfung "Questbuch" auf dem Desktop oder im Startmenue'
Write-Host ''
# Ueber den Explorer starten, damit die App als normales Programm laeuft
Start-Process explorer.exe -ArgumentList "`"$exe`""
