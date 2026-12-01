# Turn the raw ChatGPT images in reskin/inbox into game assets in src/assets/reskin:
# characters keep their full 2:3 frame (so every state lines up) and are scaled down;
# UI pieces are cropped to what is opaque, then scaled down. Everything becomes WebP
# with alpha, because the build inlines every asset into the one dist/index.html.
#
# Run from the restory folder:  python reskin/tools/process.py
# A magenta background (#FF00FF) is keyed out first, for images ChatGPT could not
# give a transparent background.

import json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
INBOX = os.path.join(ROOT, 'reskin', 'inbox')
OUT = os.path.join(ROOT, 'src', 'assets', 'reskin')

# longest side after processing, by file-name prefix (first match wins)
SIZES = [
    ('char_', (512, 768)),          # full frame, not cropped (the bust is ~300 css px wide on a phone)
    ('ui_dialog', 900), ('ui_btn_round', 256), ('ui_btn_', 640), ('ui_cash_bar', 640),
    ('ui_hanging_sign', 640), ('ui_shelf_plank', 900), ('ui_receipt', 720), ('ui_panel', 512),
    ('ui_notepad', 512), ('ui_calendar', 256), ('ui_badge_', 160), ('ui_paw_pointer', 256),
    ('shop_wall_', 768), ('shop_shutter_', 512), ('shop_interior', 768), ('shop_station_screen', 384),
    ('shop_sign_', 640), ('shop_awning', 640), ('shop_dropoff_sign', 512), ('shop_badge_', 256), ('shop_icon_', 192),
    ('shop_bunting', 640), ('shop_', 384), ('bg_shop_', 1024),
    ('ui_reno_card', 512), ('ui_reno_popup', 512), ('ui_reno_banner', 640), ('ui_reno_bar_', 512),
    ('ui_reno_pin', 160), ('ui_reno_', 192), ('fx_reno_', 256),
    ('icon_', 192), ('decal_', 384), ('tool_', 384), ('fx_', 384), ('screen_', 512),
    ('tex_', 512), ('bg_street', 768), ('bg_', 1024), ('logo_', 900), ('app_icon', 512),
]
QUALITY = 84
# lower quality where the art is big and soft (characters, backdrops): a third of the bytes, no visible loss
QUALITY_BY = [('char_', 70), ('shop_wall_', 78), ('shop_shutter_', 78), ('shop_interior', 78), ('bg_', 76), ('tex_', 78), ('screen_', 80)]


def size_for(name):
    for pre, s in SIZES:
        if name.startswith(pre):
            return s
    return 512


def key_magenta(im):
    """Make a flat magenta background transparent (soft edge)."""
    px = im.load()
    w, h = im.size
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    if not all(c[3] > 250 and c[0] > 220 and c[1] < 60 and c[2] > 220 for c in corners):
        return im
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            d = (255 - r) + g + (255 - b)  # distance from pure magenta
            if d < 90:
                px[x, y] = (r, g, b, 0)
            elif d < 180:
                k = (d - 90) / 90
                px[x, y] = (r, int(g), b, int(a * k))
    return im


def _run(cover, min_frac):
    """Longest run of rows (or columns) whose opaque share is above min_frac."""
    best, cur, start = (0, 0), 0, 0
    for i, v in enumerate(cover + [0]):
        if v > min_frac:
            if cur == 0:
                start = i
            cur += 1
        else:
            if cur > best[1] - best[0]:
                best = (start, start + cur)
            cur = 0
    return best


def main_bbox(im):
    """Box around the main object, ignoring specks and thin junk at the edges."""
    a = im.getchannel('A').point(lambda v: 255 if v > 12 else 0)
    small = a.resize((max(1, im.width // 4), max(1, im.height // 4)))
    w, h = small.size
    px = small.load()
    rows = [sum(1 for x in range(w) if px[x, y] > 127) / w for y in range(h)]
    y0, y1 = _run(rows, 0.01)
    cols = [sum(1 for y in range(y0, y1) if px[x, y] > 127) / max(1, y1 - y0) for x in range(w)]
    x0, x1 = _run(cols, 0.01)
    if x1 <= x0 or y1 <= y0:
        return a.getbbox()
    return (x0 * 4, y0 * 4, min(im.width, x1 * 4), min(im.height, y1 * 4))


def process(fn):
    name = os.path.splitext(fn)[0]
    if name.endswith('_ref'):
        return None  # reference sheets stay out of the game
    if name == 'app_icon':
        return None  # becomes the PWA icons (pwa/icons), not game art
    im = Image.open(os.path.join(INBOX, fn)).convert('RGBA')
    im = key_magenta(im)
    info = {'src': list(im.size)}
    s = size_for(name)
    if isinstance(s, tuple):
        im = im.resize(s, Image.LANCZOS)
    else:
        # crop to what is really there (ignore faint alpha noise at the edges)
        bb = main_bbox(im)
        if bb:
            pad = 2
            bb = (max(0, bb[0] - pad), max(0, bb[1] - pad), min(im.width, bb[2] + pad), min(im.height, bb[3] + pad))
            im = im.crop(bb)
            info['crop'] = list(bb)
        k = s / max(im.size)
        if k < 1:
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, name + '.webp')
    q = next((v for p, v in QUALITY_BY if name.startswith(p)), QUALITY)
    # lossy alpha: the soft edges of fur and hair do not need lossless masks (half the bytes)
    aq = 60 if name.startswith('char_') else 85
    im.save(out, 'WEBP', quality=q, alpha_quality=aq, method=4)
    info['size'] = list(im.size)
    info['bytes'] = os.path.getsize(out)
    return name, info


def main():
    only = sys.argv[1:]
    done = {}
    for fn in sorted(os.listdir(INBOX)):
        if not fn.endswith('.png'):
            continue
        if only and not any(fn.startswith(o) for o in only):
            continue
        r = process(fn)
        if r:
            done[r[0]] = r[1]
            print(f"{r[0]:28s} {r[1]['size']} {r[1]['bytes'] // 1024} KB")
    total = sum(v['bytes'] for v in done.values())
    print(f'{len(done)} files, {total // 1024} KB')


if __name__ == '__main__':
    main()
