#!/usr/bin/env bash
# grade_all.sh <folder>: grades every frame, six at a time
cd "$(dirname "$0")"; B=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
for i in 0 1 2 3 4 5; do "$B" -b --factory-startup -P grade.py -- "$1" 240 $((i*40))-$((i*40+39)) 2>&1 | grep -E "Error|line" & done; wait
