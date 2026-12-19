#!/bin/bash
# Builds BongoCordMod.dll with Mono and puts it in ../mod.ts (as text, so the plugin can install it).
# Usage: build.sh [the game's Managed folder]
set -e
cd "$(dirname "$0")"
M="${1:-$HOME/Library/Application Support/Steam/steamapps/common/BongoCat/BongoCat.app/Contents/Resources/Data/Managed}"
OUT="$(mktemp -d)/BongoCordMod.dll"
R=(-r:"$M/mscorlib.dll" -r:"$M/System.dll" -r:"$M/System.Core.dll")
for d in Assembly-CSharp Heathen.Steamworks com.rlabrecque.steamworks.net Newtonsoft.Json UnityEngine UnityEngine.CoreModule UnityEngine.UI; do R+=(-r:"$M/$d.dll"); done
mcs -target:library -optimize+ -nostdlib -noconfig "${R[@]}" -out:"$OUT" BongoCordMod.cs
{
    echo "// BongoCordMod.dll, built from mod/BongoCordMod.cs by mod/build.sh. Don't edit by hand"
    echo "export const MOD = \"$(base64 < "$OUT" | tr -d '\n')\";"
} > ../mod.ts
echo "built: $(wc -c < "$OUT") bytes, $OUT"
