# Folha com todos os desenhos: python3 arte/folha.py saida.png <escala> <por linha> <fundo hex> [poses]
import json,sys,re
from PIL import Image,ImageDraw
import os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sprites.js')).read()
d=json.loads(src[src.index('{'):src.rindex('}')+1])
out,s,per,bg,sel=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],(sys.argv[5].split(',') if len(sys.argv)>5 else None)
unr=lambda r:''.join(m[1]*int(m[0] or 1) for m in re.findall(r'(\d*)(\D)',r))
cells=[]
for who in ('cookie','millie'):
    fr=[]
    for k,v in d[who].items():
        if sel and k not in sel: continue
        for f in (v if isinstance(v[0],list) else [v]): fr.append((f[0],f[1],f[2],unr(f[3]),d['pal'][who]))
    while len(fr)%per: fr.append(None)
    cells+=fr
if not sel or 'props' in sel:
    for k,v in d['props'].items(): cells.append((v['x'],v['y'],v['w'],unr(v['d']),v['pal']))
W,H=d['w'],d['h']; n=-(-len(cells)//per)
im=Image.new('RGB',((W+2)*s*per,(H+2)*s*n),tuple(int(bg[i:i+2],16) for i in (0,2,4))); dr=ImageDraw.Draw(im)
for i,c in enumerate(cells):
    if not c: continue
    x0,y0,w,t,pal=c; ox=(i%per)*(W+2)+1; oy=(i//per)*(H+2)+1
    for j,ch in enumerate(t):
        if ch in pal:
            x=ox+x0+j%w; y=oy+y0+j//w; dr.rectangle([x*s,y*s,x*s+s-1,y*s+s-1],fill=pal[ch])
im.save(out)
