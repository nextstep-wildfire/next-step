# House variants. Lot-local frame: +X away from the street, +Y along it, Z up, slab top at z=0.15.
# house(variant) -> list of parts: (name, mesh, u0, u1) in build order, u = house build time 0..1
import numpy as np, math
from geo import *
from mats import MAT
import detail
Z0 = .15; H = 2.85; PITCH = math.tan(math.radians(19.5)); OH = .55
def LUM(r,n):
    v = np.clip(1+r.normal(0,.13,n),.65,1.3); w = r.normal(0,.035,n)
    return np.c_[v*(1+w), v*.985, v*(.97-w*1.6)]

# openings: (start, width, sill, height, kind)
VAR = {
 'A': dict(rects=[dict(x0=9,x1=18.5,y0=-9,y1=8,axis='y',hip=0), dict(x0=4.4,x1=9,y0=2,y1=8.4,axis='x',hip=0,into=1)],
   walls=[ ((9,-9),(9,2),[(1.,1.5,.85,1.3,'win'),(3.7,1.8,.6,1.55,'win'),(6.9,1.0,0,2.1,'door'),(8.9,1.6,.6,1.55,'win')]),
           ((4.4,2),(4.4,8.4),[(.75,4.9,0,2.25,'garage')]), ((9,2),(4.4,2),[(1.5,1.2,.9,1.2,'win')]), ((4.4,8.4),(9,8.4),[]), ((9,8),(18.5,8),[(2,1.6,.9,1.2,'win')]),
           ((18.5,8),(18.5,-9),[(3,3,0,2.1,'slider'),(9,1.6,.9,1.2,'win')]), ((18.5,-9),(9,-9),[(1.1,1.7,.75,1.4,'win'),(3.4,2.0,0,2.15,'slider'),(7.4,1.3,.85,1.3,'win')]) ],
   porch=dict(x0=6.6,x1=9,y0=-5.8,y1=2.0), chimney=(12.25,-9.35)),
 'B': dict(rects=[dict(x0=8,x1=18,y0=-8.8,y1=8.8,axis='y',hip=1), dict(x0=4.6,x1=8,y0=-8,y1=-2.2,axis='x',hip=0,into=1)],
   walls=[ ((8,-2.2),(8,8.8),[(1.0,1.2,0,2.1,'door'),(3.6,1.7,.7,1.5,'win'),(6.4,1.7,.7,1.5,'win'),(9.1,1.2,.9,1.2,'win')]),
           ((4.6,-8),(4.6,-2.2),[(.6,4.6,0,2.25,'garage')]), ((8,-8),(4.6,-8),[]), ((4.6,-2.2),(8,-2.2),[(.9,1.2,.9,1.2,'win')]), ((8,-8.8),(8,-8),[]),
           ((8,8.8),(18,8.8),[(2,1.6,.9,1.2,'win'),(6,1.6,.9,1.2,'win')]), ((18,8.8),(18,-8.8),[(4,3,0,2.1,'slider'),(11,2,.9,1.2,'win')]), ((18,-8.8),(8,-8.8),[(1.5,2.4,0,2.15,'slider'),(5.4,1.6,.9,1.2,'win'),(7.8,1.2,.9,1.2,'win')]) ],
   porch=None, chimney=(14.5,9.1)),
 'C': dict(rects=[dict(x0=8.5,x1=17,y0=-8.6,y1=9,axis='y',hip=0), dict(x0=5.2,x1=8.5,y0=-3.5,y1=1.5,axis='x',hip=0,into=1)],
   walls=[ ((8.5,-8.6),(8.5,-3.5),[(.35,4.4,0,2.25,'garage')]), ((8.5,1.5),(8.5,9),[(1.0,1.6,.7,1.5,'win'),(3.2,1.6,.7,1.5,'win'),(5.4,1.6,.7,1.5,'win')]),
           ((5.2,-3.5),(5.2,1.5),[(.6,1.1,0,2.1,'door'),(2.6,1.7,.5,1.65,'win')]), ((8.5,-3.5),(5.2,-3.5),[(1,1,.9,1.2,'win')]), ((5.2,1.5),(8.5,1.5),[(1,1.2,.9,1.2,'win')]),
           ((8.5,9),(17,9),[(2,1.8,.9,1.2,'win')]), ((17,9),(17,-8.6),[(4,3,0,2.1,'slider'),(11,2,.9,1.2,'win')]), ((17,-8.6),(8.5,-8.6),[(1,2.2,.85,1.3,'win'),(4.6,1.4,.85,1.3,'win')]) ],
   porch=None, chimney=(12,9.3)),
}

def slopes(r):
    """roof slopes of a rect: (origin, e, s, polygon [(a,b)..], length b). Eave height H at wall line."""
    x0,x1,y0,y1 = r['x0'],r['x1'],r['y0'],r['y1']; zt = Z0+H+.09; out = []; c = 1/math.sqrt(1+PITCH**2); sn = PITCH*c
    ez = zt-OH*PITCH
    if r['axis'] == 'y':
        half = (x1-x0)/2+OH; B = half/c; L = (y1-y0)+2*OH*.6; g = OH*.6; hp = half if r['hip'] else 0
        out.append((np.array([x0-OH,y0-g,ez]), np.array([0,1,0.]), np.array([c,0,sn]), [(0,0),(L,0),(L-hp,B),(hp,B)], B))
        out.append((np.array([x1+OH,y1+g,ez]), np.array([0,-1,0.]), np.array([-c,0,sn]), [(0,0),(L,0),(L-hp,B),(hp,B)], B))
        if r['hip']:
            W = x1-x0+2*OH
            out.append((np.array([x1+OH,y0-g,ez]), np.array([-1,0,0.]), np.array([0,hp/half*c,sn]), [(0,0),(W,0),(W/2,B)], B))
            out.append((np.array([x0-OH,y1+g,ez]), np.array([1,0,0.]), np.array([0,-c,sn]), [(0,0),(W,0),(W/2,B)], B))
        ridge = (np.array([(x0+x1)/2,y0-g+hp,ez+half*PITCH]), np.array([(x0+x1)/2,y1+g-hp,ez+half*PITCH]))
    else:
        half = (y1-y0)/2+OH; B = half/c; g = OH*.6; xe = x1-OH*.0; L0 = (x1-OH)-(x0-g); L1 = x1-OH+half-(x0-g)
        out.append((np.array([x0-g,y1+OH,ez]), np.array([1,0,0.]), np.array([0,-c,sn]), [(0,0),(L0,0),(L1,B),(0,B)], B))
        # mirrored slope: run e backwards so its normal still faces up
        out.append((np.array([x0-g+L1,y0-OH,ez]), np.array([-1,0,0.]), np.array([0,c,sn]), [(L1-L0,0),(L1,0),(L1,B),(0,B)], B))
        ridge = (np.array([x0-g,(y0+y1)/2,ez+half*PITCH]), np.array([x0-g+L1,(y0+y1)/2,ez+half*PITCH]))
    return out, ridge

