#!/usr/bin/env bash
# film_all.sh <raw out folder with the two 240 frame renders> <assets folder>: the whole landing film again from the raw frames, all on this
# Mac: grade, sky plates, cloud tail, dissolve. Reads the raw frames, writes only to out/film-land and out/film-port (f0000-f0335).
cd "$(dirname "$0")"; B=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}; R=$1; A=$2
run() { "$B" -b --factory-startup -P "$@" 2>&1 | grep -E "rror|line [0-9]" ; true; }
for x in "land land-6f8e709-L40S-192-1920 1920 1080 0" "port port-6f8e709-L40S-192-1080 1080 1920 1"; do read -r k d w h p <<< "$x"; mkdir -p "out/film-$k"
  PORTRAIT=$p run sky_plates.py -- --assets "$A" --out "out/sky-$k" --w $w --h $h --dusk 96 --dawn 24 &
  for i in 0 1 2 3 4 5; do run grade.py -- "$R/$d" 240 $((i*40))-$((i*40+39)) --to "$PWD/out/film-$k" & done; wait
  for i in 0 1 2 3 4 5; do run cloud_tail.py -- "$R/$d" "out/sky-$k" "out/film-$k" $i/6 & done; wait
  python3 dissolve.py "out/film-$k"; echo "$k $(ls out/film-$k/f*.png | wc -l) frames"; done
