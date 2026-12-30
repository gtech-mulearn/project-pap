"""Adds published AGGREGATE voter figures to the layers and writes ../voter-summary.xlsx.
usage: python add_voters.py VOT_DIR DATA_DIR OUT_XLSX     (no individual voter data is read or stored)"""
import csv,json,re,html,sys,os,collections,difflib,xlrd
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as CL
V,D,X=sys.argv[1:4]
num=lambda s:int(s.replace(',',''))
# 1. seats: CEO Kerala draft roll, 12 Nov 2026
t=open(V+'/dr.html',encoding='utf8').read(); seat={}
for r in re.findall(r'<tr.*?</tr>',t,re.S):
    c=[' '.join(html.unescape(re.sub('<[^>]+>',' ',x)).split()) for x in re.findall(r'<t[dh].*?</t[dh]>',r,re.S)]
    m=re.match(r'(\d+) – ',c[0]) if len(c)==6 else None
    if m: seat[int(m[1])]=dict(zip(('male','female','third','total'),map(num,c[2:])))
assert len(seat)==140 and sum(s['total'] for s in seat.values())==27360254 and all(s['male']+s['female']+s['third']==s['total'] for s in seat.values())
may={int(x['number']):{k:int(x['voters'+k.title()]) for k in('male','female','total')} for x in json.load(open(V+'/con.json',encoding='utf8'))}
# 2. wards: votes cast in the Dec 2025 local body election
rd=lambda n,sub='':json.load(open(os.path.join(D,sub,n+'.geojson'),encoding='utf8'))
W=rd('wards'); codes={f['properties']['lsg_code'] for f in W['features']}
cast=collections.Counter(); wn={}
for r in csv.DictReader(open(V+'/trend.csv',encoding='utf-8-sig')):
    if r['LB_Code'] in codes: k=f"{r['LB_Code']}-{int(r['Ward_No']):02d}"; cast[k]+=int(r['Votes'] or 0); wn[k]=r['Ward_Name']
