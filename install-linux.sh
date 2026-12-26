#!/usr/bin/env bash
# Questbuch unter Linux installieren oder aktualisieren (getestet für Omarchy/Arch, läuft auf jeder Distribution
# mit Chromium, Chrome, Brave oder Edge). Deine Daten bleiben bei jedem Update erhalten.
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA_HOME="${XDG_DATA_HOME:-$HOME/.local/share}"
DEST="$DATA_HOME/questbuch"
BIN="$HOME/.local/bin"

# Browser im App-Modus suchen (Omarchy bringt Chromium mit)
BROWSER=""
for b in chromium chromium-browser google-chrome-stable google-chrome brave brave-browser microsoft-edge-stable microsoft-edge; do
  if command -v "$b" >/dev/null 2>&1; then BROWSER="$(command -v "$b")"; break; fi
done
if [ -z "$BROWSER" ]; then
  echo "Kein Chromium-basierter Browser gefunden. Installiere z. B. Chromium:  sudo pacman -S chromium" >&2
  exit 1
fi

echo "Installiere Questbuch nach $DEST (Browser: $BROWSER)"
mkdir -p "$DEST" "$BIN" "$DATA_HOME/applications" "$DATA_HOME/icons/hicolor/256x256/apps"

# App-Dateien ersetzen – das Profil (deine Daten) bleibt unangetastet
rm -rf "$DEST/app"
cp -r "$SRC/app" "$DEST/app"
cp "$SRC/app/icon.png" "$DATA_HOME/icons/hicolor/256x256/apps/questbuch.png"

# Starter: eigenes Fenster, eigenes Browser-Profil. „questbuch update“ holt die neueste Version von GitHub.
# Erst daneben schreiben, dann umbenennen: Beim Update läuft der alte Starter gerade noch.
cat > "$BIN/questbuch.neu" <<EOF
#!/usr/bin/env bash
if [ "\${1:-}" = update ]; then
  set -euo pipefail
  tmp="\$(mktemp -d)"
  trap 'rm -rf "\$tmp"' EXIT
  echo "Hole die neueste Version von GitHub …"
  curl -fsSL --connect-timeout 10 -o "\$tmp/questbuch.tar.gz" https://codeload.github.com/g-sebastian/Questbuch/tar.gz/refs/heads/main
  tar -xzf "\$tmp/questbuch.tar.gz" -C "\$tmp"
  bash "\$tmp/Questbuch-main/install-linux.sh"
  echo "Ist Questbuch gerade offen? Dann einmal schließen und neu öffnen."
  exit 0
fi
exec "$BROWSER" --app="file://$DEST/app/index.html" --user-data-dir="$DEST/profil" \\
  --class=Questbuch --name=questbuch --no-first-run --no-default-browser-check "\$@"
EOF
chmod +x "$BIN/questbuch.neu"
mv -f "$BIN/questbuch.neu" "$BIN/questbuch"

# Eintrag fürs App-Menü (Omarchy: Super + Leertaste → „Questbuch“)
cat > "$DATA_HOME/applications/questbuch.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Questbuch
Comment=Uni-Planer: Fächer, Wochenplan, Stundenplan, Klausuren
Exec=$BIN/questbuch
Icon=questbuch
Terminal=false
Categories=Office;Education;
StartupWMClass=Questbuch
EOF

command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$DATA_HOME/applications" >/dev/null 2>&1 || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q "$DATA_HOME/icons/hicolor" >/dev/null 2>&1 || true

echo "Fertig. Starten über das App-Menü („Questbuch“) oder mit:  questbuch   ·   Aktualisieren:  questbuch update"
echo "Daten: $DEST/profil   ·   Sync einrichten: in Questbuch ⚙ → „Sync zwischen Geräten“"
