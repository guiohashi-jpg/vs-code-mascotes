# Monta as imagens do widget do iPhone (gato + sombra + objeto numa imagem só). uso: python3 widget.py <pasta dos quadros> <pasta de saída>
# Grava os .png e o quadro.json com o lugar de cada imagem, em células: x a partir do meio do gato, y a partir do chão.
import json, os, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; P = 6; os.makedirs(out, exist_ok=True); W, H, CX, FY = 120, 72, 60, 60; box = {}
def L(n):
    f = os.path.join(src, n + '.rgba'); return Image.frombytes('RGBA', (324, 324), open(f, 'rb').read())
class Cena:
    def __init__(s): s.im = Image.new('RGBA', (W * P, H * P))
    def put(s, n, x=0, y=0, k=1.0, flip=False, a=1.0):  # x, y em células; y para cima
        m = L(n); w = round(324 * k)
        if flip: m = m.transpose(Image.FLIP_LEFT_RIGHT)
        if k != 1: m = m.resize((w, w), Image.LANCZOS)
        if a < 1: m.putalpha(m.getchannel('A').point(lambda v: int(v * a)))
        t = Image.new('RGBA', s.im.size); t.paste(m, (round((CX + x) * P - w / 2), round((FY - y) * P - w * 48 / 54))); s.im.alpha_composite(t)
    def gato(s, n, natal, x=0, y=0, flip=False, sombra=True):
        if sombra: s.put(n + '-sombra', x, y, flip=flip)
        s.put(n, x, y, flip=flip)
        if natal: s.put(n + '-gorro', x, y, flip=flip)
def so(frame, y=0, antes=(), depois=(), sombra=True):
    def f(c, natal):
        for a in antes: c.put(*a)
        c.gato(frame, natal, 0, y, sombra=sombra)
        for a in depois: c.put(*a)
    return f
def almofada(frame): return so(frame, 6.9, [('almofada', 1, -0.8, 1.3)], (), False)
def caixa(frame): return so(frame, 3.4, [('caixa-tras', 0, 0, 1.2)], [('caixa-frente', 0, 0, 1.2)], False)
def dupla(a, b, d, meio=None):
    def f(c, natal):
        c.gato(a, natal, -d); c.gato(b, natal, d, flip=True)
        if meio: c.put(*meio)
    return f
C = {
    'cookie-senta': so('cookie-sit-02'), 'cookie-senta2': so('cookie-sit-14'), 'cookie-anda': so('cookie-walk-03'), 'cookie-anda2': so('cookie-walk-10'), 'cookie-pao': so('cookie-loaf-04'), 'cookie-dorme': so('cookie-sleep-03'),
    'cookie-feliz': so('cookie-happy-03'), 'cookie-banho': so('cookie-groom-04'), 'cookie-bola': so('cookie-play-04', depois=[('bola-02', 25, 0, 1.15)]), 'cookie-corre': so('cookie-run-02', depois=[('bola-05', 28, 2, 1.15)]),
    'cookie-borboleta': so('cookie-play-05', depois=[('borboleta-01', 24, 22, 1.1)]), 'cookie-caixa': caixa('cookie-loaf-06'), 'cookie-estica': so('cookie-stretch-07'),
    'millie-senta': so('millie-sit-02'), 'millie-anda': so('millie-walk-03'), 'millie-caixa': caixa('millie-loaf-04'), 'millie-dorme': almofada('millie-sleep-03'), 'millie-dorme2': almofada('millie-sleep-11'),
    'millie-feliz': so('millie-happy-03'), 'millie-banho': so('millie-groom-04'), 'millie-brava': almofada('millie-back-05'), 'millie-estica': so('millie-stretch-07'),
    'os2-petisco': dupla('cookie-eat-03', 'millie-eat-05', 25, ('pote-cheio', 0, 0, 1.15)), 'os2-segredo': dupla('cookie-happy-03', 'millie-happy-03', 16, ('coracao', 0, 43, 0.75)), 'os2-briga': dupla('cookie-play-05', 'millie-play-01', 23),
}
def grava(im, nome):
    a = np.asarray(im).copy(); a[a[..., 3] < 4] = 0; im = Image.fromarray(a); im.save(os.path.join(out, nome + '.png'), optimize=True)
for nome, f in C.items():
    par = []
    for natal in (False, True): c = Cena(); f(c, natal); par.append(c.im)
    bs = [i.getbbox() for i in par]; b = (min(i[0] for i in bs), min(i[1] for i in bs), max(i[2] for i in bs), max(i[3] for i in bs)); box[nome] = [round(b[0] / P - CX, 2), round(b[1] / P - FY, 2), round((b[2] - b[0]) / P, 2), round((b[3] - b[1]) / P, 2)]
    for im, s in zip(par, ('', '-natal')):
        im = im.crop(b); grava(im, nome + s)
        if not nome.startswith('os2'): grava(im.transpose(Image.FLIP_LEFT_RIGHT), nome + s + '-e')
for g in ('cookie', 'millie'):  # rostos dos botões
    m = L(g + '-held-00'); x, y = 27 * P + 2, round((48 - 31.86) * P); r = 13 * P; m.crop((x - r, y - round(r * 1.12), x + r, y + round(r * 0.88))).save(os.path.join(out, 'rosto-' + g + '.png'), optimize=True)
json.dump(box, open(os.path.join(out, 'quadro.json'), 'w'), separators=(',', ':'))
fs = [os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)]; print(len(fs), 'arquivos', round(sum(fs) / 1e6, 2), 'MB, maior', max(fs) // 1000, 'KB')
