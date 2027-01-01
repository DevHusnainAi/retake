"""Draws the drapes of the home page from height, light and shade. No photos. draw.py <near|far|floor> <scale>"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, zoom
F=np.float32; S=float(sys.argv[2]) if len(sys.argv)>2 else 1
def noise(rng,h,w,cy,cx):
    im=Image.fromarray(rng.normal(size=(cy+3,cx+3)).astype(F)).resize((w,h),Image.BICUBIC); z=np.asarray(im); return z/np.abs(z).max()
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
NEAR=[(0,'3d0414'),(.18,'6d0719'),(.36,'a80f1c'),(.54,'dc2a1c'),(.70,'ff5630'),(.84,'ff9468'),(1,'ffe0cd')]
FAR=[(0,'8c0f1f'),(.25,'c8241f'),(.5,'f4512f'),(.72,'ff8a5e'),(.88,'ffbd9c'),(1,'fff0e6')]
def grade(v,ramp):
    k=[r[0] for r in ramp]; c=np.array([[int(r[1][i:i+2],16) for i in (0,2,4)] for r in ramp],float)
    return np.stack([np.interp(v,k,c[:,i]) for i in range(3)],-1).astype(F)
def save(rgb,a,name,q=84):
    im=Image.fromarray(np.dstack([rgb,a*255]).clip(0,255).astype("uint8"),"RGBA"); im.save(name+".webp",quality=q,alpha_quality=90,method=4); print(name,im.size)
def drape(name,seed,N,ramp,top,foot,power,gain):
    rng=np.random.default_rng(seed); H,W=int(2000*S),int(1500*S)
    y,x=np.mgrid[0:H,0:W].astype(F); v=y/H
    prof=foot+(top-foot)*(1-v)**power
    prof=prof+.012*np.sin(v*5.5+seed)
    edge=W*prof; s=x/edge
    n1=noise(rng,H,W,3,4); n2=noise(rng,H,W,5,9)
    sway=.030*np.sin(v*3.1+s*4+seed)*(v**1.2)
    w=s+sway+.020*n1+.018*np.sin(s*17+seed)+.010*np.sin(s*37+1+v*1.5)
    p=2*np.pi*N*w
    big=.5+.5*np.cos(p); big=big**.9
    amp=.55+.45*np.sin(w*23+seed)**2
    small=.5+.5*np.cos(p*2.37+1.4+1.6*n1)
    h=big*amp+.20*small*(1-big)+.05*n2
    f=edge/N*.36
    gy,gx=np.gradient(h); gx=gx*f; gy=gy*f
    inv=1/np.sqrt(gx*gx+gy*gy+1); nx,ny=-gx*inv,-gy*inv
    # the light stands on stage, to the right of this drape and a little up
    d=np.clip((nx*.62-ny*.28+inv*.73),0,1)
    silk=np.clip(nx*.40-ny*.16+inv*.90,0,1)**11
    back=np.clip(-nx,0,1)**1.5
    ao=np.clip(.70+.75*(h-blur(h,(50*S,42*S))),.25,1.15)
    lum=(.10+.56*d**1.6+.30*silk+.10*back)*ao
    lit=.40+.78*smooth(0,1.02,s)**1.1
    lit*=1.04-.30*smooth(.55,1,v)
    lum=lum*lit*gain
    lum+=np.exp(-((1-s)*edge/(16*S))**2)*.12   # light through the thin edge
    lum+=rng.normal(size=lum.shape).astype(F)*.010
    a=np.clip((1-s)*edge+.5,0,1)
    save(grade(np.clip(lum,0,1),ramp),blur(a,.6),name)
def floor():
    rng=np.random.default_rng(3); H,W=int(800*S),int(2880*S); y,x=np.mgrid[0:H,0:W].astype(F); v=y/H; z=1/(v+.12); X=(x/W-.5)*z*9
    k=np.floor(X); f=X-k; tone=rng.random(999)[(k.astype(int)+500)%999]
    b=.20+.07*tone+.03*noise(rng,H,W,5,260); b*=1-.45*np.exp(-(np.minimum(f,1-f)/.02)**2)
    pool=np.exp(-(((x/W-.5)/.27)**2+((v-.25)/.45)**2)); l=b*(.6+1.5*pool)+.34*pool**2+rng.normal(size=b.shape)*.008
    save(grade(np.clip(l,0,1),NEAR),smooth(0,.06,v)*(1-smooth(.55,1,v)),"floor",80)
{"near":lambda:drape("near",2,7.5,NEAR,.98,.30,2.1,1.12),"far":lambda:drape("far",5,8.5,FAR,.98,.36,1.55,1.0),"shut":lambda:drape("shut",9,8,NEAR,1.0,1.0,1,1.0),"floor":floor}[sys.argv[1]]()
