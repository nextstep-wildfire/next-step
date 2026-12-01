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
def load(fp):
    """scene colour and how much of each pixel is open sky (from the mist pass)"""
    b=oiio.ImageBuf(fp); chs=[]; pxs=[]
    for si in range(max(1,b.nsubimages)):
        bb=oiio.ImageBuf(fp,si,0); chs+=list(bb.spec().channelnames); pxs.append(np.asarray(bb.get_pixels(oiio.FLOAT),dtype=np.float32).reshape(bb.spec().height,bb.spec().width,-1))
    px=np.concatenate(pxs,-1); g=lambda sfx:px[...,[i for i,c in enumerate(chs) if c.endswith(sfx)][0]]
    c=np.stack([g('Combined.R'),g('Combined.G'),g('Combined.B')],-1) if any(x.endswith('Combined.R') for x in chs) else px[...,:3]
    m=[i for i,x in enumerate(chs) if 'Mist' in x]; mist=np.nan_to_num(px[...,m[0]]) if m else np.zeros(c.shape[:2],np.float32)
    env=np.stack([g('Environment.R'),g('Environment.G'),g('Environment.B')],-1) if any(x.endswith('Environment.R') for x in chs) else c*0
    f=lambda a:np.nan_to_num(a,nan=0,posinf=8,neginf=0)
    return f(c),np.minimum(f(env),f(c)),mist
LUM=np.array([.2126,.7152,.0722])
def lin(v): return np.where(v<=.04045,v/12.92,((np.maximum(v,0)+.055)/1.055)**2.4)
def expo(t): return float(key([(0,4.7),(.14,4.4),(.31,2.15),(.55,2.15),(.645,1.62),(.76,1.95),(.95,2.65)],t)[0])
def curve(c,t):
    v=agx(c); tint=key([(0,(1.0,1.0,1.0)),(.2,(1,1,1)),(.55,(1,1,1)),(.645,(1.05,1,.92)),(.78,(1.02,1,.97)),(.93,(1.015,1.0,.97))],t); v=look(v*tint,1.0,float(key([(0,1.56),(.2,1.50),(.33,1.40),(.93,1.36)],t)[0]),float(key([(0,1.12),(.3,1.12),(.93,1.18)],t)[0])); v=agx_out(v)
    bp=float(key([(0,.030),(.33,.026),(.93,.016)],t)[0]); return np.clip((v-bp)/(1-bp),0,1)
def zone(h,w):
    """where the words sit, 1 under them, 0 well below: the shape of the graduated filter"""
    y=np.linspace(0,1,h)[:,None]; x=np.linspace(0,1,w)[None,:]
    if h>w: return (1-sm(.54,.65,y))*np.ones_like(x)
    a=(1-sm(.41,.51,y))*(1-.6*sm(.66,1.0,x)); b=1-sm(.07,.34,y)
    c=(1-sm(.475,.575,y))*(1-sm(.70,.88,x))     # the honesty line under Start reaches lower, on the left only: the last light on the right stays
    return 1-(1-a)*(1-b)*(1-c)
def level(t,d):
    """scene light of a grey that ends up at display luminance d"""
    lo,hi=-12.,5.
    for _ in range(40):
        m=(lo+hi)/2; lo,hi=(m,hi) if float(lin(curve(np.full((1,3),2.**m),t))[0]@LUM)<d else (lo,m)
    return 2.**lo
def small(a,k): h,w=a.shape[0]//k*k,a.shape[1]//k*k; return a[:h,:w].reshape(h//k,k,w//k,k).mean((1,3))
def big(a,h,w):
    y=np.clip(np.linspace(0,a.shape[0]-1,h),0,a.shape[0]-1); x=np.linspace(0,a.shape[1]-1,w); y0=np.minimum(y.astype(int),a.shape[0]-2); x0=np.minimum(x.astype(int),a.shape[1]-2); fy=(y-y0)[:,None]; fx=(x-x0)[None,:]
    return (a[y0][:,x0]*(1-fx)+a[y0][:,x0+1]*fx)*(1-fy)+(a[y0+1][:,x0]*(1-fx)+a[y0+1][:,x0+1]*fx)*fy
