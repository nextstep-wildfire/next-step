#!/usr/bin/env bash
# landing-contrast.sh: measures every white word of the real landing page (public/index.html), the honesty line included, on all 336 frames
# of both films, 11 screen sizes, English and Spanish, as graded (out/film-land, out/film-port) and as decoded from the encoded files
# (public/hero). Limit 4.5 to 1, headline 3 to 1 (tools/contrast.py). Frames are not in git; film_all.sh makes them.
cd "$(dirname "$0")"; set -e
node tools/rects.mjs --es > landing-rects.json
for x in land:hero port:hero-phone; do k=${x%%:*}; f=${x##*:}; rm -rf out/dec/$k; mkdir -p out/dec/$k
  ffmpeg -y -loglevel error -i ../../public/hero/$f.mp4 -vf "scale=in_color_matrix=bt709:in_range=tv:out_range=pc" -start_number 0 out/dec/$k/f%04d.png
  python3 tools/contrast.py landing-rects.json $k out/film-$k/f*.png > out/graded-contrast-$k.txt &
  python3 tools/contrast.py landing-rects.json $k out/dec/$k/f*.png > landing-contrast-$k.txt & done; wait
bad=0
for k in land port; do for s in "graded out/graded-contrast-$k.txt out/film-$k" "encoded landing-contrast-$k.txt out/dec/$k"; do read -r n t d <<< "$s"; c=$(ls $d/f*.png | wc -l | tr -d ' '); b=$(grep -vc ": 0/336" $t || true); echo "$k $n: $c frames, $(wc -l < $t | tr -d ' ') text boxes, boxes with any frame under the limit: $b"; [ "$b" = 0 ] && [ "$c" = 336 ] || bad=1; done; done
for e in brand nav h1 lede honest demo; do sed 's/^\(h1\|honest\|brand\|nav\|lede\|demo\) *\([0-9]\)/\1 \2/' landing-contrast-*.txt | grep "^$e *[0-9]" | sed "s/^$e */$e /" | awk '{for(i=1;i<NF;i++) if($i=="patch") print "worst",$1,$2,$(i+1)}' | sort -k4 -n | head -1; done
exit $bad
