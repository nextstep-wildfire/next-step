# Mesh building helpers: everything in metres, numpy first, one attribute set ("uvw" for textures, "Col" for tint).
import bpy, numpy as np, math
from mathutils import Matrix, Vector

def rng(seed): return np.random.default_rng(seed)

def _hash(ix, iy, seed):
    h = (ix.astype(np.int64)*374761393 + iy.astype(np.int64)*668265263 + seed*1442695041) & 0xffffffff
    h = ((h ^ (h >> 13))*1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffff)/65535.0

def vnoise(x, y, seed=0):
    x = np.asarray(x, float); y = np.asarray(y, float)
    ix = np.floor(x); iy = np.floor(y); fx = x-ix; fy = y-iy
    fx = fx*fx*fx*(fx*(fx*6-15)+10); fy = fy*fy*fy*(fy*(fy*6-15)+10)
    a = _hash(ix, iy, seed); b = _hash(ix+1, iy, seed); c = _hash(ix, iy+1, seed); d = _hash(ix+1, iy+1, seed)
    return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy

def fbm(x, y, seed=0, oct=5, gain=.5, ridge=False):
    s = 0; a = 1; n = 0; f = 1
    for i in range(oct):
        v = vnoise(np.asarray(x)*f+i*17.3, np.asarray(y)*f-i*9.1, seed+i)
        if ridge: v = 1-abs(2*v-1)
        s = s+v*a; n += a; a *= gain; f *= 2.03
    return s/n

def smooth(a, b, x):
    t = np.clip((np.asarray(x, float)-a)/(b-a), 0, 1); return t*t*(3-2*t)

_BX = np.array([[[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1]],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
 [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],[[1,1,-1],[-1,1,-1],[-1,1,1],[1,1,1]],
 [[-1,1,-1],[-1,-1,-1],[-1,-1,1],[-1,1,1]],[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]], float)
_BU = [(0,1),(0,1),(0,2),(0,2),(1,2),(1,2)]