wc={f['properties']['ward_code'] for f in W['features']}; assert wc<=set(cast),wc-set(cast)
sim=lambda a,b:difflib.SequenceMatcher(None,*[re.sub('[^a-z]','',z.lower()) for z in(a,b)]).ratio()
low=sorted({(round(sim(f['properties']['ward_name'],wn[f['properties']['ward_code']]),2),f['properties']['ward_code'],f['properties']['ward_name'],wn[f['properties']['ward_code']]) for f in W['features']})
print('ward name mismatches <0.6:',[x for x in low if x[0]<.6])
lb=collections.Counter()
for k,v in cast.items(): lb[k[:6]]+=v
# 3. write into every layer
for sub in('','full'):
    for n in('ls_boundary','assembly_constituencies','local_bodies','wards'):
        d=rd(n,sub)
        for f in d['features']:
            p=f['properties']
            if n in('ls_boundary','assembly_constituencies'):
                q=[seat[p['ac_no']]] if 'ac_no' in p else [seat[a] for a in range(77,84)]
                p.update({f'voters_{k}':sum(s[k] for s in q) for k in('total','male','female','third')})
            elif n=='local_bodies': p['votes_cast_2025_whole_body']=lb[p['lsg_code']]
            else: p['votes_cast_2025_whole_ward']=cast[p['ward_code']]
        json.dump(d,open(os.path.join(D,sub,n+'.geojson'),'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
def table(n):
    fs=rd(n)['features']
    with open(f'{D}/{n}.csv','w',newline='',encoding='utf-8-sig') as f:
        w=csv.DictWriter(f,['id']+list(fs[0]['properties'])); w.writeheader(); [w.writerow(dict(id=x['id'],**x['properties'])) for x in fs]
    return [x['properties'] for x in fs]
A,LB,WD=table('assembly_constituencies'),table('local_bodies'),table('wards')
# 4. census 2011 C-01, only where the census area matches today's local body
s=xlrd.open_workbook(V+'/c01.xls').sheet_by_index(0); C={}
for r in range(7,s.nrows):
    v=s.row_values(r)
    if str(v[2]).strip()=='595': C[str(v[3]).strip()+str(v[4]).strip()+str(v[6])[0]]=[int(v[i]) for i in(7,8,9,10,13,16,19,22,25,28,31)]
M,N='boundary checked on map','same name, boundary not checkable'
cen=[('Kochi Corporation (whole city)',['05660803288U','05661803288U'],'includes about 8,000 people in adjoining outgrowths'),('Thrippunithura (part in this constituency)',['05661803290U'],M),('Kalamassery',['05661803289U'],M),('Thrikkakara',['05661628007U','05661628008U'],M),('Maradu',['05661628015U'],M),('Eloor',['05659627992U'],M),('North Paravur',['05659803287U'],N),
('Alangad',['05659627989U'],N),('Varappuzha',['05659627991U'],N),('Kadungalloor',['05659627988U'],M),('Karumalloor',['05659627987U'],M),('Chendamangalam',['05659627984U'],M),('Kottuvally',['05659627990U'],M),('Cheranalloor',['05661628009U'],M),('Kadamakkudy',['05661628010U'],M),('Mulavukad',['05661628011U'],M),('Njarakkal',['05660627998U'],M),('Elamkunnapuzha',['05660627999U','05660628000U'],M),('Kumbalam',['05661628016U'],M),('Udayamperoor',['05661628017U'],M)]
rows=[(n,*[sum(x) for x in zip(*[C[k] for k in ks])],note) for n,ks,note in cen]
tal=[(n,*C[k+'000000T'],note) for n,k,note in(('Paravur taluk','05659','almost all inside the constituency'),('Kochi taluk','05660','inside the constituency'),('Kanayannur taluk','05661','also covers areas in Piravom'))]
have={r[0].split(' (')[0].replace(' Corporation','') for r in rows}; none=sorted({p['lsg_name'] for p in LB}-have)
# 5. workbook
wb=Workbook(); B=Font(bold=True); H=PatternFill('solid',fgColor='0B5C73')
def sheet(t,title,notes,head,data,widths,total=None,pct=(),sumcols=()):
    w=wb.create_sheet(t); w['A1']=title; w['A1'].font=Font(bold=True,size=14)
    for i,n in enumerate(notes): w.cell(2+i,1,n).font=Font(color='555555')
    h=3+len(notes)
    for j,x in enumerate(head,1): c=w.cell(h,j,x); c.font=Font(bold=True,color='FFFFFF'); c.fill=H; c.alignment=Alignment(wrap_text=True,vertical='center')
    for i,r in enumerate(data):
        for j,x in enumerate(r,1):
            c=w.cell(h+1+i,j,x.replace('#',str(h+1+i)) if isinstance(x,str) and x[:1]=='=' else x)
            if j in pct: c.number_format='0.0%'
            elif isinstance(x,int) and x>999 or isinstance(x,str) and x[:1]=='=': c.number_format='[>=10000000]##\\,##\\,##\\,##0;[>=100000]##\\,##\\,##0;##,##0'
    e=h+len(data)
    if total:
        w.cell(e+1,1,total).font=B
        for j in sumcols: c=w.cell(e+1,j,f'=SUM({CL(j)}{h+1}:{CL(j)}{e})'); c.font=B; c.number_format='[>=10000000]##\\,##\\,##\\,##0;[>=100000]##\\,##\\,##0;##,##0'
        for j in pct: c=w.cell(e+1,j,data[0][j-1].replace('#',str(e+1))); c.font=B; c.number_format='0.0%'
    for j,x in enumerate(widths,1): w.column_dimensions[CL(j)].width=x
    w.freeze_panes=w.cell(h+1,1)
    if not total: w.auto_filter.ref=f'A{h}:{CL(len(head))}{e}'
src='Source: Chief Electoral Officer, Kerala, https://www.ceo.kerala.gov.in/draftelectorate'
sheet('Voters by seat','Registered voters by assembly constituency',['Draft electoral roll published 12 November 2026. The final roll will differ.',src,'Assembly election 2026 column: OpenDataKerala, https://github.com/opendatakerala/KLA2026'],
 ['Seat','Men','Women','Third gender','Total voters','Women share','Voters at 2026 assembly election','Change since'],
 [(f"{a} {p['ac_name']}",seat[a]['male'],seat[a]['female'],seat[a]['third'],'=SUM(B#:D#)','=C#/E#',may[a]['total'],'=E#-G#') for p in A for a in[p['ac_no']]],[24,12,12,12,14,12,20,14],'Ernakulam Lok Sabha',(6,),(2,3,4,5,7,8))
byl={}
for p in LB: byl.setdefault(p['lsg_code'],[p,[]])[1].append(f"{p['ac_no']} {p['ac_name']}")
ev='Source: State Election Commission trend data, December 2025, via https://github.com/opendatakerala/LSGD2025-Results-Data'
sheet('Local bodies','Votes cast by local body, December 2025',['Valid votes counted for candidates. Turnout is slightly higher (rejected votes are not included), and registered voters are higher still. The registered count per local body is not published as a table.','Figures cover the whole local body, including any part outside this constituency.',ev],
 ['Local body','Type','Seat(s)','Wards','Votes cast'],[(p['lsg_name'],p['lsg_type'],', '.join(a),p['wards_total'],lb[c]) for c,(p,a) in sorted(byl.items(),key=lambda x:(x[1][1],x[1][0]['lsg_name']))],[24,18,62,9,13])
seen={}
for p in WD: seen.setdefault(p['ward_code'],[p,[]])[1].append(f"{p['ac_no']} {p['ac_name']}")
sheet('Wards','Votes cast by ward, December 2025',['Valid votes counted for candidates. Turnout is slightly higher (rejected votes are not included), and registered voters are higher still.','A ward listed under two seats straddles an assembly boundary; its figure is for the whole ward.',ev],
 ['Ward code','Local body','Ward no.','Ward name','Seat(s)','Votes cast'],[(k,p['lsg_name'],p['ward_no'],p['ward_name'],', '.join(a),cast[k]) for k,(p,a) in sorted(seen.items())],[14,22,10,34,36,13])
ch=['Area','Population','Male','Female','Hindu','Muslim','Christian','Sikh','Buddhist','Jain','Other','Not stated','Hindu %','Muslim %','Christian %','Match']
pr=lambda r:(*r[:-1],'=E#/B#','=F#/B#','=G#/B#',r[-1])
sheet('Census 2011',"Population by religion, Census 2011",['ALL residents of every age in 2011. These are not voters, and the figures are 15 years old.','Source: Census of India 2011, table C-01, https://censusindia.gov.in/nada/index.php/catalog/11379','No reliable match to a census area: '+', '.join(none)+'. Use the taluk rows for those.'],ch,[pr(r) for r in rows+tal],[40,13,11,11,11,11,11,8,10,8,8,11,10,10,11,48],None,(13,14,15))
del wb['Sheet']; wb.save(X)
tt=[sum(seat[a][k] for a in range(77,84)) for k in('male','female','third','total')]; print('LS',tt,'may',sum(may[a]['total'] for a in range(77,84)))
print('votes',sum(lb.values()),'bodies',len(lb),'wards',len(cast)); print('no census match',none)
for r in rows+tal: print(r[0],r[1],'%.1f %.1f %.1f'%tuple(100*x/r[1] for x in r[4:7]), 'ok' if sum(r[4:12])==r[1] and r[2]+r[3]==r[1] else 'BAD')
