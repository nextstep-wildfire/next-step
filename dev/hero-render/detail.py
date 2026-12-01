# Things that make the street look used: vehicles, broken chimneys, crumpled wall sheets, burned hedges, site mess.
import bpy, math, numpy as np
from geo import *
import mats
MAT = mats.MAT

# ---------- vehicles: lofted bodies, good from about 12 m and further ----------
KIND = {
 # L length, W half width, H roof, belt height, profile of roof line as (x fraction, height fraction), hood height
 'sedan': dict(L=4.75,W=.91,H=1.45,belt=.95,hood=.92,tail=1.0,top=[(.27,0),(.40,.97),(.50,1),(.66,.97),(.86,.08),(.90,0)]),
 'suv':   dict(L=4.80,W=.96,H=1.75,belt=1.10,hood=1.08,tail=1.10,top=[(.24,0),(.36,.96),(.50,1),(.90,.96),(.985,.10),(.99,0)]),
 'pickup':dict(L=5.75,W=.99,H=1.86,belt=1.18,hood=1.14,tail=1.05,top=[(.23,0),(.33,.96),(.42,1),(.58,.97),(.62,.05),(.625,0)]),
 'van':   dict(L=5.70,W=1.00,H=2.35,belt=1.25,hood=1.15,tail=1.25,top=[(.10,0),(.22,.90),(.30,1),(.95,1),(.995,.2),(1.,0)]),
}
def vehicle(kind, name, burned=False, paint='carwhite', seed=0):
    k = KIND[kind]; L,W = k['L'],k['W']; r = rng(seed+77); n = 64; t = np.linspace(0,1,n); x = (t-.5)*L
    fx = np.array([p[0] for p in k['top']]); fh = np.array([p[1] for p in k['top']]); cab = np.interp(t,fx,fh,left=0,right=0)
    nose = 1-(1-np.clip(t/.07,0,1))**2.2; rear = 1-(1-np.clip((1-t)/.05,0,1))**2.2
    hood = np.where(t < fx[0], k['hood']-.13*np.clip(1-t/fx[0],0,1)**1.3, 0); belt = np.where(t < fx[0], hood, np.where(t > fx[-1], k['tail'], k['belt']+(k['tail']-k['belt'])*np.clip((t-fx[0])/(fx[-1]-fx[0]),0,1)))
    w = W*(.80+.20*np.minimum(nose,rear)); lowz = .30+.16*(1-np.minimum(nose,rear)); belt = .62+(belt-.62)*(.72+.28*np.minimum(nose,rear))
    roof = belt+cab*(k['H']-k['belt']); rw = w*(1-.26*cab)-.05*(cab < .02)
    sag = .10 if burned else 0
    if burned: roof = roof-cab*(.16*fbm(t*5,t*0,seed,3)); belt = belt-.05*fbm(t*9,t*0,seed+4,3)
    # one side of the ring, low to centre
    ring = [np.c_[w*.93,lowz], np.c_[w*.995,lowz+.10], np.c_[w*1.0,(lowz+belt)/2], np.c_[w*.985,belt-.06], np.c_[w*.955,belt], np.c_[rw+(w*.955-rw)*.06,belt+(roof-belt)*.92], np.c_[rw*.90,roof-.015*cab], np.c_[rw*.5,roof+.02], np.c_[rw*0,roof+.03]]
    P = np.array(ring); G = np.zeros((17,n,3))
    for i in range(9): G[i] = np.c_[x,P[i][:,0],P[i][:,1]]; G[16-i] = np.c_[x,-P[i][:,0],P[i][:,1]]
    if burned: G[...,2] += .03*(fbm(G[...,0]*2.1,G[...,1]*2.1+seed,seed,3)-.5)-sag*1.6; G[...,1] *= 1+.03*(fbm(G[...,0]*1.5,G[...,2]*2,seed+8,3)-.5)
    body = MB(); glass = MB(); idx = np.arange(17*n).reshape(17,n); fb=[]; fg=[]
    pil = [fx[1]*.5+fx[2]*.5-.0, (fx[2]+fx[3])/2+.02, fx[3]]
    for i in range(16):
        for j in range(n-1):
            tm = (t[j]+t[j+1])/2; q = [idx[i,j],idx[i,j+1],idx[i+1,j+1],idx[i+1,j]]; sidewin = i in (4,11) and cab[j] > .55 and cab[j+1] > .55; ws = i in (5,6,7,8,9,10) and (fx[0]+.015 < tm < fx[1]-.005 or fx[3]+.01 < tm < fx[-2]-.01) and cab[j] > .12
            if kind == 'van' and (tm > .42 or (ws and tm > .5)): sidewin = ws = False
            if sidewin and any(abs(tm-p) < .011 for p in pil): sidewin = False
            (fg if sidewin or ws else fb).append(q)
    V = G.reshape(-1,3); body.add(V,q=fb); glass.add(V,q=fg)
    for j,s in ((0,1),(n-1,-1)): body.add(G[:,j],q=[[a,a+1,15-a,16-a] if s > 0 else [16-a,15-a,a+1,a] for a in range(8)])
    body.add(np.array([[x[2],-W*.9,.32],[x[-3],-W*.9,.32],[x[-3],W*.9,.32],[x[2],W*.9,.32]]),q=[[0,1,2,3]])
    out = []
    if not burned:
        out += [(body.mesh(name+'_b',MAT[paint],True)), (glass.mesh(name+'_g',MAT['carglass'],True))]
    else: out.append(body.mesh(name+'_b',MAT['husk'],True))
    ty = MB(); rim = MB(); tr = MB(); wr = .34 if kind in ('sedan','suv') else .38
    a = np.linspace(0,2*np.pi,26)
    for xc in (-L/2+L*.185,L/2-L*.20):
        for s in (-1,1):
            yo = s*(W*.985); rr = wr if not burned else wr*.62
            for rad,y0,m in ((rr,yo-s*.21,ty),(rr*.64,yo-s*.01,rim)):
                X = np.zeros((2,26,3)); X[0] = np.c_[xc+rad*np.cos(a),np.full(26,y0),rr+rad*np.sin(a)]; X[1] = np.c_[xc+rad*np.cos(a),np.full(26,yo+s*.02),rr+rad*np.sin(a)]; m.grid(X); m.add(np.r_[[[xc,yo+s*.02,rr]],X[1]],t=[[0,q,q+1] for q in range(1,26)])
            R2 = wr+.07; mm = a[(a >= -.01)&(a <= np.pi+.01)]; Y = np.c_[xc+R2*np.cos(mm),np.full(len(mm),yo+s*.012),wr+R2*np.sin(mm)]; tr.add(np.r_[[[xc,yo+s*.012,wr]],Y],t=[[0,q,q+1] for q in range(1,len(mm))])
    if not burned:
        out.append(ty.mesh(name+'_t',MAT['tyre'],True)); out.append(rim.mesh(name+'_r',MAT['carsilver'],False))
        for s in (-1,1):
            tr.boxes([[x[-1]-.06,s*W*.70,.92 if kind != 'van' else 1.1]],[np.diag([.05,.12,.07])],(1,1,1))
        tr.box((x[0]-.01,-W*.6,.42),(x[0]+.14,W*.6,.60)); tr.box((x[-1]-.10,-W*.75,.40),(x[-1]+.02,W*.75,.56))
        if kind == 'pickup': tr.box((.145*L,-W*.80,k['tail']-.02),(.485*L,W*.80,k['tail']+.045))
        lt = MB()
        zh = belt[4]-.16
        for s in (-1,1): lt.boxes([[x[2]+.06,s*W*.60,zh]],[np.diag([.14,.17,.065])],(1,1,1))
        tr.boxes([[x[1]+.02,0,zh-.03]],[np.diag([.13,W*.40,.085])],(1,1,1)); tr.boxes([[x[1]+.02,0,.50]],[np.diag([.16,W*.55,.07])],(1,1,1)); lt.boxes([[x[0]-.02,0,.54]],[np.diag([.01,.15,.075])],(1.6,1.6,1.6)); lt.boxes([[x[-1]+.03,0,.80]],[np.diag([.01,.15,.075])],(1.6,1.6,1.6))
        # door shut lines and sill
        for xf in (fx[1]*.45+fx[0]*.55,(fx[2]+fx[3])/2+.02): tr.boxes([[(xf-.5)*L,0,.72]],[np.diag([.006,W+.004,.28])])
        rd = MB()
        for s in (-1,1): rd.boxes([[x[-2]-.02,s*W*.78,.86 if kind != 'van' else 1.15]],[np.diag([.05,.08,.09])])
        for s in (-1,1): tr.boxes([[(-.5+fx[1])*L-.15,s*(W+.10),k['belt']+.06]],[np.diag([.07,.10,.07])])
        out.append(lt.mesh(name+'_l',MAT['carsilver'])); out.append(rd.mesh(name+'_x',MAT['carred']))
    out.append(tr.mesh(name+'_k',MAT['tyre']))
    return out
