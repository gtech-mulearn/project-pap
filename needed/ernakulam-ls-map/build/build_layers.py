"""Builds the Ernakulam Lok Sabha GeoJSON layers.  usage: python build_layers.py RAW_DIR OUT_DIR
Rule: constituency = union of the local bodies / wards named in the 2008 Delimitation Order (Table A).
No third-party constituency polygon is used for the outline; see ../README.md."""
import json,math,sys,collections,os,re
import numpy as np, shapely
from shapely.geometry import shape,mapping,LineString,MultiPolygon
from shapely.ops import unary_union,polygonize
from shapely.affinity import translate
RAW,OUT=sys.argv[1:3]
KX,KY=math.cos(math.radians(10))*111320,110600
P=lambda g:shapely.transform(g,lambda a:np.column_stack([a[:,0]*KX,a[:,1]*KY]))
U=lambda g:shapely.transform(g,lambda a:np.column_stack([a[:,0]/KX,a[:,1]/KY]))
L=lambda f:json.load(open(os.path.join(RAW,f),encoding='utf8'))['features']
def polys(g):
    ps=[p for p in getattr(g,'geoms',[g]) if p.geom_type in('Polygon','MultiPolygon')]
    return unary_union(ps) if ps else MultiPolygon()
G=lambda f:polys(P(shapely.make_valid(shape(f['geometry']))))

AC={77:('Kalamassery',['M07026','M07029','G07008','G07009','G07074','G07006']),
    78:('Paravur',['M07027','G07001','G07005','G07003','G07002','G07076','G07007','G07004']),
    79:('Vypeen',['G07030','G07032','G07036','G07033','G07038','G07035','G07034','G07037']),
    80:('Kochi',['G07040','G07039']),
    81:('Thripunithura',['M07031','G07041','G07042']),      # + M07021 except Thiruvankulam
    82:('Ernakulam',['G07031']),
    83:('Thrikkakara',['M07030'])}
CORP,TPRA='C07003','M07021'
LSG2AC={c:a for a,(_,cs) in AC.items() for c in cs}
# source spelling -> common/official English spelling
NAME={'Cochin':'Kochi','Kadamakkudy':'Kadamakkudy','Cheranallur':'Cheranalloor','Edavanakad':'Edavanakkad','Kumbalanghy':'Kumbalangi','Puthenvelikara':'Puthenvelikkara','Varapuzha':'Varappuzha','Mulavukadu':'Mulavukad'}
OSMNAME={'Cochin':'Kochi','Cheranallur':'Cherannalloor','Puthenvelikara':'Puthenvelikkara','Vadakkekara':'Vadakkekkara','Njarakkal':'Njarackal'}

osm=json.load(open(os.path.join(RAW,'osm_lsg.json'),encoding='utf8'))['elements']
ml={(e['tags'].get('name:en') or e['tags'].get('name')):e['tags'] for e in osm}

# --- Kochi Corporation: 2010-delimitation wards (OSM) grouped by the CEO's ward->seat list
g=json.load(open(os.path.join(RAW,'osm_geom.json'),encoding='utf8'))['elements']
odk={f['properties']['AC_NO']:G(f) for f in L('odk/ac.geojson') if 80<=f['properties']['AC_NO']<=83}
grp=collections.defaultdict(list)
for e in g:
    if e['tags'].get('admin_level')!='10' or e['id']>11483231: continue
    ls=[LineString([(p['lon'],p['lat']) for p in m['geometry']]) for m in e['members'] if m['type']=='way' and len(m.get('geometry') or [])>1]
    poly=P(unary_union(list(polygonize(unary_union(ls)))))
    a=max(odk,key=lambda k:poly.intersection(odk[k]).area)
    assert poly.intersection(odk[a]).area/poly.area>.95,(e['id'])
    grp[a].append(poly)
print('2010 city wards per seat',{a:len(v) for a,v in sorted(grp.items())},'(official: 80:20 81:8 82:24 83:22)')
# OSM maps 2010 wards 58 Konthuruthy + 59 Thevara as one polygon (both seat 82), hence 23 polygons for 24 wards
assert {a:len(v) for a,v in grp.items()}=={80:20,81:8,82:23,83:22}
CITY={a:unary_union(v) for a,v in grp.items()}