def inpoly(a, b, P):
    P = np.array(P); ins = np.ones(np.shape(a), bool); n = len(P)
    ar = sum(P[i][0]*P[(i+1)%n][1]-P[(i+1)%n][0]*P[i][1] for i in range(n))
    for i in range(n):
        p,q = P[i],P[(i+1)%n]; cr = (q[0]-p[0])*(b-p[1])-(q[1]-p[1])*(a-p[0]); ins &= (cr*np.sign(ar) >= -.02)
    return ins

# one S tile: cover barrel plus pan, 0.42 long, 0.26 wide
def tile_template():
    k = 7; th = np.linspace(0,np.pi,k); cov = np.c_[-np.cos(th)*.085, np.sin(th)*.075]
    th2 = np.linspace(0,np.pi,4)[1:]; pan = np.c_[.085+(1-np.cos(th2))*.0425, -np.sin(th2)*.022]
    prof = np.r_[cov,pan]; K = len(prof); L = .42; v = []
    for b,l in ((0,.032),(L,0.)): v += [[p[0]*(1 if b == 0 else .9), b, p[1]+l] for p in prof]
    v += [[p[0],0,p[1]+.014] for p in prof]  # underside lip at the front edge
    q = [[i,i+1,K+i+1,K+i] for i in range(K-1)]+[[2*K+i,2*K+i+1,i+1,i] for i in range(K-1)]
    v = np.array(v); return v, np.array(q), np.c_[v[:,0],v[:,1]]
TV,TQ,TU = tile_template()

def wall_frame(mb, P, Q, ops, r):
    P = np.array([*P,Z0],float); Q = np.array([*Q,Z0],float); d = Q-P; L = np.linalg.norm(d); d /= L; up = np.array([0,0,1.]); n = np.cross(up,d)
    t,w = .038,.14
    def board(s0,z0,s1,z1,a=w,b=t,upv=None):
        mb.beams([P+d*s0+up*z0],[P+d*s1+up*z1],a,b,up=n if upv is None else upv,c=LUM(r,1),seed=int(r.integers(9999)))
    seg = 0.
    # bottom plate, broken at doors
    cuts = sorted([(o[0],o[0]+o[1]) for o in ops if o[2] == 0]); s = 0.
    for a,b in cuts+[(L,L)]:
        if a-s > .1: board(s,t/2,a,t/2,upv=up)
        s = b
    board(0,H-t*1.5,L,H-t*1.5,upv=up); board(0,H-t/2,L,H-t/2,upv=up)
    st = np.r_[np.arange(0,L-.05,.406),L-.02]+.019*(np.arange(int(np.ceil((L-.05)/.406))+1) == 0)
    for x in st:
        hit = [o for o in ops if o[0]-.01 < x < o[0]+o[1]+.01]
        if not hit: board(x,t,x,H-2*t,t,w)
        else:
            o = hit[0]
            if o[2] > 0: board(x,t,x,o[2]-t,t,w)
            if o[2]+o[3]+.28 < H-2*t-.02: board(x,o[2]+o[3]+.28,x,H-2*t,t,w)
    for o in ops:
        for x in (o[0]-.02,o[0]-.06,o[0]+o[1]+.02,o[0]+o[1]+.06): board(x,t,x,H-2*t if abs(x-o[0]) > .03 and abs(x-o[0]-o[1]) > .03 else o[2]+o[3],t,w)
        board(o[0]-.06,o[2]+o[3]+.13,o[0]+o[1]+.06,o[2]+o[3]+.13,w*.95,.28,upv=up)
        if o[2] > 0: board(o[0],o[2]-t/2,o[0]+o[1],o[2]-t/2,upv=up)

def rect_minus(L, ops, z1=H):
    """split wall rectangle into boxes around openings -> list (s0,s1,z0,z1)"""
    xs = sorted({0.,L,*[o[0] for o in ops],*[o[0]+o[1] for o in ops]}); out = []
    for a,b in zip(xs[:-1],xs[1:]):
        m = (a+b)/2; hit = [o for o in ops if o[0] < m < o[0]+o[1]]
        if not hit: out.append((a,b,0,z1))
        else:
            o = hit[0]
            if o[2] > 0: out.append((a,b,0,o[2]))
            out.append((a,b,o[2]+o[3],z1))
    return out

def wall_skin(mb, P, Q, ops, off, th, panel=None, r=None, z1=H, zlo=-.1, gap=.004, ext=0.):
    P = np.array([*P,Z0],float); Q = np.array([*Q,Z0],float); d = Q-P; L = np.linalg.norm(d); d /= L; up = np.array([0,0,1.]); n = np.cross(up,d)
    C=[];A=[];K=[]
    for a,b,za,zb in rect_minus(L,ops,z1):
        za2 = zlo if za == 0 else za; a2 = a-(ext if a == 0 else 0); b2 = b+(ext if b == L else 0)
        ga = [a2,b2]; gz = [za2,zb]
        if panel:
            ga = sorted({a2,b2,*[x for x in np.arange(0,L,panel[0]) if a2 < x < b2]}); gz = sorted({za2,zb,*[x for x in (panel[1],) if za2 < x < zb]})
        for i in range(len(ga)-1):
            for j in range(len(gz)-1):
                s0,s1,z0,zz = ga[i],ga[i+1],gz[j],gz[j+1]
                if s1-s0 < .01 or zz-z0 < .01: continue
                g = gap if panel else 0
                C.append(P+d*(s0+s1)/2+up*(z0+zz)/2+n*(off+th/2)); A.append([d*((s1-s0)/2-g),up*((zz-z0)/2-g),n*th/2])
                K.append(LUM(r,1)[0]*(.95 if panel else 1) if r is not None else (1,1,1))
    if C: mb.boxes(C,A,np.array(K),seed=int(abs(P[0]*71+P[1]*13+off*1000))%9999)