class MB:
    """mesh builder"""
    def __init__(s): s.v=[]; s.q=[]; s.t=[]; s.u=[]; s.c=[]; s.n=0
    def add(s, v, q=None, t=None, u=None, c=(1,1,1)):
        v = np.asarray(v, float).reshape(-1,3)
        s.v.append(v)
        if q is not None and len(q): s.q.append(np.asarray(q)+s.n)
        if t is not None and len(t): s.t.append(np.asarray(t)+s.n)
        u = v if u is None else np.asarray(u, float)
        if u.shape[1] == 2: u = np.c_[u, np.zeros(len(u))]
        s.u.append(u)
        c = np.asarray(c, float)
        s.c.append(np.broadcast_to(c, (len(v),3)) if c.ndim == 1 else c)
        s.n += len(v)
    def boxes(s, C, A, c=(1,1,1), seed=0):
        """C (N,3) centres, A (N,3,3) half axis vectors as rows"""
        C = np.atleast_2d(np.asarray(C, float)); A = np.asarray(A, float).reshape(-1,3,3); N = len(C)
        if N == 0: return
        if len(A) == 1 and N > 1: A = np.repeat(A, N, 0)
        B = _BX.reshape(24,3)
        v = C[:,None,:]+np.einsum('kj,njd->nkd', B, A)
        L = np.linalg.norm(A, axis=2)
        # longest axis runs along texture u so wood grain follows the board
        order = np.argsort(-L, axis=1); inv = np.argsort(order, axis=1)
        uv = np.zeros((N,24,3)); off = rng(seed+N).random((N,2))*7
        for f,(a,b) in enumerate(_BU):
            pa = B[f*4:f*4+4]
            for k in range(4):
                ua = pa[k,a]*L[:,a]; ub = pa[k,b]*L[:,b]
                swap = inv[:,a] > inv[:,b]
                uv[:,f*4+k,0] = np.where(swap, ub, ua)+off[:,0]
                uv[:,f*4+k,1] = np.where(swap, ua, ub)+off[:,1]
        q = np.arange(24*N).reshape(-1,4)
        c = np.asarray(c, float)
        col = c if c.ndim == 1 else np.repeat(c, 24, 0)
        s.add(v.reshape(-1,3), q=q, u=uv.reshape(-1,3), c=col)
    def box(s, lo, hi, c=(1,1,1)):
        lo = np.array(lo, float); hi = np.array(hi, float)
        s.boxes([(lo+hi)/2], [np.diag((hi-lo)/2)], c, seed=int(abs(lo.sum()*97))%9999)
    def beams(s, P, Q, w, h, up=(0,0,1), c=(1,1,1), seed=0):
        """boards from P to Q with section w (side) by h (along up)"""
        P = np.atleast_2d(np.asarray(P,float)); Q = np.atleast_2d(np.asarray(Q,float))
        d = Q-P; L = np.linalg.norm(d,axis=1,keepdims=True); d = d/np.maximum(L,1e-9)
        up = np.broadcast_to(np.asarray(up,float), d.shape).copy()
        bad = abs((up*d).sum(1)) > .98; up[bad] = (1,0,0)
        side = np.cross(d, up); side /= np.linalg.norm(side,axis=1,keepdims=True); u2 = np.cross(side,d)
        A = np.stack([d*L/2, side*w/2, u2*h/2], 1)
        s.boxes((P+Q)/2, A, c, seed)
    def grid(s, X, c=(1,1,1), u=None):
        """X (r,k,3)"""
        r,k = X.shape[:2]; i = np.arange(r*k).reshape(r,k)
        q = np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
        cc = np.asarray(c,float); cc = cc.reshape(-1,3) if cc.ndim == 3 else cc
        s.add(X.reshape(-1,3), q=q, u=None if u is None else u.reshape(-1,u.shape[-1]), c=cc)
    def rep(s, tv, tq, tt, M, O, c, tu=None, seed=0):
        """replicate template tv over N frames: M (N,3,3) rows=axes, O (N,3)"""
        N = len(O); K = len(tv)
        if N == 0: return
        v = O[:,None,:]+np.einsum('kj,njd->nkd', tv, M)
        off = (np.arange(N)*K)[:,None,None]
        q = None if tq is None else (np.asarray(tq)[None]+off).reshape(-1,4)
        t = None if tt is None else (np.asarray(tt)[None]+off).reshape(-1,3)
        tu = tv if tu is None else np.asarray(tu)
        tu = np.c_[tu,np.zeros(len(tu))] if tu.shape[1] == 2 else tu
        u = (tu[None]+(rng(seed).random((N,1,3))*9)).reshape(-1,3)
        c = np.asarray(c,float); c = c if c.ndim == 1 else np.repeat(c,K,0)
        s.add(v.reshape(-1,3), q=q, t=t, u=u, c=c)
    def mesh(s, name, mats, smooth=False):
        me = bpy.data.meshes.new(name)
        if s.n == 0: return me
        v = np.concatenate(s.v).astype(np.float32)
        q = np.concatenate(s.q) if s.q else np.zeros((0,4),int)
        t = np.concatenate(s.t) if s.t else np.zeros((0,3),int)
        nl = len(q)*4+len(t)*3; nf = len(q)+len(t)
        me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel())
        me.loops.add(nl); me.loops.foreach_set('vertex_index', np.r_[q.ravel(), t.ravel()].astype(np.int32))
        me.polygons.add(nf)
        me.polygons.foreach_set('loop_start', np.r_[np.arange(len(q))*4, len(q)*4+np.arange(len(t))*3].astype(np.int32))
        me.polygons.foreach_set('use_smooth', np.full(nf, smooth))
        me.update(calc_edges=True)
        a = me.attributes.new('uvw','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector', np.concatenate(s.u).astype(np.float32).ravel())
        c = np.concatenate(s.c).astype(np.float32)
        a = me.attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color', np.c_[c, np.ones(len(c),np.float32)].astype(np.float32).ravel())
        for m in (mats if isinstance(mats,(list,tuple)) else [mats]): me.materials.append(m)
        return me

def obj(name, me, coll=None, M=None):
    o = bpy.data.objects.new(name, me); (coll or bpy.context.scene.collection).objects.link(o)
    if M is not None: o.matrix_world = M
    return o

def rot_frames(N, r, tilt=1.0):
    """random frames; tilt 0 = flat, 1 = any"""
    a = r.random(N)*2*np.pi; th = np.arccos(1-2*r.random(N)*.5)*tilt
    ph = r.random(N)*2*np.pi
    n = np.c_[np.sin(th)*np.cos(ph), np.sin(th)*np.sin(ph), np.cos(th)]
    x = np.c_[np.cos(a), np.sin(a), np.zeros(N)]; x -= n*(x*n).sum(1)[:,None]; x /= np.linalg.norm(x,axis=1)[:,None]
    y = np.cross(n,x)
    return np.stack([x,y,n],1)
