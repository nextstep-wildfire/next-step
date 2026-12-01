#!/usr/bin/env bash
# encode.sh <graded land folder> <graded port folder>: two pass H.264 of the 336 frame loop, under 7.5 MB and 4 MB, plus start and end stills, into public/hero
cd "$(dirname "$0")"; O=${OUT:-../../public/hero}; mkdir -p "$O"; set -e
# Keyframes sit where the picture changes anyway (61 and 104 time lapse steps, 150 and 200 inside the pull-back), never in the still dusk where a
# refresh would show as a faint pulse, and the last frames get extra bits so the film ends as clean as its first frame starts.
one() { # folder name kbit
  local c=(-y -loglevel error -framerate 24 -i "$1/f%04d.png" -vf "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p" -an -c:v libx264 -profile:v high -level 4.1 -refs 4 -preset veryslow -tune film -b:v "$3k" -maxrate "$(($3*5/2))k" -bufsize "$(($3*3))k" -force_key_frames 0,2.5417,4.3334,6.25,8.3334 -x264-params "keyint=999:scenecut=0:open-gop=0:aq-mode=3:aq-strength=0.9:zones=0,10,b=1.15/318,335,b=${Z:-2.2}" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv)
  ffmpeg "${c[@]}" -pass 1 -passlogfile "out/2p-$2" -f null /dev/null; ffmpeg "${c[@]}" -pass 2 -passlogfile "out/2p-$2" -movflags +faststart "$O/$2.mp4"
}
one "$1" hero ${KL:-4200} & one "$2" hero-phone ${KP:-2150} & wait
for a in "$1:" "$2:-phone"; do d=${a%%:*}; s=${a##*:}; for p in start:0000 end:0239; do ffmpeg -y -loglevel error -i "$d/f${p##*:}.png" -vf "scale=out_color_matrix=bt601:out_range=pc,format=yuvj420p" -q:v 4 "$O/${p%%:*}$s.jpg"; done; done
ls -l "$O"; for f in hero hero-phone; do ffprobe -v error -count_frames -select_streams v -show_entries stream=codec_name,profile,level,pix_fmt,width,height,nb_read_frames,r_frame_rate,duration,color_space -of csv "$O/$f.mp4"; done
