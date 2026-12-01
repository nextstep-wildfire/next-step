#!/usr/bin/env bash
# ci.sh [run id]: job states and frame times of the newest render run
R=nextstep-wildfire/next-step; id=${1:-$(gh run list -R $R -w hero-render --limit 1 --json databaseId --jq '.[0].databaseId')}; echo run $id
gh run view $id -R $R --json jobs --jq '.jobs[]|[.databaseId,.name[0:34],.status,.conclusion]|@tsv' | tee /tmp/cij
[ -n "${LOGS:-1}" ] && for j in $(grep -E "completed" /tmp/cij | grep -v plan | cut -f1); do gh api --allow-escape-sequences repos/$R/actions/jobs/$j/logs | grep -E "FRAME +[0-9]|BUILD|Model name|rror:|Killed|missing" | cut -c30-170; done; true
