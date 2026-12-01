# The sky alone, as the film's camera sees it. Blender headless, seconds a frame, no geometry:
#   [PORTRAIT=1] blender -b --factory-startup -P sky_plates.py -- --assets <folder> --out out/sky-land --w 1920 --h 1080
# d0000.exr is the dusk sky of the film's last frame, d0001.. go on from there; m0000.exr is the dawn sky of frame 0, m0001.. go BACK from it
# (m0024 is 24 frames before the film starts). cloud_tail.py puts them behind the finished street and behind the opening.
import sys, os, argparse; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser(); ap.add_argument('--assets'); ap.add_argument('--out'); ap.add_argument('--w',type=int); ap.add_argument('--h',type=int); ap.add_argument('--dusk',type=int,default=108); ap.add_argument('--dawn',type=int,default=36); ap.add_argument('--only'); ap.add_argument('--spp',type=int,default=24)
a = ap.parse_args(sys.argv[sys.argv.index('--')+1:])
import bpy, numpy as np, mats, scene
if a.assets: scene.A = mats.A = a.assets
bpy.ops.wm.read_factory_settings(use_empty=True); scene.S = S = bpy.context.scene
scene.build_world(); mats.set_global = lambda *k: None; scene.key_camera(240); scene.setup_render(a.w,a.h,a.spp)
S.world.cycles.sampling_method = 'NONE'; S.render.use_motion_blur = False; S.cycles.use_denoising = False; S.cycles.use_adaptive_sampling = False
RATE = .28*.25/239; PEAK = 3.   # the dusk clouds already turn RATE a frame; they ease up to PEAK times that and stay there
def turned(f): return RATE*sum(1+(PEAK-1)*scene.smooth(0,40,k+.5) for k in range(f))
def shot(name):
    fp = os.path.join(a.out,name+'.exr')
    if os.path.exists(fp): return
    S.render.filepath = fp; S.render.use_file_extension = False; bpy.ops.render.render(write_still=True); print('PLATE',name,flush=True)
os.makedirs(a.out,exist_ok=True); nt = S.world.node_tree; want = a.only.split(',') if a.only else None
for k,f0,n in (('d',239,a.dusk),('m',0,a.dawn)):
    scene.apply(f0/239); S.frame_set(f0); base = [nt.nodes[f'map{i}'].inputs['Rotation'].default_value[2] for i in range(3)]
    for f in range(n+1):
        if want and f'{k}{f:04d}' not in want: continue
        if k == 'd': nt.nodes['map2'].inputs['Rotation'].default_value[2] = base[2]+turned(f)
        else:
            for i,m in enumerate((1.,1.,.25)): nt.nodes[f'map{i}'].inputs['Rotation'].default_value[2] = base[i]-f/239*.28*m
            nt.nodes['mapn'].inputs['Location'].default_value[0] = -f/239*.9
        shot(f'{k}{f:04d}')
