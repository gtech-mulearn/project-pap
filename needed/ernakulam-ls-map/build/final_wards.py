"""Step 0. Corrects the ward layer to the FINAL 2024-25 delimitation.  usage: python final_wards.py RAW_DIR
nav/  = well positioned (within ~5 m of roads) but carries draft names and some draft boundaries
mad/  = final names, numbers and boundaries, displaced ~15 m. Names and numbers agree with the Dec 2025 results.
Unchanged wards keep the nav/ shape. Changed wards are redrawn from mad/, shifted back, inside the same local body outline."""
import json,csv,re,difflib,collections,sys,math,os,numpy as np,shapely
from shapely.geometry import shape,mapping,MultiPolygon
from shapely.ops import unary_union
from shapely.affinity import translate
R=sys.argv[1]; L=lambda f:json.load(open(os.path.join(R,f),encoding='utf8'))['features']
KX,KY=math.cos(math.radians(10))*111320,110600
P=lambda g:shapely.transform(shapely.make_valid(g),lambda a:np.column_stack([a[:,0]*KX,a[:,1]*KY]))
U=lambda g:shapely.transform(g,lambda a:np.column_stack([a[:,0]/KX,a[:,1]/KY]))
def polys(g):
    p=[x for x in getattr(g,'geoms',[g]) if 'Polygon' in x.geom_type]; return unary_union(p) if p else MultiPolygon()
n=lambda s:re.sub('[^a-z]','',re.sub(r'\bward\b','',s.lower())); sim=lambda a,b:difflib.SequenceMatcher(None,n(a),n(b)).ratio()
el=collections.defaultdict(dict)
for r in csv.DictReader(open(os.path.join(R,'vot/trend.csv'),encoding='utf-8-sig')):
    if r['District']=='Ernakulam': el[r['LB_Code']][int(r['Ward_No'])]=' '.join(r['Ward_Name'].split())
A=collections.defaultdict(dict); F={}
for f in L('nav/wards.geojson'): p=f['properties']; A[p['sec_kerala_code']][p['ward_number']]=polys(P(shape(f['geometry']))); F[p['sec_kerala_code'],p['ward_number']]=p
O={c:unary_union(list(g.values())) for c,g in A.items()}; B=collections.defaultdict(dict); BN={}
for f in L('mad/Kerala_ward_boundaries.geojson'):
    p=f['properties']
    if p['DistName']!='Ernakulam': continue
    g=polys(translate(P(shape(f['geometry'])),10,-10)); c=max(O,key=lambda c:g.intersection(O[c]).area); B[c][p['WardNumber']]=g; BN[c,p['WardNumber']]=p['Ward Eng']
out=[]; changed=[]; ren=[]
for c in A:
    if set(A[c])!=set(B[c]): print('skip (ward sets differ, outside constituency?)',c,F[c,min(A[c])]['lsgd_name']); continue
    ch=[k for k in A[c] if A[c][k].symmetric_difference(B[c][k]).buffer(-20).area>5000]
    G=dict(A[c])
    if len(ch)>1:
        reg=unary_union([A[c][k] for k in ch]); new={k:polys(reg.intersection(B[c][k])) for k in ch}
        done=MultiPolygon()
        for k in ch: new[k]=polys(new[k].difference(done)); done=unary_union([done,new[k]])
        rest=polys(reg.difference(done.buffer(.01)))
        for x in getattr(rest,'geoms',[rest]):
            if x.is_empty: continue
            b=x.buffer(1); k=max(ch,key=lambda k:(b.intersection(new[k]).area,-x.distance(new[k]))); new[k]=unary_union([new[k],x.buffer(.02)])
        for k in ch:                                      # detached crumbs go to a touching neighbour
            for x in list(getattr(new[k],'geoms',[new[k]])):
                if x.area<3000 and x.area<.2*new[k].area:
                    b=x.buffer(1); j=max((j for j in ch if j!=k),key=lambda j:b.intersection(new[j]).area)
                    if b.intersection(new[j]).area>0: new[k]=polys(new[k].difference(x)); new[j]=unary_union([new[j],x])
        G.update(new); changed+=[(c,k) for k in ch]
    for k,g in G.items():
        e=el[c].get(k) or BN[c,k]; nm=BN[c,k] if sim(BN[c,k],e)>=.7 else e.title()
        if sim(F[c,k]['ward_name'],e)<.7: ren.append((c,k))
        out.append(dict(type='Feature',properties={x:F[c,k][x] for x in('sec_kerala_code','lsgd_name','lsgd_type')}|dict(ward_number=k,ward_name=nm),geometry=mapping(U(g))))
json.dump(dict(type='FeatureCollection',features=out),open(os.path.join(R,'final/wards.geojson'),'w',encoding='utf8'))
print('wards',len(out),'redrawn',len(changed),'renamed',len(ren)); json.dump(dict(redrawn=changed,renamed=ren),open(os.path.join(R,'final/changes.json'),'w'))