CACHE = {}
def put_vehicle(S, kind, M, burned=False, paint='carwhite', seed=0):
    key = (kind,burned,paint,seed if burned else 0)
    if key not in CACHE: CACHE[key] = vehicle(kind,f'v_{kind}_{burned}_{paint}_{seed}',burned,paint,seed)
    return [obj('veh',m,S.collection,M) for m in CACHE[key]]

# ---------- chimneys that have been through a fire ----------
def chimney(cx, cy, h, r, kind):
    """brick by course so the top breaks raggedly; firebox opening; returns (brick, soot, stucco) builders"""
    br = MB(); so = MB(); st = MB(); W0,D0 = r.uniform(.60,.95),r.uniform(.38,.50); W1 = r.uniform(.34,.46); D1 = r.uniform(.30,.36); zs0 = r.uniform(1.3,1.8); zs1 = zs0+r.uniform(.4,1.0); cr = .078; lean = r.normal(0,.012,2); asym = r.uniform(-.25,.25)
    lost = r.choice([-1,1]); bite = r.uniform(.0,.9)
    nz = int(h/cr); C=[];A=[];K=[]
    def bl(z): return float(np.clip((z-zs0)/(zs1-zs0),0,1))
    for i in range(nz):
        z = i*cr; f = bl(z); w = W0+(W1-W0)*round(f*5)/5; d = D0+(D1-D0)*round(f*5)/5; ox = asym*f+lean[0]*z; oy = lean[1]*z; flare = .05 if (kind == 0 and h-.45 < z < h-.2) else 0; w += flare; d += flare
        for side in range(4):
            ln = 2*(w if side%2 == 0 else d); m = max(2,int(round(ln/.205))); bw = ln/m
            for k in range(m):
                u = -ln/2+(k+.5)*bw+(.5*bw if i%2 else 0)-(.25*bw if i%2 else 0)
                # ragged top, and bricks missing on the upper corner
                top_l = h-.55*fbm(np.array(u*2.2+side*3.1),np.array(i*0+cx),int(cx*7)%91,3)-(bite if u*lost > 0 else 0)*float(r.random() < .9)
                if z > top_l or r.random() < .012: continue
                jig = r.normal(0,.0035)
                if side == 0: p,ax = [cx+ox+u,cy+oy-d+.05,z],[[bw*.475,0,0],[0,.052+jig,0],[0,0,cr*.44]]
                if side == 2: p,ax = [cx+ox+u,cy+oy+d-.05,z],[[bw*.475,0,0],[0,.052+jig,0],[0,0,cr*.44]]
                if side == 1: p,ax = [cx+ox+w-.05,cy+oy+u,z],[[.052+jig,0,0],[0,bw*.475,0],[0,0,cr*.44]]
                if side == 3: p,ax = [cx+ox-w+.05,cy+oy+u,z],[[.052+jig,0,0],[0,bw*.475,0],[0,0,cr*.44]]
                if z < 1.02 and side == 2 and abs(u) < .42: continue   # firebox
                C.append(p); A.append(ax); v = float(np.clip(1+r.normal(0,.16),.5,1.5)); hue = r.random(); K.append((v*(1.05 if hue < .7 else .8),v*(1. if hue < .7 else .92),v))
    br.boxes(np.array(C),np.array(A),np.array(K),seed=int(abs(cx*31)))
    f = lambda z:bl(z)
    for z0,z1 in ((0,zs0),(zs0,zs1),(zs1,h-.9-bite)):
        w = W0+(W1-W0)*f((z0+z1)/2)-.03; d = D0+(D1-D0)*f((z0+z1)/2)-.03; oz = asym*f((z0+z1)/2)
        if z1-z0 < .1: continue
        if z0 == 0: so.box((cx-w,cy-d,0),(cx+w,cy+d-.35,z1)); so.box((cx-w,cy+d-.35,1.0),(cx+w,cy+d-.012,z1)); st.box((cx-w,cy+d-.36,0),(cx-.43,cy+d-.012,1.)); st.box((cx+.43,cy+d-.36,0),(cx+w,cy+d-.012,1.))
        else: st.box((cx-w+oz+lean[0]*z0,cy-d,z0),(cx+w+oz+lean[0]*z0,cy+d,z1),(1,1,1))
    # plaster that stayed on in patches
    if kind == 2:
        for s in range(34):
            z = r.uniform(.2,h-1.); wq = W0+(W1-W0)*f(z); dq = D0+(D1-D0)*f(z); a = r.integers(4); e = r.uniform(.12,.5); hh = r.uniform(.06,.34); ox = asym*f(z)+lean[0]*z
            if a == 0: st.box((cx+ox-wq*.9*r.random()-.02,cy-dq-.03,z),(cx+ox+wq*.9*r.random()+.02,cy-dq-.003,z+hh),(.95,.90,.84))
            elif a == 1: st.box((cx+ox+wq+.003,cy-dq*r.random(),z),(cx+ox+wq+.03,cy+dq*r.random(),z+hh),(.95,.90,.84))
            elif a == 2: st.box((cx+ox-wq*.9*r.random()-.02,cy+dq+.003,max(z,1.1)),(cx+ox+wq*.9*r.random(),cy+dq+.03,max(z,1.1)+hh),(.95,.90,.84))
            else: st.box((cx+ox-wq-.03,cy-dq*r.random(),z),(cx+ox-wq-.003,cy+dq*r.random(),z+hh),(.95,.90,.84))
    # fallen bricks round the foot
    n = 170; a = r.random(n)*6.28; rd = .7+1.9*r.random(n)**1.6; M = rot_frames(n,r,.8)*np.array([.1,.05,.035])[None,:,None]; v = np.clip(1+r.normal(0,.2,n),.45,1.5); br.boxes(np.c_[cx+np.cos(a)*rd,cy+np.sin(a)*rd,.12+.40*np.exp(-rd)+.05*r.random(n)],M,np.c_[v,v,v],seed=5)
    return br,so,st

