# Rough pictures of three other hero ideas. blender -b --factory-startup --disable-autoexec -P ideas.py -- A|B|C [w] [spp]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, math, numpy as np
from mathutils import Matrix, Vector, Euler
import scene, mats, grade
from geo import *
a = sys.argv[sys.argv.index('--')+1:]; K = a[0]; W = int(a[1]) if len(a) > 1 else 960; SPP = int(a[2]) if len(a) > 2 else 64; ONLY = [int(x) for x in a[3].split(',')] if len(a) > 3 else [0,1,2,3]
if K == 'B': scene.HOLD = {0:'bare',2:'frame',8:'bare'}
S = scene.build(); scene.setup_render(W,W*9//16,SPP); out = os.path.join(scene.HERE,'out/idea'+K); os.makedirs(out,exist_ok=True)
cam = S.camera
def look(p, q, lens=27):
    cam.location = p; cam.rotation_euler = (Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cam.data.lens = lens
def clear_near(p, r, names=('veh','tl','tb','palm','lamp','lampglow')):
    for o in S.objects:
        if o.name.split('.')[0] in names and (o.matrix_world @ (sum((Vector(c) for c in o.bound_box),Vector())/8)-Vector(p)).length < r: o.hide_render = True
zg = lambda y: float(scene.zs(y))

if K == 'A':
    C = Vector((-13.5,19.5,zg(19.5)+4.6)); tgt = Vector((13,43,0)); f = Vector((tgt.x-C.x,tgt.y-C.y,0)).normalized(); r = Vector((f.y,-f.x,0)); up = Vector((0,0,1)); fl = C.z-1.5
    RM = Matrix(((r.x,f.x,0,C.x),(r.y,f.y,0,C.y),(0,0,1,fl),(0,0,0,1)))   # local x right, y forward, z up from the floor
    def mat(name, col, rough=.8, tex=None, sc=1., sat=1., val=1.):
        x = mats.N(name)
        if tex: d,rr,h = x.tex(tex, x.uv(sc)); x.set('Base Color', x.mix(.0,x.hsv(d,.5,sat,val),col)); x.bump(h,.25,.003) if tex != 'fine_grained_wood' else None
        else: n = x.noise(x.uv(1.),1.3,5); x.set('Base Color', x.mix(x.math('MULTIPLY',n,.35),col,tuple(c*.8 for c in col)))
        x.set('Roughness',rough); return x.m
    wall = mat('wl',(.40,.385,.36)); trim = mat('tr',(.62,.60,.56),.45); wood = mat('wd',(.2,.1,.05),.42,'plywood',.5,.8,.42); paper = mat('pp',(.80,.79,.76),.9); ink = mat('ik',(.16,.16,.17),.9); mug = mat('mg',(.16,.20,.23),.35); shade = mat('sh',(.72,.66,.55),.9); metal = mat('mt',(.05,.045,.04),.4)
    def put(mb, m, smooth=False): return obj('room',mb.mesh('room',m,smooth),S.collection,RM)
    wx0,wx1,wz0,wz1 = .02,2.55,.98,2.30; wy = 2.55; mb = MB()
    mb.box((-4,wy,-.1),(wx0,wy+.18,3.)); mb.box((wx1,wy,-.1),(4,wy+.18,3.)); mb.box((wx0,wy,-.1),(wx1,wy+.18,wz0)); mb.box((wx0,wy,wz1),(wx1,wy+.18,3.))
    mb.box((-2.3,-2.6,-.1),(-2.2,wy,3.)); mb.box((3.4,-2.6,-.1),(3.5,wy,3.)); mb.box((-4,-2.7,-.1),(4,-2.6,3.)); mb.box((-4,-2.7,2.75),(4,wy+.1,2.85)); mb.box((-4,-2.7,-.1),(4,wy+.1,0)); put(mb,wall)
    mb = MB()   # frame, sash bars, sill
    for x0,x1,z0,z1 in ((wx0-.07,wx0+.05,wz0-.05,wz1+.07),(wx1-.05,wx1+.07,wz0-.05,wz1+.07),(wx0-.07,wx1+.07,wz1-.05,wz1+.07),(wx0-.07,wx1+.07,wz0-.02,wz0+.05)): mb.box((x0,wy-.03,z0),(x1,wy+.12,z1))
    xm = (wx0+wx1)/2; mb.box((xm-.035,wy+.02,wz0),(xm+.035,wy+.09,wz1)); mb.box((wx0-.12,wy-.14,wz0-.06),(wx1+.12,wy+.02,wz0-.02)); put(mb,trim)
    mb = MB(); tz = .78
    for k in range(6): mb.box((-2.1,.62+k*.235,tz-.04),(2.6,.62+k*.235+.2335,tz),(1,1,1))
    put(mb,wood)
    g = rng(5); SH = []
    def sheet(x, y, rot, z, lines=True, w=.216, h=.279):
        u,v = np.meshgrid(np.linspace(-.5,.5,9),np.linspace(-.5,.5,9)); cu = .0015*g.random()*(u*2)**2+.001*g.random()*(v*2)**4; c,s = math.cos(rot),math.sin(rot); px,py = u*w,v*h; m = MB(); m.grid(np.stack([x+px*c-py*s,y+px*s+py*c,z+cu],-1)); os_ = [put(m,paper)]
        if lines:
            m = MB(); n = int(g.integers(9,16)); yy = h/2-.045
            for i in range(n):
                if i in (2,n-2): yy -= .008
                L = (w-.05)*(g.uniform(.25,.5) if i < 2 or i > n-2 else g.uniform(.82,1.)); cx,cy = -w/2+.025+L/2,yy; yy -= .0125; m.boxes([[x+cx*c-cy*s,y+cx*s+cy*c,z+.0012]],[[[L/2*c,L/2*s,0],[-.0016*s,.0016*c,0],[0,0,.0002]]])
            os_.append(put(m,ink))
        return os_
    first = sheet(.32,1.30,.10,tz+.002)
    lays = [[]]
    for lot in range(3):
        ob = []
        for k in range((3,7,12)[lot]):
            x,y = (g.uniform(-.62,-.15),g.uniform(1.15,1.5)) if k%2 else (g.uniform(.62,1.25),g.uniform(1.12,1.62)); ob += sheet(x,y,g.normal(0,.35),tz+.002+.0006*((0,3,10)[lot]+k),k%3 != 0)
        lays.append(ob)
    def cyl(x,y,z,prof,m,n=40):
        t = np.linspace(0,2*np.pi,n); X = np.zeros((len(prof),n,3))
        for i,(rd,h) in enumerate(prof): X[i] = np.c_[x+rd*np.cos(t),y+rd*np.sin(t),np.full(n,z+h)]
        b = MB(); b.grid(X); return put(b,m,True)
    cyl(-.12,1.62,tz,[(.0,.0),(.040,.0),(.043,.01),(.043,.095),(.039,.095),(.038,.02),(0,.02)],mug)
    lx,ly = -.92,1.66; cyl(lx,ly,tz,[(0,0),(.085,0),(.085,.012),(.015,.02),(.011,.36),(.0,.36)],metal); sh = cyl(lx,ly,tz+.30,[(.165,0),(.105,.21)],shade)
    m = MB(); m.beams([[.47,1.16,tz+.008]],[[.56,1.28,tz+.008]],.009,.009); put(m,metal)
    li = bpy.data.lights.new('lamp2','POINT'); lo = bpy.data.objects.new('lamp2',li); S.collection.objects.link(lo); lo.matrix_world = RM @ Matrix.Translation((lx,ly,tz+.40)); li.color = (1,.62,.32); li.shadow_soft_size = .06
    fi = bpy.data.lights.new('fill','AREA'); fo = bpy.data.objects.new('fill',fi); S.collection.objects.link(fo); fo.matrix_world = RM @ Matrix.Translation((.5,-1.6,2.5)) @ Matrix.Rotation(math.radians(25),4,'X'); fi.size = 2.5
    cam.data.clip_start = .05; cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 2.05; cam.data.dof.aperture_fstop = 3.2
    for i,fr in enumerate((15,100,150,239)):
        if i not in ONLY: continue
        scene.apply(fr/239)
        for o in S.objects:
            if o.name.startswith(('L7_','L8_')): o.hide_render = True
        clear_near(C,11)
        for j,ob in enumerate(lays):
            for o in ob: o.hide_render = j > i
        li.energy = (0,0,0,11)[i]; fi.energy = (48,110,110,20)[i]; look(RM @ Vector((.02*i,-.62+.08*i,1.56)), RM @ Vector((.34,2.6,1.06)),25)
        fp = f'{out}/f{fr:04d}.exr'; S.render.filepath = fp+'.tmp'; S.render.use_file_extension = False; bpy.ops.render.render(write_still=True); os.replace(fp+'.tmp',fp); print('DONE',i,flush=True)
if K == 'B':
    for i in range(4):
        if i not in ONLY: continue
        scene.apply(1.); e = .30+.11*i
        on = [[],['L1_'],['L1_','L3_','L9_','L5_','F1','F3'],['L1_','L3_','L4_','L5_','L6_','L7_','L9_','L10_','L11_','L12_','L13_','F']][i]
        for o in S.objects:
            if 'lit' in o and (o.name.startswith('L') or o.name.startswith('F')): o['lit'] = (o['lit'] if o['lit'] > 0 else 15.)*1.5 if any(o.name.startswith(p) for p in on) else 0.; o.update_tag()
        for k,v in enumerate((0,0,.12)): S.world.node_tree.nodes[f'bg{k}'].inputs[1].default_value = v
        S.world.node_tree.nodes['skyf'].inputs[0].default_value = .30; bpy.data.objects['sun'].data.energy = .04
        for q,v in zip('rgb',(.045,.035,.04)): mats.set_global('hz'+q,v)
        S.world.node_tree.nodes['hzbg'].inputs[0].default_value = (.045,.035,.04,1)
        p,pt,yw = scene.camera_at(e); cam.location = p; cam.rotation_euler = Euler((math.radians(90+pt),0,math.radians(yw)),'XYZ')
        fp = f'{out}/f{236+i:04d}.exr'; S.render.filepath = fp+'.tmp'; S.render.use_file_extension = False; bpy.ops.render.render(write_still=True); os.replace(fp+'.tmp',fp); print('DONE',i,flush=True)
if K == 'C':
    P = (-9.5,17.5,zg(17.5)+4.4)
    for i,fr in enumerate((15,66,125,239)):
        if i not in ONLY: continue
        scene.apply(fr/239); clear_near(P,34,('veh','dump','loo')); look(P,(11,42,zg(40)+4.6),30)
        fp = f'{out}/f{fr:04d}.exr'; S.render.filepath = fp+'.tmp'; S.render.use_file_extension = False; bpy.ops.render.render(write_still=True); os.replace(fp+'.tmp',fp); print('DONE',i,flush=True)
# same grade, but the interior has no sky to hold back
if K == 'A':
    src = open(os.path.join(scene.HERE,'grade.py')).read(); t_ = 'c=c*(1-nd*(1-sm(0,.46,yy)))'; assert t_ in src; ns = {'__file__':grade.__file__,'__name__':'g2'}; exec(src.replace(t_,'c=c*1.'),ns); G = ns['grade']
else: G = grade.grade
import glob
for fp in sorted(glob.glob(out+'/f*.exr')): G(fp,fp[:-4]+'.png',int(os.path.basename(fp)[1:5])/239)