def prism_gable(mb, r, thick, which, off=0):
    """triangular gable wall ends"""
    x0,x1,y0,y1 = r['x0'],r['x1'],r['y0'],r['y1']; zt = Z0+H-.02
    if r['axis'] == 'y':
        for y,s in ((y0,-1),(y1,1)):
            m = (x0+x1)/2; h = (x1-x0)/2*PITCH; yo = y+s*off
            v = [[x0,yo,zt],[x1,yo,zt],[m,yo,zt+h],[x0,yo+s*thick,zt],[x1,yo+s*thick,zt],[m,yo+s*thick,zt+h]]
            mb.add(v,t=[[0,1,2],[3,4,5]],q=[[0,1,4,3],[1,2,5,4],[2,0,3,5]],u=[[p[0],p[2]] for p in v])
    else:
        x = x0; m = (y0+y1)/2; h = (y1-y0)/2*PITCH; xo = x-off
        v = [[xo,y0,zt],[xo,y1,zt],[xo,m,zt+h],[xo-thick,y0,zt],[xo-thick,y1,zt],[xo-thick,m,zt+h]]
        mb.add(v,t=[[0,1,2],[3,4,5]],q=[[0,1,4,3],[1,2,5,4],[2,0,3,5]],u=[[p[1],p[2]] for p in v])

