# Erzeugt das Questbuch-Icon aus tools\icons\c-fahne.svg:
#   app\icon.png (256), app\icon-192.png, app\icon-32.png, app\icon.ico (16-256)
# Gerendert wird mit Microsoft Edge (headless), verkleinert mit System.Drawing.
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$out  = Join-Path $root 'app'
$svg  = Join-Path $PSScriptRoot 'icons\c-fahne.svg'
$tmp  = Join-Path $env:TEMP 'questbuch-icon'
New-Item -ItemType Directory -Force $tmp | Out-Null

$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe" }

# 1) SVG in 512 px mit transparentem Hintergrund rendern
$html = Join-Path $tmp 'render.html'
$svgUrl = ([Uri]$svg).AbsoluteUri
Set-Content $html "<!doctype html><style>html,body{margin:0;background:transparent}img{display:block;width:512px;height:512px}</style><img src='$svgUrl'>" -Encoding UTF8
$big = Join-Path $tmp 'icon-512.png'
if (Test-Path $big) { Remove-Item $big }
& $edge --headless=new --disable-gpu --hide-scrollbars --default-background-color=00000000 `
  --user-data-dir="$(Join-Path $tmp 'profile')" --window-size=512,512 --screenshot="$big" ([Uri]$html).AbsoluteUri 2>$null | Out-Null
for ($i = 0; $i -lt 30 -and -not (Test-Path $big); $i++) { Start-Sleep -Milliseconds 300 }
if (-not (Test-Path $big)) { throw 'Rendern mit Edge fehlgeschlagen.' }
$src = [System.Drawing.Image]::FromFile($big)

function Scale([int]$s) {
  $b = New-Object System.Drawing.Bitmap $s, $s, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($b)
  $g.InterpolationMode = 'HighQualityBicubic'; $g.SmoothingMode = 'HighQuality'; $g.PixelOffsetMode = 'HighQuality'; $g.CompositingQuality = 'HighQuality'
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.DrawImage($src, 0, 0, $s, $s); $g.Dispose()
  return $b
}
function Png-Bytes($bmp) { $ms = New-Object System.IO.MemoryStream; $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $ms.ToArray() }
function Dib-Bytes($bmp) {
  $s = $bmp.Width
  $ms = New-Object System.IO.MemoryStream; $w = New-Object System.IO.BinaryWriter $ms
  $w.Write([UInt32]40); $w.Write([Int32]$s); $w.Write([Int32]($s * 2))
  $w.Write([UInt16]1); $w.Write([UInt16]32); $w.Write([UInt32]0)
  $w.Write([UInt32]($s * $s * 4)); $w.Write([Int32]0); $w.Write([Int32]0); $w.Write([UInt32]0); $w.Write([UInt32]0)
  for ($y = $s - 1; $y -ge 0; $y--) { for ($x = 0; $x -lt $s; $x++) {
    $c = $bmp.GetPixel($x, $y); $w.Write([Byte]$c.B); $w.Write([Byte]$c.G); $w.Write([Byte]$c.R); $w.Write([Byte]$c.A) } }
  $w.Write((New-Object byte[] ([int]([Math]::Ceiling($s / 32.0) * 4) * $s)))
  return $ms.ToArray()
}

(Scale 256).Save((Join-Path $out 'icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
(Scale 192).Save((Join-Path $out 'icon-192.png'), [System.Drawing.Imaging.ImageFormat]::Png)
(Scale 32).Save((Join-Path $out 'icon-32.png'), [System.Drawing.Imaging.ImageFormat]::Png)

# 2) ICO: kleine Groessen als DIB (fuer Startmenue/Suche), 256 als PNG
$sizes = 16, 20, 24, 32, 40, 48, 64, 96, 128, 256
$imgs = $sizes | ForEach-Object { $b = Scale $_; if ($_ -ge 256) { ,(Png-Bytes $b) } else { ,(Dib-Bytes $b) } }
$ms = New-Object System.IO.MemoryStream; $w = New-Object System.IO.BinaryWriter $ms
$w.Write([UInt16]0); $w.Write([UInt16]1); $w.Write([UInt16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $b = if ($sizes[$i] -ge 256) { 0 } else { $sizes[$i] }
  $w.Write([Byte]$b); $w.Write([Byte]$b); $w.Write([Byte]0); $w.Write([Byte]0)
  $w.Write([UInt16]1); $w.Write([UInt16]32); $w.Write([UInt32]$imgs[$i].Length); $w.Write([UInt32]$offset)
  $offset += $imgs[$i].Length
}
foreach ($b in $imgs) { $w.Write([byte[]]$b) }
[System.IO.File]::WriteAllBytes((Join-Path $out 'icon.ico'), $ms.ToArray())
$src.Dispose()
"OK"
