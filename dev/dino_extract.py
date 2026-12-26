# Planche Gemini 3 × 2 (fond magenta) affichée 1:1 en deux captures (haut, bas) -> sprites à la résolution native (voir docs/MAJ-1.77.md)
# Boss (1.80) : PRE=boss, P forcé à 4.005 (7e argument) : PRE=boss python3 dino_extract.py haut.jpg bas.jpg 832 1248 1 lava,scorp,... 4.005 -> out/boss_<id>.png
# ext.py <top.jpg> <bottom.jpg> <H> <W> <stage> <n1,n2,..>  : planche 3x2 fond magenta -> sprites natifs
import os,sys,numpy as np
os.makedirs('out',exist_ok=True)
from PIL import Image
from scipy import ndimage as N
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float);b=np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(float)
NM=lambda n:f'out/boss_{n}.png' if os.environ.get('PRE')=='boss' else f'out/dino_{n}_{st}.png'
H,W,st,names=int(sys.argv[3]),int(sys.argv[4]),sys.argv[5],sys.argv[6].split(',')
im=np.zeros((H,W,3));im[:631]=a[:,:W];im[H-631:]=np.where((np.arange(H-631,H)<620)[:,None,None],im[H-631:],b[:,:W])
Image.fromarray(im.astype('uint8')).save(f'sheet_{names[0]}_{st}.png')
R,G,B=im[...,0],im[...,1],im[...,2]
bgm=(R>200)&(B>200)&(G<70)
_l,_n=N.label(bgm);_z=N.sum(bgm,_l,range(1,_n+1));bgm=np.isin(_l,[k+1 for k in range(_n) if _z[k]>(3000 if 'brachio' in names else 60)])
fg=~bgm
lab,n=N.label(N.binary_dilation(fg,iterations=3));
sz=N.sum(fg,lab,range(1,n+1))
def pitch(g):
  best=[]
  for p in np.arange(3,8,0.01):
    c=np.exp(-2j*np.pi*np.arange(len(g))/p);best.append((abs((g*c).sum()),p))
  return max(best)
gx=np.abs(np.diff(im,axis=1)).sum(2);gy=np.abs(np.diff(im,axis=0)).sum(2)
def ph(g,p):
  z=(g*np.exp(-2j*np.pi*np.arange(len(g))/p)).sum();return (-np.angle(z)/(2*np.pi)*p)%p
px_,py_=pitch(gx.sum(0)-gx.sum(0).mean()),pitch(gy.sum(1)-gy.sum(1).mean())
print('pitch',px_,py_)
for i,nm in enumerate(names):
  cx0,cx1=(i%3)*W//3,(i%3+1)*W//3;cy0,cy1=(i//3)*H//2,(i//3+1)*H//2
  ids=[k+1 for k in range(n) if sz[k]>150 and cx0<=N.center_of_mass(lab==k+1)[1]<cx1 and cy0<=N.center_of_mass(lab==k+1)[0]<cy1]
  m=np.isin(lab,ids)&fg
  ys,xs=np.where(m);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
  sx,sy=gx[y0:y1,max(0,x0-2):x1+2].sum(0),gy[max(0,y0-2):y1+2,x0:x1].sum(1)
  p=(pitch(sx-sx.mean())[1],pitch(sy-sy.mean())[1])
  P=float(sys.argv[7]) if len(sys.argv)>7 else (p[0]+p[1])/2
  fx=(ph(sx-sx.mean(),P)+1+max(0,x0-2));fy=(ph(sy-sy.mean(),P)+1+max(0,y0-2))
  c0=int(np.floor((x0-fx)/P));r0=int(np.floor((y0-fy)/P));nc=int(np.ceil((x1-x0)/P))+2;nr=int(np.ceil((y1-y0)/P))+2
  out=np.zeros((nr,nc,4),'uint8')
  for r in range(nr):
    for c in range(nc):
      ya,yb=fy+(r0+r)*P,fy+(r0+r+1)*P;xa,xb=fx+(c0+c)*P,fx+(c0+c+1)*P
      q=P*0.22;s=np.s_[max(0,int(round(ya+q))):max(1,int(round(yb-q))),max(0,int(round(xa+q))):max(1,int(round(xb-q)))]
      if im[s].size==0 or (m[s].mean()<0.5):continue
      px=im[s][m[s]];v=np.median(px,axis=0)
      # frange magenta
      if nm!='brachio' and min(v[0],v[2])-v[1]>95 and v[0]>150 and v[2]>150 and abs(v[0]-v[2])<60: continue
      out[r,c,:3]=v;out[r,c,3]=255
  # contour : retire la teinte magenta sur 2 pixels de bord (R et B ramenés vers V), plus sombre pour garder un trait net
  A=out[...,3]>0;o=out.astype(float);t=np.minimum(o[...,0],o[...,2])-o[...,1]
  e1=A&~N.binary_erosion(A,structure=np.ones((3,3)));
  if nm=='bones': # rose resté entre les côtes : trou si très rose, sinon teinte retirée
    o[A&(t>70)]=0;A=A&~(t>70);t=np.where(A,t,0);e1=A
  for ch in(0,2): o[...,ch]=np.where(e1&(t>8),o[...,ch]-t*0.9,o[...,ch])
  I=Image.fromarray(o.clip(0,255).astype('uint8'));I=I.crop(I.getbbox())
  al=I.split()[3];rgb=I.convert('RGB').quantize(128,method=Image.MEDIANCUT,kmeans=4,dither=0).convert('RGB');rgb.putalpha(al)
  A2=np.array(rgb);A2[A2[...,3]==0]=0;I=Image.fromarray(A2)
  I.save(NM(nm));print(nm,p,I.size)
S=Image.new('RGB',(1300,860),(200,215,200))
for i,nm in enumerate(names):
  I=Image.open(NM(nm));k=4;I=I.resize((I.width*k,I.height*k),0);S.paste(I,((i%3)*430+5,(i//3)*430+425-I.height),I)
S.save(f'prev_{names[0]}_{st}.png')
