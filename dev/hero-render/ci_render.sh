#!/usr/bin/env bash
# Renders $FRAMES into out/$TAG in fresh Blender runs of $CHUNK frames, stops starting new work after $BUDGET seconds, then grades.
set -uo pipefail; cd "$(dirname "$0")"; o=out/$TAG; mkdir -p "$o"; IFS=, read -ra F <<< "$FRAMES"; todo=()
for f in "${F[@]}"; do p=$(printf "%s/f%04d.exr" "$o" "$f"); [ -s "$p" ] || todo+=("$f"); done
echo "todo ${#todo[@]} of ${#F[@]}"; for v in $VARS; do export "${v?}"; done
for ((i=0;i<${#todo[@]};i+=CHUNK)); do
  left=$((BUDGET-SECONDS)); [ $left -lt 300 ] && { echo "out of time"; break; }
  c=$(IFS=,; echo "${todo[*]:i:CHUNK}")
  for try in 1 2; do timeout $left "$BLENDER" -b --factory-startup --disable-autoexec -P render.py -- --out "$o" --frames "$c" $ARGS 2>&1 | grep -E "DEVICE|BUILD|FRAME|Error|Trace|File \"|NO FILE|Killed" | grep -v "Fra:"; [ "${PIPESTATUS[0]}" = 0 ] && break; done
done
rm -f "$o"/*.tmp; "$BLENDER" -b --factory-startup -P grade.py -- "$o" 2>&1 | grep -E "Error|line"; ls -la "$o" | head; du -sh "$o"; true
