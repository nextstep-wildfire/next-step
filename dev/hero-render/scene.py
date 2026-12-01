# The street. Blender headless: blender -b --factory-startup --disable-autoexec -P render.py -- ...
import bpy, sys, os, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from mathutils import Matrix, Vector, Euler
import geo, mats, house, detail
from geo import *
A = os.path.join(HERE,'assets')
S = None
REG = []      # (kind, obj, payload) evaluated per frame
def vis(o, t0, t1=9): REG.append(('vis',o,(t0,t1)))
def prop(o, name, f): REG.append(('prop',o,(name,f)))
def grow(o, f, base): REG.append(('grow',o,(f,base)))
def ifs(o, f): REG.append(('ifs',o,f))
ss = lambda a,b: (lambda t: float(smooth(a,b,t)))

# ---------- land ----------
def xc(y):
    y = np.asarray(y,float); k = np.clip((y+5)/115,0,1); return -27*(1-np.cos(np.pi*k))/2
def tang(y):
    e=.5; dx=(xc(y+e)-xc(y-e))/(2*e); n=np.sqrt(1+dx*dx); return dx/n, 1/n
def zs(y):
    y = np.asarray(y,float); return -.034*np.clip(y,-80,175)
def side(x, y):
    """signed distance from the street centre (approx) and arc y"""
    t = tang(y); return (x-xc(y))*t[1]
def ground(x, y):
    x = np.asarray(x,float); y = np.asarray(y,float); d = side(x,y); z = zs(y)
    r = smooth(8.6,10.2,d)*1.15; l = -smooth(8.6,10.2,-d)*.7
    hx = np.maximum(d-40,0); hill = smooth(0,55,hx)*hx*.36*(.75+.5*fbm(x*.011,y*.011,3,4)); hill = np.minimum(hill, 62+10*fbm(x*.01,y*.01,8,3)) + smooth(0,30,hx)*6*(fbm(x*.03,y*.03,4,5,ridge=True)-.5)
    hill *= (.35+.65*smooth(420,60,y)); 
    lx = np.maximum(-d-40,0); can = -smooth(0,60,lx)*15 - np.maximum(lx-60,0)*.02 + smooth(120,330,lx)*(30+22*fbm(x*.008,y*.008,11,5,ridge=True))*(.25+.75*smooth(420,-40,y)) + smooth(0,30,lx)*3*(fbm(x*.03,y*.03,14,4)-.5)
    far = np.maximum(y-190,0); z = z - smooth(0,90,far)*9 - smooth(60,420,far)*34 + smooth(0,60,far)*5*(fbm(x*.012,y*.012,21,5)-.5)
    return z+r+l+hill+can

def build_terrain():
    xs = np.unique(np.r_[np.linspace(-520,-70,130),np.linspace(-70,70,230),np.linspace(70,420,120)]); ys = np.unique(np.r_[np.linspace(-70,170,330),np.linspace(170,760,180)])
    X,Y = np.meshgrid(xs,ys); Z = ground(X,Y); d = side(X,Y); inlots = (np.abs(d) < 39)&(Y < 172); Z = Z - .25*smooth(7.0,7.6,np.abs(d))*inlots - .35*(np.abs(d) < 7.0)*(Y<172); Z = Z-.6*inlots*(np.abs(d)>8)
    Z += (~inlots)*(.5*(fbm(X*.15,Y*.15,31,5)-.5))
    mb = MB(); mb.grid(np.stack([X,Y,Z],-1)); obj('terrain', mb.mesh('terrain', mats.MAT['terrain'], True))
    mb = MB(); R = 24000; mb.add([[-R,300,-46],[R,300,-46],[R,R,-46],[-R,R,-46]],q=[[0,1,2,3]]); obj('ocean', mb.mesh('ocean', mats.MAT['ocean']))
    # far headland across the bay
    u = np.linspace(0,1,260); v = np.linspace(0,1,24); U,Vv = np.meshgrid(u,v); hx = 250+U*5200; prof = (60+300*smooth(.02,.55,U)*(.55+.6*fbm(U*9,0*U,41,5,ridge=True)))*(smooth(-.02,.05,U)); Z = -46+prof*np.sin(Vv*np.pi/2)**.8*(.8+.35*fbm(U*30,Vv*5,43,4)); X = np.stack([hx,3600-Vv*300+U*900+1400*Vv,Z],-1)
    mb = MB(); mb.grid(X); obj('headland', mb.mesh('headland', mats.MAT['terrain'], True))

def build_street():
    ys = np.linspace(-70,172,360); x = xc(ys); tx,ty = tang(ys); z = zs(ys); nx,ny = ty,-tx
    def strip(offs, hs, mat, name, u_off=True):
        X = np.zeros((len(offs),len(ys),3)); U = np.zeros((len(offs),len(ys),2))
        for i,(o,h) in enumerate(zip(offs,hs)): X[i] = np.c_[x+nx*o, y2(ys)+ny*o, z+h]; U[i] = np.c_[np.full(len(ys),o),ys]
        mb = MB(); mb.grid(X,u=U,c=(0,0,0) if mat == 'asphalt' else (1,1,1)); return obj(name, mb.mesh(name, mats.MAT[mat], False))
    y2 = lambda y:y
    o = np.linspace(-5,5,21); strip(o, .10-.004*o*o, 'asphalt','road')
    for s in (-1,1):
        strip([s*a for a in (4.6,5.0,5.05,5.2,5.2)],[.012,.0,.15,.16,.0] if False else [.02,.0,.14,.15,-.3],'concrete',f'curb{s}')
        strip([s*a for a in (5.2,6.35)],[.14,.15],'lot',f'park{s}').__setitem__('u_soil',0.)
        po = bpy.data.objects[f'park{s}']; po['u_green'] = 0.; prop(po,'u_soil',ss(.14,.3)); prop(po,'u_green',ss(.50,.72))
        for k in range(-24,60):
            pass
        strip([s*a for a in (6.35,6.35,7.75,7.75)],[-.3,.16,.16,-.3],'concrete',f'walk{s}')
    mb = MB()   # sidewalk joints
    for y in np.arange(-60,170,1.5):
        tx1,ty1 = tang(y)
        for s in (-1,1): a = np.array([xc(y)+ty1*s*6.36,y-tx1*s*6.36,zs(y)+.162]); b = np.array([xc(y)+ty1*s*7.74,y-tx1*s*7.74,zs(y)+.162]); mb.beams([a],[b],.012,.004)
    obj('joints', mb.mesh('joints', mats.MAT['wire']))

# ---------- lots ----------
class Lot: pass
def lot_frame(y, s):
    tx,ty = tang(y); n = np.array([ty,-tx])*s; t = np.array([tx,ty]); p = np.array([float(xc(y)),y])+n*7.8; z = float(zs(y))+(1.2 if s > 0 else -.35)
    M = Matrix(((n[0],t[0],0,p[0]),(n[1],t[1],0,p[1]),(0,0,1,z),(0,0,0,1))); return M

HC = {}; RC = {}
def parts_for(v, kind, seed=1):
    k = (v,kind,seed)
    if k not in HC: HC[k] = house.house(v,seed) if kind == 'house' else house.ruin(v,seed)
    return HC[k]

