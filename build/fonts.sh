#!/bin/sh
# Fetches the two typefaces (both SIL Open Font License) into build/fonts.
# Needs curl and fonttools (pip install fonttools).
set -e
cd "$(dirname "$0")" && mkdir -p fonts && cd fonts
G=https://raw.githubusercontent.com/google/fonts/main/ofl
curl -sfL -o Kalam-Bold.ttf "$G/kalam/Kalam-Bold.ttf"
curl -sfL -o Kalam-Regular.ttf "$G/kalam/Kalam-Regular.ttf"
curl -sfL -o Archivo-VF.ttf "$G/archivo/Archivo%5Bwdth%2Cwght%5D.ttf"
python3 -m fontTools varLib.instancer Archivo-VF.ttf wdth=75 wght=600 -o Archivo-Cond-SemiBold.ttf
python3 -m fontTools varLib.instancer Archivo-VF.ttf wdth=68 wght=800 -o Archivo-XCond-ExtraBold.ttf
