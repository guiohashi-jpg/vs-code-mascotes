# Junta os quadros 3D (feitos por arte3d/gerar.sh) num arquivo só, que vai dentro do .exe. uso: python3 dados.py <pasta dos quadros>
import io, os, sys, struct
import numpy as np
from PIL import Image
src = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); X0, Y1 = 27, 48  # origem do quadro, em células
index, blob, heads = [], io.BytesIO(), {}
def load(name, w, h): return np.frombuffer(open(os.path.join(src, name + '.rgba'), 'rb').read(), np.uint8).reshape(h, w, 4)
def blur(a, r):  # média numa janela de 2r+1 pontos, nos dois sentidos
    for ax in (0, 1):
        p = [(0, 0)] * a.ndim; p[ax] = (r + 1, r); c = np.cumsum(np.pad(a, p, mode='edge').astype(np.float64), ax); n = a.shape[ax]; k = 2 * r + 1
        a = (np.take(c, range(k, n + k), ax) - np.take(c, range(0, n), ax)) / k
    return a
def put(data): o = blob.tell(); blob.write(data); return o, len(data)
def add(key, a, px, head=(0, 0), soft=False):
    al = a[..., 3]; ys, xs = np.where(al > 3)
    if len(xs) == 0: return
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; h, w = al.shape
    if (x0 == 0 or y0 == 0 or x1 == w or y1 == h) and not soft: print('ENCOSTOU NA BORDA', key, x0, y0, x1, y1)
    c = a[y0:y1, x0:x1]; A = Image.fromarray(c[..., 3]); k = 1
    if soft:  # sombra: só transparência, em resolução menor
        k = 3; A = A.resize((max(1, -(-A.width // k)), max(1, -(-A.height // k))), Image.BOX); jo, jl = 0, 0
    else:     # espalha a cor para fora da borda, para o JPEG não sujar o contorno
        rgb = c[..., :3].astype(np.float32) * (c[..., 3:] / 255.0); m = c[..., 3].astype(np.float32) / 255; out = c[..., :3].astype(np.float32).copy(); known = m > 0.35; num, den = rgb, m
        for r in (2, 5, 12, 40):
            f = blur(num, r); d = blur(den, r); ok = (d > 1e-3) & ~known; v = f / np.maximum(d, 1e-4)[..., None]; out[ok] = v[ok]; known = known | ok
        b = io.BytesIO(); Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(b, 'JPEG', quality=90, subsampling=0, optimize=True); jo, jl = put(b.getvalue())
    b = io.BytesIO(); A.save(b, 'PNG', optimize=True); ao, l2 = put(b.getvalue())
    index.append(' '.join(map(str, [key, round(x0 / px - X0, 3), round(y0 / px - Y1, 3), A.width, A.height, round(px / k, 4), round(head[0], 2), round(-head[1], 2), jo, jl, ao, l2])))
for l in open(os.path.join(src, 'lista.txt')):
    n, w, h, tx, ty, hx, hy = l.split(); w, h = int(w), int(h); px = w / 54; n = os.path.basename(n); who, pose, i = n.split('-'); key = '%s.%s.%d' % (who, pose, int(i)); head = (float(hx), float(hy))
    add(key, load(n, w, h), px, head); add(key + '.gorro', load(n + '-gorro', w, h), px, head); add(key + '.sombra', load(n + '-sombra', w, h), px, soft=True)
for l in open(os.path.join(src, 'objetos.txt')): n, w, h = l.split(); add(n, load(n, int(w), int(h)), int(w) / 54)
t = '\n'.join(index).encode(); os.makedirs(os.path.join(here, 'saida'), exist_ok=True)
with open(os.path.join(here, 'saida', 'desenhos.bin'), 'wb') as f: f.write(struct.pack('<i', len(t)) + t + blob.getvalue())
print(len(index), 'desenhos', round(blob.tell() / 1e6, 2), 'MB')