SKYL,GNDL,TOP=.135,.125,.160   # display luminance the sky and the land behind the words settle at, and the ceiling (white on .160 reads 5.0 to 1)
def burn(c,env,mist,t):
    """burn in the light behind the words, the way a print is burned in: broad and soft, so cloud texture stays. The sky's own share
    of every pixel is known (env), so leaves and the skyline keep their true edges."""
    h,w=mist.shape; k=max(1,min(h,w)//135); z=zone(h,w); sky=sm(.90,.995,mist)
    land=np.maximum(c-env,0); far=sm(.004,.011,blur(np.minimum(mist,.012),max(min(h,w)/1080*2.5,1.5)))*(1-sky)     # softened first: leaf gaps would print dots
    far=far*(1-sm(.56,.62,np.linspace(0,1,h)[:,None]))     # the sea sits under the same sky the lens sees
    def gain(L,m,d,div):
        s=min(h,w)/k/div; num=blur(small(L*m,k),s); den=blur(small(m,k),s); Lb=big(num/np.maximum(den,1e-3),h,w); return np.maximum((1+(np.maximum(Lb,0)/level(t,d))**3)**(-1/3),1e-4)**z
    gs=gain(env@LUM,sky,SKYL,8); gl=gain(land@LUM,1-sky,GNDL,12)
    Lc=np.maximum(c@LUM,1e-5); share=blur(np.clip((env@LUM)/Lc,0,1),.6)     # a share, not a difference: the leftover noise of one pass cannot print dots
    warm=sm(.54,.62,t)*(1-sm(.70,.82,t)); sea=1-(far[...,None]*(.5*sm(.54,.66,t)+warm*np.array([.0,.12,.22])))      # sea and headland take the evening with the sky
    o=c*((share*gs)[...,None]+((1-share)*gl)[...,None]*sea); l=(o@LUM)[...,None]
    return np.maximum(l+(o-l)*(1+.15*share*(1-gs))[...,None],0),z
def grade(fp, out, t, seed=None, px=None):
    c,env,mist=px or load(fp); x=expo(t); h,w=mist.shape; c,z=burn(c*x,env*x,mist,t); c=c+.0025*np.array([1.,.97,.95])      # veiling glare: no lens gives pure black, and the curve misbehaves there
    yy=np.linspace(0,1,h)[:,None,None]; xx=np.linspace(-1,1,w)[None,:,None]; rr=np.sqrt(xx**2+((yy*2-1)*h/w)**2*1.0); c=c*(1-.16*sm(.5,1.2,rr))
    hi=np.maximum(c-1.1,0); wide=lambda a,s:np.stack([big(blur(small(a[...,i],4),s/4),h,w) for i in range(3)],-1); c=c+.10*wide(np.minimum(hi,6),w/160)+.05*wide(np.minimum(hi,6),w/45)
    v=curve(c,t)
    # the last little bit: single bright spots behind the words roll off, nothing else is touched
    L_=lin(v)@LUM; k0,k1=.115,TOP; L2=np.where(L_>k0,k0+(k1-k0)*(1-np.exp(-(L_-k0)/(k1-k0))),L_); zc=sm(.55,.95,z); v=v*(((L_*(1-zc)+L2*zc)/np.maximum(L_,1e-5))**(1/2.3))[...,None]
    # the lens: a little red and blue fringe toward the corners
    yi,xi=np.mgrid[0:h,0:w].astype(np.float32); cxx,cyy=(w-1)/2,(h-1)/2
    for ch_,k_ in ((0,1.0006),(2,.9994)):
        sx_=np.clip((xi-cxx)*k_+cxx,0,w-1.001); sy_=np.clip((yi-cyy)*k_+cyy,0,h-1.001); x0_=sx_.astype(int); y0_=sy_.astype(int); fx_=sx_-x0_; fy_=sy_-y0_; a_=v[...,ch_]
        v[...,ch_]=(a_[y0_,x0_]*(1-fx_)+a_[y0_,x0_+1]*fx_)*(1-fy_)+(a_[y0_+1,x0_]*(1-fx_)+a_[y0_+1,x0_+1]*fx_)*fy_
    v=v+.45*(v-blur(v,w/1600*1.0)); r=np.random.default_rng(int(t*1e5) if seed is None else seed); n=blur(r.normal(0,1,(h,w,1)),w/1600*.6)*1.6; v=v+n*.0045*(.4+v*(1-v)*2.4)
    v=np.clip(v,0,1); o=oiio.ImageBuf(oiio.ImageSpec(w,h,3,oiio.UINT8)); o.set_pixels(oiio.ROI(0,w,0,h,0,1,0,3),np.ascontiguousarray(v.astype(np.float32))); o.write(out)
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:]; o=a.pop(a.index('--to')+1) if '--to' in a else None; a=[k for k in a if k!='--to']; d=os.path.join(HERE,a[0]); n=int(a[1]) if len(a)>1 and a[1] else 240; lo,hi=(int(x) for x in a[2].split('-')) if len(a)>2 else (0,n)
    for fp in sorted(glob.glob(d+'/f*.exr')):
        f=int(os.path.basename(fp)[1:5])
        if lo<=f<=hi: grade(fp,os.path.join(o,os.path.basename(fp)[:-4]+'.png') if o else fp[:-4]+'.png',f/(n-1))
