#!/usr/bin/env python3
"""job.json -> GitHub matrix. Frames are dealt round robin, so a half finished run still covers the whole film.
--check: fail when a frame in $FRAMES is missing from out/$TAG."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
if '--check' in sys.argv:
    miss = [f for f in os.environ['FRAMES'].split(',') if not os.path.exists(f"{HERE}/out/{os.environ['TAG']}/f{int(f):04d}.exr")]
    print('missing', miss); sys.exit(bool(miss))
inc = []
for j in json.load(open(f'{HERE}/job.json'))['jobs']:
    fr = j['frames'] if isinstance(j['frames'], list) else list(range(*j['frames_range']))
    n = min(j.get('shards', 1), len(fr))
    for s in range(n):
        inc.append(dict(tag=j['tag'], shard=s, frames=','.join(map(str, fr[s::n])), args=j['args'], vars=j.get('vars', ''), chunk=j.get('chunk', 8), budget=j.get('budget', 18000), ext=j.get('ext', 'exr')))
assert len(inc) <= 256
print('matrix=' + json.dumps({'include': inc}))
