"""Builds every tileable PBR map: *_c albedo, *_n normal (OpenGL), *_r packed AO/roughness/metal. Run: python3 tools/textures.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
N=1024; R=np.random.default_rng(4); Y,X=np.mgrid[0:N,0:N]/N
def noise(beta=1.8,lo=1,hi=512,sx=1,sy=1):
    f=np.fft.fftfreq(N)*N; k=np.hypot(f[None,:]*sx,f[:,None]*sy); a=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**beta,0)
    h=np.fft.ifft2(np.fft.fft2(R.standard_normal((N,N)))*a).real; h-=h.mean(); h/=h.std(); return np.clip(h*.22+.5,0,1)
def cells(n,j=1.,k=2):
    g=int(np.sqrt(n)); p=(np.stack(np.meshgrid(np.arange(g),np.arange(g)),-1).reshape(-1,2)+R.random((g*g,2))*j)/g
    q=np.concatenate([p+[a,b] for a in(-1,0,1) for b in(-1,0,1)]); d,i=cKDTree(q).query(np.stack([X.ravel(),Y.ravel()],-1),k=k,workers=-1); return d[:,0].reshape(N,N)*g,d[:,1].reshape(N,N)*g,(i[:,0]%(g*g)).reshape(N,N)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); mix=lambda a,b,t:a+(b-a)*t
col=lambda *c:np.array(c,float)[None,None,:]/255
def save(n,c,h,s,rough,metal=0.,ao=1.):
    dx=(np.roll(h,1,1)-np.roll(h,-1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; l=np.sqrt(dx*dx+dy*dy+1); nm=np.stack([dx/l,dy/l,1/l],-1)*.5+.5
    cav=np.clip(1-(gaussian_filter(h,12,mode='wrap')-h)*2.6*ao,.25,1); orm=np.stack([cav,np.broadcast_to(rough,(N,N)),np.broadcast_to(metal,(N,N))],-1)
    for k,a,q in(('c',c,86),('n',nm,76),('r',orm,78)): Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(f'public/tex/{n}_{k}.jpg',quality=q,subsampling=0 if k=='n' else 2)
e=lambda a:a[...,None]
big,mid,fine,grain=noise(2.2,1,12),noise(1.7,4,90),noise(1.2,30,400),noise(.4,120,512)
# sand with pebbles
d,_,i=cells(3600); sz=R.random(3600)[i]; peb=np.where(sz>.72,np.sqrt(np.clip(1-(d/(.12+.32*(sz-.72)/.28))**2,0,1)),0); rip=.5+.5*np.sin((Y*22+(mid-.5)*2.4)*2*np.pi)
h=.45*mid+.18*fine+.10*rip*ss(.45,.65,big)+.05*grain+peb*.35; c=mix(col(150,120,84),col(196,164,120),e(big*.5+mid*.5)); c=c*(.86+.28*e(fine)); c=mix(c,col(118,104,88)*(.7+.6*R.random(3600)[i][...,None]),e(peb>.05)); save('sand',c,h,16,.92-.1*peb)
# rock: tilted strata, fractures
w=noise(2,1,24); st=noise(1.5,3,300,2.2,.35); a=1-np.abs(2*noise(1.7,2,200,.6,1.4)-1); d1,d2,_=cells(110); cr=ss(0,.10,d2-d1+(fine-.5)*.12)
h=.45*st+.30*a**2+.16*w+.10*cr+.08*fine; c=mix(col(92,80,68),col(168,145,116),e(ss(.25,.75,.55*st+.45*w))); c=mix(c,col(126,92,66),e(ss(.55,.8,big)*.5)); c*=.62+.38*e(cr); c*=.82+.36*e(fine); save('rock',c,h,26,.86+.1*fine)
# compacted dirt and gravel
d,d2,i=cells(5200); s=R.random(5200)[i]; stn=np.where(s>.45,np.clip(1-d/(.25+.3*s),0,1)**.6,0); h=.4*mid+.38*stn+.15*fine; c=mix(col(120,100,76),col(152,130,100),e(mid)); c=mix(c,mix(col(96,90,82),col(170,158,140),e(R.random(5200)[i])),e(ss(.12,.3,stn))); c*=.84+.3*e(fine); save('gravel',c,h,14,.93-.08*stn)
# concrete: poured panels, tie holes, pores, streaks
pn=np.minimum(np.abs((X*2)%1-.5),np.abs((Y*2)%1-.5)); seam=1-ss(.485,.497,.5-pn*0+0*X) if 0 else ss(.0,.006,np.minimum(np.minimum((X*2)%1,1-(X*2)%1),np.minimum((Y*2)%1,1-(Y*2)%1))/2)
hx,hy=((X*4)%1-.5)/4,((Y*4)%1-.5)/4; hole=ss(.006,.008,np.hypot(hx,hy)); d,_,i=cells(9000); pore=np.where(R.random(9000)[i]>.86,ss(.10,.22,d),1); stk=noise(1.4,2,300,.09,1.6)
d1,d2,_=cells(16,1); ck=ss(0,.012,np.abs(d2-d1)+(mid-.5)*.05+ss(.45,.4,big)*1); h=.30*mid+.12*fine+.22*seam+.2*hole+.10*pore+.10*np.clip(ck,0,1); c=mix(col(128,124,116),col(172,167,156),e(.5*big+.5*mid)); c*=1-.2*e(ss(.5,.82,stk)*ss(.2,.8,big+.2)); c*=.9+.18*e(fine); c*=.7+.3*e(np.minimum(np.minimum(seam,hole),pore)); c*=.72+.28*e(np.clip(ck,0,1)); save('concrete',c,h,15,.84+.12*fine-.08*stk)
# plaster, flaked to brick
by=np.floor(Y*16); bx=(X*8+(by%2)*.5)%1; mort=np.minimum(ss(.02,.06,np.minimum(bx,1-bx)),ss(.05,.14,np.minimum((Y*16)%1,1-(Y*16)%1))); bid=((by*8+np.floor((X*8+(by%2)*.5)%8))*7919%97)/97; chip=ss(.70,.725,.6*big+.3*mid+.16*fine); edge=ss(.66,.70,.6*big+.3*mid+.16*fine)
h=mix(.62+.12*mid+.08*fine,.25*mort+.1*fine,chip); c=mix(col(186,168,136),col(208,192,162),e(mid)); c*=1-.13*e(ss(.55,.85,stk)); c=mix(c,col(150,142,130),e(edge)*.8); br=mix(col(122,70,50),col(160,98,70),e(bid)); br=mix(col(140,132,120),br,e(mort))*(.8+.35*e(fine)); c=mix(c,br,e(chip))*(.93+.14*e(fine)); save('plaster',c,h,18,.9)
# corrugated sheet, neutral paint with rust (tinted in engine)
wv=.5+.5*np.sin(X*2*np.pi*12); rs=ss(.60,.74,.55*big+.35*mid+.2*fine+.16*ss(.5,.8,stk)); jt=ss(0,.004,np.abs((Y*2)%1-.5)/2); h=.8*wv+.05*fine+.10*jt-.05*rs; paint=mix(col(176,176,172),col(214,214,208),e(mid))*(1-.22*e(ss(.45,.8,stk))); rc=mix(col(88,44,24),col(150,84,44),e(fine)); save('corrugated',mix(paint,rc,e(rs))*(.72+.28*e(ss(0,.5,wv)))*(.75+.25*e(jt)),h,30,mix(.52,.92,rs),.15*(1-rs))
# wood planks
pl=np.floor(X*7); px=(X*7)%1; o=R.random(7)[pl.astype(int)]; gr=noise(1.1,3,500,.09,2.2); gap=ss(.0,.03,np.minimum(px,1-px)); h=.55*gap+.22*gr+.1*o; c=mix(col(104,76,50),col(158,124,86),e(.6*gr+.4*o)); c=mix(c,col(130,124,114),e(ss(.4,.8,big)*.55)); save('wood',c*(.35+.65*e(gap)),h,14,.8+.12*gr)
# painted steel: neutral, chipped edges and scratches
im=Image.new('L',(N*3,N*3)); dr=ImageDraw.Draw(im)
for k in range(420):
    x,y=R.random(2)*N; L=8+R.random()**3*150; t=R.random()*np.pi; v=int(60+R.random()*190)
    for a in(0,1,2):
        for b in(0,1,2): dr.line([x+a*N,y+b*N,x+a*N+np.cos(t)*L,y+b*N+np.sin(t)*L],fill=v,width=1)
scr=np.asarray(im)[N:2*N,N:2*N]/255.; chp=ss(.745,.76,.5*mid+.35*fine+.25*big); wear=np.clip(np.maximum(chp,scr*.7),0,1); c=mix(col(176,176,174),col(200,200,196),e(mid)); c*=1-.2*e(ss(.5,.85,stk)); save('paint',mix(c,col(120,108,98),e(wear)),.5+.05*grain+.06*mid-.12*wear,9,mix(.56,.42,wear)+.12*(mid-.5),.75*wear)
# canvas and camouflage weave
wf=.5+.25*np.sin(X*2*np.pi*150)*np.sign(np.sin(Y*2*np.pi*75))+.25*np.sin(Y*2*np.pi*150); fold=noise(2.4,2,20); b1,b2=noise(2.6,3,30),noise(2.6,3,30); c=np.broadcast_to(col(150,128,92),(N,N,3)).copy(); c=mix(c,col(104,96,66),e(ss(.53,.55,b1))); c=mix(c,col(86,66,46),e(ss(.60,.62,b2))); save('camo',c*(.82+.25*e(wf)),.25*wf+.75*fold,12,.95,0,.5)
save('canvas',np.broadcast_to(col(176,166,146),(N,N,3))*(.75+.3*e(wf))*(.9+.2*e(mid)),.3*wf+.6*fold,12,.95,0,.5)
# polymer stipple for the rifle
d,_,_=cells(26000,.7); save('polymer',np.broadcast_to(col(150,150,148),(N,N,3))*(.9+.2*e(fine)),.5*np.clip(1-d*1.3,0,1)+.1*mid,7,.72+.1*fine,0,.3)
# alpha cards
def card(name,draw,w=512,h=512):
    S=3; im=Image.new('RGBA',(w*S,h*S),(0,0,0,0)); draw(ImageDraw.Draw(im),w*S,h*S); im=im.resize((w,h),Image.LANCZOS); a=np.asarray(im).astype(float); al=a[...,3:]/255; rgb=a[...,:3]; bl=np.stack([gaussian_filter(rgb[...,k]*al[...,0],14) for k in range(3)],-1)/np.maximum(gaussian_filter(al[...,0],14)[...,None],1e-3); a[...,:3]=np.where(al>.5,rgb,np.clip(bl,0,255)); Image.fromarray(a.astype('uint8')).save(f'public/tex/{name}.png',optimize=True)
def blade(d,x,y,a,L,wd,c,bend):
    pts=[];p=np.array([x,y],float)
    for k in range(9): pts.append(p.copy()); p+=L/8*np.array([np.sin(a),-np.cos(a)]); a+=bend/8
    l=[(q[0]-wd*(1-k/8.4),q[1]) for k,q in enumerate(pts)]; r=[(q[0]+wd*(1-k/8.4),q[1]) for k,q in enumerate(pts)][::-1]; d.polygon(l+r,fill=c)
def grass(d,w,h):
    for k in range(120):
        t=R.random(); c=tuple(int(v) for v in np.array([132,116,66])*(1-t)+np.array([186,164,104])*t)+(255,); blade(d,w*(.5+(R.random()-.5)*.45),h,(R.random()-.5)*1.3,h*(.35+R.random()*.6),w*.0055,c,(R.random()-.5)*1.4)
card('grass',grass)
def twig(d,x,y,a,L,wd,dep,leaf):
    for k in range(7):
        x2,y2=x+L/7*np.sin(a),y-L/7*np.cos(a); d.line([x,y,x2,y2],fill=(84,66,46,255),width=max(1,int(wd*(1-k/9)))); x,y=x2,y2; a+=(R.random()-.5)*.35
        if dep and R.random()<.85: twig(d,x,y,a+(1 if R.random()<.5 else -1)*(.45+R.random()*.5),L*(.45+R.random()*.2),wd*.6,dep-1,leaf)
        if dep<2: leaf(d,x,y,a)
def sh(d,x,y,a):
    for k in range(3):
        t=R.random(); c=tuple(int(v) for v in np.array([82,88,48])*(1-t)+np.array([138,136,82])*t)+(255,); b=a+(R.random()-.5)*2.6; L=22+R.random()*26; X2,Y2=x+np.sin(b)*L,y-np.cos(b)*L; n=np.array([np.cos(b),np.sin(b)])*L*.24; m=((x+X2)/2,(y+Y2)/2); d.polygon([(x,y),(m[0]+n[0],m[1]+n[1]),(X2,Y2),(m[0]-n[0],m[1]-n[1])],fill=c)
def shrub(d,w,h):
    for k in range(9): twig(d,w*(.5+(R.random()-.5)*.12),h,(k-4)*.27+(R.random()-.5)*.1,h*(.42+R.random()*.2)*(1-.05*abs(k-4)),w*.010,1,sh)
card('shrub',shrub)
def ndl(d,x,y,a):
    for k in range(11):
        t=R.random(); c=tuple(int(v) for v in np.array([40,58,32])*(1-t)+np.array([92,112,60])*t)+(255,); b=a+(R.random()-.5)*2.6; L=40+R.random()*34; d.line([x,y,x+np.sin(b)*L,y-np.cos(b)*L],fill=c,width=7)
card('pine',lambda d,w,h:[twig(d,w*.5,h,q,h*.72,w*.014,2,ndl) for q in(-.22,.0,.24)])
# uniforms: recolour the soldier albedo (desaturate plates to field colours, keep red only on the officer)
import colorsys
a=np.asarray(Image.open('ref/s1.jpg').convert('RGB')).astype(float)/255; mx,mn=a.max(-1),a.min(-1); lum=a@np.array([.3,.59,.11]); red=ss(.12,.3,(a[...,0]-np.maximum(a[...,1],a[...,2])))*ss(.35,.2,a[...,1]); 
red=np.clip((a[...,0]-a[...,1]*1.0-.25)*4,0,1)*np.where(a[...,1]<.35,1,0); g=noise(2.6,3,40); cam=ss(.52,.55,g)
def uni(name,c1,c2,keep,gain):
    base=mix(col(*c1),col(*c2),e(cam))*e(lum)*gain; o=mix(base,a*.8 if keep else base*.45,e(red)); Image.fromarray((np.clip(o,0,1)*255).astype('uint8')).save(f'public/tex/{name}.jpg',quality=90)
uni('soldier_foe',(118,112,84),(84,82,62),0,2.0); uni('soldier_officer',(70,72,76),(58,60,66),1,2.0); uni('soldier_ally',(150,140,112),(122,118,98),0,2.0)
