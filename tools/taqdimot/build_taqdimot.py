# Builds a standalone copy of the Slides deck: one index.html + img/.
# Usage: python -I build_taqdimot.py <project_dir> <assets_dir> <out_dir>
import html, io, json, os, re, shutil, sys

proj, assets, out = sys.argv[1:4]
deck = json.load(io.open(os.path.join(proj, 'deck.json'), encoding='utf-8'))
css = io.open(os.path.join(proj, 'deck.css'), encoding='utf-8').read()

os.makedirs(os.path.join(out, 'img'), exist_ok=True)
BLOBS = {
    'cf376b0a60c208abb394f486afd18d16': 'logo.png',
    'b8fb68a42c2f9450bdf530988f3dd297': 'telefon.jpg',
    'ff6c5b1d737942185798bc50334a56a6': 'sayt.jpg',
    '1ed543c0af2bed3fb4c3bb8702c77f25': 'community.jpg',
    '1ed296ea9967a2747903aaa42d7bfb8c': 'community-telefon.jpg',
    'adde8a0c0b79a27c74881f712a108ba8': 'asoschi.jpg',
    # light-mode screenshots (2026-12-17)
    'c2aa5c385241e7cfe5d4e7a309dad284': 'telefon.jpg',
    'ad26e5abebf844e6139494d162eac917': 'sayt.jpg',
    'ab120e2d80868e4218499d481b68b55d': 'community.jpg',
    'abd48b0cbbc731abfce60d54de157bf8': 'community-telefon.jpg',
}
for name in sorted(set(BLOBS.values())):
    if not os.path.exists(os.path.join(assets, name)): sys.exit('missing asset: ' + name)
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
