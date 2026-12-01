# Camera finish: aerial haze from depth, filmic curve, vignette, slight softness, grain. Run with blender's python.
import sys, os, glob, numpy as np, OpenImageIO as oiio
HERE = os.path.dirname(os.path.abspath(__file__))
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def key(ks,t):
    xs=[k[0] for k in ks]; vs=np.array([np.atleast_1d(k[1]) for k in ks],float); i=int(np.clip(np.searchsorted(xs,t)-1,0,len(xs)-2)); f=sm(xs[i],xs[i+1],t); return vs[i]*(1-f)+vs[i+1]*f
def blur(a,s):
    if s<=0: return a
    k=int(s*3)+1; x=np.arange(-k,k+1); w=np.exp(-x*x/(2*s*s)); w/=w.sum()
    for ax in (0,1):
        p=np.pad(a,[(k,k) if i==ax else (0,0) for i in range(a.ndim)],mode='edge'); o=0
        for i,ww in enumerate(w): o=o+ww*np.take(p,range(i,i+a.shape[ax]),axis=ax)
        a=o
    return a
def agx(c):
    M=np.array([[.842479062253094,.0423282422610123,.0423756549057051],[.0784335999999992,.878468636469772,.0784336],[.0792237451477643,.0791661274605434,.879142973793104]])
    v=np.maximum(c@M,1e-10); v=np.clip((np.log2(v)+12.47393)/(4.026069+12.47393),0,1); x=v; x2=x*x; x4=x2*x2
    v=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232
    return v
def look(v,sl,pw,sat):
    l=(v*np.array([.2126,.7152,.0722])).sum(-1,keepdims=True); v=np.maximum(v,0)**pw*sl; return np.clip(l**pw*sl+sat*(v-l**pw*sl),0,None)
def agx_out(v):
    Mi=np.array([[1.19687900512017,-.0528968517574562,-.0529716355144438],[-.0980208811401368,1.15190312990417,-.0980434501171241],[-.0990297440797205,-.0989611768448433,1.15107367264116]])
    return np.clip(v@Mi,0,1)
def grade(fp, out, t):
    b=oiio.ImageBuf(fp); chs=[]; pxs=[]
    for si in range(max(1,b.nsubimages)):
        bb=oiio.ImageBuf(fp,si,0); chs+=list(bb.spec().channelnames); pxs.append(np.asarray(bb.get_pixels(oiio.FLOAT),dtype=np.float32).reshape(bb.spec().height,bb.spec().width,-1))
    ch=chs; px=np.concatenate(pxs,-1)
    g=lambda sfx:px[...,[i for i,c in enumerate(ch) if c.endswith(sfx)][0]]
    c=np.stack([g('Combined.R'),g('Combined.G'),g('Combined.B')],-1) if any(x.endswith('Combined.R') for x in ch) else px[...,:3]
    h,w=c.shape[:2]; c=np.nan_to_num(c,nan=0,posinf=8,neginf=0)
    exp=float(key([(0,4.7),(.14,4.4),(.31,1.75),(.56,1.75),(.74,1.95),(.95,2.65)],t)[0]); c=c*exp
    yy=np.linspace(0,1,h)[:,None,None]; nd=float(key([(0,.55),(.2,.50),(.33,.36),(.6,.40),(.78,.72),(.93,.80)],t)[0]); c=c*(1-nd*(1-sm(0,.46,yy))); 
    xx=np.linspace(-1,1,w)[None,:,None]; rr=np.sqrt(xx**2+((yy*2-1)*h/w)**2*1.0); c=c*(1-.16*sm(.5,1.2,rr))
    hi=np.maximum(c-1.1,0); c=c+.10*blur(np.minimum(hi,6),w/160)+.05*blur(np.minimum(hi,6),w/45)
    v=agx(c); tint=key([(0,(1.0,1.0,1.0)),(.2,(1,1,1)),(.72,(1.02,1,.97)),(.93,(1.015,1.0,.97))],t); v=look(v*tint,1.0,float(key([(0,1.56),(.2,1.50),(.33,1.40),(.93,1.36)],t)[0]),float(key([(0,1.12),(.3,1.12),(.93,1.18)],t)[0])); v=agx_out(v)
    bp=float(key([(0,.030),(.33,.026),(.93,.016)],t)[0]); v=np.clip((v-bp)/(1-bp),0,1)
    # a graduated filter, as a camera operator would use: sky highlights behind the words roll off under a ceiling
    y2=np.linspace(0,1,h)[:,None]; x2=np.linspace(0,1,w)[None,:]; tall=h>w
    lo,hi_=(.38,.66) if tall else (.22,.54); left=1-.75*sm(.40,1.0,x2) if not tall else np.ones_like(x2); top=1-sm(.04,.36,y2)
    zone=np.maximum((1-sm(lo,hi_,y2))*left,top*.97)
    L_=((np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4))*np.array([.2126,.7152,.0722])).sum(-1); cap=.135+(1-zone)**1.6*1.3; kn=cap*.45
    L2=np.where(L_>kn,kn+(cap-kn)*(1-np.exp(-(L_-kn)/(cap-kn))),L_); L2=L_*(1-sm(0,.06,zone))+L2*sm(0,.06,zone); v=np.clip(v,0,1)*((L2/np.maximum(L_,1e-5))**(1/2.3))[...,None]
    # the lens: a little red and blue fringe toward the corners
    yi,xi=np.mgrid[0:h,0:w].astype(np.float32); cxx,cyy=(w-1)/2,(h-1)/2
    for ch_,k_ in ((0,1.0006),(2,.9994)):
        sx_=np.clip((xi-cxx)*k_+cxx,0,w-1.001); sy_=np.clip((yi-cyy)*k_+cyy,0,h-1.001); x0_=sx_.astype(int); y0_=sy_.astype(int); fx_=sx_-x0_; fy_=sy_-y0_; a_=v[...,ch_]
        v[...,ch_]=(a_[y0_,x0_]*(1-fx_)+a_[y0_,x0_+1]*fx_)*(1-fy_)+(a_[y0_+1,x0_]*(1-fx_)+a_[y0_+1,x0_+1]*fx_)*fy_
    v=v+.45*(v-blur(v,w/1600*1.0)); r=np.random.default_rng(int(t*1e5)); n=blur(r.normal(0,1,(h,w,1)),w/1600*.6)*1.6; v=v+n*.006*(.4+v*(1-v)*2.4)
    v=np.clip(v,0,1); o=oiio.ImageBuf(oiio.ImageSpec(w,h,3,oiio.UINT8)); o.set_pixels(oiio.ROI(0,w,0,h,0,1,0,3),np.ascontiguousarray(v.astype(np.float32))); o.write(out)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:]; d=os.path.join(HERE,a[0]); n=int(a[1]) if len(a)>1 else 240
    for fp in sorted(glob.glob(d+'/f*.exr')):
        f=int(os.path.basename(fp)[1:5]); grade(fp,fp[:-4]+'.png',f/(n-1))
