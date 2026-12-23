s=open('../n4/lp/decora5.mjs').read(); i=s.index(" if(k=='puma')"); f=s.index("\n}\nconst b=await chromium"); s=s[:i]+open('cuerpo.txt').read().rstrip('\n')+s[f:]
s=s.replace('function diseno({k,A}){','function diseno({k,A,q}){').replace("JSON.parse(readFileSync('hojas.json'))","JSON.parse(readFileSync('hojas5.json'))").replace("'../../fuentes/","'../fuentes/")
a=s.index('for(const [k,A] of Object.entries(AUTOS)){'); b=s.index('await b.close()',a)
s=s[:a]+"for(const q of LISTA){ const k={la:'lancia',sk:'sk',fi:'fiesta',pe:'p208',cl:'clio'}[q.slice(0,2)]; await p.evaluate(diseno,{k,A:AUTOS[k],q}); await p.waitForTimeout(80); await p.screenshot({path:'l_'+q+'.png'}); }\n"+s[b:]
s=s.replace("const b=await chromium","const LISTA=process.argv[2]?process.argv[2].split(','):['la_crugnola','la_gonay','la_verde7','sk_solberg','sk_mikkelsen','sk_lappi','sk_kajetanowicz','fi_armstrong','fi_virves','fi_turkkan','fi_joona','pe_palomo','pe_antunes','pe_kramer','pe_maior','cl_mabellini','cl_pieri','cl_21belga','cl_tsjoen','cl_mexico'];\nconst b=await chromium",1)
open('decora20.mjs','w').write(s)
import json
H=json.load(open('../n4/lp/hojas.json')); H['sk']=dict(e=664,lo=[-.91,-2.05,.1],hi=[.91,2.11,1.42],o=dict(d=[40,40],i=[40,957],a=[40,1874],f=[2845,40],t=[2845,957])); H['p208']=dict(e=691,lo=[-.85,-1.95,.16],hi=[.85,2.08,1.44],o=dict(d=[41,41],i=[41,947],a=[41,1852],f=[2875,41],t=[2875,947])); json.dump(H,open('hojas5.json','w'))
