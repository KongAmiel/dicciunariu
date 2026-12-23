import pymupdf as fitz, numpy as np, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUTDIR = ROOT / 'data/source/samson'
doc=fitz.open(str(OUTDIR / 'samson-2011.pdf'))
diag=json.load(open(OUTDIR / 'profile_diag.json'))
INTRO=[79,149,223,273,291,305,345,367,373,383,451,491,503,507,515,579,581,597,697,819]
KEEP=[78,222,304,343,344,365,366,371,372,382,450,489,490,501,502,506,578,580,
      596,696,792,809,810,818,823,824,830,832]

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

def gap_info(band,W,gap_min_pt=10.0,midlo=0.40,midhi=0.60):
    h,w=band.shape; runs=band_runs(band)
    if len(runs)<2: return None
    if not (any(r[1]<=int(0.33*w) for r in runs) and any(r[0]>=int(0.62*w) for r in runs)): return None
    best=None
    for i in range(len(runs)-1):
        g0=runs[i][1]; g1=runs[i+1][0]; gw=g1-g0
        if gw<=0: continue
        mid=(g0+g1)/2.0/w
        if midlo<=mid<=midhi and gw>=gap_min_pt*2:
            if best is None or gw>best[0]: best=(gw,g0,g1)
    if best is None: return None
    return best[0]/2.0

manifest={}
flags=[]
for p in range(11,833):
    if p in KEEP:
        manifest[p]={'type':'keep'}
        continue
    manifest[p]={'type':'split'}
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
        # find first band with two-column gap >=10pt
        ent=None
        for i,(ya,yb) in enumerate(bands):
            if gap_info(ink[ya:yb,:],W,10.0,0.40,0.60) is not None:
                ent=i; break
        if ent is None:
            flags.append((p,'NO_ENTRY'))
            continue
        ya,yb=bands[ent]
        ystart=ya
        prev_end=bands[ent-1][1] if ent>0 else top
        ysplit_px=(prev_end+ya)/2.0
        # verify blank gap and max gap above
        maxgap_above=0.0
        for (a,b) in bands[:ent]:
            gi=gap_info(ink[a:b,:],W,4.5,0.25,0.75)
            if gi: maxgap_above=max(maxgap_above,gi)
        manifest[p]={'type':'intro','ystart_px':ya,'y_split':ysplit_px/2.0,
                     'essay_end':prev_end/2.0,'entry_top':ya/2.0,
                     'gap_before_entry':(ya-prev_end)/2.0,
                     'max_gap_above':round(maxgap_above,1)}
    z=diag[str(p)]['z4']
    cut=z[1]
    # rail strip ink pixels between ystart and bottom
    cp=int(round(cut*2))
    left=ink[ystart:bottom, max(0,cp-2):cp+2]
    right=ink[ystart:bottom, cp:min(w,cp+4)]
    rail_ink=int(left.sum()+right.sum())
    # exact ink columns boundary around cut from colink profile
    colink=ink[ystart:bottom].sum(axis=0)
    # nearest columns with colink>4
    cx=np.where(colink>4)[0]
    lcols=cx[cx<cp]; rcols=cx[cx>=cp]
    L=int(lcols.max()) if len(lcols) else -1
    R=int(rcols.min()) if len(rcols) else -1
    rec=manifest[p]
    rec.update({'cut':round(cut,2),'z4_width':z[0],'rail_ink':rail_ink,
                'Lmax':L/2 if L>=0 else None,'Rmin':R/2 if R>=0 else None,
                'gap_width':round((R-L)/2.0,1) if L>=0 and R>=0 else None})
    if p in INTRO:
        # check ysplit gap blank rows
        ys=int(round(rec['y_split']*2))
        gaprows=ink[max(0,ys-6):ys+7, 8:w-8].sum()
        rec['ysplit_ink_near']=int(gaprows)
    if rail_ink>8:
        flags.append((p,'RAIL',cut,rail_ink))
    if L<0 or R<0 or (R-L)/2.0 < 8.5 or abs((L+R)/2.0/2.0-cut)>1.5:
        flags.append((p,'GAPCHECK',cut,L/2,R/2,(R-L)/2.0))
    if p in INTRO and rec.get('ysplit_ink_near',0)>0:
        flags.append((p,'YSPLIT_INK',rec['ysplit_ink_near']))
    if p in INTRO and rec.get('gap_before_entry',0)<8:
        flags.append((p,'SMALL_YGAP',rec.get('gap_before_entry')))

json.dump({str(k):v for k,v in manifest.items()}, open(OUTDIR / 'column-cuts.json','w'), indent=0)
print('manifest pages', len(manifest), 'flags', len(flags))
for f in flags: print('FLAG', f)
print('intro summary:')
for p in INTRO:
    r=manifest[p]
    print(f" p{p}: y_split={r['y_split']:.1f} essay_end={r['essay_end']:.1f} entry={r['entry_top']:.1f} gap={r['gap_before_entry']:.1f} maxgap_above={r['max_gap_above']:.1f} cut={r['cut']:.1f} rail={r['rail_ink']} yink={r['ysplit_ink_near']}")
# stats
cuts=[manifest[p]['cut'] for p in manifest if manifest[p]['type']!='keep']
print('cuts percentiles', np.percentile(cuts,[0,5,50,95,100]).round(1))
rail=[manifest[p]['rail_ink'] for p in manifest if manifest[p]['type']!='keep']
print('rail ink max', max(rail), 'count>0', sum(1 for x in rail if x>0), 'distribution', np.percentile(rail,[50,90,99,100]))
doc.close()
