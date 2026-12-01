# join.py <decoded or graded folder>: frame to frame change through the end of the pull-back, the clouds, and over the loop's join (frame 335 to 0)
import sys,numpy as np;from PIL import Image
d=sys.argv[1];L=lambda f:np.asarray(Image.open(f'{d}/f{f%336:04d}.png').convert('L').resize((480,270) if Image.open(f'{d}/f0000.png').width>1200 else (270,480),1)).astype(np.float32)
for a,b in ((236,244),(328,348)):
    p=L(a)
    for f in range(a+1,b): c=L(f);x=np.abs(c-p);h=c.shape[0];print(f%336,'top %.2f bottom %.2f mean %+.2f'%(x[:int(h*.4)].mean(),x[int(h*.6):].mean(),(c-p).mean()));p=c
p=L(200);w=[]
for f in range(201,336): c=L(f);w.append((round(float(np.abs(c-p).mean()),2),f));p=c
print('worst steps 201 to 311',sorted([k for k in w if k[1]<312])[-4:])
