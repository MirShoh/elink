# Builds a standalone copy of the Slides deck: one index.html + img/.
# Usage: python -I build_taqdimot.py <project_dir> <assets_dir> <out_dir>
import html, io, json, os, re, shutil, sys

proj, assets, out = sys.argv[1:4]
deck = json.load(io.open(os.path.join(proj, 'deck.json'), encoding='utf-8'))
css = io.open(os.path.join(proj, 'deck.css'), encoding='utf-8').read()

os.makedirs(os.path.join(out, 'img'), exist_ok=True)
BLOBS = {
    'cf376b0a60c208abb394f486afd18d16': 'logo.png',
    '240c4e1a4b853d5263b53035fba42d81': 'telefon.png',
    'c3f33c6e7cce659158e0229c242dfcc1': 'sayt.png',
    'adde8a0c0b79a27c74881f712a108ba8': 'asoschi.jpg',
}
for bid, name in BLOBS.items():
    shutil.copyfile(os.path.join(assets, name), os.path.join(out, 'img', name))

def convert(s):
    # live embed: raw page -> sandboxed iframe (parsing it as HTML would drop its <html>/<head>)
    def emb(m):
        return f'<iframe class="x-embed" sandbox="allow-scripts" style="{m.group(1)}" srcdoc="{html.escape(m.group(2), quote=True)}"></iframe>'
    s = re.sub(r'<x-embed style="([^"]*)">(.*?)</x-embed>', emb, s, flags=re.S)
    for bid, name in BLOBS.items():
        s = s.replace('/_blob/' + bid, 'img/' + name)
    # person's crop "ZOOM X% Y%" -> object-position
    def crop(m):
        tag = m.group(0)
        z, x, y = m.group(1).split()
        tag = tag.replace('style="', f'style="object-position:{x} {y}; ', 1)
        if z != '1':
            tag = tag.replace('style="', f'style="transform:scale({z}); ', 1)
        return tag
    s = re.sub(r'<img[^>]*data-crop="([^"]+)"[^>]*>', crop, s)
    return s

slides = []
for sid in deck['order']:
    p = os.path.join(proj, 'slides', sid + '.html')
    if os.path.exists(p):
        slides.append(convert(io.open(p, encoding='utf-8').read().strip()))

face_links = ''.join(f'<link rel="stylesheet" href="{html.escape(f["href"])}">' for f in deck.get('faces', {}).values() if f.get('href'))
title = deck.get('title', 'Taqdimot')

page = io.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'taqdimot_template.html'), encoding='utf-8').read()
page = (page.replace('{{TITLE}}', html.escape(title))
            .replace('{{FONTS}}', face_links)
            .replace('{{DECK_CSS}}', css)
            .replace('{{SLIDES}}', '\n'.join(slides)))
io.open(os.path.join(out, 'index.html'), 'w', encoding='utf-8', newline='\n').write(page)
print('slides:', len(slides), 'bytes:', len(page))
