# White text against every frame at the real text positions. contrast.py <rects.json> land|port <png...>
# 'patch' is the worst 12 px square under the text, the honest number for someone reading; 'median' is the whole box.
import sys,json;from PIL import Image;import numpy as np
R=json.load(open(sys.argv[1]));K=sys.argv[2];F=sys.argv[3:];W={}
for p in F:
    im=Image.open(p).convert('RGB');w,h=im.size;a=np.asarray(im).astype(float)/255;L=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)@[.2126,.7152,.0722]
    for vp,d in R.items():
        if d['kind']!=K: continue
        for k,(x0,y0,x1,y1,fs,fw) in d['rects'].items():
            b=L[max(0,int(y0*h)):int(np.ceil(y1*h)),max(0,int(x0*w)):int(np.ceil(x1*w))];s=max(1,int(round(12*w/fw)));hh,ww=b.shape[0]//s*s,b.shape[1]//s*s
            t=b[:hh,:ww].reshape(hh//s,s,ww//s,s).mean((1,3)) if hh and ww else b
            c=1.05/(t.max()+.05);m=1.05/(np.median(b)+.05);q=W.setdefault((k,vp),[99,'',99,'',0,[]]);need=3 if k=='h1' else 4.5
            if c<q[0]:q[0],q[1]=c,p[-8:-4]
            if m<q[2]:q[2],q[3]=m,p[-8:-4]
            if c<need:q[4]+=1;q[5].append(int(p[-8:-4]))
for (k,vp),q in sorted(W.items()):print(f'{k:6}{vp:14} worst patch {q[0]:5.2f} at {q[1]}  worst median {q[2]:5.2f} at {q[3]}  frames under: {q[4]}/{len(F)}',(min(q[5]),max(q[5])) if q[5] else '')
