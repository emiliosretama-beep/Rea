s=open('../n4/lp/decora5.mjs').read(); i=s.index(" if(k=='puma')"); f=s.index("\n}\nconst b=await chromium"); s=s[:i]+open('ayudas.txt').read()+open('cuerpoY.txt').read().rstrip('\n')+s[f:]
s=s.replace('function diseno({k,A}){','function diseno({k,A,q}){').replace("JSON.parse(readFileSync('hojas.json'))","JSON.parse(readFileSync('hojasY.json'))").replace("'../../fuentes/","'../fuentes/")
a=s.index('for(const [k,A] of Object.entries(AUTOS)){'); b=s.index('await b.close()',a)
s=s[:a]+"for(const q of process.argv[2].split(',')){ const k={ya:'yaris',im:'impreza',l0:'037',st:'stratos',pq:'p911',s1:'quattro',po:'polo'}[q.slice(0,2)]; await p.evaluate(diseno,{k,A:AUTOS[k],q}); await p.waitForTimeout(80); await p.screenshot({path:'l_'+q+'.png'}); }\n"+s[b:]
open('decoraY.mjs','w').write(s)
