# dissolve.py <graded folder>: joins the last second of clouds to the second before the opening (f0312-f0335), so the film loops inside the file.
# The opening's camera is already pushing in by about .00019 a frame when the film starts, so its still ground is eased in at that rate first.
import sys, numpy as np; from PIL import Image; from scipy.ndimage import affine_transform
d = sys.argv[1]; HOLD,FADE,PUSH = 72,24,.00019
rd = lambda n: np.asarray(Image.open(f'{d}/{n}.png').convert('RGB')).astype(np.float32)
sm = lambda x: x*x*(3-2*x)
def pulled(a,k):
    z = 1+PUSH*k; h,w = a.shape[:2]     # k frames before the opening the lens is a touch wider
    return np.stack([affine_transform(a[...,c],[z,z],offset=[(h-1)/2*(1-z),(w-1)/2*(1-z)],order=3,mode='reflect') for c in range(3)],-1)
for j in range(1,FADE+1):
    k = FADE+1-j; w = sm(j/(FADE+1)); v = rd(f'gd{HOLD+j:03d}')*(1-w)+pulled(rd(f'gm{k:03d}'),k)*w
    Image.fromarray(np.clip(v+.5,0,255).astype(np.uint8)).save(f'{d}/f{239+HOLD+j:04d}.png')
