#!/usr/bin/env bash
# Adds Equicord's Timezones plugin (by Aria and creations, GPL-3.0) to a plain Vencord source folder.
#   extras/timezones/add.sh <vencord folder>
# The files come straight from Equicord, pinned to a commit we checked so a bad update can't sneak in.
set -euo pipefail

COMMIT=d7da0517c84637fa7bb8acb4e2e0f2ebf9069d2f
RAW="https://raw.githubusercontent.com/Equicord/Equicord/$COMMIT/src"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$1/src/userplugins/timezones"

mkdir -p "$OUT"
get() { curl -fsSL --retry 3 "$RAW/$1" -o "$OUT/$(basename "$1")"; }
for f in index.tsx database.tsx TimezoneModal.tsx styles.css; do get "equicordplugins/timezones/$f"; done
# two things Equicord has and plain Vencord doesn't
get components/Notice.tsx
get components/Notice.css
get utils/csp.ts

# swap <file> <old> <new>: stops if the old text isn't there, instead of quietly doing nothing
swap() {
    grep -qF -- "$2" "$OUT/$1" || { echo "error: '$2' not found in $1" >&2; exit 1; }
    OLD="$2" NEW="$3" perl -pi -e 's/\Q$ENV{OLD}\E/$ENV{NEW}/g' "$OUT/$1"
}
swap database.tsx '@components/Notice' './Notice'
swap database.tsx '@utils/csp' './csp'
swap csp.ts '"./promptToRestart"' '"@utils/promptToRestart"'
swap csp.ts '"./react"' '"@utils/react"'
# Vencord's own author list doesn't have creations
swap index.tsx 'Devs.creations' '{ name: "creations", id: 209830981060788225n }'

cp "$HERE/native.ts" "$OUT/"
