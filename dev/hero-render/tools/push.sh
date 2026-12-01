#!/usr/bin/env bash
# push.sh "message": commit only the hero film's own files and push this branch over ssh
cd "$(dirname "$0")/../../.." && [ "$(git branch --show-current)" = feature/hero-video ] || exit 1
git add .github/workflows/hero-render.yml dev/hero-render dev/concepts-3d/hero3.html dev/concepts-3d/hero3.js dev/concepts-3d/hero3-boot.js dev/concepts-3d/assets/hero3 dev/hero3-check.mjs && git commit -qm "$1

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"; git show --stat HEAD | tail -25; git push git@github.com:nextstep-wildfire/next-step.git feature/hero-video 2>&1 | tail -1
