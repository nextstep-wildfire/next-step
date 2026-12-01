#!/usr/bin/env bash
# batch.sh <out> <first> <last> <step> <size> [render args]: fresh Blender every <size> frames so memory cannot pile up; resumes
cd "$(dirname "$0")"; o=$1; a=$2; z=$3; st=$4; n=$5; shift 5; K=""; command -v caffeinate >/dev/null && K="caffeinate -i"
for ((i=a;i<=z;i+=n*st)); do e=$((i+(n-1)*st)); ((e>z)) && e=$z; $K ./run.sh "$o" "$i-$e:$st" "$@"; done
