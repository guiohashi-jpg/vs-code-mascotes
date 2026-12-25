# Junta os quadros 3D em folhas .webp (uma por pose), usadas pela extensão do VS Code e pela página.
# uso: python3 folhas.py <pasta dos quadros> <pasta de saída> [px por célula]
import json, os, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; PX = float(sys.argv[3]) if len(sys.argv) > 3 else 4.5; X0, Y1 = 27, 48; os.makedirs(out, exist_ok=True); info, poses = {}, {}
def load(n, w, h): return Image.frombytes('RGBA', (w, h), open(os.path.join(src, n + '.rgba'), 'rb').read())
def sheet(key, ims, heads=None, q=84):
    b = [i.getbbox() for i in ims]; b = [x for x in b if x]
    if not b: return
    px = ims[0].width / 54; k = PX / px; x0, y0, x1, y1 = min(i[0] for i in b), min(i[1] for i in b), max(i[2] for i in b), max(i[3] for i in b); w, h = round((x1 - x0) * k), round((y1 - y0) * k); cols = min(len(ims), max(1, 4000 // (w + 2)))
    S = Image.new('RGBA', (cols * (w + 2), -(-len(ims) // cols) * (h + 2)))
    for i, m in enumerate(ims):
        a = np.asarray(m.crop((x0, y0, x1, y1))).astype(np.float32); a[..., :3] *= a[..., 3:] / 255; ch = [np.asarray(Image.fromarray(a[..., c]).resize((w, h), Image.LANCZOS)) for c in range(4)]; al = np.clip(ch[3], 0, 255); r = np.stack([np.clip(ch[c] * 255 / np.maximum(al, 1), 0, 255) for c in range(3)] + [al], -1); S.paste(Image.fromarray((r + 0.5).astype(np.uint8)), (i % cols * (w + 2), i // cols * (h + 2)))
    S.save(os.path.join(out, key + '.webp'), quality=q, method=6, alpha_quality=90); info[key] = dict(n=len(ims), c=cols, w=w, h=h, x=round(x0 / px - X0, 2), y=round(y0 / px - Y1, 2))
    if heads: info[key]['head'] = heads
for l in open(os.path.join(src, 'lista.txt')):
    n, w, h, tx, ty, hx, hy = l.split(); n = os.path.basename(n); g, p, i = n.split('-'); poses.setdefault(g + '-' + p, []).append((n, int(w), int(h), round(float(hx), 1), round(float(hy), 1)))
for k, fs in poses.items():
    full = []
    for n, w, h, hx, hy in fs: im = load(n + '-sombra', w, h); im.alpha_composite(load(n, w, h)); full.append(im)
    sheet(k, full, [[f[3], -f[4]] for f in fs]); sheet(k + '-gorro', [load(f[0] + '-gorro', f[1], f[2]) for f in fs])
obj = {}
for l in open(os.path.join(src, 'objetos.txt')): n, w, h = l.split(); obj.setdefault(n.split('-')[0] if n[-1].isdigit() else n, []).append(load(n, int(w), int(h)))
for k, v in obj.items(): sheet(k, v, q=88)
open(os.path.join(out, 'quadros.js'), 'w').write('window.GATOS=' + json.dumps(dict(px=PX, q=info), separators=(',', ':')) + ';\n')
print(len(info), 'folhas', round(sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) / 1e6, 2), 'MB')
