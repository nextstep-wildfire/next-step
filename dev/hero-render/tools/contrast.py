import sys;from PIL import Image;import numpy as np
for p in sys.argv[1:]:
    im=Image.open(p); W,H=im.size; a=np.asarray(im).astype(float)/255; a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)@[.2126,.7152,.0722]
    f=lambda y0,y1:(round(1.05/(np.median(a[int(y0*H):int(y1*H),int(.06*W):int(.5*W)])+.05),2),round(1.05/(np.percentile(a[int(y0*H):int(y1*H),int(.06*W):int(.5*W)],99)+.05),2))
    print(p[-14:],'headline 10-27%',f(.10,.27),'lede 27-36%',f(.27,.36))
