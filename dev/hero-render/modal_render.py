"""Hero film on Modal GPUs. One frame is one EXR on a volume, so any run can be stopped and started again.

  GPU=L40S modal run modal_render.py --film land --frames 15,75,131,180,239 --workers 1     timing
  GPU=L40S modal run modal_render.py --film land                                            whole desktop film
  GPU=L40S modal run modal_render.py --film port                                            whole phone film
  modal volume get hero-film <tag> out/                                                     bring the frames home

--dry prints the split and starts nothing. GPU picks the card (default L40S)."""
import os, subprocess, time
import modal

GPU = os.environ.get('GPU', 'L40S')
MAX = 10                       # most containers at once, also the cost ceiling together with TIMEOUT
TIMEOUT = int(os.environ.get('TIMEOUT', 45 * 60))     # seconds a container may live
# dollars per second from modal.com/pricing, 2026-11-30. CPU and memory are extra, see RATE_REST.
RATE = {'T4': .000164, 'L4': .000222, 'A10': .000306, 'L40S': .000542}
CORES, MEM = 8, 16384
RATE_REST = CORES * .0000131 + MEM / 1024 * .00000222      # my estimate, the timing run shows the real bill
FILMS = {'land': (1920, 1080, ''), 'port': (1080, 1920, '1')}
URL = 'https://mirrors.ocf.berkeley.edu/blender/release/Blender5.3/blender-5.3.0-linux-x64.tar.xz'   # official mirror, blender.org answers Modal with 403
SHA = 'dacb8264197a3f7fda6001285a5a506fc97ee943881261c2c3bd63c882f22e05'   # same pin as hero-render.yml
HERE = os.path.dirname(os.path.abspath(__file__))
R = '/root/hr'
CODE = ['render.py', 'scene.py', 'geo.py', 'mats.py', 'house.py', 'detail.py']

image = (
    modal.Image.debian_slim(python_version='3.12')
    .apt_install('curl', 'xz-utils', 'ca-certificates', 'libxi6', 'libxxf86vm1', 'libxfixes3', 'libxrender1', 'libgl1', 'libegl1', 'libsm6', 'libxkbcommon0')
    .run_commands(f'curl -sSfL --retry 6 --retry-all-errors --retry-delay 20 -o /tmp/b.tar.xz {URL} && echo "{SHA}  /tmp/b.tar.xz" | sha256sum -c - && mkdir -p /opt/blender && tar xf /tmp/b.tar.xz -C /opt/blender --strip-components=1 && rm /tmp/b.tar.xz')
    .add_local_file(f'{HERE}/fetch_assets.py', f'{R}/fetch_assets.py', copy=True)
    .add_local_file(f'{HERE}/assets.json', f'{R}/assets.json', copy=True)
    .run_commands(f'python3 {R}/fetch_assets.py')       # 1.8 GB, checked file by file, baked in once
)
for f in CODE: image = image.add_local_file(f'{HERE}/{f}', f'{R}/{f}')      # last, so a scene edit rebuilds nothing above

app = modal.App('hero-film', image=image)
vol = modal.Volume.from_name('hero-film', create_if_missing=True)


def split(frames, workers):
    """Deal the missing frames into chunks. Each chunk is one Blender run: it pays about 18 s to build the scene, then renders its frames in order."""
    # TODO(human): choose how the frames are dealt. Return a list of lists of frame numbers.
    return [frames[i::workers] for i in range(min(workers, len(frames)))]


@app.function(gpu=GPU, cpu=CORES, memory=MEM, timeout=TIMEOUT, max_containers=MAX, scaledown_window=2, retries=0, volumes={f'{R}/out': vol})
def render(tag, frames, film, spp, scale):
    w, h, portrait = FILMS[film]
    vol.reload()
    todo = [f for f in frames if not os.path.exists(f'{R}/out/{tag}/f{f:04d}.exr')]
    if not todo: return dict(times={}, device='', secs=0)
    env = dict(os.environ, PORTRAIT=portrait or '0')
    cmd = ['/opt/blender/blender', '-b', '--factory-startup', '--disable-autoexec', '-P', f'{R}/render.py', '--', '--out', f'out/{tag}', '--frames', ','.join(map(str, todo)), '--w', str(int(w * scale)), '--h', str(int(h * scale)), '--spp', str(spp)]
    t0, times, device, tail = time.time(), {}, '', []
    p = subprocess.Popen(cmd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for line in p.stdout:
        tail = (tail + [line.rstrip()])[-30:]
        if line.startswith('DEVICE'):
            device = line.split()[1]
            print(line.rstrip(), flush=True)
            if device == 'CPU': p.kill(); raise RuntimeError('no GPU found by Blender, stopped so it does not bill for CPU frames')
        elif line.startswith('FRAME'):
            f, s = line.split()[1:3]; times[int(f)] = float(s); vol.commit(); print(line.rstrip(), flush=True)
        elif line.startswith('BUILD') or 'Error' in line or 'NO FILE' in line: print(line.rstrip(), flush=True)
    p.wait(); vol.commit()
    lost = [f for f in todo if not os.path.exists(f'{R}/out/{tag}/f{f:04d}.exr')]
    if lost: raise RuntimeError(f'missing {lost}, last lines:\n' + '\n'.join(tail))
    return dict(times=times, device=device, secs=time.time() - t0)


def version():
    """Git hash of the scene; '-dirty' when any file the renderer uses has uncommitted changes, so frames never mix."""
    g = lambda *a: subprocess.run(['git', '-C', HERE, *a], capture_output=True, text=True, check=True).stdout.strip()
    return g('rev-parse', '--short', 'HEAD') + ('-dirty' if g('status', '--porcelain', '--', *CODE) else '')


def parse(s):
    out = []
    for p in s.split(','):
        a, _, b = p.partition('-'); out += range(int(a), int(b or a) + 1)
    return out


@app.local_entrypoint()
def main(film: str = 'land', frames: str = '0-239', spp: int = 192, scale: float = 1.0, workers: int = MAX, dry: bool = False):
    v = version(); tag = f'{film}-{v}-{GPU}-{spp}-{int(FILMS[film][0] * scale)}'
    if v.endswith('-dirty') and not dry: raise SystemExit('commit the scene first: two different edits would share one folder')
    fr = parse(frames)
    try: have = {os.path.basename(e.path) for e in vol.listdir(tag)} if not dry else set()
    except Exception: have = set()
    chunks = split([f for f in fr if f'f{f:04d}.exr' not in have], workers)
    print(tag, 'frames', len(fr), 'done already', len(have), 'chunks', [len(c) for c in chunks])
    if dry: return
    t0, times, secs, bad = time.time(), {}, 0, []
    for r in render.starmap([(tag, c, film, spp, scale) for c in chunks], order_outputs=False, return_exceptions=True):
        if isinstance(r, BaseException): bad.append(str(r)); print('FAILED', r); continue
        times.update(r['times']); secs += r['secs']; print(f"{len(times)}/{sum(map(len, chunks))} on {r['device']}")
    if times:
        each = sum(times.values()) / len(times); cost = secs * (RATE.get(GPU, 0) + RATE_REST)
        print(f'average {each:.1f} s a frame, slowest {max(times.values()):.1f} s, {secs / 60:.1f} GPU minutes, about ${cost:.2f}, wall {(time.time() - t0) / 60:.1f} min')
        print(f'480 frames at this rate: about ${480 * each * (RATE.get(GPU, 0) + RATE_REST):.2f} and {480 * each / MAX / 60:.0f} min on {MAX}')
    if bad: raise SystemExit(f'{len(bad)} chunks failed, run the same command again to fill the gaps')