# --- Thiruvankulam Panchayat (merged into Thrippunithura 2010): votes in 85-Piravom
T=translate(G([f for f in L('vil/g.geojson') if f['properties']['NAME']=='Thiruvankulam'][0]),-25,75)

def split(w,zones,keep):
    sh={a:w.intersection(z).area for a,z in zones.items()}; tot=sum(sh.values())
    sh={a:s/tot for a,s in sh.items()}
    k=[a for a in sh if sh[a]>=keep]
    if len(k)==1: return {k[0]:w},sh
    out={a:polys(w.intersection(zones[a])) for a in k}
    rest=polys(w.difference(unary_union(list(out.values()))))
    for c in getattr(rest,'geoms',[rest]):
        if c.is_empty: continue
        b=c.buffer(3); a=max(k,key=lambda a:(b.intersection(out[a]).area,-c.distance(out[a])))
        out[a]=unary_union([out[a],c])
    # give detached crumbs to the other side
    for a in k:
        for c in list(getattr(out[a],'geoms',[out[a]])):
            if c.area<2000:
                o=max((b for b in k if b!=a),key=lambda b:c.buffer(3).intersection(out[b]).area)
                if c.buffer(3).intersection(out[o]).area>0: out[a]=out[a].difference(c); out[o]=unary_union([out[o],c])
    return {a:polys(x) for a,x in out.items() if not x.is_empty},sh

recs=[]; geoms=[]
for f in L('final/wards.geojson'):
    p=f['properties']; c=p['sec_kerala_code']; n=p['lsgd_name']
    if c not in LSG2AC and c not in(CORP,TPRA): continue
    w=G(f)
    if c==CORP: parts,sh=split(w,CITY,.03)
    elif c==TPRA:
        t=w.intersection(T).area/w.area; thr={81:1-t,85:t}
        if t>=.75: parts={85:w}
        elif t<=.15: parts={81:w}
        else: parts,_=split(w,{85:T,81:w.buffer(5).difference(T)},.03)
        sh=thr
    else: parts,sh={LSG2AC[c]:w},{}
    t=ml.get(OSMNAME.get(n,n),{})
    for a,x in parts.items():
        recs.append(dict(ward_code=f"{c}-{int(p['ward_number']):02d}",ward_no=int(p['ward_number']),ward_name=re.sub(r'\s+Ward$','',' '.join(p['ward_name'].replace(',',' ').split())),
          lsg_code=c,lsg_name=NAME.get(n,n),lsg_name_ml=t.get('name:ml'),lsg_type=p['lsgd_type'],ac_no=a,is_split=len(parts)>1,wikidata=t.get('wikidata'),area_km2=0)); geoms.append(x)
print('ward pieces',len(recs))
arr=np.array(geoms,dtype=object)
# shared-edge topology, then simplification that keeps neighbours glued together
print('valid before',shapely.coverage_is_valid(arr,gap_width=0))
raw_area=shapely.area(arr).sum()
arr=shapely.coverage_clean(arr,snapping_distance=1,gap_width=10)
# remaining enclosed gaps are digitising errors between neighbouring wards: give each to the ward it borders most
u=shapely.union_all(arr); holes=[shapely.Polygon(r) for p in getattr(u,'geoms',[u]) for r in p.interiors]
tree=shapely.STRtree(arr); add=collections.defaultdict(list)
for h in holes:
    b=h.buffer(.5); add[max(tree.query(b),key=lambda i:b.intersection(arr[i]).area)].append(h)
for i,hs in add.items(): arr[i]=unary_union([arr[i]]+[h.buffer(.01) for h in hs])
arr=shapely.coverage_clean(arr,snapping_distance=1,gap_width=10)
hs=sorted((h.area/1e4 for h in holes),reverse=True); print('gaps filled',len(hs),'total %.1f ha, largest (ha)'%sum(hs),[round(x,2) for x in hs[:5]])
u=shapely.union_all(arr); print('holes left',sum(len(p.interiors) for p in getattr(u,'geoms',[u])),'parts',[round(p.area/1e6,3) for p in getattr(u,'geoms',[u])])
print('valid after',shapely.coverage_is_valid(arr),'area change %.4f%%'%(100*(shapely.area(arr).sum()/raw_area-1)), 'empty',sum(x.is_empty for x in arr))

