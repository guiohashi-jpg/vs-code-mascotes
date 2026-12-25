# Faz o ícone do programa: o rosto do Cookie, e os dois juntos nos tamanhos grandes. uso: python3 icone.py <pasta dos quadros>
import os, subprocess, sys, tempfile
from PIL import Image
src = os.path.abspath(sys.argv[1]); here = os.path.dirname(os.path.abspath(__file__)); PX = 16; tmp = tempfile.mkdtemp()
def face(who):
    l = subprocess.check_output([os.path.join(src, 'render'), tmp, who, 'held', '14', '0', str(PX), '0'], text=True).split(); w, h = int(l[1]), int(l[2]); f = l[0] + '.rgba'
    im = Image.frombytes('RGBA', (w, h), open(f, 'rb').read())
    x, y = (float(l[5]) + 27) * PX, (48 - float(l[6])) * PX; return im.crop([int(v) for v in (x - 12.5 * PX, y - 16.5 * PX, x + 12.5 * PX, y + 8.5 * PX)])
c, m = face('cookie'), face('millie'); n = c.width
both = Image.new('RGBA', (int(n * 1.62), int(n * 1.62))); both.alpha_composite(m, (int(n * 0.62), int(n * 0.36))); both.alpha_composite(c, (0, int(n * 0.36)))
box = both.getbbox(); both = both.crop(box); s = max(both.size); q = Image.new('RGBA', (s, s)); q.alpha_composite(both, ((s - both.width) // 2, (s - both.height) // 2)); both = q
ims = [(c if k < 40 else both).resize((k, k), Image.LANCZOS) for k in (16, 24, 32, 48, 64, 128, 256)]
ims[-1].save(os.path.join(here, 'saida', 'gatos.ico'), sizes=[i.size for i in ims], append_images=ims[:-1]); ims[-1].save(os.path.join(here, 'saida', 'icone.png'))