# ---------- crumpled stucco and lath, standing wall ends, steel ----------
def sheets(r, pts, bedh, big, seed):
    """long sheets of stucco skin folded over the ash, one mesh builder per point"""
    out = []
    for i,(x,y) in enumerate(pts):
        a = r.uniform(1.2,3.8) if big else r.uniform(.3,1.1); b = r.uniform(.7,1.7) if big else r.uniform(.2,.7); nu,nv = (40,20) if big else (14,9)
        u,v = np.meshgrid(np.linspace(-.5,.5,nu),np.linspace(-.5,.5,nv)); th = r.random()*6.28
        eu = 1+.35*(fbm(v*5+i,v*0+seed,seed+1,3)-.5); ev = 1+.5*(fbm(u*5+i,u*0+seed,seed+2,3)-.5); px = u*a*eu; py = v*b*ev
        fold = r.uniform(1.5,3.5); cr = .16*np.abs(np.sin(u*a*fold+2.2*fbm(u*3+i,v*3,seed+3,3)))*min(1,a/2)+.10*fbm(u*a*2+i,v*b*2,seed+4,4)+(v+.5)**2*r.uniform(-.05,.5)*b
        wx = x+px*np.cos(th)-py*np.sin(th); wy = y+px*np.sin(th)+py*np.cos(th); Z = bedh(wx,wy)*.75+cr+.03
        g = r.uniform(.18,.50); nn = fbm(u*a*1.6+i,v*b*1.6,seed+9,4)[...,None]; soot = np.clip(nn*2.6-.75,0,1); c = np.array([g,g*.97,g*.93])*(.28+.72*soot)
        # tear holes: drop faces by noise
        m = MB(); X = np.stack([wx,wy,Z],-1); hole = fbm(u*a*1.1+i*3,v*b*1.1,seed+12,3); idx = np.arange(nu*nv).reshape(nv,nu); q = np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1); keep = hole[:-1,:-1] > .36; m.add(X.reshape(-1,3),q=q[keep],c=c.reshape(-1,3)); out.append(m)
    return out