ACN={a:n for a,(n,_) in AC.items()}; ACN[85]='Piravom'
AML={77:'കളമശ്ശേരി',78:'പറവൂർ',79:'വൈപ്പിൻ',80:'കൊച്ചി',81:'തൃപ്പൂണിത്തുറ',82:'എറണാകുളം',83:'തൃക്കാക്കര'}
def lab(x): q=U(max(getattr(x,'geoms',[x]),key=lambda p:p.area)); c=shapely.maximum_inscribed_circle(q).coords[0]; return [round(c[0],6),round(c[1],6)]
def write(path,feats):
    fs=[]
    for i,(pid,pr,x) in enumerate(feats):
        pr=dict(pr); pr['area_km2']=round(x.area/1e6,2); pr['label_lon'],pr['label_lat']=lab(x)
        q=shapely.set_precision(U(x),1e-6,mode='pointwise'); q=MultiPolygon([q]) if q.geom_type=='Polygon' else q
        q=shapely.geometry.MultiPolygon([shapely.geometry.polygon.orient(z) for z in q.geoms])
        fs.append(dict(type='Feature',id=pid,bbox=[round(v,6) for v in q.bounds],properties=pr,geometry=mapping(q)))
    json.dump(dict(type='FeatureCollection',name=os.path.basename(path)[:-8],features=fs),open(path,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    print(os.path.basename(path),len(fs),'%.0f KB'%(os.path.getsize(path)/1024))
for sub,tol in (('full',0),('',4)):
    A=arr if not tol else shapely.coverage_simplify(arr,tol)
    d=os.path.join(OUT,sub); os.makedirs(d,exist_ok=True)
    inn=[i for i,r in enumerate(recs) if r['ac_no']!=85]
    cu=lambda ix: shapely.coverage_union_all([A[i] for i in ix])
    W=[]
    for i in sorted(inn,key=lambda i:(recs[i]['ac_no'],recs[i]['lsg_code'],recs[i]['ward_no'])):
        r={k:v for k,v in recs[i].items() if k!='wikidata'}; r['ac_name']=ACN[r['ac_no']]; W.append((f"{r['ward_code']}-{r['ac_no']}",r,A[i]))
    write(os.path.join(d,'wards.geojson'),W)
    by=collections.defaultdict(list)
    for i in inn: by[(recs[i]['ac_no'],recs[i]['lsg_code'])].append(i)
    F=[]
    for (a,c),ix in sorted(by.items()):
        r=recs[ix[0]]
        F.append((f'{c}-{a}',dict(lsg_code=c,lsg_name=r['lsg_name'],lsg_name_ml=r['lsg_name_ml'],lsg_type=r['lsg_type'],ac_no=a,ac_name=ACN[a],is_partial=c in(CORP,TPRA),wards_in_segment=len({recs[i]['ward_code'] for i in ix}),
           wards_total=len({r2['ward_code'] for r2 in recs if r2['lsg_code']==c}),wikidata=r['wikidata'],area_km2=0),cu(ix)))
    write(os.path.join(d,'local_bodies.geojson'),F)
    write(os.path.join(d,'assembly_constituencies.geojson'),[(a,dict(ac_no=a,ac_name=ACN[a],ac_name_ml=AML[a],pc_no=12,pc_name='Ernakulam',local_bodies=len({recs[i]['lsg_code'] for i in inn if recs[i]['ac_no']==a}),area_km2=0),cu([i for i in inn if recs[i]['ac_no']==a])) for a in AC])
    write(os.path.join(d,'ls_boundary.geojson'),[(12,dict(pc_no=12,pc_name='Ernakulam',pc_name_ml='എറണാകുളം',state='Kerala',assembly_segments=7,local_bodies=len({recs[i]['lsg_code'] for i in inn}),area_km2=0),cu(inn))])
    ex=[i for i,r in enumerate(recs) if r['ac_no']==85]
    write(os.path.join(d,'excluded_thiruvankulam.geojson'),[('M07021-85',dict(lsg_code=TPRA,lsg_name='Thrippunithura',area_name='Thiruvankulam (former panchayat)',ac_no=85,ac_name='Piravom',pc_no=14,pc_name='Kottayam',area_km2=0),cu(ex))])
print('split wards:',sorted({(r['ward_code'],r['ward_name']) for r in recs if r['is_split']}))
