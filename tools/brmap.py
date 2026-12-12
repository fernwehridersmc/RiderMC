import json,sys,math
src,out=sys.argv[1],sys.argv[2]
d=json.load(open(src))
def dp(pts,eps):
    if len(pts)<3: return pts
    a,b=pts[0],pts[-1];dmax=0;idx=0
    ax,ay=a;bx,by=b;dx,dy=bx-ax,by-ay;L=math.hypot(dx,dy) or 1e-12
    for i in range(1,len(pts)-1):
        px,py=pts[i]
        dd=abs(dy*px-dx*py+bx*ay-by*ax)/L if (dx or dy) else math.hypot(px-ax,py-ay)
        if dd>dmax: dmax=dd;idx=i
    if dmax>eps:
        l=dp(pts[:idx+1],eps);r=dp(pts[idx:],eps);return l[:-1]+r
    return [a,b]
EPS=0.045
res={}
for f in d['features']:
    p=f['properties'];g=f['geometry']
    polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    rings=[]
    for poly in polys:
        ring=poly[0]
        s=dp(ring,EPS)
        area=abs(sum(s[i][0]*s[i+1][1]-s[i+1][0]*s[i][1] for i in range(len(s)-1)))/2
        if len(s)>=4 and area>0.01: rings.append([[round(x,2),round(y,2)] for x,y in s])
    res[p['sigla']]={'n':p['name'],'r':rings}
js='const BR_UF='+json.dumps(res,separators=(',',':'),ensure_ascii=False)+';'
open(out,'w').write(js)
print(len(js), sum(len(r) for v in res.values() for r in v['r']))
