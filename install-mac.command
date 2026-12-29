#!/bin/sh
SRC="$(cd "$(dirname "$0")" && pwd)/extension/com.fakheri.codelab"
DST="$HOME/Library/Application Support/Adobe/CEP/extensions"
[ -f "$SRC/index.html" ] || { echo "Extract the whole ZIP first."; exit 1; }
mkdir -p "$DST" && rm -rf "$DST/com.fakheri.codelab" && cp -R "$SRC" "$DST/" || { echo "Copy failed."; exit 1; }
for v in 9 10 11 12 13 14 15 16; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
killall cfprefsd 2>/dev/null
echo "Installed. Restart After Effects, then open Window > Extensions > XGraph"