def house(vn, seed=1):
    V = VAR[vn]; r = rng(seed*31+ord(vn)); parts = []
    def P(name, mb, mat, u0, u1=9, smooth=False):
        if mb.n: parts.append((f'{vn}{seed}_{name}', mb.mesh(f'{vn}{seed}_{name}', MAT[mat], smooth), u0, u1))
    R = V['rects']; pc = V['porch']
    # --- foundation: forms, then slab
    mb = MB()
    for q in R:
        e = .12
        for a,b in (((q['x0']-e,q['y0']-e),(q['x1']+e,q['y0']-e)),((q['x1']+e,q['y0']-e),(q['x1']+e,q['y1']+e)),((q['x1']+e,q['y1']+e),(q['x0']-e,q['y1']+e)),((q['x0']-e,q['y1']+e),(q['x0']-e,q['y0']-e))):
            mb.beams([[*a,.1]],[[*b,.1]],.04,.28,c=LUM(r,1))
    P('forms',mb,'lumber',.10,.30)
    mb = MB()
    for q in R: mb.box((q['x0']-.06,q['y0']-.06,-.6),(q['x1']+.06,q['y1']+.06,Z0))
    if pc: mb.box((pc['x0']-.3,pc['y0']-.3,-.6),(pc['x1'],pc['y1'],Z0-.02))
    P('slab',mb,'newconcrete',.15)
    # --- walls: one frame part per wall, plus interior walls
    W = V['walls']
    for i,(a,b,ops) in enumerate(W):
        mb = MB(); wall_frame(mb,a,b,ops,r); P(f'frame{i}',mb,'lumber',.20+.16*i/len(W),.80)
    mb = MB(); q = R[0]; xm = (q['x0']+q['x1'])/2
    wall_frame(mb,(xm,q['y0']),(xm,q['y1']),[(3,1,0,2.1,'d'),(9,1,0,2.1,'d'),(13,1,0,2.1,'d')],r)
    for y in np.linspace(q['y0'],q['y1'],5)[1:-1]: wall_frame(mb,(q['x0'],y),(xm,y),[(2,1,0,2.1,'d')],r); wall_frame(mb,(xm,y+.6),(q['x1'],y+.6),[],r)
    P('frameint',mb,'lumber',.37,.80)
    # temporary diagonal braces
    mb = MB()
    for (a,b,ops) in W:
        a=np.array(a,float); b=np.array(b,float); L=np.linalg.norm(b-a)
        if L > 5: d=(b-a)/L; s=a+d*.4; e=a+d*2.9; mb.beams([[*s,Z0+.1]],[[*e,Z0+H-.15]],.04,.14,c=LUM(r,1))
    P('brace',mb,'lumber',.30,.50)
    # --- trusses in groups
    for k,q in enumerate(R):
        ax = q['axis']; lo,hi = (q['y0'],q['y1']) if ax == 'y' else (q['x0'],q['x1']+ (q['y1']-q['y0'])/2*.0)
        ss = np.arange(lo+.02,hi+.01,.61); half = ((q['x1']-q['x0']) if ax == 'y' else (q['y1']-q['y0']))/2; mid = (q['x0']+q['x1'])/2 if ax == 'y' else (q['y0']+q['y1'])/2; zt = Z0+H
        groups = np.array_split(ss, max(1,int(len(ss)/4)))
        for gi,g in enumerate(groups):
            mb = MB()
            for s in g:
                lim = 9
                if q['hip']: lim = (min(s-lo,hi-s)+OH)*PITCH
                pt = (lambda t,z: [mid+t,s,z]) if ax == 'y' else (lambda t,z: [s,mid+t,z])
                top = min(half*PITCH,lim); xt = half-top/PITCH
                seg = [((-half,zt+.045),(half,zt+.045)), ((-half-OH,zt-OH*PITCH+.09),(-xt,zt+top+.09)), ((half+OH,zt-OH*PITCH+.09),(xt,zt+top+.09))]
                if xt > .05: seg.append(((-xt,zt+top+.05),(xt,zt+top+.05)))
                if top > .5:
                    seg += [((0,zt+.05),(0,zt+top+.05)),((-half*.5,zt+.05),(-half*.25,zt+min(top,half*.75*PITCH)+.04)),((half*.5,zt+.05),(half*.25,zt+min(top,half*.75*PITCH)+.04)),((-half*.5,zt+.05),(-half*.62,zt+min(top,half*.38*PITCH)+.04)),((half*.5,zt+.05),(half*.62,zt+min(top,half*.38*PITCH)+.04)),((0,zt+.05),(-half*.25,zt+min(top,half*.75*PITCH)+.02)),((0,zt+.05),(half*.25,zt+min(top,half*.75*PITCH)+.02))]
                mb.beams([pt(*a) for a,b in seg],[pt(*b) for a,b in seg],.038,.09,c=LUM(r,len(seg)),seed=int(s*100)%999)
            P(f'truss{k}_{gi}',mb,'lumber',.40+.14*(gi+k*.5)/(len(groups)+.5))
    # --- sheathing
    for i,(a,b,ops) in enumerate(W):
        mb = MB(); wall_skin(mb,a,b,ops,.07,.012,(1.22,2.44),r); P(f'osb{i}',mb,'osb',.52+.12*i/len(W),.80)
        mb = MB(); wall_skin(mb,a,b,ops,.083,.004,None); P(f'wrap{i}',mb,'wrap',.60+.11*((i*5)%len(W))/len(W),.80)
    mb = MB()
    for q in R:
        if not q['hip']: prism_gable(mb,q,.06,0)
    P('gable_osb',mb,'osb',.60,.80)
    SL = [(k,s) for k,q in enumerate(R) for s in slopes(q)[0]]
    for i,(k,(O,e,s,poly,B)) in enumerate(SL):
        n = np.cross(s,e); mb = MB(); C=[];A=[]
        amax = max(p[0] for p in poly)
        for a in np.arange(0,amax,2.44/2):
            for b in np.arange(0,B,1.22/2):
                if inpoly(a+.61,b+.305,poly): C.append(O+e*(a+.61)+s*(b+.305)+n*.10); A.append([e*.608,s*.303,n*.006])
        NC = 12; ph = [(np.dot(c_-O,s)/B*.62+np.dot(c_-O,e)/amax*.38) for c_ in C]; od = np.argsort(np.array(ph)+r.normal(0,.03,len(ph))); dst = .50+.07*i/len(SL)
        for g_,ids in enumerate(np.array_split(od,NC)):
            if len(ids): mb = MB(); mb.boxes([C[q_] for q_ in ids],[A[q_] for q_ in ids],LUM(r,len(ids))*.97,seed=i*20+g_); P(f'deck{i}_{g_}',mb,'osb',dst+.10*g_/NC,.76)
        sf = MB(); p4 = [O+e*a+s*b+n*.088 for a,b in poly]; sf.add(p4,q=[[0,1,2,3]] if len(p4) == 4 else None,t=None if len(p4) == 4 else [[0,1,2]],u=poly)
        if len(poly) == 4:
            for (p0,p1) in ((poly[0],poly[3]),(poly[1],poly[2])):
                if abs(p0[0]-p1[0]) < .01: sf.beams([O+e*p0[0]+n*.02],[O+e*p1[0]+s*p1[1]+n*.02],.05,.22,up=n)
        P(f'soffit{i}',sf,'darkwood',dst+.11)
        pb = sorted(poly,key=lambda p_:p_[1]); bot = sorted([p_ for p_ in poly if p_[1] < .01]); topp = sorted([p_ for p_ in poly if p_[1] > B-.01]); la = lambda b_: bot[0][0]+(topp[0][0]-bot[0][0])*b_/B; ra = lambda b_: bot[-1][0]+(topp[-1][0]-bot[-1][0])*b_/B
        NF = 9
        for g_ in range(NF):
            b0_,b1_ = B*g_/NF,B*(g_+1)/NF+.0; mb = MB(); pp = [(la(b0_),b0_),(ra(b0_),b0_),(ra(b1_),b1_),(la(b1_),b1_)]; mb.add([O+e*a+s*b+n*.112 for a,b in pp],q=[[0,1,2,3]],u=pp); P(f'felt{i}_{g_}',mb,'felt',.635+.05*i/len(SL)+.055*g_/NF)
        # --- tiles in three bands per slope
        cs,rs = .262,.345; na = int(amax/cs)+1; nb = int(B/rs)+1; aa,bb = np.meshgrid(np.arange(na)*cs+.1, np.arange(nb)*rs-.06); ok = inpoly(aa+.05,np.maximum(bb,.0)+.1,poly)
        bands = 9
        for bd in range(bands):
            m = ok & (bb >= -1+0 if bd == 0 else bb >= B*bd/bands) & (bb < B*(bd+1)/bands+ (1 if bd == bands-1 else 0)); a = aa[m]; b = bb[m]; nT = len(a)
            if nT == 0: continue
            Or = O+np.outer(a+r.normal(0,.006,nT),e)+np.outer(b+r.normal(0,.008,nT),s)+np.outer(.118+r.normal(0,.003,nT),n)
            tw = r.normal(0,.012,nT); M = np.stack([e+np.outer(tw,s), s-np.outer(tw,e)+np.outer(r.normal(0,.008,nT),n), np.repeat(n[None],nT,0)],1)
            v = np.clip(1+r.normal(0,.16,nT),.55,1.45); col = np.c_[v, v*(1+r.normal(0,.05,nT)), v*(1+r.normal(0,.08,nT))]; blk = r.random(nT) < .05; col[blk] *= .6
            mb = MB(); mb.rep(TV,TQ,None,M,Or,col,tu=TU,seed=i*7+bd); P(f'tile{i}_{bd}',mb,'tile',.72+.16*(bd+i*.4)/(bands+len(SL)*.4),smooth=True)
    # ridge and hip caps
    mb = MB()
    for q in R:
        sl,(a,b) = slopes(q); L = np.linalg.norm(b-a); lines = [(a,b)]
        if q['hip']:
            g=OH*.6; ez=Z0+H+.09-OH*PITCH
            for cx,cy,e in ((q['x0']-OH,q['y0']-g,a),(q['x1']+OH,q['y0']-g,a),(q['x0']-OH,q['y1']+g,b),(q['x1']+OH,q['y1']+g,b)): lines.append((np.array([cx,cy,ez]),e))
        for a1,b1 in lines:
            L = np.linalg.norm(b1-a1); d = (b1-a1)/L; nT = int(L/.36)+1; side = np.cross(d,[0,0,1.]); side /= np.linalg.norm(side); up = np.cross(side,d)
            Or = a1+np.outer(np.arange(nT)*.36,d)+up*.16; M = np.repeat(np.stack([side*1.25,d,up*1.2])[None],nT,0); v = np.clip(1+r.normal(0,.15,nT),.6,1.4); mb.rep(TV,TQ,None,M,Or,np.c_[v,v,v],tu=TU)
        if not q['hip']: # rake tiles along gable edges
            for (O,e,s,poly,B) in sl:
                for a in ([0,poly[1][0]] if q['axis'] == 'y' else [poly[3][0] if e[0] > 0 else poly[1][0]]):
                    nT = int(B/.36); n = np.cross(s,e); Or = O+e*a+np.outer(np.arange(nT)*.36,s)+n*.15; M = np.repeat(np.stack([e,s,n])[None],nT,0); v = np.clip(1+r.normal(0,.15,nT),.6,1.4); mb.rep(TV,TQ,None,M,Or,np.c_[v,v,v],tu=TU)
    P('ridge',mb,'tile',.88,smooth=True)
    # --- eaves: rafter tails, fascia, gutters
    mb = MB(); gt = MB()
    for k,(O,e,s,poly,B) in SL:
        a0,a1 = poly[0][0],poly[1][0]; n = np.cross(s,e)
        if a1-a0 < .5: continue
        ts = np.arange(a0+.3,a1-.1,.61); mb.beams([O+e*t+s*.05+n*.03 for t in ts],[O+e*t+s*.75+n*.03 for t in ts],.07,.12)
        gt.beams([O+e*a0-s*.07+n*.02],[O+e*a1-s*.07+n*.02],.11,.10)
        for a in (a0+.15,a1-.15):
            t = O+e*a+s*.62; gt.beams([[t[0],t[1],Z0+.1]],[[t[0],t[1],Z0+H-.3]],.07,.06)
    P('tails',mb,'darkwood',.64); P('gutter',gt,'gutter',.90)
    # --- windows, doors, garage
    fr = MB(); gl = MB(); dr = MB(); ga = MB(); cu = MB(); sill = MB()
    for (a,b,ops) in W:
        a3 = np.array([*a,Z0],float); b3 = np.array([*b,Z0],float); d = b3-a3; L = np.linalg.norm(d); d /= L; up = np.array([0,0,1.]); n = np.cross(up,d)
        B3 = lambda m,s0,s1,z0,z1,o0,o1,c=(1,1,1): m.boxes([a3+d*(s0+s1)/2+up*(z0+z1)/2+n*(o0+o1)/2],[[d*(s1-s0)/2,up*(z1-z0)/2,n*(o1-o0)/2]],c)
        for (s0,w,z0,h,kind) in ops:
            s1=s0+w; z1=z0+h
            if kind in ('win','slider'):
                f=.055
                for x in ((s0,s0+f),(s1-f,s1)): B3(fr,*x,z0,z1,-.03,.04)
                for x in ((z0,z0+f),(z1-f,z1)): B3(fr,s0,s1,*x,-.03,.04)
                B3(fr,(s0+s1)/2-.03,(s0+s1)/2+.03,z0,z1,-.02,.035)
                if kind == 'win':
                    nm = 3
                    for j in range(1,nm): z=z0+h*j/nm; B3(fr,s0,s1,z-.012,z+.012,.0,.02)
                    for s in (.25,.75): x=s0+w*s; B3(fr,x-.012,x+.012,z0,z1,.0,.02)
                    B3(sill,s0-.1,s1+.1,z0-.09,z0,.05,.16)
                p = [a3+d*s0+up*z0,a3+d*s1+up*z0,a3+d*s1+up*z1,a3+d*s0+up*z1]; gl.add(p,q=[[0,1,2,3]])
                if r.random() < .9:
                    cl_ = r.choice([.2,.3,.46,.52],p=[.35,.3,.2,.15])
                    for (x0,x1) in ((s0-.15,s0+w*cl_*r.uniform(.7,1.1)),(s1-w*cl_*r.uniform(.7,1.1),s1+.15)):
                        t = np.linspace(0,1,24); X = np.zeros((2,24,3))
                        for j,z in enumerate((z0-.1 if kind == 'win' else .05,z1+.1)): X[j] = a3+np.outer(x0+(x1-x0)*t,d)+up*z+np.outer(-.16+.03*np.sin(t*40),n)
                        cu.grid(X)
            elif kind == 'door':
                B3(dr,s0,s1,z0,z1,-.02,.03)
                for j in range(3): B3(dr,s0+.15,s1-.15,.2+j*.63,.2+j*.63+.45,.03,.045)
            elif kind == 'garage':
                B3(ga,s0-.05,s1+.05,z0,z1+.04,-.075,-.055,(.35,.35,.35))
                for j in range(4):
                    zz=z0+h*j/4; B3(ga,s0,s1,zz+.012,zz+h/4-.012,-.05,.0)
                    for m in range(4): B3(ga,s0+w*(m+.12)/4,s0+w*(m+.88)/4,zz+.1,zz+h/4-.1,.0,.016)
    P('wframe',fr,'bronze',.70); P('glass',gl,'glass',.71); P('door',dr,'darkwood',.84); P('garage',ga,'garage',.80); P('curtain',cu,'curtain',.90); P('sill',sill,'stucco',.79)
    # --- stucco, with scratch coat feel: walls arrive one by one
    for i,(a,b,ops) in enumerate(W):
        mb = MB(); wall_skin(mb,a,b,ops,.08,.05,ext=.13,z1=H+.12); P(f'stucco{i}',mb,'stucco',.755+.09*i/len(W))
    mb = MB()
    for q in R:
        if not q['hip']: prism_gable(mb,q,.07,0,off=.065)
    # clay vent trio on street facing gables
    P('gable_st',mb,'stucco',.80)
    mb = MB()
    for q in R:
        if not q['hip']:
            zc = Z0+H+(((q['x1']-q['x0']) if q['axis']=='y' else (q['y1']-q['y0']))/2*PITCH)*.5
            for j in (-1,0,1):
                if q['axis'] == 'x': c = np.array([q['x0']-.14,(q['y0']+q['y1'])/2+j*.24,zc+(.12 if j == 0 else 0)]); mb.boxes([c],[np.diag([.02,.08,.08])],(.25,.2,.18))
                else: c = np.array([(q['x0']+q['x1'])/2+j*.24,q['y0']-.14,zc+(.12 if j == 0 else 0)]); mb.boxes([c],[np.diag([.08,.02,.08])],(.25,.2,.18))
    P('vents',mb,'tile',.83)
    # --- porch arcade with arches
    if pc:
        mb = MB(); y0,y1 = pc['y0'],pc['y1']; x = pc['x0']; zt = 2.55; nA = 3; pier = .42; span = (y1-y0-pier*(nA+1))/nA; th = .28
        y = y0
        for k in range(nA):
            mb.box((x,y,Z0-.1),(x+th,y+pier,zt)); ya = y+pier; yb = ya+span; m = (ya+yb)/2; rad = span/2; spr = min(1.55,zt-.2-rad*.8)
            t = np.linspace(0,np.pi,17); arc = np.c_[m-np.cos(t)*rad, spr+np.sin(t)*rad*.62]
            for (p,q2) in zip(arc[:-1],arc[1:]):
                v=[[x,p[0],p[1]],[x,q2[0],q2[1]],[x,q2[0],zt],[x,p[0],zt],[x+th,p[0],p[1]],[x+th,q2[0],q2[1]],[x+th,q2[0],zt],[x+th,p[0],zt]]
                mb.add(v,q=[[0,1,2,3],[4,7,6,5],[0,4,5,1]],u=[[a[1]+a[0],a[2]] for a in v])
            y = yb
        mb.box((x,y,Z0-.1),(x+th,y+pier,zt)); mb.box((x+th,y0,Z0-.1),(pc['x1'],y0+.25,.75))
        P('arcade',mb,'stucco',.82)
        mb = MB(); O = np.array([x-.45,y0-.35,zt-.02]); e = np.array([0,1,0.]); top = np.array([pc['x1']+.1,y0-.35,zt+.42]); s = top-O; B = np.linalg.norm(s); s /= B; n = np.cross(s,e); Lp = y1-y0+.35
        dk = MB(); ts = np.arange(.2,Lp,.61); dk.beams([O+e*t+s*.1-n*.06 for t in ts],[O+e*t+s*(B-.1)-n*.06 for t in ts],.09,.14); dk.boxes([O+e*Lp/2+s*B/2+n*.02],[[e*Lp/2,s*B/2,n*.015]]); P('pdeck',dk,'darkwood',.70)
        aa,bb = np.meshgrid(np.arange(int(Lp/.262))*.262+.1,np.arange(int(B/.345)+1)*.345-.05); a=aa.ravel();b=bb.ravel();nT=len(a); Or=O+np.outer(a,e)+np.outer(b,s)+np.outer(.045+r.normal(0,.003,nT),n); v=np.clip(1+r.normal(0,.16,nT),.55,1.4); mb.rep(TV,TQ,None,np.repeat(np.stack([e,s,n])[None],nT,0),Or,np.c_[v,v,v],tu=TU); P('ptile',mb,'tile',.86,smooth=True)
    # --- chimney, stucco with a tile cap
    cx,cy = V['chimney']; mb = MB(); mb.box((cx-.6,cy-.4,-.2),(cx+.6,cy+.35,2.6)); mb.box((cx-.42,cy-.36,2.6),(cx+.42,cy+.35,5.2)); mb.box((cx-.5,cy-.44,5.2),(cx+.5,cy+.43,5.32)); P('chim',mb,'stucco',.81)
    mb = MB(); mb.box((cx-.3,cy-.22,5.32),(cx+.3,cy+.22,5.6),(.6,.6,.6)); mb.box((cx-.42,cy-.34,5.6),(cx+.42,cy+.34,5.68),(.55,.55,.55)); P('chimcap',mb,'tile',.87)
    # --- roof jacks
    mb = MB(); O,e,s,poly,B = SL[0][1]; n=np.cross(s,e)
    for a,b in ((4,3.2),(9,2.4),(13,3.6)):
        p=O+e*a+s*b+n*.1
        if inpoly(a,b,poly): mb.beams([p],[p+np.array([0,0,.55])],.09,.09)
    P('jacks',mb,'galv',.75)
    # --- interior: floor, inner drywall skins, ceiling glow, simple furniture
    mb = MB()
    for (a,b,ops) in W: wall_skin(mb,a,b,ops,-.09,.015,zlo=0.)
    xm=(R[0]['x0']+R[0]['x1'])/2; q=R[0]; mb.box((xm,q['y0'],Z0),(xm+.12,q['y1'],Z0+H)); mb.box((q['x0'],q['y0'],Z0+H-.03),(q['x1'],q['y1'],Z0+H))
    ys_=np.linspace(q['y0'],q['y1'],5)
    for y in ys_[1:-1]: mb.box((q['x0'],y-.06,Z0),(xm-.9,y+.06,Z0+H)); mb.box((xm+.12,y+.54,Z0),(q['x1'],y+.66,Z0+H))
    P('drywall',mb,'drywall',.78)
    # furniture, pictures and shelves so a lit window has something in it
    mb = MB(); art = MB()
    for k in range(4):
        for sd,(xa,xb) in enumerate(((q['x0']+.3,xm-.2),(xm+.3,q['x1']-.3))):
            ya,yb = ys_[k]+.4+(.6 if sd else 0),ys_[k+1]-.4
            for _ in range(3):
                cx_,cy_ = r.uniform(xa+.5,xb-.5),r.uniform(ya,yb); wd,dp,ht = r.uniform(.5,1.1),r.uniform(.3,.6),r.choice([.45,.75,.9,1.9],p=[.35,.3,.2,.15]); mb.box((cx_-wd/2,cy_-dp/2,Z0),(cx_+wd/2,cy_+dp/2,Z0+ht),tuple(np.array([1,1,1])*r.uniform(.5,2.2)))
            xw = xm-.02 if sd == 0 else xm+.14
            for _ in range(3): y_=r.uniform(ya,yb); h_=r.uniform(.3,.8); w_=r.uniform(.25,.7); art.box((xw-.02,y_-w_/2,Z0+1.2),(xw+.02,y_+w_/2,Z0+1.2+h_),tuple(r.uniform(.2,1.6,3)))
    P('furn',mb,'furn',.95); P('art',art,'furn',.95)
    # lamps stand low in corners, so rooms fall off from bright to dim; some rooms stay dark
    mb = MB()
    for k in range(4):
        for sd,(xa,xb) in enumerate(((q['x0']+.5,xm-.5),(xm+.5,q['x1']-.5))):
            on = r.random() < (.97 if vn == 'A' else .88)
            if not on: continue
            y0_,y1_ = ys_[k]+.45+(.6 if sd else 0),ys_[k+1]-.45
            cm_,cn_ = (xa+xb)/2,(y0_+y1_)/2; e0_ = r.uniform(.5,1.3); mb.box((cm_-.5,cn_-.5,Z0+H-.12),(cm_+.5,cn_+.5,Z0+H-.06),(e0_,)*3)
            for _ in range(int(r.integers(1,3))):
                cx_,cy_ = r.uniform(xa,xb),r.choice([y0_,y1_]); z_ = Z0+r.choice([1.0,1.5,2.35]); e_ = r.uniform(1.6,3.6); mb.box((cx_-.16,cy_-.16,z_),(cx_+.16,cy_+.16,z_+.26),(e_*2.0,)*3)
    for q2 in R[1:]:      # the smaller wings have windows too
        cx_,cy_ = (q2['x0']+q2['x1'])/2,(q2['y0']+q2['y1'])/2; mb.box((cx_-.4,cy_-.4,Z0+H-.14),(cx_+.4,cy_+.4,Z0+H-.08),(1.,)*3); mb.box((cx_+.9,cy_-.9,Z0+1.1),(cx_+1.2,cy_-.6,Z0+1.36),(4.5,)*3)
    P('lamps',mb,'glow',.9)
    # wall lanterns by the garage and door
    mb = MB(); bk = MB()
    for (a,b,ops) in W:
        a3=np.array([*a,Z0],float); b3=np.array([*b,Z0],float); d=b3-a3; d/=np.linalg.norm(d); n=np.cross([0,0,1.],d)
        for o in ops:
            for s in ((o[0]-.3,o[0]+o[1]+.3) if o[4]=='garage' else (o[0]-.28,) if o[4]=='door' else ()):
                p=a3+d*s+n*.22+np.array([0,0,1.9]); mb.boxes([p],[np.diag([.05,.05,.09])],(6,6,6)); bk.boxes([p+[0,0,.12],p-[0,0,.11]],[np.diag([.09,.09,.025])]*2)
    P('lantern',mb,'glow',.92); P('lanternb',bk,'bronze',.92)
    return parts

