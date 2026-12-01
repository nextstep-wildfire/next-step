# Pops and flicker. motion.py <folder>: each frame against the average of its two neighbours, per block. A thing that appears for one frame,
# jumps or blinks stands out; smooth movement does not. Prints the worst frames and the worst block, and the brightness curve's largest kinks.
import sys,glob;from PIL import Image;import numpy as np
fs=sorted(glob.glob(sys.argv[1]+'/f*.png'));A=[]
for f in fs:
    m=Image.open(f).convert('L');w,h=m.size;A.append(np.asarray(m.resize((w*240//max(w,h),h*240//max(w,h)),1)).astype(np.float32))
A=np.stack(A);R=np.abs(A[1:-1]-(A[:-2]+A[2:])/2);n,h,w=R.shape;b=12;B=R[:,:h//b*b,:w//b*b].reshape(n,h//b,b,w//b,b).mean((2,4));mx=B.reshape(n,-1).max(1);mean=R.mean((1,2));base=np.array([np.median(mean[max(0,i-6):i+7]) for i in range(n)])
print('frames',len(fs),'whole-frame residual, worst against its neighbours:',[(int(i)+1,round(float(mean[i]/max(base[i],.05)),2),round(float(mean[i]),2)) for i in np.argsort(-(mean/np.maximum(base,.2)))[:8]])
o=[]
for i in np.argsort(-mx)[:14]: j=int(B[i].argmax());y,x=divmod(j,B.shape[2]);o.append((int(i)+1,round(float(mx[i]),1),f'x={x*b/w:.2f} y={y*b/h:.2f}'))
print('worst blocks',o);L=A.mean((1,2));d=np.diff(L,2);print('brightness kinks',[(int(i)+1,round(float(d[i]),2)) for i in np.argsort(-abs(d))[:8]])
