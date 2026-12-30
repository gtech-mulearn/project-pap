"""Bundles everything into ../preview.html: one small offline file that opens with a double-click.
Data is rounded to ~1 m and gzipped. No street background: OpenStreetMap refuses pages opened from disk."""
import os,json,gzip,base64,urllib.parse
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); r=lambda p:open(os.path.join(R,p),encoding='utf8').read()
F=dict(ls='ls_boundary',ac='assembly_constituencies',lsg='local_bodies',wards='wards',excluded='excluded_thiruvankulam')
def rnd(c):
    if isinstance(c[0],(int,float)): return [round(c[0],5),round(c[1],5)]
    return [rnd(x) for x in c]
D={}
for k,v in F.items():
    d=json.loads(r('data/'+v+'.geojson'))
    for f in d['features']: f['geometry']['coordinates']=rnd(f['geometry']['coordinates'])
    D[k]=d
b=base64.b64encode(gzip.compress(json.dumps(D,ensure_ascii=False,separators=(',',':')).encode(),9,mtime=0)).decode()
css='\n'.join('<style>'+r(c)+'</style>' for c in('vendor/leaflet/leaflet.css','ernakulam-map.css'))
js='\n'.join('<script>'+r(j).replace('</script','<\\/script').replace('//# sourceMappingURL=leaflet.js.map','')+'</script>' for j in('vendor/leaflet/leaflet.js','ernakulam-map.js'))
h=f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ernakulam Lok Sabha Constituency Map</title>
{css}
<style>html,body{{height:100%;margin:0}}#map{{height:100vh;min-height:420px}}</style></head>
<body><div id="map">Loading the map…</div>
{js}
<script>
(async () => {{
  const bytes = Uint8Array.from(atob('{b}'), c => c.charCodeAt(0));
  const data = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  window.ekm = await ErnakulamMap.create('#map', {{ data, basemap: null }});
}})().catch(e => {{ document.getElementById('map').textContent = 'The map could not start: ' + e.message + '. Try a current version of Chrome, Edge, Firefox or Safari.'; }});
</script></body></html>'''
open(os.path.join(R,'preview.html'),'w',encoding='utf8').write(h); print(len(h)//1024,'KB, url-encoded',len(urllib.parse.quote(h))//1024,'KB')