def ruin(vn, seed):
    """burned lot: slab, stem walls, ash bed, debris in 12 patches, chimney. -> (name, mesh, patch index or None)"""
    V = VAR[vn]; r = rng(seed*57+ord(vn)); parts = []; R = V['rects']
    def inside(x,y,m=0):
        k = np.zeros(np.shape(x),bool)
        for q in R: k |= (x>q['x0']-m)&(x<q['x1']+m)&(y>q['y0']-m)&(y<q['y1']+m)
        return k
    mb = MB()
    for q in R: mb.box((q['x0']-.1,q['y0']-.1,-.6),(q['x1']+.1,q['y1']+.1,.12))
    parts.append(('slab',mb.mesh('rslab',MAT['ash']),'slab'))
    # stem walls and surviving stucco wall bits
    mb = MB()
    for wi,(a,b,ops) in enumerate(V['walls']):
        a3=np.array([*a,0.],float); b3=np.array([*b,0.],float); L=np.linalg.norm(b3-a3); d=(b3-a3)/L; n=np.cross([0,0,1.],d); s=0
        while s < L-.3:
            w=r.uniform(.5,3.0); e=min(s+w,L)
            if r.random()<.62:
                f=detail.wall_fragment(a3,d,n,s,e,r.choice([.35,.6,.9,1.2,1.6],p=[.36,.28,.20,.11,.05]),r,int(r.integers(999)))
                for q_,c_,v_,u_ in zip(f.q,f.c,f.v,f.u): pass
                k0=mb.n; mb.v+=f.v; mb.c+=f.c; mb.u+=f.u; mb.q+=[q_+k0 for q_ in f.q]; mb.t+=[q_+k0 for q_ in f.t]; mb.n+=f.n
            s=e+r.uniform(0,.8)
    parts.append(('stem',mb.mesh('rstem',MAT['debris']),'p5'))
    # ash bed heightfield
    xs=np.arange(min(q['x0'] for q in R)-1.2,max(q['x1'] for q in R)+1.2,.14); ys=np.arange(min(q['y0'] for q in R)-1.2,max(q['y1'] for q in R)+1.2,.14); X,Y=np.meshgrid(xs,ys)
    ins=np.zeros_like(X)
    for q in R: ins=np.maximum(ins, smooth(-.9,.6,np.minimum.reduce([X-q['x0'],q['x1']-X,Y-q['y0'],q['y1']-Y])))
    def bedh(x,y): return .05+.55*np.maximum(0,fbm(x*.55,y*.55,seed,4)-.36)+.22*(fbm(x*2.3,y*2.3,seed+5,4))+.07*fbm(x*9,y*9,seed+9,3)
    Z=ins*bedh(X,Y)-.12*(1-ins)
    nx,ny=4,3
    bx=np.linspace(xs[0],xs[-1],nx+1); by=np.linspace(ys[0],ys[-1],ny+1)
    G=np.stack([X,Y,Z],-1)
    for i in range(nx):
        for j in range(ny):
            a=(xs>=bx[i]-.15)&(xs<=bx[i+1]+.01); b=(ys>=by[j]-.15)&(ys<=by[j+1]+.01); g=G[np.ix_(b,a)]
            if g.size and g[...,2].max()>0: mb=MB(); mb.grid(g); parts.append((f'bed{i}{j}',mb.mesh(f'rbed{i}{j}',MAT['ash'],True),f'p{i*ny+j}'))
    def pick(n,m=.5):
        x=r.uniform(xs[0],xs[-1],n*3); y=r.uniform(ys[0],ys[-1],n*3); k=inside(x,y,m); x=x[k][:n]; y=y[k][:n]; return x,y
    def patch(x,y): return np.clip(np.searchsorted(bx,x)-1,0,nx-1)*ny+np.clip(np.searchsorted(by,y)-1,0,ny-1)
    MBs={k:MB() for k in range(nx*ny)}; RU={k:MB() for k in range(nx*ny)}; CH={k:MB() for k in range(nx*ny)}
    # small chunks
    n=13000; x,y=pick(n,.9); n=len(x); sz=.018+.15*r.random(n)**5.; M=rot_frames(n,r,.9); A=M*(sz[:,None,None]*np.c_[r.uniform(.6,1.8,n),r.uniform(.5,1.2,n),r.uniform(.12,.6,n)][:,:,None])
    pal=np.array([[.62,.61,.60],[.50,.49,.48],[.36,.355,.35],[.20,.195,.19],[.07,.068,.066],[.30,.20,.15],[.36,.255,.21],[.72,.70,.68]]); col=pal[r.choice(8,n,p=[.05,.08,.17,.22,.24,.13,.08,.03])]*r.uniform(.8,1.15,(n,1))
    C=np.c_[x,y,bedh(x,y)*inside(x,y,0)+sz*.25]; p=patch(x,y)
    for k in MBs:
        m=p==k; MBs[k].boxes(C[m],A[m],col[m],seed=k)
    n2=900; a=r.random(n2)*6.28; q=R[0]; cx0,cy0=(q['x0']+q['x1'])/2,(q['y0']+q['y1'])/2; x=cx0+np.cos(a)*(q['x1']-q['x0'])/2*(1.05+.9*r.random(n2)**2.2); y=cy0+np.sin(a)*(q['y1']-q['y0'])/2*(1.02+.35*r.random(n2)**2); sz=.02+.09*r.random(n2)**3; M=rot_frames(n2,r,.9); A=M*(sz[:,None,None]*np.c_[r.uniform(.6,2.2,n2),r.uniform(.5,1.2,n2),r.uniform(.1,.5,n2)][:,:,None]); col=pal[r.choice(8,n2)]*.8; kp=np.abs(y)<9.6; MBs[4].boxes(np.c_[x,y,sz*.2][kp],A[kp],col[kp],seed=77)
    # curled stucco sheets: a few big folded skins, many scraps
    for big,cnt in ((True,15),(False,120)):
        x,y=pick(cnt,.5); p=patch(x,y)
        for i,m_ in enumerate(detail.sheets(r,list(zip(x,y)),lambda a,b:bedh(a,b),big,seed+7)):
            T=MBs[p[i]]; k0=T.n; T.v+=m_.v; T.c+=m_.c; T.u+=m_.u; T.q+=[q_+k0 for q_ in m_.q]; T.n+=m_.n
    # burned timbers
    n=95; x,y=pick(n,.4); n=len(x); p=patch(x,y); L=r.uniform(.5,4.2,n); th=r.random(n)*6.28; el=r.normal(0,.16,n); d=np.c_[np.cos(th)*np.cos(el),np.sin(th)*np.cos(el),np.sin(el)]; c0=np.c_[x,y,bedh(x,y)+.08+np.abs(el)*L/2]
    for k in CH:
        m=p==k; CH[k].beams(c0[m]-d[m]*L[m][:,None]/2,c0[m]+d[m]*L[m][:,None]/2,.055,.095,c=(1,1,1),seed=k) if m.any() else None
    # rusted metal: bent flashing, pipes, ducts, bed springs left out on purpose (no belongings)
    n=120; x,y=pick(n,.5); n=len(x); p=patch(x,y)
    for i in range(n):
        z=float(bedh(x[i],y[i]))
        if r.random()<.55:
            t=np.linspace(0,1,10); L=r.uniform(.8,3.); a=r.random()*6.28; pts=np.c_[x[i]+np.cos(a)*L*t+.25*np.sin(t*r.uniform(2,7)),y[i]+np.sin(a)*L*t+.25*np.cos(t*r.uniform(2,6)),z+.08+.35*r.random()*np.sin(t*np.pi)]; RU[p[i]].beams(pts[:-1],pts[1:],r.choice([.02,.03,.06]),r.choice([.02,.03,.05]))
        else:
            u,v=np.meshgrid(np.linspace(-.5,.5,8),np.linspace(-.5,.5,5)); a,b=r.uniform(.5,1.6),r.uniform(.2,.7); X=np.stack([u*a,v*b,.25*np.sin(u*r.uniform(3,9)+i)*a*.35+.1*v],-1)@rot_frames(1,r,.4)[0]+np.array([x[i],y[i],z+.15]); RU[p[i]].grid(X)
    # water heater, furnace and a dishwasher box: anonymous appliances
    for kind in range(1):
        x,y=pick(200,-.8); k=patch(x[:1],y[:1])[0]; z=float(bedh(x[0],y[0]))
        if kind==0:
            t=np.linspace(0,2*np.pi,20); X=np.zeros((4,20,3))
            for j,h in enumerate((0,.5,1.0,1.4)): X[j]=np.c_[x[0]+.26*np.cos(t)+h*.06,y[0]+.26*np.sin(t),np.full(20,z+h)]
            RU[k].grid(X); 
        else: RU[k].boxes([[x[0],y[0],z+.35]],rot_frames(1,r,.15)*np.array([.32,.30,.42])[None,:,None])
    # roof tile shards thick along the old eaves
    n=1500; x,y=pick(n,.9); e=np.ones(len(x),bool); dist=np.full(len(x),-9.)
    for q in R: dist=np.maximum(dist,np.minimum.reduce([x-q['x0'],q['x1']-x,y-q['y0'],q['y1']-y]))
    keep=(dist<1.1)|(r.random(len(x))<.18); x=x[keep]; y=y[keep]; n=len(x); p=patch(x,y); M=rot_frames(n,r,.45)*r.uniform(.35,.95,(n,1,1)); O=np.c_[x,y,bedh(x,y)*inside(x,y)+.05]; g=r.uniform(.45,1.,n); col=np.c_[.40*g,.21*g+.03,.14*g+.04]; ashy=r.random(n)<.45; col[ashy]=col[ashy]*.35+.15; col*=.8
    for k in MBs: m=p==k; MBs[k].rep(TV,TQ,None,M[m],O[m],col[m],tu=TU,seed=k)
    for k in MBs:
        if MBs[k].n: parts.append((f'deb{k}',MBs[k].mesh(f'rdeb{vn}{k}',MAT['debris']),f'p{k}'))
        if RU[k].n: parts.append((f'rus{k}',RU[k].mesh(f'rrus{vn}{k}',MAT['rust']),f'p{k}'))
        if CH[k].n: parts.append((f'cha{k}',CH[k].mesh(f'rcha{vn}{k}',MAT['char']),f'p{k}'))
    # brick chimney(s)
    cx,cy=V['chimney']; spots=[(cx,cy+(.5 if cy<0 else -.5),r.uniform(3.4,6.2))]
    if r.random()<.45: spots.append((r.uniform(12,16),r.uniform(1,4),r.uniform(2.2,4.6)))
    for k,(a_,b_,h_) in enumerate(spots):
        br,so,st=detail.chimney(a_,b_,h_,r,int(r.integers(3)))
        for nm_,m_,mt in (('br',br,'brick'),('so',so,'char'),('st',st,'mortar')): parts.append((f'chim{nm_}{k}',m_.mesh(f'rch{vn}{seed}{nm_}{k}',MAT[mt]),'chim'))
    # buckled garage door lying on the drive
    for (a,b,ops) in V['walls']:
        for o in ops:
            if o[4]=='garage':
                a3=np.array([*a,0.],float); b3=np.array([*b,0.],float); d=(b3-a3)/np.linalg.norm(b3-a3); n=np.cross([0,0,1.],d); u,v=np.meshgrid(np.linspace(0,1,24),np.linspace(0,1,16)); X=a3+(o[0]+u[...,None]*o[1])*d+n*(v[...,None]*1.6-1.1)+np.stack([0*u,0*u,.22+.35*fbm(u*3,v*2+seed,seed,3)+.02*np.sin(v*50)],-1); mb=MB(); mb.grid(X); parts.append(('gdoor',mb.mesh('rgd',MAT['rust']),'p0'))
    return parts
