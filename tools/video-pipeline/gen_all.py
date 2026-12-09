import json,sys,os
sys.path.insert(0,os.path.dirname(__file__))
import build
from scenarios import SC
out=sys.argv[1] if len(sys.argv)>1 else '.'
for code in SC:
    m=build.manifest(code)
    json.dump(m,open(f'{out}/m{code}.json','w'),ensure_ascii=False,indent=1)
    open(f'{out}/preset{code}.ts','w',encoding='utf-8').write(build.ts(code,m))
    print(code,len(m['steps']),m['steps'][-1]['endTime'])
