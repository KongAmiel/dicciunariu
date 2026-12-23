import pymupdf as fitz, numpy as np, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUTDIR = ROOT / 'data/source/samson'
PDF = str(OUTDIR / 'samson-2011.pdf')
INTRO=[79,149,223,273,291,305,345,367,373,383,451,491,503,507,515,579,581,597,697,819]
doc=fitz.open(PDF)

def rules(ink):
    h,w=ink.shape; K=max(20,int(0.33*w)); cs=np.cumsum(ink.astype(np.int32),axis=1)
    win=cs[:,K-1:]-np.concatenate([np.zeros((h,1),dtype=np.int32),cs[:,:-K]],axis=1)
    ys=np.where((win>=K).any(axis=1))[0]; grps=[]
    if len(ys):
        s=prev=ys[0]
        for y in ys[1:]:
            if y<=prev+2: prev=y
            else: grps.append((int(s),int(prev))); s=prev=y
        grps.append((int(s),int(prev)))
    return grps

def line_bands(ink,top,bottom,x0,x1):
    rowsum=ink[:,x0:x1].sum(axis=1); active=rowsum>3; active[:top]=False; active[bottom:]=False
    ys=np.where(active)[0]; bands=[]
    if len(ys)==0: return bands
    s=prev=ys[0]
    for y in ys[1:]:
        if y<=prev+2: prev=y
        else:
            if prev-s+1>=4: bands.append((int(s),int(prev)+1))
            s=prev=y
    if prev-s+1>=4: bands.append((int(s),int(prev)+1))
    return bands

def band_runs(band,min_area=6):
    colsum=band.sum(axis=0); xs=np.where(colsum>0)[0]; runs=[]
    if len(xs)==0: return runs
    s=prev=xs[0]
    for x in xs[1:]:
        if x==prev+1: prev=x
        else:
            area=int(colsum[s:prev+1].sum())
            if area>=min_area: runs.append((int(s),int(prev)+1,area))
            s=prev=x
    area=int(colsum[s:prev+1].sum())
    if area>=min_area: runs.append((int(s),int(prev)+1,area))
    return runs

def line_has_col_gap(band,W,gap_min_pt=10.0,midlo=0.40,midhi=0.60):
    h,w=band.shape; runs=band_runs(band)
    if len(runs)<2: return False
    if not (any(r[1]<=int(0.33*w) for r in runs) and any(r[0]>=int(0.62*w) for r in runs)): return False
    for i in range(len(runs)-1):
        g0=runs[i][1]; g1=runs[i+1][0]; gw=g1-g0
        if gw<=0: continue
        mid=(g0+g1)/2.0/w
        if midlo<=mid<=midhi and gw>=gap_min_pt*2: return True
    return False

def longest_run(mask, offset):
    xs=np.where(mask)[0]
    best=(0,-1,-1)
    if len(xs)==0: return best
    s=prev=xs[0]
    for x in xs[1:]:
        if x==prev+1: prev=x
        else:
            if prev-s+1>best[0]: best=(prev-s+1,int(s+offset),int(prev+offset))
            s=prev=x
    if prev-s+1>best[0]: best=(prev-s+1,int(s+offset),int(prev+offset))
    return best

out={}
for p in range(11,833):
    page=doc[p-1]; W=page.rect.width; H=page.rect.height
    pix=page.get_pixmap(dpi=144, colorspace=fitz.csGRAY)
    arr=np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width)
    ink=arr<140; h,w=ink.shape
    grps=rules(ink)
    tr=[g for g in grps if g[0]<0.16*h]; br=[g for g in grps if g[0]>0.84*h]
    top=(max(g[1] for g in tr)+4) if tr else 6
    bottom=(br[0][0]-4) if br else h-6
    ystart=top
    if p in INTRO:
        bands=line_bands(ink,top,bottom,8,w-8)
        for ya,yb in bands:
            if line_has_col_gap(ink[ya:yb,:],W):
                ystart=ya; break
    colink=ink[ystart:bottom].sum(axis=0).astype(int)
    lo=max(0,int(0.28*w)); hi=min(w,int(0.72*w))
    prof=colink[lo:hi]
    rec={'p':p,'ystart':ystart/2,'bottom':bottom/2}
    for T in [0,2,4,6,8,10,15]:
        ln,a,b=longest_run(prof<=T,lo)
        rec[f'z{T}']=(round(ln/2,1), round((a+b+1)/4,1), round(a/2,1), round(b/2,1))
    out[p]=rec
    if p%100==0: print('done',p, flush=True)

json.dump(out, open(OUTDIR / 'profile_diag.json','w'))
# summary
for T in [0,2,4,6,8]:
    bad=[(p,out[p][f'z{T}'][0],out[p][f'z{T}'][1]) for p in out if out[p][f'z{T}'][0] < 6]
    print('T',T,'pages with longest run <6pt:', len(bad), bad[:20])
# print pages where z0 very small
print('z0<8pt sample:', [(p, out[p]['z0']) for p in out if out[p]['z0'][0]<8][:40])
print('intro z4:', {p:out[p]['z4'] for p in INTRO})
doc.close()