def wall_fragment(a3, d, n, s, e, hmax, r, seed):
    """stucco wall stub with a broken top and sometimes half a window"""
    m = MB(); k = max(8,int((e-s)/.07)); t = np.linspace(s,e,k); stp = np.floor(fbm(np.floor(t*2.6)/2.6*1.1+seed,t*0,seed,2)*5)/5; top = hmax*np.clip(.35+.95*stp+.16*(fbm(t*6+seed,t*0,seed+1,3)-.5),.12,1.); top = top+np.where(r.random(k) < .3,r.normal(0,.025,k),0); top = np.maximum(np.round(top/.04)*.04,.10)
    nzr = 9
    for o in (0,.15):
        X = np.zeros((nzr,k,3)); C = np.zeros((nzr,k,3))
        for j,f in enumerate(np.linspace(0,1,nzr)): X[j] = a3+np.outer(t,d)+n*o+np.outer(top*f-.1*(f == 0),[0,0,1]); g = (.40-.015*j)*(.22+.78*np.clip(fbm(t*1.7+seed,t*0+f*2.2,seed+3,4)*2.8-.85,0,1)); C[j] = np.c_[g,g*.965,g*.91]
        m.grid(X,c=C)
    X = np.zeros((2,k,3)); X[0] = a3+np.outer(t,d)+np.outer(top,[0,0,1]); X[1] = X[0]+n*.15; m.grid(X,c=(.30,.28,.26))
    for tt,ss in ((0,s),(k-1,e)): p = a3+d*ss; m.add(np.array([p,p+n*.15,p+n*.15+[0,0,top[tt]],p+[0,0,top[tt]]]),q=[[0,1,2,3]],c=(.25,.23,.21))
    return m
