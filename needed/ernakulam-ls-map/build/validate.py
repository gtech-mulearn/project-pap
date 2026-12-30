"""usage: python validate.py RAW_DIR DATA_DIR   -- independent checks on the published layers"""
import json,csv,sys,math,os,collections,numpy as np,shapely
from shapely.geometry import shape,Point,LineString
from shapely.ops import unary_union,polygonize
RAW,D=sys.argv[1:3]
L=lambda f:json.load(open(f,encoding='utf8'))['features']; R=lambda f:os.path.join(RAW,f)
K=lambda g:shapely.transform(shapely.make_valid(g),lambda a:np.column_stack([a[:,0]*math.cos(math.radians(10))*111320,a[:,1]*110600]))
ok=lambda n,c,x='':print(('PASS ' if c else 'FAIL '),n,x)
lay={n:L(os.path.join(D,n+'.geojson')) for n in('ls_boundary','assembly_constituencies','local_bodies','wards','excluded_thiruvankulam')}
for n,fs in lay.items(): ok('valid geometry + unique ids: '+n,all(shape(f['geometry']).is_valid for f in fs) and len({f['id'] for f in fs})==len(fs),len(fs))
ls=K(shape(lay['ls_boundary'][0]['geometry']))
for n in('assembly_constituencies','local_bodies','wards'):
    a=[K(shape(f['geometry'])) for f in lay[n]]; u=unary_union(a)
    ok(n+' tile the LS boundary exactly',u.symmetric_difference(ls).area<200 and abs(sum(x.area for x in a)-ls.area)<200,'diff %.0f m2'%u.symmetric_difference(ls).area)
ac={f['properties']['ac_no']:K(shape(f['geometry'])) for f in lay['assembly_constituencies']}
nm={f['properties']['ac_no']:f['properties']['ac_name'] for f in lay['assembly_constituencies']}
by=collections.defaultdict(set)
for f in lay['local_bodies']: by[f['properties']['ac_no']].add(f['properties']['lsg_name'])
for a in by: print('   ',a,nm[a],'%.1f km2'%(ac[a].area/1e6),sorted(by[a]))
tot={f['properties']['lsg_code'] for f in lay['local_bodies']}; ok('31 local bodies',len(tot)==31,len(tot))
off={r['sec_kerala_code']:int(r['number_of_wards']) for r in csv.DictReader(open(R('nav/summary.csv'),encoding='utf-8-sig'))}
bad=[(f['properties']['lsg_name'],f['properties']['wards_total'],off.get(f['properties']['lsg_code'])) for f in lay['local_bodies'] if f['properties']['wards_total']!=off.get(f['properties']['lsg_code'])]
ok('ward totals match Dec 2025 election ward counts',not bad,bad)
import difflib,re
el={(r['LB_Code'],int(r['Ward_No'])):r['Ward_Name'] for r in csv.DictReader(open(R('vot/trend.csv'),encoding='utf-8-sig'))}
q=lambda x:re.sub('[^a-z]','',re.sub(r'\bward\b','',x.lower()))
bad=[(f['id'],f['properties']['ward_name'],el.get((f['properties']['lsg_code'],f['properties']['ward_no']))) for f in lay['wards'] if difflib.SequenceMatcher(None,q(f['properties']['ward_name']),q(el.get((f['properties']['lsg_code'],f['properties']['ward_no']),''))).ratio()<.7]
ok('every ward number + name matches the Dec 2025 results',not bad,bad)
second=collections.defaultdict(list)
for f in L(R('mad/Kerala_ward_boundaries.geojson')):
    if f['properties']['DistName']=='Ernakulam': second[f['properties']['WardNumber']].append(K(shape(f['geometry'])))
low=[]
for f in lay['wards']:
    if f['properties']['is_split']: continue
    g=K(shape(f['geometry'])); sh=max(g.intersection(x).area for x in second[f['properties']['ward_no']])/g.area
    if sh<.8: low.append((f['id'],f['properties']['ward_name'],round(sh,2),round(g.area/1e6,2)))
