# Three seconds of clouds over the finished street, and the two sides of the one second dissolve back to the opening.
#   blender -b --factory-startup -P cloud_tail.py -- <raw frames> <sky plates> <graded folder> [part/of]
# Every pixel's share of open sky is known (environment pass over sky plate), so frame 239 plus share x (moved sky - sky of 239) is the same
# street with only the clouds moved. The opening gets the same before frame 0, so its clouds are already moving when the film starts again.
# Graded folder: f0000-f0239 the film, f0240-f0311 clouds. gd*.png and gm*.png are the two sides of the dissolve; dissolve.py joins them.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, grade, OpenImageIO as oiio
HOLD,FADE = 72,24
a = sys.argv[sys.argv.index('--')+1:]; raw,sky,out = a[:3]; part,of = (int(v) for v in (a[3] if len(a)>3 else '0/1').split('/'))
def plate(n): b = oiio.ImageBuf(f'{sky}/{n}.exr'); return grade.load(f'{sky}/{n}.exr')[0]
class Side:
    def __init__(s,frame,base,t): s.c,s.env,s.mist = grade.load(f'{raw}/f{frame:04d}.exr'); s.p0 = plate(base); s.t = t; s.share = np.clip((s.env@grade.LUM)/np.maximum(s.p0@grade.LUM,1e-5),0,1)[...,None]
    def make(s,name,n,seed,to):
        if os.path.exists(to): return
        d = s.share*(plate(name)-s.p0); grade.grade(None,to,s.t,seed,(np.maximum(s.c+d,0),np.maximum(s.env+d,0),s.mist)); print('TAIL',to[-9:],flush=True)
dusk = Side(239,'d0000',1.); dawn = Side(0,'m0000',0.)
for k in range(1,HOLD+FADE+1):
    if k%of == part: dusk.make(f'd{k:04d}',k,200000+k,f'{out}/f{239+k:04d}.png' if k<=HOLD else f'{out}/gd{k:03d}.png')
for k in range(1,FADE+1):
    if k%of == part: dawn.make(f'm{k:04d}',k,300000+k,f'{out}/gm{k:03d}.png')
