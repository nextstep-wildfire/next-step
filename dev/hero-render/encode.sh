#!/usr/bin/env bash
# encode.sh <graded land folder> <graded port folder>: two pass H.264, under 6 MB and 3 MB, plus start and end stills, into the page's assets
cd "$(dirname "$0")"; O=../concepts-3d/assets/hero3; mkdir -p "$O"; set -e
one() { # folder name kbit
  local c=(-y -loglevel error -framerate 24 -i "$1/f%04d.png" -vf "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p" -an -c:v libx264 -profile:v high -level 4.1 -refs 4 -preset veryslow -tune film -b:v "$3k" -maxrate "$(($3*5/2))k" -bufsize "$(($3*3))k" -x264-params "keyint=48:aq-mode=3:aq-strength=0.9" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv)
  ffmpeg "${c[@]}" -pass 1 -passlogfile "out/2p-$2" -f null /dev/null; ffmpeg "${c[@]}" -pass 2 -passlogfile "out/2p-$2" -movflags +faststart "$O/$2.mp4"
}
one "$1" hero 4650; one "$2" hero-phone 2300
for a in "$1:" "$2:-phone"; do d=${a%%:*}; s=${a##*:}; for p in start:0000 end:0239; do ffmpeg -y -loglevel error -i "$d/f${p##*:}.png" -vf "scale=out_color_matrix=bt601:out_range=pc,format=yuvj420p" -q:v 4 "$O/${p%%:*}$s.jpg"; done; done
ls -l "$O"; for f in hero hero-phone; do ffprobe -v error -count_frames -select_streams v -show_entries stream=codec_name,profile,level,pix_fmt,width,height,nb_read_frames,r_frame_rate,duration,color_space -of csv "$O/$f.mp4"; done
