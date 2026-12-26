import re,html,json,glob
D='/tmp/claude-0/s/909459313920/scratchpad/catalogo/'; R=[]; v=set()
for p in range(1,40):
    try: s=open(D+f'm{p}.html',errors='ignore').read()
    except FileNotFoundError: break
    if p==1: print(re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',s[s.find('av-n"'):s.find('av-n"')+120])))
    for c in s.split('<article class="av-card">')[1:]:
        m=re.search(r'data-play="elevenlabs:([^"]+)" data-src="([^"]+)"',c); n=re.search(r'class="av-nm"[^>]*>([^<]+)',c)
        if not m or m[1] in v: continue
        v.add(m[1]); R.append(dict(n=len(R)+1,id=m[1],url=html.unescape(m[2]),nombre=html.unescape(n[1]) if n else '?',info=html.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',c.split('</article>')[0])))[:330].strip()))
json.dump(R,open(D+'lista.json','w'),ensure_ascii=False,indent=0); print(len(R)); [print(r['n'],r['nombre'],'|',r['info'][:210]) for r in R[:14]]
