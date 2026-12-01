import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import argparse
ap = argparse.ArgumentParser(); ap.add_argument('--frames',default='10'); ap.add_argument('--n',type=int,default=240); ap.add_argument('--w',type=int,default=800); ap.add_argument('--h',type=int,default=450); ap.add_argument('--spp',type=int,default=32); ap.add_argument('--out',default='out/test'); ap.add_argument('--near',action='store_true'); ap.add_argument('--noplants',action='store_true'); ap.add_argument('--redo',action='store_true')
a = ap.parse_args(sys.argv[sys.argv.index('--')+1:])
import scene, bpy
t0 = time.time(); S = scene.build(a.near, not a.noplants); scene.setup_render(a.w,a.h,a.spp); print('BUILD',round(time.time()-t0,1),'objs',len(bpy.data.objects),flush=True)
out = os.path.join(scene.HERE,a.out); os.makedirs(out,exist_ok=True)
fr = []
for p in a.frames.split(','):
    if '-' in p: x,y = p.split('-'); y,st = (y.split(':')+['1'])[:2]; fr += list(range(int(x),int(y)+1,int(st)))
    else: fr.append(int(p))
for f in fr:
    fp = f'{out}/f{f:04d}.exr'
    if os.path.exists(fp) and not a.redo: continue
    t1 = time.time(); scene.apply(f/(a.n-1)); S.frame_set(f); S.render.filepath = fp+'.tmp'; S.render.use_file_extension = False; bpy.ops.render.render(write_still=True)
    os.replace(fp+'.tmp',fp) if os.path.exists(fp+'.tmp') else print('NO FILE',flush=True)
    print('FRAME',f,round(time.time()-t1,1),'s','peakMB',__import__('resource').getrusage(__import__('resource').RUSAGE_SELF).ru_maxrss//1048576,flush=True)
