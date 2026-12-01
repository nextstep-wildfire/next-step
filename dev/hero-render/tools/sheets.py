import sys,glob;from PIL import Image,ImageDraw;import numpy as np
d=sys.argv[1];fs=sorted(glob.glob(d+'/f*.png'))
for k in range(0,len(fs),20):
    S=Image.new('RGB',(1920,5*270))
    for i,f in enumerate(fs[k:k+20]):
        m=Image.open(f).resize((480,270),1);ImageDraw.Draw(m).text((4,4),f[-8:-4],fill='red');S.paste(m,(480*(i%4),270*(i//4)))
    S.save(f'out/sheet_{k//20}.png')
p=None;o=[]
for f in fs:
    a=np.asarray(Image.open(f).resize((160,90),1)).astype(float).mean(-1);
    if p is not None:o.append((round(float(np.abs(a-p).mean()),2),round(float(a.mean()-p.mean()),2),f[-8:-4]))
    p=a
print('biggest frame to frame changes',sorted(o,reverse=True)[:12]);print('biggest brightness steps',sorted(o,key=lambda x:-abs(x[1]))[:8])
