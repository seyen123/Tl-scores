#!/usr/bin/env python3
"""Rebuild public/logos/<game>.png from the originals in assets/logo-sources/.

Run from the repo root:  python3 assets/logo-sources/make.py
Each logo gets a transparent background, artwork that reads on the dark navy screens
(black artwork turns white), a trim to the artwork and a 512 px long side.
"""
from PIL import Image
import numpy as np
from scipy import ndimage

SRC = 'assets/logo-sources/'
OUT = 'public/logos/'
WHITE = (238, 238, 238)

def load(f):
    return np.array(Image.open(SRC + f).convert('RGBA')).astype(np.float32)

def mono(a, bg, out_rgb=None, lo=0.08):
    """One-colour artwork on a plain background: alpha from the distance to the background."""
    rgb = a[..., :3]; bg = np.array(bg, np.float32)
    d = np.sqrt(((rgb - bg) ** 2).sum(-1)); dmax = np.percentile(d, 99.5)
    alpha = np.clip((d - lo * dmax) / (0.92 * dmax - lo * dmax), 0, 1)
    col = np.array(out_rgb if out_rgb else np.median(rgb[d > 0.85 * dmax], axis=0), np.float32)
    return np.dstack([np.broadcast_to(col, rgb.shape), alpha * 255])

def colour(a, bg):
    """Multicolour artwork on a plain background: keep the colours, un-blend the edges."""
    rgb = a[..., :3]; bg = np.array(bg, np.float32)
    d = np.sqrt(((rgb - bg) ** 2).sum(-1))
    alpha = np.clip((d - 12) / (70 - 12), 0, 1)
    out = np.clip((rgb - (1 - alpha[..., None]) * bg) / np.maximum(alpha, 1e-3)[..., None], 0, 255)
    return np.dstack([out, alpha * 255])

def flood(a, minv=212, sat=16):
    """Remove a light background (plain white, or a baked-in grey checkerboard) connected to the edge."""
    rgb = a[..., :3]; mn, mx = rgb.min(-1), rgb.max(-1)
    lab, _ = ndimage.label((mn >= minv) & ((mx - mn) <= sat))
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); edge = edge[edge > 0]
    bgm = np.isin(lab, edge)
    alpha = ndimage.gaussian_filter((~bgm).astype(np.float32), 0.7)
    alpha = np.where(bgm, np.clip(alpha * 1.4 - 0.25, 0, 1), np.maximum(alpha, 0.98))
    return np.dstack([rgb, alpha * 255])

def keep_alpha(a):
    return a

def first_band(rgba, axis, gap=20):
    """Keep only the first block of artwork along an axis (drops a wordmark beside or under a symbol)."""
    al = rgba[..., 3] > 128
    idx = np.where(al.any(1 - axis if axis == 0 else 0) if False else (al.any(1) if axis == 0 else al.any(0)))[0]
    gaps = np.where(np.diff(idx) > gap)[0]
    if len(gaps):
        cut = idx[gaps[0]] + 1
        rgba = rgba.copy()
        if axis == 0: rgba[cut:, :, 3] = 0
        else: rgba[:, cut:, 3] = 0
    return rgba

def recolour_dark(rgba, to=WHITE, keep=lambda r, g, b: (r > 180) & (g > 110) & (b < 90)):
    """Dark artwork turns white so it shows on navy; pixels matching `keep` (e.g. an orange accent) stay."""
    r, g, b = rgba[..., 0], rgba[..., 1], rgba[..., 2]
    m = ~keep(r, g, b)
    out = rgba.copy()
    for i, c in enumerate(to): out[..., i] = np.where(m, c, out[..., i])
    return out

def finish(rgba, name):
    rgba = rgba.round().clip(0, 255).astype(np.uint8)
    ys, xs = np.where(rgba[..., 3] > 8)
    im = Image.fromarray(rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
    w, h = im.size; pad = int(max(w, h) * 0.04)
    canvas = Image.new('RGBA', (w + 2 * pad, h + 2 * pad), (0, 0, 0, 0)); canvas.paste(im, (pad, pad))
    s = 512 / max(canvas.size)
    canvas = canvas.resize((max(1, round(canvas.size[0] * s)), max(1, round(canvas.size[1] * s))), Image.LANCZOS)
    canvas.save(OUT + name + '.png')
    return canvas

def corner(a): return tuple(int(x) for x in a[3, 3, :3])

JOBS = {
    'cs2':   lambda: mono(load('cs2.png'), (255, 255, 255), WHITE),
    'dota2': lambda: mono(load('dota2.jpg'), (255, 255, 255)),
    'lol':   lambda: colour(load('league.jpg'), corner(load('league.jpg'))),   # lcs.jpg is the older LCS mark
    'r6':    lambda: mono(load('r6.jpg'), (255, 255, 255), WHITE),
    'val':   lambda: first_band(mono(load('valorant.jpg'), (0, 0, 0)), axis=0),  # V mark only
    'chess': lambda: colour(load('chess.png'), (255, 255, 255)),
    'sc2':   lambda: flood(load('sc2.png')),
    'apex':  lambda: first_band(mono(load('apex.png'), (255, 255, 255), WHITE, lo=0.16), axis=1),  # symbol only
    'hok':   lambda: first_band(keep_alpha(load('hok.png')), axis=1, gap=6),                       # symbol only
    'mlbb':  lambda: first_band(mono(load('mlbb.png'), (255, 255, 255), WHITE), axis=1, gap=6),   # M symbol only
    'ow':    lambda: recolour_dark(flood(load('overwatch.png'))),                                   # slate -> white, orange kept
    'rl':    lambda: flood(load('rocketleague.jpg'), minv=252, sat=4),     # keeps the light outer border (~248)
}

if __name__ == '__main__':
    import sys
    names = sys.argv[1:] or list(JOBS)
    done = [(n, finish(JOBS[n](), n)) for n in names]
    sheet = Image.new('RGBA', (len(done) * 260, 260), (0, 21, 56, 255))
    for i, (n, im) in enumerate(done):
        t = im.copy(); t.thumbnail((210, 210))
        sheet.alpha_composite(t, (i * 260 + (260 - t.size[0]) // 2, (260 - t.size[1]) // 2))
    sheet.convert('RGB').save('/tmp/logo-sheet.png')
    print('built:', ', '.join(f'{n} {im.size[0]}x{im.size[1]}' for n, im in done))
