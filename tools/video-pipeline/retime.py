# -*- coding: utf-8 -*-
"""Retime a scenario to a recorded voiceover.
usage: python3 retime.py CODE AUDIO.wav OUTDIR [AUDIO_URL]
Writes OUTDIR/mCODE.json (manifest for render.mts) and OUTDIR/presetCODE.ts (drop into src/engine/)."""
import sys,json,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build
from scenarios import SC
code,wav,out=sys.argv[1:4]
url=sys.argv[4] if len(sys.argv)>4 else '/assets/aistudio/algebra-%s.mp4'%code
sc=SC[code]
starts,dur,pb=build.align(sc,wav)
missing=[i for i,s in enumerate(starts) if s is None]
if missing: sys.exit('alignment failed for sentences %s (not enough pauses) - check the text vs the recording'%missing)
times=build.step_times_from_sentence_starts(sc,starts,dur)
m=build.manifest(code,times=times,audio=url)
os.makedirs(out,exist_ok=True)
json.dump(m,open(f'{out}/m{code}.json','w'),ensure_ascii=False,indent=1)
open(f'{out}/preset{code}.ts','w',encoding='utf-8').write(build.ts(code,m))
print('audio %.2fs, %d steps'%(dur,len(m['steps'])))
for st in m['steps']: print('  %-5s %6.2f-%6.2f  %s %s'%(st['id'],st['startTime'],st['endTime'],st['headlineWhite'],st['headlineAccent']))
