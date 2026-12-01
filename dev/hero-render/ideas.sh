#!/usr/bin/env bash
cd "$(dirname $0)"; ${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender} -b --factory-startup --disable-autoexec -P ideas.py -- "$@" 2>&1 | grep -E "DONE|Error|Trace|line |assert"