LOTS = []
def build_lots(near_only=False):
    r = rng(11)
    R = [(16.,'C',1,0),(38.,'A',1,0),(60.,'B',-1,0),(82.5,'C',-1,0),(105.,'A',1,0),(128.,'B',1,0),(151.,'C',1,0)]
    L = [(14.,'B',-1,0),(37.,'C',1,0),(62.,'A',-1,1),(87.,'B',1,0),(110.,'C',-1,0),(133.,'A',1,0),(156.,'B',-1,0)]
    lots = [(y,+1,v,m,k,1) for y,v,m,k in R]+[(y,-1,v,m,k,1) for y,v,m,k in L]
    if near_only: lots = [l for l in lots if l[0] < 70]
    tints = [(.74,.70,.62),(.62,.50,.36),(.78,.76,.72),(.60,.43,.30),(.74,.64,.50),(.66,.65,.63)]
    for i,(y,s,v,m,keep,near) in enumerate(lots):
        M = lot_frame(y,s); flip = Matrix.Scale(-1,4,(0,1,0)) if m < 0 else Matrix.Identity(4)
        add_lot(f'L{i}', M, flip, v, i, hero=(s > 0 and y == 38.), survivor=bool(keep), tint=tints[i%6] if not (s>0 and y==38.) else (.76,.71,.62), r=r, s=s)
    if near_only: return
    # back streets on the left shelf and beyond the end of the road
    far = []
    for k in range(13): far.append((-92-12*(k%2)-22*(k//7)*1.0, 40+k*25 if k < 7 else 60+(k-7)*27, r.uniform(-.25,.25)+(0 if k%2 else math.pi)))
    for k in range(16): far.append((-85+(k%6)*34+r.uniform(-4,4), 205+(k//6)*44+r.uniform(-5,5), (math.pi/2 if (k//6)%2 else -math.pi/2)+r.uniform(-.12,.12)))
    for i,(x,y,a) in enumerate(far):
        cx = x+12*math.cos(a); cy = y+12*math.sin(a); z = float(ground(cx,cy))+.3
        M = Matrix.Translation((x,y,z)) @ Matrix.Rotation(a,4,'Z'); m = r.choice([-1,1])
        add_lot(f'F{i}', M, Matrix.Scale(-1,4,(0,1,0)) if m < 0 else Matrix.Identity(4), 'ABC'[i%3], 100+i, tint=tints[i%6], r=r, s=0, far=True, survivor=(i in (5,17)))

ROOFS = [(1.,1.,1.),(.80,.78,.80),(1.12,1.12,1.10),(.72,.62,.58),(.95,1.08,1.15),(.62,.66,.70),(1.05,.92,.82)]
STAG=(-.03,.075,.16,.02,.125,-.045,.10,.05,.17,.0)
HOLD={7:'bare',2:'frame',10:'frame'}   # lots that are not finished at the end, so nothing promises that everyone is rebuilt
T_CLEAR=(.165,.29); T_BUILD=(.27,.74); HERO=dict(c0=.148,c1=.212,b0=.205,b1=.53,g=-.115)   # story times, t = frame/239
def add_lot(name, M, flip, v, idx, hero=False, survivor=False, tint=(.7,.65,.6), r=None, s=1, far=False):
    MF = M @ flip; off = r.uniform(-.015,.11) if not hero else .0; dur = 1.; b0 = T_BUILD[0]+(STAG[idx%len(STAG)] if not hero else .0); b1 = .745+(STAG[idx%len(STAG)]*.28 if not hero else 0)+.012*math.sin(idx*2.4)
    c0 = HERO['c0'] if hero else T_CLEAR[0]+off; c1 = HERO['c1'] if hero else T_CLEAR[1]+off*.9; b0 = HERO['b0'] if hero else max(b0,c1-.005); b1 = HERO['b1'] if hero else b1
    tb = lambda u: b0+(b1-b0)*u*dur
    tc = lambda k: c0+(c1-c0-.01)*k
    hold = HOLD.get(idx)
    coll = S.collection
    # pad
    w = 10.4 if s >= 0 else 11.4; D = 31 if not far else 24
    xs = np.linspace(.0,D,52 if far else 150); ys = np.linspace(-w,w,40 if far else 104); X,Y = np.meshgrid(xs,ys); rr = np.array(M)
    Z = .10*(fbm(X*.3+idx*7,Y*.3,idx,4)-.5)-.02; edge = np.minimum.reduce([X,D-X,w-np.abs(Y)]); 
    V = house.VAR[v]; sgn = -1 if flip[1][1] < 0 else 1
    def zloc(yy):
        wp = M @ Vector((0,float(yy),0)); return float(zs(wp.y))+.17-M.translation.z
    cuts = []
    if not far:
        for (a,b,ops) in V['walls']:
            for o_ in ops:
                if o_[4] == 'garage': ya,yb = sorted((sgn*(a[1]+o_[0]-.2),sgn*(a[1]+o_[0]+o_[1]+.2))); cuts.append(('d',ya,yb,a[0],zloc((ya+yb)/2)))
                if o_[4] == 'door': yd = sgn*(a[1]+o_[0]+.5); cuts.append(('w',yd-.65,yd+.65,a[0],zloc(yd)))
    def cutz(x,y,z):
        for k,ya,yb,xg,z0 in cuts:
            inn = (y > ya-.30)&(y < yb+.30); tt = np.clip(x/xg,0,1) if k == 'd' else np.clip(x/2.4,0,1)
            z = np.where(inn&(x < xg), np.minimum(z, z0+(.13-z0)*(tt*tt*(3-2*tt) if k == 'd' else tt)-.10), z) if z0 < 0 else z
        return z
    ys = np.unique(np.r_[ys,*[[ya-.32,ya-.28,yb+.28,yb+.32] for k,ya,yb,xg,z0 in cuts]] if cuts else ys); X,Y = np.meshgrid(xs,ys)
    Z = .10*(fbm(X*.3+idx*7,Y*.3,idx,4)-.5)-.02; Z = cutz(X,Y,Z)
    lawn = smooth(.18,.30,fbm(X*.35+idx,Y*.35,idx+3,4)+.12)*smooth(w-.7,w-1.5,np.abs(Y))
    for q_ in house.VAR[v]['rects']: lawn = lawn*(1-smooth(1.5,.9,np.maximum.reduce([q_['x0']-X,X-q_['x1'],q_['y0']-Y,Y-q_['y1']])))
    mb = MB(); C = np.repeat(lawn[...,None],3,-1); mb.grid(np.stack([X,Y,Z],-1), c=C)
    # skirt
    per = [(xs[0],y) for y in ys]+[(x,ys[-1]) for x in xs[1:]]+[(xs[-1],y) for y in ys[::-1][1:]]+[(x,ys[0]) for x in xs[::-1][1:]]
    P = np.array([[a,b,float(cutz(np.array(a),np.array(b),np.array(-.02)))] for a,b in per]); Q = P-np.array([0,0,3.2 if not far else 5.]); mb2 = MB(); U = np.c_[np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,:2],axis=0),axis=1))],P[:,2]]
    mb2.grid(np.stack([P,Q]), u=np.stack([np.c_[U[:,0],P[:,2]],np.c_[U[:,0],Q[:,2]]])); 
    g = obj(name+'_pad', mb.mesh(name+'_pad', mats.MAT['lot'], True), coll, M); obj(name+'_skirt', mb2.mesh(name+'_skirt', mats.MAT['cmu'] if not far else mats.MAT['lot']), coll, M)
    g['u_soil'] = 0.; g['u_green'] = 0.
    if survivor: g['u_green'] = .75; g['u_soil'] = .6
    else:
        prop(g,'u_soil',ss(c0,c1))
        if not hold: prop(g,'u_green',ss(.47,.60) if hero else ss(.60+off*.5,.80+off*.4))
    # garden walls: cmu along sides and front
    if not far:
        mb = MB(); rw = rng(idx+500)
        for sg in (-1,1):
            if rw.random() < .7: mb.box((8.,sg*w-.1,-.3),(D,sg*w+.1,1.5))
        if rw.random() < .55 and not hero: mb.box((.15,w*.25,-.4),(.35,w-.2,.75)); mb.box((.12,w*.25-.03,.75),(.38,w-.17,.82))
        if hero: mb.box((.15,-w+.3,-.4),(.40,-2.8,.6)); mb.box((.10,-w+.25,.6),(.45,-2.75,.68))
        mb.box((D-.2,-w,-.3),(D,w,1.7)); obj(name+'_wall', mb.mesh(name+'_wall', mats.MAT['cmu']), coll, MF)
        # driveway and walk
        mb = MB()
        for k,ya,yb,xg,z0 in cuts:
            if k == 'd':
                n = 14; t = np.linspace(0,1,n); G = np.zeros((2,n,3)); zz = z0+(.13-z0)*(t*t*(3-2*t)); xx = -.06+(xg+.06)*t; G[0] = np.c_[xx,np.full(n,ya),zz]; G[1] = np.c_[xx,np.full(n,yb),zz]; mb.grid(G)
                for yy_ in (ya,yb):
                    w0 = np.c_[xx,np.full(n,yy_),zz-.4]; w1 = np.c_[xx,np.full(n,yy_),np.maximum(zz,.10)]; mb.grid(np.stack([w0,w1]),u=np.stack([np.c_[xx,zz*0],np.c_[xx,zz*0+1]])); mb.beams(np.c_[xx,np.full(n,yy_),np.maximum(zz,.10)][:-1],np.c_[xx,np.full(n,yy_),np.maximum(zz,.10)][1:],.2,.12)
                tx_,_ = 0,0; ap = np.zeros((2,2,3)); ap[0] = [[-2.75,ya-.5,z0-.15],[-.05,ya,z0]]; ap[1] = [[-2.75,yb+.5,z0-.15],[-.05,yb,z0]]; mb.grid(ap)
            else:
                nS = 7
                if z0 < 0:
                    for q_ in range(nS): mb.box((2.4*q_/nS,ya,z0-.3),(2.4*(q_+1)/nS+.02,yb,z0+(.06-z0)*(q_+1)/nS))
                    mb.box((2.38,ya,-.3),(xg,yb,.06))
                    for e0,e1 in ((ya-.40,ya),(yb,yb+.40)): mb.box((-.03,e0,z0-.4),(2.75,e1,.11)); mb.box((-.06,e0-.03,.11),(2.80,e1+.03,.17))    # cheek walls: they close the cut through the bank
                else: mb.box((0,ya,-.3),(xg,yb,.06))
        for (a,b,ops) in []:
            for o in ops:
                if o[4] == 'garage': ya = a[1]+o[0]-.2; yb = ya+o[1]+.4; xg = a[0]; n=8; t=np.linspace(0,1,n); G=np.zeros((2,n,3)); zz=zst+(.13-zst)*(t*t*(3-2*t)); G[0]=np.c_[-1.5+(xg+1.5)*t,np.full(n,ya-(1-t)*.5),zz]; G[1]=np.c_[-1.5+(xg+1.5)*t,np.full(n,yb+(1-t)*.5),zz]; mb.grid(G); H=G.copy(); H[1]=G[0]-[0,0,.5]; mb.grid(H); H=G.copy(); H[0]=G[1]-[0,0,.5]; mb.grid(H)
                if o[4] == 'door': yd=a[1]+o[0]+.5; xd=a[0]; mb.box((.0,yd-.65,-.2),(xd,yd+.65,.06))
        obj(name+'_drive', mb.mesh(name+'_drive', mats.MAT['concrete']), coll, M)
    def place(nm, me, M2=MF):
        o = bpy.data.objects.new(f'{name}_{nm}', me); coll.objects.link(o); o.matrix_world = M2; return o
    if not survivor:
        rp = parts_for(v,'ruin',1+idx%4); rk = rng(idx+900); order = rk.permutation(12)
        for nm,me,grp in rp:
            o = place('r'+nm,me)
            if grp == 'slab': vis(o,-1,tc(1.0))
            elif grp == 'chim': vis(o,-1,tc(.80))
            else: k = int(grp[1:]); vis(o,-1,tc(.08+.75*float(np.where(order == k)[0][0])/12))
    for nm,me,u0,u1 in parts_for(v,'house'):
        if survivor and u1 < 1: continue
        if hold == 'bare' or (hold == 'frame' and u0 >= .55): continue
        if hold == 'frame' and u1 > .5: u1 = 9
        o = place(nm,me); o['tint'] = [*tint,1.]; o['lit'] = 0.; o['roof'] = [*ROOFS[(idx*5+2)%len(ROOFS) if not hero else 0],1.]
        if not survivor: vis(o, tb(u0), tb(u1) if u1 < 2 else 9)
        if 'lamps' in nm or 'lantern' in nm:
            t0 = .735+rng(idx).uniform(0,.07) if not hero else .705; amp = (30. if 'lamps' in nm else 15.)*(1. if hero else (1. if r.random() < .90 or not far else .0))*(r.uniform(.6,1.15) if not hero else 1.); prop(o,'lit',(lambda a,t0: (lambda t: a*float(smooth(t0,t0+.06,t))))(amp,t0))
    L = Lot(); L.name=name; L.M=M; L.MF=MF; L.v=v; L.hero=hero; L.far=far; L.s=s; L.survivor=survivor; L.off=off; L.goff=(HERO['g'] if hero else off*.6-.02)+(9 if hold else 0); L.c0=c0; L.c1=c1; L.ct=lambda x,c0=c0,c1=c1: c0+x*(c1-c0)/.14; L.b0=b0; L.b1=(9 if hold else b1); L.idx=idx; L.w=w; L.D=D; LOTS.append(L)

# ---------- plants ----------
PL = {}
def load_plants():
    want = {'jacaranda_tree':['jacaranda_tree_LOD1'],'island_tree_01':['island_tree_01_LOD1'],'island_tree_02':['island_tree_02_LOD1'],'tree_small_02':['tree_small_02_LOD1'],'searsia_burchellii':['searsia_burchellii_medium_LOD1','searsia_burchellii_large_LOD2'],'searsia_lucida':['searsia_lucida_c_LOD1','searsia_lucida_d_LOD1'],'shrub_02':['shrub_02_a_LOD1','shrub_02_c_LOD1'],'wild_rooibos_bush':['wild_rooibos_bush_a_LOD1'],'didelta_spinosa':['didelta_spinosa_medium_LOD2'],'grass_medium_01':None,'grass_bermuda_01':None,'weed_plant_02':['weed_plant_02_a_LOD1','weed_plant_02_b_LOD1'],'street_lamp_01':['street_lamp_01'],'covered_car':None,'othonna_cerarioides':['othonna_cerarioides_c_LOD1'],'pine_tree_01':['pine_tree_01_c_LOD2','pine_tree_01_b_LOD2'],'shrub_03':['shrub_03_a_LOD1','shrub_03_b_LOD1'],'shrub_04':['shrub_04_c_LOD2','shrub_04_d_LOD2'],'shrub_01':['shrub_01_a_LOD2','shrub_01_b_LOD2','shrub_01_c_LOD2'],'periwinkle_plant':['periwinkle_plant_01_LOD3','periwinkle_plant_02_LOD3'],'trashbag':['trashbag'],'cement_bag':['cement_bag'],'portable_generator':['portable_generator'],'fire_hydrant':['fire_hydrant'],'dry_branches_medium_01':['dry_branches_medium_01_a','dry_branches_medium_01_c'],'tree_stump_01':['tree_stump_01']}
    for a,names in want.items():
        f = f'{A}/models/{a}/{a}.blend'
        with bpy.data.libraries.load(f) as (src,dst): dst.objects = names if names else [n for n in src.objects if ('LOD0' in n and 'medium' in n) or 'bermuda' in n or 'covered_car' in n]
        for o in dst.objects:
            if o and o.type == 'MESH': o.modifiers.clear(); PL[o.name] = o.data
def is_leaf(m): return m and ('leaves' in m.name or '_twig' in m.name or m.name in ('shrub_02','didelta_spinosa','shrub_01','shrub_03','shrub_04','periwinkle_plant'))
def leaf_variant(m, kind):
    nm = f'{m.name}__{kind}'
    if nm in bpy.data.materials: return bpy.data.materials[nm]
    c = m.copy(); c.name = nm; nt = c.node_tree
    for b in [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED' or (n.type == 'GROUP' and 'Diffuse' in n.inputs)]:
        i = b.inputs['Base Color' if b.type == 'BSDF_PRINCIPLED' else 'Diffuse']; src = i.links[0].from_socket if i.links else None
        hs = nt.nodes.new('ShaderNodeHueSaturation'); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        if src: nt.links.new(src,hs.inputs['Color'])
        else: hs.inputs['Color'].default_value = i.default_value
        bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(hs.outputs[0],bw.inputs[0]); mr = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(bw.outputs[0],mr.inputs[0])
        ra,rb,sat,val,f = {'scorch':((.018,.013,.009),(.118,.080,.052),1,1,1.),'char':((.010,.009,.008),(.06,.055,.05),1,1,1.),'live':((0,0,0),(1,1,1),.78,.95,0.),'olive':((0,0,0),(1,1,1),.55,.62,0.),'lawn':((.028,.052,.010),(.17,.25,.06),1,1,.8),'bloom':((.03,.035,.012),(.26,.022,.10),1,1,.75),'hedge':((.006,.014,.004),(.075,.125,.032),1,1,.75),'dry':((.10,.07,.03),(.42,.32,.16),1,1,.6)}[kind]
        mr.color_ramp.elements[0].color = (*ra,1); mr.color_ramp.elements[1].color = (*rb,1); mr.color_ramp.elements[1].position = .35; hs.inputs['Saturation'].default_value = sat; hs.inputs['Value'].default_value = val
        mx.inputs[0].default_value = f; nt.links.new(hs.outputs[0],mx.inputs[6]); nt.links.new(mr.outputs[0],mx.inputs[7]); nt.links.new(mx.outputs[2],i)
        # object level random hue so instances differ
        oi = nt.nodes.new('ShaderNodeObjectInfo'); mrr = nt.nodes.new('ShaderNodeMapRange'); mrr.inputs[3].default_value = val*.75; mrr.inputs[4].default_value = val*1.2; nt.links.new(oi.outputs['Random'],mrr.inputs[0]); nt.links.new(mrr.outputs[0],hs.inputs['Value'])
    return c
def variant(me, kind):
    """mesh copy with swapped leaf materials; 'bare' drops the leaves"""
    nm = f'{me.name}__{kind}'
    if nm in bpy.data.meshes: return bpy.data.meshes[nm]
    if kind == 'bare':
        mi = np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('material_index',mi); leaf = [i for i,m in enumerate(me.materials) if is_leaf(m)]
        ls = np.empty(len(me.polygons),np.int32); lt = np.empty(len(me.polygons),np.int32); me.polygons.foreach_get('loop_start',ls); me.polygons.foreach_get('loop_total',lt); lv = np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',lv); co = np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co = co.reshape(-1,3)
        keep = ~np.isin(mi,leaf); li = np.repeat(keep,lt); lv2 = lv[li]; used,inv = np.unique(lv2,return_inverse=True)
        m2 = bpy.data.meshes.new(nm); m2.vertices.add(len(used)); m2.vertices.foreach_set('co',co[used].ravel()); m2.loops.add(len(lv2)); m2.loops.foreach_set('vertex_index',inv.astype(np.int32)); l2 = lt[keep]; m2.polygons.add(len(l2)); m2.polygons.foreach_set('loop_start',np.r_[0,np.cumsum(l2)[:-1]].astype(np.int32)); m2.update(calc_edges=True); m2.materials.append(mats.MAT['char']); a = m2.attributes.new('uvw','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',co[used].ravel()); return m2
    m2 = me.copy(); m2.name = nm
    for i,m in enumerate(m2.materials):
        if m is None: continue
        if is_leaf(m) or 'twig' in m.name or 'branches' in m.name and kind not in ('scorch','char'): m2.materials[i] = leaf_variant(m,kind)
        elif kind in ('scorch','char'): m2.materials[i] = mats.MAT['char']
    return m2

def palm_mesh(seed, h):
    r = rng(seed); mb = MB(); n = 26; zz = np.linspace(0,h,n); lean = r.normal(0,.5,2); cx = lean[0]*(zz/h)**2; cy = lean[1]*(zz/h)**2; k = 14; t = np.linspace(0,2*np.pi,k); X = np.zeros((n,k,3)); U = np.zeros((n,k,2))
    for i in range(n):
        rad = .20+.16*math.exp(-zz[i]*1.2)+.012*math.sin(i*9); X[i] = np.c_[cx[i]+rad*np.cos(t),cy[i]+rad*np.sin(t),np.full(k,zz[i])]; U[i] = np.c_[t*.3,np.full(k,zz[i])]
    mb.grid(X,u=U); tr = mb.mesh(f'ptr{seed}',mats.MAT['palmtrunk'],True)
    mb = MB(); top = np.array([cx[-1],cy[-1],h])
    nF = 46
    for f in range(nF):
        q = f/nF; az = f*2.399+r.normal(0,.2); el = 1.35-2.5*q+r.normal(0,.1); dead = float(q > .62); Lp = r.uniform(.8,1.15)*(1 if not dead else .8); R = r.uniform(.8,1.05)
        d = np.array([math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)]); sd = np.array([-math.sin(az),math.cos(az),0]); nn = np.cross(sd,d)*-1; base = top+np.array([0,0,-.9*max(0,q-.5)]); hub = base+d*Lp; mb.beams([base],[hub],.03,.02,c=(dead,)*3)
        m = 22; an = np.linspace(-1.75,1.75,m+1)
        for j in range(m):
            a0,a1 = an[j],an[j+1]; am = (a0+a1)/2; rr = R*(1-.22*abs(am)/1.75)*r.uniform(.88,1.08); dd = lambda a,l,dr: hub+(d*math.cos(a)+sd*math.sin(a))*l+np.array([0,0,-dr])
            droop = rr*rr*(.22+.25*dead)*r.uniform(.7,1.3); p = [hub, dd(a0,rr*.55,droop*.25)+nn*.02, dd(am,rr*.6,droop*.28)-nn*.03, dd(a1,rr*.55,droop*.25)+nn*.02, dd(am,rr,droop)]
            mb.add(p,t=[[0,1,2],[0,2,3],[1,4,2],[2,4,3]],c=(dead,)*3)
    return tr, mb.mesh(f'pcr{seed}',mats.MAT['palmleaf'],False)

def cam_clear(p):
    return min(math.hypot(p[0]-c[0],p[1]-c[1]) for c in (camera_at(q/30)[0] for q in range(31)))
def tree(me_key, p, scale, rz, t_on, burned, live='live', t_cut=None, stays=False):
    if cam_clear(p) < 8.5: return
    """burned tree until cut, then a new one grows; or the same tree recovers leaf"""
    base = PL[me_key]; Mx = Matrix.Translation(p) @ Matrix.Rotation(rz,4,'Z')
    if burned:
        o = obj('tb', variant(base,burned), S.collection, Mx @ Matrix.Scale(scale,4)); vis(o,-1,t_cut)
    o = obj('tl', variant(base,live), S.collection, Mx @ Matrix.Scale(scale,4))
    if t_on is not None:
        vis(o,t_on); grow(o,(lambda t0: (lambda t: .25+.75*float(smooth(t0,t0+.17,t))))(t_on), Mx @ Matrix.Scale(scale,4))

def scatter(name, pts, sizes, child_me, r, normal_tilt=.1):
    """face instancing: a triangle per plant"""
    n = len(pts); a = r.random(n)*2*np.pi; V = np.zeros((n,4,3)); h = sizes/2
    for k,(sx,sy) in enumerate(((-1,-1),(1,-1),(1,1),(-1,1))):
        V[:,k,0] = pts[:,0]+(np.cos(a)*sx-np.sin(a)*sy)*h; V[:,k,1] = pts[:,1]+(np.sin(a)*sx+np.cos(a)*sy)*h; V[:,k,2] = pts[:,2]
    me = bpy.data.meshes.new(name); me.from_pydata(V.reshape(-1,3).tolist(),[],np.arange(4*n).reshape(-1,4).tolist()); o = obj(name,me); o.instance_type = 'FACES'; o.use_instance_faces_scale = True; o.instance_faces_scale = 1.; o.show_instancer_for_render = False
    c = bpy.data.objects.new(name+'_c',child_me); S.collection.objects.link(c); c.parent = o; return o,c

def clump(names, n, size, seed, name, mat_kind=None, scale=1.):
    """join several small plants into one clump mesh"""
    r = rng(seed); bmv=[]; import bmesh
    bm = bmesh.new(); 
    for i in range(n):
        me = PL[names[int(r.integers(len(names)))]]; t = bpy.data.meshes.new('t'); tmp = me.copy(); 
        tmp.transform(Matrix.Translation((r.uniform(-size,size),r.uniform(-size,size),-.005)) @ Matrix.Rotation(r.random()*6.28,4,'Z') @ Matrix.Scale(scale*r.uniform(.7,1.25),4)); bm.from_mesh(tmp); bpy.data.meshes.remove(tmp)
    out = bpy.data.meshes.new(name); bm.to_mesh(out); bm.free(); out.materials.append(PL[names[0]].materials[0]); return out

def ball(names, n, rad, hgt, seed, name, scale, box=False):
    """a clipped shrub: leafy sprigs standing out of a rounded body, dense enough to have a dark inside"""
    import bmesh
    r = rng(seed); bm = bmesh.new()
    for i in range(n):
        q = r.normal(0,1,3); q /= np.linalg.norm(q); q[2] = abs(q[2]); f = r.uniform(.55,.95); pos = q*[rad,rad,hgt]*f
        if box: m_ = np.max(np.abs(q)); pos = q/m_*[rad,rad,hgt]*r.uniform(.7,.95); pos[2] = min(pos[2],hgt*.9)
        tmp = PL[names[int(r.integers(len(names)))]].copy(); d = Vector((q[0],q[1],q[2]+.35)).normalized(); M = Matrix.Translation(pos*[1,1,.82]) @ d.to_track_quat('Z','Y').to_matrix().to_4x4() @ Matrix.Rotation(r.random()*6.28,4,'Z') @ Matrix.Scale(scale*r.uniform(.75,1.25),4); tmp.transform(M); bm.from_mesh(tmp); bpy.data.meshes.remove(tmp)
    out = bpy.data.meshes.new(name); bm.to_mesh(out); bm.free(); out.materials.append(PL[names[0]].materials[0]); PL[name] = out; return out
def place_list(L, pts): return np.array([tuple(L.MF @ Vector(p)) for p in pts])

def build_plants():
    r = rng(77); load_plants()
    ball(['shrub_04_c_LOD2','shrub_04_d_LOD2'],42,.52,.80,1,'hedgeA',1.35); ball(['shrub_03_a_LOD1','shrub_03_b_LOD1'],70,.55,.75,2,'hedgeB',1.0); ball(['shrub_01_a_LOD2','shrub_01_b_LOD2','shrub_01_c_LOD2'],90,.50,.62,3,'hedgeC',.9); ball(['periwinkle_plant_01_LOD3','periwinkle_plant_02_LOD3'],34,.45,.35,4,'ground',.8)
    trees = [('jacaranda_tree_LOD1',.42),('island_tree_01_LOD1',1.35),('island_tree_02_LOD1',1.7),('tree_small_02_LOD1',1.25)]
    for L in LOTS:
        rr = rng(L.idx+3000); W = lambda x,y,z=-.05: tuple(L.MF @ Vector((x,y,z)))
        spots = [(2.2,-7.6),(3.,6.5 if L.v != 'A' else 10.),(23.5,-7),(24.5,6),(27.5,0.5),(29.3,-9.2),(28.8,8.6),(21.2,9.6),(20.6,-9.7),(26.,-3.5)] if not L.far else [(2,-8),(21.5,5),(22.5,-6),(2.5,7.5)]
        for k,(x,y) in enumerate(spots):
            if L.hero and k < 2: continue
            if L.idx == 0 and k == 1: continue
            if rr.random() < .12 and not L.hero: continue
            ti = int(rr.choice([0,1,2,3],p=[.14,.32,.30,.24])); key,sc = trees[ti]
            if k >= 5 and rr.random() < .30: key,sc = [('pine_tree_01_c_LOD2',.62),('pine_tree_01_b_LOD2',.66)][int(rr.integers(2))]
            if k >= 5 and rr.random() < .25: continue
            sc = sc; sc *= rr.uniform(.75,1.1); 
            burned = rr.choice(['bare','scorch'],p=[.62,.38]); on = .60+rr.uniform(-.03,.08)+L.goff
            if L.survivor: tree(key,W(x,y),sc*.9,rr.random()*6.28,None,None,'live'); continue
            tree(key,W(x,y),sc,rr.random()*6.28,on,burned,'live' if rr.random()<.6 else 'olive',t_cut=L.ct(rr.uniform(.04,.12)))
            # tree that is never replaced by the same stump: burned one is cut, new one grows
        # shrubs along the house and walls
        def line(n, fx, seed):
            q = rng(seed); out = [fx(q) for _ in range(n)]; return np.array([W(a,b,0) for a,b in out])
        if not L.far:
            bush = ['shrub_02_a_LOD1','searsia_lucida_c_LOD1','didelta_spinosa_medium_LOD2','othonna_cerarioides_c_LOD1','shrub_02_c_LOD1']
            V_ = house.VAR[L.v]; hp = []
            for (a,b,ops) in V_['walls']:
                a_ = np.array(a,float); b_ = np.array(b,float); Lw = np.linalg.norm(b_-a_); d_ = (b_-a_)/Lw; n_ = np.array([d_[1],-d_[0]])
                for s_ in np.arange(.5,Lw-.3,.62):
                    if any((o_[2] == 0 and o_[0]-.6 < s_ < o_[0]+o_[1]+.6) for o_ in ops): continue
                    if rr.random() < .12: continue
                    p_ = a_+d_*s_+n_*(.75+rr.uniform(-.06,.12)); 
                    if V_['porch'] and V_['porch']['x0']-.8 < p_[0] < V_['porch']['x1']+.2 and V_['porch']['y0']-.3 < p_[1] < V_['porch']['y1']+.3: continue
                    if any(q_['x0']-.35 < p_[0] < q_['x1']+.35 and q_['y0']-.35 < p_[1] < q_['y1']+.35 for q_ in V_['rects']): continue
                    hp.append((p_[0],p_[1],.0))
            if V_['porch']:
                for s_ in np.arange(V_['porch']['y0']+.1,V_['porch']['y1']-.6,.6): hp.append((V_['porch']['x0']-1.0,s_,0.))
            side_ = [(x_,(L.w-.75)*sg+rr.uniform(-.08,.08),0.) for sg in (-1,1) for x_ in np.arange(7.,L.D-.6,.72) if rr.random() < .90]; back_ = [(L.D-.9+rr.uniform(-.1,.1),y_,0.) for y_ in np.arange(-L.w+1,L.w-1,.75) if rr.random() < .9]
            front_ = [(1.15+rr.uniform(-.1,.1),y_,0.) for y_ in np.arange(-L.w+.9,L.w-.9,.68) if not any((o_[2] == 0 and min(abs(y_-(a[1]+o_[0])),abs(y_-(a[1]+o_[0]+o_[1]))) < 1.1 or (o_[2] == 0 and a[1]+o_[0]-1 < y_ < a[1]+o_[0]+o_[1]+1)) for (a,b,ops) in V_['walls'] for o_ in ops if a[0] == b[0] and a[0] < 12)]
            if L.idx%3 == 1: front_ = front_[:len(front_)//2]
            rows = [('hedgeA',hp[::2],(.80,1.15)),('hedgeB',hp[1::2],(.70,1.05)),('hedgeC',front_,(.75,1.05)),('hedgeA',side_,(1.2,1.9)),('hedgeB',back_,(1.3,2.1)),('ground',[(p_[0]+(rr.uniform(-.2,.7) if False else rr.uniform(-.15,.15))-.0,p_[1]+rr.uniform(-.2,.2),0.) for p_ in front_],(.8,1.2))]
            for j_,(nm_,pl_,(s0_,s1_)) in enumerate(rows):
                if len(pl_) < 2: continue
                pts = place_list(L,pl_); o,c = scatter(f'{L.name}_h{j_}',pts,rr.uniform(s0_,s1_,len(pts)),variant(PL[nm_],'bloom' if (j_ == 5 and L.idx%2 and not L.hero) else ('olive' if (j_+L.idx)%4 == 3 else 'hedge')),rr)
                if not L.survivor:
                    ifs(o,(lambda t0: (lambda t: max(.001,float(smooth(t0,t0+.16,t)))))(.60+.018*j_+L.goff))
                    # what the old hedge looks like after the fire: bare sticks and brown remnants with gaps
                    k_ = rr.random(len(pts)) < (.60 if j_ < 3 else .78); kk = rr.choice(['char','scorch'],p=[.6,.4])
                    if k_.sum() > 1: o,c = scatter(f'{L.name}_hb{j_}',pts[k_],rr.uniform(s0_*.65,s1_*.95,int(k_.sum())),variant(PL['searsia_lucida_c_LOD1' if j_%2 else 'searsia_burchellii_medium_LOD1'],kk),rr); vis(c,-1,L.ct(.06+.02*(j_%3)))
            for j,key in enumerate(bush):
                pts = line(16, lambda q: (q.uniform(19.5,29.),q.uniform(-L.w+1.2,L.w-1.2)) if q.random() < .75 else (q.uniform(8,28),(L.w-1.5)*q.choice([-1,1])), L.idx*31+j)
                o,c = scatter(f'{L.name}_b{j}', pts, rr.uniform(.6,1.35,len(pts)), variant(PL[key],'live' if j in (0,4) else 'olive'), rr)
                if not L.survivor: ifs(o,(lambda t0: (lambda t: max(.001,float(smooth(t0,t0+.16,t)))))(.60+.02*j+L.goff))
                if not L.survivor:
                    o,c = scatter(f'{L.name}_bb{j}', pts, rr.uniform(.5,1.3,len(pts)), variant(PL[key],rr.choice(['char','scorch'])), rr); vis(c,-1,L.ct(.08))
            # lawn blades close to camera
            if L.M.translation.y < 75:
                if 'lawn' not in PL: PL['lawn'] = clump([k for k in PL if k.startswith('grass_bermuda_01_medium') or k.startswith('grass_bermuda_01_large')],170,.5,9,'lawnclump',scale=.8); PL['tuft'] = clump([k for k in PL if k.startswith('grass_medium_01') and 'tiny' not in k],16,.35,10,'tuftclump',scale=1.0)
                n = 1500; x = np.r_[rr.uniform(.6,9,n),rr.uniform(8,30,n)]; y = rr.uniform(-L.w+1.2,L.w-1.2,len(x)); V = house.VAR[L.v]; ok = fbm(x*.35+L.idx,y*.35,L.idx+3,4) > .13
                for q in V['rects']: ok &= ~((x > q['x0']-.7)&(x < q['x1']+.7)&(y > q['y0']-.7)&(y < q['y1']+.7))
                for (a,b,ops) in V['walls']:
                    for o_ in ops:
                        if o_[4] == 'garage': ok &= ~((x < a[0])&(y > a[1]+o_[0]-.8)&(y < a[1]+o_[0]+o_[1]+.8))
                        if o_[4] == 'door': ok &= ~((x < a[0])&(abs(y-a[1]-o_[0]-.5) < 1.2))
                pts = np.array([W(a,b,.0) for a,b in zip(x[ok],y[ok])])
                o,c = scatter(f'{L.name}_lawn', pts, rr.uniform(.7,1.1,len(pts)), variant(PL['lawn'],'lawn'), rr)
                if not L.survivor: ifs(o,(lambda t0: (lambda t: max(.001,float(smooth(t0,t0+.14,t)))))(.63+L.goff))
    for L in LOTS:
        if L.far or L.M.translation.y > 110: continue
        rr = rng(L.idx+6100); n = 520; x = rr.uniform(.5,L.D-.5,n); y = rr.uniform(-L.w+.6,L.w-.6,n); ok = fbm(x*.4+L.idx,y*.4,L.idx+61,4) > .46
        for q in house.VAR[L.v]['rects']: ok &= ~((x > q['x0']-1)&(x < q['x1']+1)&(y > q['y0']-1)&(y < q['y1']+1))
        pts = place_list(L,np.c_[x[ok],y[ok],x[ok]*0+.01])
        for b,(key,kd) in enumerate((('tuft','dry'),('tuft','char'),('dry_branches_medium_01_a','char'),('dry_branches_medium_01_c','char'))):
            if key not in PL: continue
            q_ = pts[b::4]; 
            if len(q_) < 2 or L.survivor: continue
            o,c = scatter(f'{L.name}_lit{b}',q_,rr.uniform(.5,1.1,len(q_))*(.8 if b < 2 else 1.3),variant(PL[key],kd) if b < 2 else PL[key],rr); vis(c,-1,L.ct(.07))
    for sd in (-1,1):
        n = 2600; y = r.uniform(-5,90,n); o_ = r.uniform(5.3,6.25,n)*sd; tx_,ty_ = tang(y); pts = np.c_[xc(y)+ty_*o_, y-tx_*o_, zs(y)+.13]; o,c = scatter(f'park_l{sd}', pts, r.uniform(.5,.9,n), variant(PL['lawn'],'lawn'), r); ifs(o,lambda t: max(.001,float(smooth(.52,.72,t))))
    n = 60000; x = r.uniform(40,170,n); y = r.uniform(-10,190,n); d = side(x,y); ok = (d > 41)&(fbm(x*.09,y*.09,66,5) > .42); pts = np.c_[x[ok],y[ok],ground(x[ok],y[ok])-.05]; h_ = np.arange(len(pts))%3
    for b,(key,k_) in enumerate((('tuft','dry'),('tuft','olive'),('wild_rooibos_bush_a_LOD1','olive'))): o,c = scatter(f'cover{b}', pts[h_ == b], r.uniform(1.2,2.6,int((h_ == b).sum())), variant(PL[key],k_), r); ifs(o,(lambda t0: (lambda t: max(.001,float(smooth(t0,t0+.3,t)))))(.38+.06*b))
    # wild hillside and canyon: burned skeletons first, green chaparral later
    nc = 5200; cx_ = r.uniform(-330,300,nc); cy_ = r.uniform(-20,420,nc); kc = r.random(nc) < smooth(.36,.62,fbm(cx_*.022,cy_*.022,57,4)); cx_=cx_[kc]; cy_=cy_[kc]; nc = len(cx_); m_ = np.clip(r.lognormal(1.9,.75,nc).astype(int),1,40); rep_ = np.repeat(np.arange(nc),m_); sp_ = r.uniform(1.0,5.5,nc)[rep_]; x = np.r_[cx_[rep_]+r.normal(0,1,len(rep_))*sp_,r.uniform(-330,300,9000)]; y = np.r_[cy_[rep_]+r.normal(0,1,len(rep_))*sp_,r.uniform(-20,420,9000)]; n = len(x); d = side(x,y); ok = ((d > 41)|(d < -41)|(y > 178)); x=x[ok]; y=y[ok]
    dens = fbm(x*.03,y*.03,55,6); ok = dens > .34; x=x[ok]; y=y[ok]; z = ground(x,y)-.1; pts = np.c_[x,y,z]; near = np.array([min([1e9]+[math.hypot(L.M.translation.x+ (L.M@Vector((12,0,0))).x-L.M.translation.x-a, (L.M@Vector((12,0,0))).y-b) for L in LOTS if L.far]) for a,b in zip(x,y)]) if len(x) else []; pts = pts[near > 15]
    keys = ['searsia_burchellii_medium_LOD1','searsia_lucida_c_LOD1','shrub_02_a_LOD1','searsia_burchellii_large_LOD2','wild_rooibos_bush_a_LOD1','shrub_02_c_LOD1']
    idx = r.choice(len(keys),len(pts),p=[.2,.2,.2,.12,.13,.15]); sz = np.array([.8,1.1,1.5,.75,2.6,1.5])[idx]*np.clip(r.lognormal(-.12,.42,len(pts)),.3,2.2)
    for k,key in enumerate(keys):
        m = idx == k; 
        for b in range(2):
            mm = m & (np.arange(len(pts))%2 == b); o,c = scatter(f'hill{k}{b}', pts[mm], sz[mm], variant(PL[key],'olive' if b else 'live'), r); t0 = .36+.07*b+.02*k; ifs(o,(lambda t0: (lambda t: max(.001,float(smooth(t0,t0+.34,t)))))(t0))
        bm_ = m & (r.random(len(pts)) < .62); o,c = scatter(f'hillb{k}', pts[bm_], sz[bm_]*.8, variant(PL[key],('char','scorch','char','char','scorch','char')[k]), r); vis(c,-1,.47+.025*k)
    # larger trees on slopes and among far lots: scorched, recovering
    cand = np.c_[r.uniform(-260,200,900),r.uniform(10,380,900)]; d = side(cand[:,0],cand[:,1]); cand = cand[(np.abs(d) > 40)|(cand[:,1] > 180)][:230]
    for (a,b) in cand:
        key,sc = (trees+[('pine_tree_01_c_LOD2',.7),('pine_tree_01_b_LOD2',.75)])[int(r.choice([0,1,2,3,4,5],p=[.16,.22,.2,.16,.13,.13]))]; tree(key,(a,b,float(ground(a,b))-.2),sc*r.uniform(.9,1.4),r.random()*6.28,.42+r.uniform(0,.18),r.choice(['bare','scorch'],p=[.5,.5]),r.choice(['live','olive']),t_cut=.46+r.uniform(0,.14))
    # palms survive, blackened, and green up
    P = [palm_mesh(400+i,h) for i,h in enumerate((11.5,13.5,16.))]
    spots = [(24.5,62,1),(31,66,2),(9,92,0),(-6,100,1),(41,50,2),(44,88,1),(-46,120,2),(-50,96,1),(12,135,2),(-24,168,1),(30,120,0),(-75,150,2),(-82,92,1),(60,120,2),(58,90,0),(-110,200,1),(0,200,2),(16,215,1),(-40,230,2)]
    for i,(x,y,k) in enumerate(spots):
        M = Matrix.Translation((x,y,float(ground(x,y))-.4)) @ Matrix.Rotation(i*1.7,4,'Z')
        for me in P[k]: obj('palm',me,S.collection,M)

def build_props():
    r = rng(123); mb = MB(); wr = MB(); tops = []
    for y in np.arange(36,172,34):
        tx,ty = tang(y); p = np.array([xc(y)-ty*5.8, y+tx*5.8, zs(y)]); t = np.linspace(0,2*np.pi,12); X = np.zeros((2,12,3)); h=10.2
        for j,(z,rad) in enumerate(((-.3,.16),(h,.11))): X[j] = np.c_[p[0]+rad*np.cos(t),p[1]+rad*np.sin(t),np.full(12,p[2]+z)]
        mb.grid(X); n = np.array([ty,-tx,0]); 
        for zc,wd in ((h-.5,1.15),(h-1.6,.8)):
            mb.beams([p+[0,0,zc]-n*wd],[p+[0,0,zc]+n*wd],.10,.12)
        tops.append([p+[0,0,h-.35]+n*o for o in (-1.05,-.45,.45,1.05)]+[p+[0,0,h-1.45]+n*.6,p+[0,0,h-2.6]+n*.15])
        for q in tops[-1][:4]: mb.beams([q-[0,0,.12]],[q],.06,.06)
    for a,b in zip(tops[:-1],tops[1:]):
        for i,(p,q) in enumerate(zip(a,b)):
            t = np.linspace(0,1,18)[:,None]; c = p+(q-p)*t; c[:,2] -= 4*(.55+.05*i)*(t*(1-t))[:,0]; wr.beams(c[:-1],c[1:],.018 if i < 4 else .04,.018 if i < 4 else .04)
    obj('poles',mb.mesh('poles',mats.MAT['polewood'],False)); obj('wires',wr.mesh('wires',mats.MAT['wire']))
    for y in (6,55,104,150):
        tx,ty = tang(y); p = (xc(y)+ty*5.75,y-tx*5.75,zs(y)+.1); o = obj('lamp',PL['street_lamp_01'],S.collection,Matrix.Translation(p) @ Matrix.Rotation(math.atan2(ty,-tx)+math.pi,4,'Z') @ Matrix.Scale(1.45,4))
    for y in (6,55,104,150):
        tx,ty = tang(y); p = (xc(y)+ty*5.75,y-tx*5.75,zs(y)+.1+1.45*3.25); mb = MB(); t = np.linspace(0,2*np.pi,10); X = np.zeros((4,10,3))
        for j,(zz_,rd) in enumerate(((-.16,.06),(-.05,.12),(.06,.12),(.16,.04))): X[j] = np.c_[rd*np.cos(t),rd*np.sin(t),np.full(10,zz_)]
        mb.grid(X,c=(3,3,3)); o = obj('lampglow',mb.mesh('lampglow',mats.MAT['glow'],True),S.collection,Matrix.Translation(p)); o['lit'] = 0.; prop(o,'lit',lambda t: 9.*float(smooth(.77,.81,t)))
    # construction clutter per lot: lumber stacks, portable toilet, dumpster, pallets of tile
    for L in LOTS:
        if L.survivor: continue
        q = rng(L.idx+8000); M = L.MF; t0 = L.b0; 
        if not L.far or q.random() < .6:
            mb = MB(); bx,by = q.uniform(2.2,4.2),q.uniform(-7.5,-4); 
            for k in range(6):
                for j in range(9): mb.beams([[bx+j*.1,by-2.2,.12+k*.045]],[[bx+j*.1,by+2.2+q.normal(0,.06),.12+k*.045]],.09,.038,c=(1+q.normal(0,.08),)*3,seed=k*9+j)
            o = obj('stack',mb.mesh('stack',mats.MAT['lumber']),S.collection,M); vis(o,t0+.02,t0+.22)
            mb = MB(); bx2 = q.uniform(2.5,5); 
            for k in range(14): mb.box((bx2,by+5,.1+k*.013),(bx2+1.22,by+7.44,.1+k*.013+.011),(1+q.normal(0,.04),)*3)
            o = obj('osbst',mb.mesh('osbst',mats.MAT['osb']),S.collection,M); vis(o,t0+.12,t0+.30)
        if False:
            mb = MB(); x,y = 1.5,q.uniform(-9,-8); mb.box((x,y,0),(x+1.1,y+1.1,2.1)); mb.box((x-.03,y-.03,2.1),(x+1.13,y+1.13,2.2),(1.8,1.8,1.8)); o = obj('loo',mb.mesh('loo',mats.MAT['blue']),S.collection,M); vis(o,t0-.03,L.b1-.02)
        if False:
            mb = MB(); x,y = -5.2,q.uniform(-6,-2); z = -1.1 if L.s > 0 else .4; mb.box((x,y,z),(x+2.2,y+5.5,z+.08)); mb.box((x,y,z),(x+.07,y+5.5,z+1.4)); mb.box((x+2.13,y,z),(x+2.2,y+5.5,z+1.4)); mb.box((x,y,z),(x+2.2,y+.07,z+1.4)); mb.box((x,y+5.43,z),(x+2.2,y+5.5,z+1.4)); o = obj('dump',mb.mesh('dump',mats.MAT['dumpster']),S.collection,M); vis(o,T_CLEAR[0]+L.off-.02,T_CLEAR[1]+.16)
        # straw wattles along the cleared lot edges (the real erosion rule after debris removal)
        if not L.far:
            q2 = rng(L.idx+8800); mb = MB(); t = np.linspace(0,2*np.pi,8)
            for (p0,p1) in (((.6,-L.w+.5),(.6,-1.)),((.6,3.2),(.6,L.w-.5)),((L.D-1,-L.w+.6),(L.D-1,L.w-.6)),((1.2,-L.w+.8),(L.D-2,-L.w+.8))):
                n = 30; u = np.linspace(0,1,n); px = p0[0]+(p1[0]-p0[0])*u+.22*(fbm(u*3,u*0+L.idx,3,2)-.5); py = p0[1]+(p1[1]-p0[1])*u+.22*(fbm(u*3,u*0+L.idx,5,2)-.5); X = np.zeros((n,8,3)); along = abs(p1[1]-p0[1]) > abs(p1[0]-p0[0])
                for i in range(n): X[i] = np.c_[px[i]+(.095*np.cos(t) if along else 0*t),py[i]+(0*t if along else .095*np.cos(t)),.03+.085*np.sin(t)+.012*math.sin(i*2.6+L.idx)]
                mb.grid(X,c=np.repeat(np.repeat((np.array([.235,.180,.108])*(.75+.5*fbm(u*40,u*0+L.idx,6,2))[:,None])[:,None],8,1),1,0))
            o = obj('wattle',mb.mesh('wattle',mats.MAT['debris'],True),S.collection,M); vis(o,L.ct(.08),.64+L.goff)
            # temporary chain link panels on the street side
            if q2.random() < .5:
                mb = MB(); ys_ = np.arange(-L.w+.3,L.w-.3,2.6); x0 = .35; top = 1.85
                for y0_ in ys_: mb.beams([[x0,y0_,0]],[[x0,y0_,top+.05]],.045,.045); mb.beams([[x0-.35,y0_,.03]],[[x0+.35,y0_,.03]],.2,.06)
                mb.beams([[x0,ys_[0],top]],[[x0,ys_[-1],top]],.035,.035); mb.beams([[x0,ys_[0],.12]],[[x0,ys_[-1],.12]],.03,.03)
                g_ = np.arange(ys_[0]-top,ys_[-1],.11); a_ = np.clip(g_,ys_[0],ys_[-1]); b_ = np.clip(g_+top,ys_[0],ys_[-1]); mb.beams(np.c_[g_*0+x0,a_,.12+(a_-g_)],np.c_[g_*0+x0,b_,.12+np.minimum(b_-g_,top-.12)],.006,.006); mb.beams(np.c_[g_*0+x0,a_,top-(a_-g_)],np.c_[g_*0+x0,b_,np.maximum(top-(b_-g_),.12)],.006,.006)
                o = obj('fence',mb.mesh('fence',mats.MAT['galv']),S.collection,M); vis(o,L.ct(-.02),.67+L.goff)
            # scaffold for the plaster crew
            if q2.random() < .65 or L.hero:
                mb = MB(); pk = MB(); V_ = house.VAR[L.v]
                for (a,b,ops) in V_['walls'][:2]+V_['walls'][-1:]:
                    A_ = np.array([*a,0.]); B_ = np.array([*b,0.]); Lw = np.linalg.norm(B_-A_)
                    if Lw < 4: continue
                    d_ = (B_-A_)/Lw; n_ = np.cross([0,0,1.],d_); nb = max(1,int(Lw/2.1))
                    for i in range(nb+1):
                        for o_ in (.55,1.35):
                            p_ = A_+d_*(i*Lw/nb)+n_*o_; mb.beams([p_],[p_+[0,0,3.3]],.045,.045)
                        mb.beams([A_+d_*(i*Lw/nb)+n_*.55+[0,0,1.9]],[A_+d_*(i*Lw/nb)+n_*1.35+[0,0,1.9]],.04,.04)
                        if i < nb: mb.beams([A_+d_*(i*Lw/nb)+n_*1.35+[0,0,.2]],[A_+d_*((i+1)*Lw/nb)+n_*1.35+[0,0,1.9]],.03,.03); mb.beams([A_+d_*(i*Lw/nb)+n_*1.35+[0,0,2.9]],[A_+d_*((i+1)*Lw/nb)+n_*1.35+[0,0,2.9]],.035,.035)
                    pk.beams([A_+n_*.75+[0,0,1.95],A_+n_*1.1+[0,0,1.95]],[B_+n_*.75+[0,0,1.95],B_+n_*1.1+[0,0,1.95]],.28,.05,c=(.8,.75,.7))
                ta = L.b0+(L.b1-L.b0)*.70; te = L.b0+(L.b1-L.b0)*.97; o = obj('scaf',mb.mesh('scaf',mats.MAT['galv']),S.collection,M); vis(o,ta,te); o = obj('scafp',pk.mesh('scafp',mats.MAT['lumber']),S.collection,M); vis(o,ta+.01,te)
            # tile pallets waiting, wheelbarrow-scale clutter, offcuts
            mb = MB(); of = MB()
            for k in range(int(q2.integers(2,5))):
                x_,y_ = q2.uniform(19.5,24),q2.uniform(-8,8)
                mb.box((x_-.05,y_-.05,-.1),(x_+1.05,y_+1.15,.12),(.35,.45,.5))
                for j in range(4): mb.box((x_,y_,.12+j*.26),(x_+1.,y_+1.1,.12+j*.26+.24),(q2.uniform(.75,1.1),)*3)
            o = obj('pallet',mb.mesh('pallet',mats.MAT['tile']),S.collection,M); o['roof'] = [1.,1.,1.,1.]; vis(o,L.b0+(L.b1-L.b0)*.42,L.b0+(L.b1-L.b0)*.86)
            n = 130; x_ = q2.uniform(2,24,n); y_ = q2.uniform(-L.w+2,L.w-2,n); th = q2.random(n)*6.28; ln = .08+.5*q2.random(n)**2; of.beams(np.c_[x_,y_,x_*0+.04],np.c_[x_+np.cos(th)*ln,y_+np.sin(th)*ln,x_*0+.05],.09,.038,seed=L.idx); o = obj('offcut',of.mesh('offcut',mats.MAT['lumber']),S.collection,M); vis(o,L.b0+.06,L.b1-.06)
        # soil piles while grading
        if q.random() < .7:
            u = np.linspace(-1,1,30); X,Y = np.meshgrid(u,u); Z = np.maximum(0,1-np.sqrt(X*X+Y*Y))*1.3*(.7+.6*fbm(X*2,Y*2,L.idx,4)); mb = MB(); mb.grid(np.stack([24+X*2.6,q.uniform(-4,4)+Y*2.2,Z-.05],-1)); o = obj('pile',mb.mesh('pile',mats.MAT['lot'],True),S.collection,M); o['u_soil']=1.; o['u_green']=0.; vis(o,L.ct(.05),L.b0+.10)
    cc = [k for k in PL if k.startswith('covered_car')]
    for L in LOTS:
        q = rng(L.idx+9000)
        if L.far or L.hero: continue
        for a in house.VAR[L.v]['walls']:
            for o_ in a[2]:
                if o_[4] != 'garage': continue
                yc = a[0][1]+o_[0]+o_[1]/2
                if False:
                    for k in cc:
                        me = PL[k]; nm = k+'_husk'
                        if nm not in bpy.data.meshes: m2 = me.copy(); m2.name = nm; m2.materials.clear(); m2.materials.append(mats.MAT['husk'])
                        if 'wheel' in k: continue
                        o = obj('husk',bpy.data.meshes[nm],S.collection,L.MF @ Matrix.Translation((1.2,yc+.6,.10)) @ Matrix.Rotation(math.pi/2+.15,4,'Z') @ Matrix.Diagonal((1,1,.86,1))); vis(o,-1,T_CLEAR[0]+.05+L.off)
                elif False:
                    for k in cc: o = obj('cov',PL[k],S.collection,L.MF @ Matrix.Translation((1.0,yc-.7,.12)) @ Matrix.Rotation(math.pi/2,4,'Z')); vis(o,.72) if not L.survivor else None
    # vehicles: burned shells on drives and at the kerb, crew trucks, then neighbours' cars
    def at_curb(y, sd, off=3.75, flip=False):
        tx,ty = tang(y); n = np.array([ty,-tx])*sd; z = float(zs(y))+.03; a = math.atan2(ty,tx)+(math.pi if flip else 0); pitch = math.atan(-.034)*(1 if not flip else -1)
        return Matrix.Translation((float(xc(y))+n[0]*off,y+n[1]*off,z)) @ Matrix.Rotation(a+math.pi,4,'Z') @ Matrix.Rotation(pitch,4,'Y')
    def on_drive(L, dx=3.6, side=0., yaw=0., flip=False):
        for a in house.VAR[L.v]['walls']:
            for o_ in a[2]:
                if o_[4] == 'garage':
                    yc = a[0][1]+o_[0]+o_[1]/2+side; xg = a[0][0]; sgn = np.sign(L.MF.determinant()); ML = L.M; yl = yc*sgn; wp = ML @ Vector((0,yl,0)); z0 = float(zs(wp.y))+.17-ML.translation.z; xx = xg-dx; tt = np.clip(xx/xg,0,1); zz = z0+(.13-z0)*(tt*tt*(3-2*tt)); sl = math.atan((.13-z0)/xg)
                    return ML @ Matrix.Translation((xx,yl,zz+.02)) @ Matrix.Rotation(math.pi if flip else 0,4,'Z') @ Matrix.Rotation(yaw,4,'Z') @ Matrix.Rotation(-sl*(1 if not flip else -1),4,'Y')
    def show(objs,t0,t1):
        if objs and cam_clear(objs[0].matrix_world.translation) < 46:
            for o in objs: bpy.data.objects.remove(o)
            return
        for o in objs: vis(o,t0,t1)
    for i,(y,sd,kd,fl) in enumerate(((52.,1,'sedan',1),(58.5,1,'suv',0),(73.,-1,'pickup',1),(95.,1,'sedan',0),(121.,-1,'sedan',0))): show(detail.put_vehicle(S,kd,at_curb(y,sd,3.85+.1*(i%3),fl) @ Matrix.Rotation(.02*(i%3-1),4,'Z'),True,seed=i),-1,T_CLEAR[0]+.02+.012*i)
    for L in LOTS:
        q = rng(L.idx+9100)
        if L.far: continue
        if not L.survivor and L.s < 0 and q.random() < .85: show(detail.put_vehicle(S,q.choice(['sedan','suv','pickup']),on_drive(L,3.4+q.uniform(-.5,.4),q.uniform(-.5,.5),q.normal(0,.05)),True,seed=int(q.integers(4))),-1,L.ct(.06))
        if L.s > 0 or L.survivor: continue
        if  q.random() < .7: show(detail.put_vehicle(S,q.choice(['sedan','suv']),on_drive(L,3.1,q.uniform(-.8,.8),q.normal(0,.03)),False,q.choice(['carwhite','cardark','carsilver','carblue','carred'],p=[.3,.28,.25,.12,.05])),.77+q.uniform(0,.05),9)
    W_ = [(31.,1,'pickup','carwhite',0,.25,.44),(61.,-1,'van','carwhite',1,.30,.56),(50.5,1,'pickup','cardark',0,.33,.52),(73.,-1,'pickup','carwhite',1,.24,.58),(76.,1,'van','carwhite',0,.36,.64),(84.,1,'pickup','carsilver',0,.28,.49),(98.,-1,'pickup','carwhite',1,.29,.66),(107.,1,'van','cardark',0,.31,.60),(118.,1,'pickup','carwhite',1,.26,.55),(37.,1,'van','carwhite',0,.47,.66),(64.,1,'pickup','carwhite',0,.55,.70),(90.,-1,'van','carwhite',1,.5,.7),(132.,-1,'pickup','carred',1,.3,.6),
          (63.,1,'sedan','carsilver',0,.78,9),(88.,-1,'suv','cardark',1,.79,9),(112.,1,'sedan','carwhite',0,.77,9)]
    for i,(y,sd,kd,pt,fl,t0,t1) in enumerate(W_): show(detail.put_vehicle(S,kd,at_curb(y,sd,3.8+.12*(i%3),fl) @ Matrix.Rotation(.015*(i%3-1),4,'Z'),False,pt),t0,t1)
    # green windscreen on fences, blue tarps, plastic wrap, bags, spoil
    for L in LOTS:
        if L.survivor or L.far: continue
        q = rng(L.idx+9500); M = L.MF
        if q.random() < .6:
            u = np.linspace(0,1,150); y_ = -L.w+.3+u*(2*L.w-.6); v = np.linspace(0,1,12); U,Vv = np.meshgrid(u,v); X = np.stack([.30+.07*(fbm(U*14,Vv*2,L.idx,3)-.5)*np.sin(Vv*np.pi),-L.w+.3+U*(2*L.w-.6),.08+Vv*1.72-.05*np.sin(U*60)**2*Vv],-1); gap = fbm(u*5+L.idx,u*0,L.idx+3,2) > .33; gi = [i for (i,g_) in enumerate(gap[:-1])]
            idx = np.arange(12*150).reshape(12,150); qd = np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1); yy_ = y_[:-1]; keep = gap[:-1].copy()
            for (a,b,ops) in house.VAR[L.v]['walls']:
                for o_ in ops:
                    if o_[4] == 'garage': keep &= ~((yy_ > a[1]+o_[0]-.4)&(yy_ < a[1]+o_[0]+o_[1]+.4))
            mb = MB(); mb.add(X.reshape(-1,3),q=qd[:,keep]); o = obj('screen',mb.mesh('screen',mats.MAT['screen'],True),S.collection,M); vis(o,L.ct(0.),.64+L.goff)
        for k in range(int(q.integers(0,2))):
            x0,y0 = (q.uniform(19.5,27),q.uniform(-8,8)); u,v = np.meshgrid(np.linspace(-.5,.5,26),np.linspace(-.5,.5,20)); a,b = q.uniform(1.2,2.6),q.uniform(.9,1.9); Z = .06+q.uniform(.25,.75)*np.clip(1.25-np.maximum(abs(u),abs(v))*2.5,0,1)**.5*(1+.3*fbm(u*4,v*4,k,3))+.05*fbm(u*9,v*9,k+3,3); mb = MB(); mb.grid(np.stack([x0+u*a+.1*fbm(v*5,u*0,k,2),y0+v*b+.1*fbm(u*5,v*0,k+1,2),Z],-1)); o = obj('tarp',mb.mesh('tarp',mats.MAT[q.choice(['tarp','plastic','screen'],p=[.25,.0,.75])],True),S.collection,M); vis(o,L.b0+q.uniform(-.02,.08),L.b1-q.uniform(.03,.2))
        for k in range(int(q.integers(0,2))):
            x0,y0 = q.uniform(2,6),q.uniform(-9,9); u = np.linspace(-1,1,26); X,Y = np.meshgrid(u,u); R_ = np.sqrt(X*X+Y*Y); Z = np.maximum(0,1-R_*(1+.25*fbm(X*2,Y*2,k,3)))*q.uniform(.5,1.1); sc = q.uniform(.8,1.5); mb = MB(); mb.grid(np.stack([x0+X*sc,y0+Y*sc,Z-.04],-1)); o = obj('spoil',mb.mesh('spoil',mats.MAT['lot'],True),S.collection,M); o['u_soil'] = 1.; o['u_green'] = 0.; vis(o,L.ct(.12),L.b0+(L.b1-L.b0)*.7)
        if L.idx in (0,1,2):
            z_ = .04; spots = {1:(4.6,-5.9),0:(5.2,6.5),2:(4.6,3.)}[L.idx]
            for k in range(4): o = obj('bag',PL['trashbag'],S.collection,M @ Matrix.Translation((2.2+q.uniform(-.7,.7),8.2+q.uniform(-.8,.8),z_)) @ Matrix.Rotation(q.random()*6,4,'Z') @ Matrix.Scale(q.uniform(.8,1.1),4)); vis(o,9+0*q.uniform(.3,.6),9.1)     # bags read as boulders this close, kept out (the draw keeps the random order)
            mb = MB()
            for hx_,hy_ in ((6.2,-7.4),(6.2,-5.6)):
                for sy_ in (-.35,.35):
                    for sx_ in (-.28,.28): mb.beams([[hx_+sx_,hy_+sy_,0]],[[hx_,hy_+sy_*.9,.78]],.038,.09,c=(.9,.85,.8))
                mb.beams([[hx_,hy_-.5,.80]],[[hx_,hy_+.5,.80]],.09,.09)
            mb.beams([[6.1,-8.4,.87]],[[6.15,-4.5,.87]],.24,.038); mb.beams([[6.35,-8.1,.87]],[[6.3,-4.9,.87]],.14,.038)
            o = obj('horse',mb.mesh('horse',mats.MAT['lumber']),S.collection,M); vis(o,L.b0+(L.b1-L.b0)*.18,L.b0+(L.b1-L.b0)*.72)
            mb = MB()
            for k in range(60):
                i_,j_,l_ = k%5,(k//5)%3,k//15
                if l_ == 3 and q.random() < .5: continue
                mb.boxes([[9.6+i_*.41,-10.0+j_*.21,.12+l_*.2]],[np.diag([.195,.095,.095])],(.62*q.uniform(.85,1.1),)*3,seed=k)
            o = obj('blk',mb.mesh('blk',mats.MAT['newconcrete']),S.collection,M); vis(o,L.ct(.13),L.b0+(L.b1-L.b0)*.3)
        for key,nn,sc in ():
            for k in range(nn): o = obj(key,PL[key],S.collection,M @ Matrix.Translation((q.uniform(2,6),q.uniform(-7,7),.05)) @ Matrix.Rotation(q.random()*6.28,4,'Z') @ Matrix.Scale(sc,4)); vis(o,L.b0+.05,L.b1-.05)
        # wall-top debris: random lumber thrown down, cut studs leaning
        of = MB(); npl = int(q.integers(2,5))
        for k in range(npl):
            n = int(q.integers(3,11)); a0 = q.random()*3.14; px,py = (q.uniform(1.8,4.2),q.uniform(-L.w+2,L.w-2)) if q.random() < .5 else (q.uniform(19.5,27),q.uniform(-L.w+2,L.w-2)); sp = q.uniform(.12,.55); th = a0+q.normal(0,q.choice([.04,.12,.5],p=[.5,.35,.15]),n); ln = q.choice([2.4,3.,3.6,4.8])*np.where(q.random(n) < .7,1,q.uniform(.3,.8,n)); x_ = px+q.normal(0,sp,n); y_ = py+q.normal(0,sp,n); z_ = .05+.04*np.arange(n)*q.uniform(.2,.6); v = np.clip(q.normal(.92,.14,n),.5,1.25); dx,dy = np.cos(th)*ln/2,np.sin(th)*ln/2
            of.beams(np.c_[x_-dx,y_-dy,z_],np.c_[x_+dx,y_+dy,z_+.03*q.random(n)],q.choice([.09,.14]),.038,c=np.c_[v,v*.97,v*.92],seed=L.idx*7+k)
        o = obj('loose',of.mesh('loose',mats.MAT['lumber']),S.collection,M); a_ = q.uniform(.02,.12); vis(o,L.b0+(L.b1-L.b0)*a_,L.b0+(L.b1-L.b0)*q.uniform(.5,.8))
    for y in (21.,71.,126.):
        tx,ty = tang(y); obj('hyd',PL['fire_hydrant'],S.collection,Matrix.Translation((xc(y)+ty*5.6,y-tx*5.6,zs(y)+.12)))
    # manhole lids and utility cuts on the road
    mb = MB()
    for y,o_ in ((2,.8),(33,-.9),(64,.7),(97,-.6),(130,.8)):
        a = np.linspace(0,2*np.pi,24); tx,ty = tang(y); c0 = np.array([xc(y)+ty*o_,y-tx*o_]); mb.add(np.r_[[[c0[0],c0[1],zs(y)+.112]],np.c_[c0[0]+.38*np.cos(a),c0[1]+.38*np.sin(a),zs(c0[1]+.38*np.sin(a))+.110]],t=[[0,k,k+1] for k in range(1,24)])
    # pools
    for i in (2,5,9):
        if i < len(LOTS):
            L = LOTS[i]; mb = MB(); t = np.linspace(0,2*np.pi,40); R = 1+.25*np.cos(2*t+.6); P = np.c_[24.5+2.2*R*np.cos(t),3.6*R*np.sin(t),np.full(40,.03)]; mb.add(np.r_[[[24.5,0,.03]],P],t=[[0,k,k+1] for k in range(1,40)]); obj('pool',mb.mesh('pool',mats.MAT['pool']),S.collection,L.M); mb = MB(); Q = P.copy(); Q[:,:2] = (P[:,:2]-[24.5,0])*1.14+[24.5,0]; mb.grid(np.stack([P+[0,0,.05],Q+[0,0,.05]])); obj('cope',mb.mesh('cope',mats.MAT['concrete']),S.collection,L.M)

# ---------- light, sky, camera ----------
def build_world():
    w = bpy.data.worlds.new('W'); S.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputWorld'); tc = nt.nodes.new('ShaderNodeTexCoord'); prev = None
    def nd(t, **k):
        x = nt.nodes.new(t)
        for a_,b_ in k.items(): setattr(x,a_,b_)
        return x
    def put(v, sock): nt.links.new(v,sock) if hasattr(v,'links') else setattr(sock,'default_value',v)
    def mth(op,a_,b_=0.,c_=0.):
        m = nd('ShaderNodeMath',operation=op)
        for k,v in enumerate((a_,b_,c_)): put(v,m.inputs[k])
        return m.outputs[0]
    def val(name): x = nd('ShaderNodeValue'); x.name = name; return x.outputs[0]
    def stepf(x,a_,b_):
        m = nd('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP'); put(x,m.inputs[0]); m.inputs[1].default_value = a_; m.inputs[2].default_value = b_; return m.outputs[0]
    def cmix(f,a_,b_,mode='MIX'):
        m = nd('ShaderNodeMix',data_type='RGBA',blend_type=mode); put(f,m.inputs[0]); put(a_,m.inputs[6]); put(b_,m.inputs[7]); return m.outputs[2]
    def scale(c_,k_):
        m = nd('ShaderNodeVectorMath',operation='SCALE'); put(c_,m.inputs[0]); put(k_,m.inputs['Scale']); return m.outputs[0]
    gen = tc.outputs['Generated']; sx = nd('ShaderNodeSeparateXYZ'); put(gen,sx.inputs[0]); el = mth('MAXIMUM',sx.outputs[2],0.); cols = []
    for i,(h) in enumerate(('quarry_04_puresky','kloofendal_48d_partly_cloudy_puresky','belfast_sunset_puresky')):
        mp = nd('ShaderNodeMapping'); mp.name = f'map{i}'; put(gen,mp.inputs[0]); e = nd('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{A}/hdri/{h}.hdr'); put(mp.outputs[0],e.inputs[0]); hs = nd('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = (.22,1.0,1.)[i]; put(e.outputs[0],hs.inputs['Color']); cols.append(hs.outputs[0])
    flat = nd('ShaderNodeMapping'); flat.inputs['Scale'].default_value = (1.,1.,2.6); flat.name = 'mapn'; put(gen,flat.inputs[0]); nz = nd('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 6.; put(flat.outputs[0],nz.inputs['Vector'])
    part = stepf(mth('ADD',mth('MULTIPLY',val('p01'),1.9),mth('MULTIPLY',nz.outputs[0],-1.)),-.10,.55)
    climb = stepf(mth('ADD',mth('MULTIPLY',val('p12'),1.55),mth('MULTIPLY',mth('ADD',el,mth('MULTIPLY',nz.outputs[0],.22)),-1.)),-.12,.42)
    both = []
    for k in 'lc':   # l lights the scene, c is what the lens sees (held back like a graduated filter)
        a_ = [scale(cols[i],val(f's{k}{i}')) for i in range(3)]; both.append(cmix(climb,cmix(part,a_[0],a_[1]),a_[2]))
    bl = nd('ShaderNodeBackground'); put(both[0],bl.inputs[0]); lp = nd('ShaderNodeLightPath')
    mr = nd('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHSTEP'; mr.inputs[1].default_value = -.005; mr.inputs[2].default_value = .10; mr.inputs[3].default_value = .75; mr.inputs[4].default_value = 0.; mr.name = 'hzband'; put(sx.outputs[2],mr.inputs[0])
    hb = nd('ShaderNodeRGB'); hb.name = 'hzbg'; bc = nd('ShaderNodeBackground'); put(cmix(mr.outputs[0],both[1],hb.outputs[0]),bc.inputs[0]); fin = nd('ShaderNodeMixShader'); put(lp.outputs['Is Camera Ray'],fin.inputs[0]); put(bl.outputs[0],fin.inputs[1]); put(bc.outputs[0],fin.inputs[2]); put(fin.outputs[0],out.inputs[0])
    s = bpy.data.lights.new('sun','SUN'); o = bpy.data.objects.new('sun',s); S.collection.objects.link(o); s.angle = math.radians(.8)
    c = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam',c); S.collection.objects.link(co); S.camera = co; c.lens = 27; c.clip_end = 60000; c.clip_start=.5
def lerp(ks, t):
    xs = [k[0] for k in ks]; vs = np.array([np.atleast_1d(k[1]) for k in ks],float); i = int(np.clip(np.searchsorted(xs,t)-1,0,len(xs)-2)); f = float(smooth(xs[i],xs[i+1],t)); return vs[i]*(1-f)+vs[i+1]*f

PORTRAIT = bool(int(os.environ.get('PORTRAIT','0'))); DUSK_ROT = float(os.environ.get('DUSK',4.15)); DAWN_ROT = float(os.environ.get('DAWN',5.8)); DAY_ROT = float(os.environ.get('DAY',4.6)); SA = float(os.environ.get('SA',.27)); SB = float(os.environ.get('SB',.40)); SC = float(os.environ.get('SC',.19))
EV = lambda k,d: [float(v) for v in os.environ[k].split(',')] if k in os.environ else d
# where the film opens and where it rests: position, the point looked at, lens
C0 = EV('C0',[-9.5,17.5,float(zs(17.5))+5.4, 11.,42.,float(zs(40))+5.2, 30.]); C1 = EV('C1',[.5,-30.,19., 4.2,40.,16.2, 26.])
if PORTRAIT: C0 = EV('C0',[-12.5,13.,float(zs(14.))+6.6, 11.2,40.,float(zs(40))+12., 25.]); C1 = EV('C1',[.5,-32.,21., 8.,40.,23.5, 25.])
def settle(a, b, t):
    k = float(np.clip((t-a)/(b-a),0,1)); return k*k*k*(k*(k*6-15)+10)
def camera_at(t):
    # almost still, then one move that leaves and lands with no jolt; it rises a little before it pulls back
    e = settle(.435,.925,t); ez = settle(.425,.89,t); er = settle(.43,.90,t); push = .55*settle(-.5,.5,t)
    a,b = np.array(C0),np.array(C1); p = a[:3]*(1-e)+b[:3]*e; p[2] = a[2]*(1-ez)+b[2]*ez; q = a[3:6]*(1-er)+b[3:6]*er
    d = q-p; d /= np.linalg.norm(d); p = p+d*push*(1-e); d = q-p
    pitch = math.degrees(math.atan2(d[2],math.hypot(d[0],d[1]))); yaw = math.degrees(math.atan2(-d[0],d[1])); return p,pitch,yaw,a[6]*(1-er)+b[6]*er
def key_camera(n):
    c = S.camera
    for f in range(-1,n+1):
        p,pitch,yaw,lens = camera_at(f/(n-1)); c.location = p; c.rotation_euler = Euler((math.radians(90+pitch),0,math.radians(yaw)),'XYZ'); c.data.lens = lens
        c.keyframe_insert('location',frame=f); c.keyframe_insert('rotation_euler',frame=f); c.data.keyframe_insert('lens',frame=f)

def apply(t):
    n = 0
    for kind,o,pl in REG:
        if kind == 'vis':
            h = not (pl[0] <= t < pl[1])
            if o.hide_render != h: o.hide_render = h; o.hide_viewport = h
        elif kind == 'prop':
            v = pl[1](t)
            if abs(o.get(pl[0],-1)-v) > 1e-4: o[pl[0]] = v; o.update_tag()
        elif kind == 'grow':
            if not o.hide_render: o.matrix_world = pl[1] @ Matrix.Scale(pl[0](t),4)
        elif kind == 'ifs':
            v = pl(t); o.instance_faces_scale = v
            for c in o.children: h = v <= .01; c.hide_render = h
    mats.set_global('burn', 1-float(smooth(.15,.46,t))); mats.set_global('green', float(smooth(.34,.82,t))); mats.set_global('palm', float(smooth(.40,.72,t)))
    nt = S.world.node_tree; V = lambda k,v: setattr(nt.nodes[k].outputs[0],'default_value',float(v))
    V('p01',smooth(.12,.33,t)); V('p12',smooth(.54,.83,t))
    for k,v in (('sl0',.62),('sl1',.60),('sl2',lerp([(.6,.34),(.80,.34),(.95,.24)],t)[0]),('sc0',.62*SA),('sc1',.60*SB),('sc2',lerp([(.6,.34*.36),(.80,.34*.36),(.95,.24*SC)],t)[0])): V(k,v)
    hz = lerp([(0,(.115,.117,.121)),(.14,(.125,.128,.135)),(.33,(.27,.31,.37)),(.56,(.27,.29,.32)),(.70,(.24,.20,.19)),(.80,(.20,.145,.13)),(.94,(.13,.09,.085))],t); hl = float(lerp([(0,1150),(.14,1400),(.35,2600),(.7,2000),(1,2000)],t)[0])
    for k,v in zip('rgb',hz): mats.set_global('hz'+k,float(v))
    mats.set_global('hzL',hl); nt.nodes['hzbg'].outputs[0].default_value = (*hz,1); nt.nodes['hzband'].inputs[3].default_value = float(lerp([(0,.99),(.22,.8),(.56,.5),(.74,.12),(1,.08)],t)[0])
    drift = t*.28
    for i,rz in enumerate((DAWN_ROT,DAY_ROT,DUSK_ROT)): nt.nodes[f'map{i}'].inputs['Rotation'].default_value[2] = rz+drift*(1. if i < 2 else .25)
    nt.nodes['mapn'].inputs['Location'].default_value[0] = t*.9
    sun = bpy.data.objects['sun']; en = float(lerp([(0,.35),(.14,.5),(.29,4.6),(.54,5.0),(.71,2.2),(.83,.55),(.94,.30)],t)[0]); az = float(lerp([(.12,-100),(.5,-88),(.72,-74),(.95,-62)],t)[0]); el = float(lerp([(.12,38),(.34,46),(.72,10),(.95,4)],t)[0]); col = lerp([(.12,(1,.96,.9)),(.48,(1,.95,.88)),(.72,(1,.62,.34)),(.95,(1,.5,.25))],t)
    a = math.radians(az); e = math.radians(el); d = Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e))); sun.rotation_euler = (-d).to_track_quat('-Z','Y').to_euler(); sun.data.energy = en; sun.data.angle = math.radians(float(lerp([(0,25),(.15,25),(.29,.7),(1,1.5)],t)[0])); sun.data.color = col

def build(near_only=False, plants=True):
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
    mats.build(); build_world(); build_terrain(); build_street(); build_lots(near_only)
    if plants: build_plants(); build_props()
    mats.add_haze(); key_camera(240)
    return S

def setup_render(w, h, spp):
    S.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences; gpu = None
    for kind in ('METAL','OPTIX','CUDA','HIP'):
        try: pr.compute_device_type = kind; pr.get_devices()
        except Exception: continue
        if any(d.type == kind for d in pr.devices): gpu = kind; break
    for d in pr.devices: d.use = d.type == gpu
    c = S.cycles; c.device = 'GPU' if gpu else 'CPU'; print('DEVICE',gpu or 'CPU',flush=True); c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = 2; c.transparent_max_bounces = 10; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False; c.blur_glossy = 1.; c.use_light_tree = True
    try: c.denoising_use_gpu = True
    except Exception: pass
    S.render.use_persistent_data = bool(int(os.environ.get('PERSIST','0'))); c.texture_limit_render = os.environ.get('TEXL','2048'); S.render.resolution_x = w; S.render.resolution_y = h; S.render.resolution_percentage = 100
    S.render.use_motion_blur = bool(int(os.environ.get('MB','1'))); S.render.motion_blur_shutter = .45
    for o in S.objects:
        if o != S.camera: o.cycles.use_motion_blur = False
    vl = S.view_layers[0]; vl.use_pass_mist = True; vl.use_pass_environment = True; ms = S.world.mist_settings; ms.start = 0.; ms.depth = 58000.; ms.falloff = 'LINEAR'   # the grade reads it as a sky mask
    S.view_settings.view_transform = 'Raw' if False else 'Standard'
    im = S.render.image_settings
    try: im.media_type = 'MULTI_LAYER_IMAGE'
    except Exception: pass
    im.file_format = 'OPEN_EXR_MULTILAYER'; im.color_depth = '16'; im.exr_codec = 'DWAA'; im.use_exr_interleave = True