print('    wards under 80%% inside the final-delimitation ward of the same number: %d'%len(low),low)
raw=L(R('final/wards.geojson')); rb=collections.defaultdict(list)
for f in raw: rb[f['properties']['sec_kerala_code']].append(K(shape(f['geometry'])))
o=sum(ls.intersection(unary_union(v)).area for c,v in rb.items() if c not in tot)/1e6; ok('no spill into neighbouring local bodies',o<.15,'%.3f km2'%o)
# second republished copy of the K-SMART layer
m=[f for f in L(R('mad/Kerala_localbody_boundaries.geojson'))]; print('    second copy props:',list(m[0]['properties'].items())[:8])
mg=[K(shape(f['geometry'])) for f in m if shape(f['geometry']).intersects(shapely.box(76.1,9.7,76.5,10.3))]
# that copy is displaced ~15 m (checked against OSM road centrelines, ours fits within ~5 m), so compare area, not edges
dev=[]
for c in tot:
    g=unary_union(rb[c]); b=max(mg,key=lambda x:x.intersection(g).area); dev.append((abs(g.area/b.area-1),c))
ok('local body areas agree with second K-SMART copy within 2%',max(dev)[0]<.02,'worst %.2f%% %s'%(100*max(dev)[0],max(dev)[1]))
# OpenDataKerala seats (independent assembly of the same rule)
for f in L(R('odk/ac.geojson')):
    a=f['properties']['AC_NO']
    if a in ac: 
        g=K(shape(f['geometry'])); print('    vs OpenDataKerala',a,'%.1f%% of their area inside ours, ours %.1f theirs %.1f km2'%(100*g.intersection(ac[a]).area/g.area,ac[a].area/1e6,g.area/1e6))
# landmarks -> official seat (polling stations / well known seats)
P=[('Hill Palace (Piravom)',9.9527,76.3640,None),('Thiruvankulam Jn (Piravom)',9.9434,76.3738,None),('Irumpanam PO (Piravom)',9.9579,76.3588,None),('Thrippunithura Palace/Statue',9.9460,76.3484,81),('Eroor',9.9690,76.3340,81),('Maradu Kundannoor',9.9330,76.3180,81),('Edakochi',9.9080,76.2940,81),('Palluruthy Kacheripady',9.9205,76.2745,81),
('Fort Kochi beach',9.9655,76.2400,80),('Mattancherry',9.9580,76.2590,80),('Thoppumpady',9.9350,76.2610,80),('Chellanam',9.8330,76.2720,80),('High Court',9.9868,76.2745,82),('Ernakulam South stn',9.9688,76.2900,82),('Kaloor stadium',9.9975,76.3010,None),('Thevara',9.9410,76.2980,82),('Cheranalloor',10.0560,76.2870,82),('Palarivattom',10.0040,76.3080,83),('Vyttila',9.9680,76.3185,83),('Edappally Jn',10.0240,76.3080,83),('Panampilly Nagar',9.9580,76.2960,83),('Kakkanad Collectorate',10.0160,76.3420,83),
('CUSAT',10.0430,76.3260,77),('Eloor FACT',10.0750,76.3010,77),('Kunnukara',10.1560,76.2960,77),('N Paravur town',10.1470,76.2270,78),('Varappuzha',10.0720,76.2760,78),('Munambam',10.1790,76.1720,79),('Njarakkal',10.0480,76.2190,79),('Bolgatty',9.9840,76.2660,79),('Aluva (outside)',10.1080,76.3510,None),('Aroor (outside)',9.8780,76.3050,None)]
for n,la,lo,e in P:
    g=K(Point(lo,la)); h=[a for a in ac if ac[a].contains(g)]; print('    ',n,'->',[nm[x] for x in h] or 'outside','' if e is None else ('PASS' if h==[e] else 'CHECK'))
