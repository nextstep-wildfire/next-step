#!/usr/bin/env bash
# landing-contrast.sh [out folder]: measures every white word of the real landing page (public/index.html) on all 480
# graded frames, 11 screen sizes, English and Spanish. Limit 4.5 to 1, headline 3 to 1 (tools/contrast.py).
# The frames are not in git; by default they are read from this folder's out/.
cd "$(dirname "$0")"; O=${1:-out}; set -e
node tools/rects.mjs --es > landing-rects.json
python3 tools/contrast.py landing-rects.json land "$O"/land-6f8e709-L40S-192-1920/f*.png > landing-contrast-land.txt &
python3 tools/contrast.py landing-rects.json port "$O"/port-6f8e709-L40S-192-1080/f*.png > landing-contrast-port.txt &
wait
for k in land port; do echo "$k: $(ls "$O"/$k-6f8e709-L40S-192-*/f*.png | wc -l | tr -d ' ') frames, $(wc -l < landing-contrast-$k.txt | tr -d ' ') text boxes, boxes with any frame under the limit: $(grep -vc ': 0/240' landing-contrast-$k.txt || true)"; done
for e in brand nav h1 lede demo; do cat landing-contrast-*.txt | grep "^$e " | awk '{print "worst", $1, $2, $5}' | sort -k4 -n | head -1; done
