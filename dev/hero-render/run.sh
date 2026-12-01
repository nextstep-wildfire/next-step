#!/usr/bin/env bash
# run.sh <out> <frames> [extra render args]   BLENDER overrides the program path
cd "$(dirname "$0")"; B=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}; o=$1; f=$2; shift 2
"$B" -b --factory-startup --disable-autoexec -P render.py -- --out "$o" --frames "$f" "$@" 2>&1 | grep -E "DEVICE|BUILD|FRAME|Error|Trace|File \"|NO FILE|Warn|memory|Mem" | grep -vE "Fra:" | head -80
"$B" -b --factory-startup -P grade.py -- "$o" 2>&1 | grep -E "Error|line"
true
