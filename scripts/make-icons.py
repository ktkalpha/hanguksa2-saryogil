"""앱 아이콘(PNG) 만들기: npm run icons  (python3, Pillow 필요)
한지빛 바탕에 붉은 낙관 '사료길'. 글꼴은 node_modules 의 Black Han Sans 조각(woff)을 씀."""
import os, re, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), '..')
FS = os.path.join(ROOT, 'node_modules', '@fontsource', 'black-han-sans')
OUT = os.path.join(ROOT, 'public')
PAPER, SEAL = (246, 240, 223), (179, 39, 30)

def font_file_for(ch):
    css = open(os.path.join(FS, '400.css'), encoding='utf8').read()
    cp = ord(ch)
    for block in css.split('@font-face')[1:]:
        m = re.search(r"url\(\./files/([^)]+?)\.woff2\)", block)
        r = re.search(r'unicode-range:([^;]+);', block)
        if not (m and r):
            continue
        for part in r.group(1).split(','):
            a, _, b = part.strip()[2:].partition('-')
            if int(a, 16) <= cp <= int(b or a, 16):
                return os.path.join(FS, 'files', m.group(1) + '.woff')
    raise SystemExit('글꼴 조각을 못 찾음: ' + ch)

def icon(size, pad):
    s = 4
    W = size * s
    im = Image.new('RGBA', (W, W), PAPER + (255,))
    layer = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    m = int(W * pad)
    inner = W - 2 * m
    d.rounded_rectangle([m, m, W - m, W - m], radius=int(W * .08), fill=SEAL)
    fs = int(inner * .36)
    for ch, x, y in (('사', .30, .32), ('료', .70, .32), ('길', .50, .72)):
        f = ImageFont.truetype(font_file_for(ch), fs)
        d.text((m + inner * x, m + inner * y), ch, font=f, fill=PAPER, anchor='mm')
    layer = layer.rotate(4, resample=Image.BICUBIC, center=(W / 2, W / 2))
    im.alpha_composite(layer)
    return im.resize((size, size), Image.LANCZOS).convert('RGB')

for name, size, pad in (('icon-192.png', 192, .13), ('icon-512.png', 512, .13),
                        ('icon-maskable-512.png', 512, .22), ('apple-touch-icon.png', 180, .13)):
    icon(size, pad).save(os.path.join(OUT, name))
    print('made', name, file=sys.stderr)
