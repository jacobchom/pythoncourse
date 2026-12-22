#!/usr/bin/env python3
"""Packs CC0 photo scans into the tiles the ground shaders read. Usage: pack-textures.py <dir with the unpacked npm packages>
Each tile becomes two JPEGs: <name>.jpg   R = brightness relative to the tile's mean, G/B = surface slope (x, y; y points up the image)
and <name>_c.jpg = how far the colour leans along the tile's own main hue axis (printed below, used as TEX_AXIS in index.html).
Broad light and dark areas are flattened so repeats don't show. Sources and licences: assets/tex/SOURCES.md"""
import sys, numpy as np
from PIL import Image
D = sys.argv[1]; A = D + '/af/package/asset/'; B = D + '/sn/package/assets/textures/bark/'; OUT = 'assets/tex/'
T = [('grass', A+'aerial_grass_rock_2k_jpg/aerial_grass_rock_diff_2k.jpg', A+'aerial_grass_rock_2k_jpg/aerial_grass_rock_nor_2k.jpg'),
     ('soil', A+'forrest_ground_03_2k_jpg/forrest_ground_03_diff_2k.jpg', A+'forrest_ground_03_2k_jpg/forrest_ground_03_nor_2k.jpg'),
     ('mossrock', A+'mossy_rock_2k_jpg/mossy_rock_diff_2k.jpg', A+'mossy_rock_2k_jpg/mossy_rock_nor_2k.jpg'),
     ('rock', A+'rock_05_2k_jpg/rock_05_diff_2k.jpg', A+'rock_05_2k_jpg/rock_05_nor_2k.jpg'),
     ('sandstone', A+'sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg', A+'sandstone_cracks_2k_jpg/sandstone_cracks_nor_2k.jpg'),
     ('snow', A+'Snow003_2K-JPG/Snow003_2K_Color.jpg', A+'Snow003_2K-JPG/Snow003_2K_Normal.jpg')]
S = 1024
def blur(a, s):  # wrap-around gaussian
    f = np.fft.fftfreq(a.shape[0])[:, None]; g = np.fft.fftfreq(a.shape[1])[None, :]; k = np.exp(-2 * np.pi**2 * s * s * (f * f + g * g))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * k))
for name, c, n in T:
    C = (np.asarray(Image.open(c).convert('RGB').resize((S, S), Image.LANCZOS), float) / 255) ** 2.2; N = np.asarray(Image.open(n).convert('RGB').resize((S, S), Image.LANCZOS), float) / 127.5 - 1
    L = C @ [0.25, 0.6, 0.15]; flat = (blur(L, S / 9) / L.mean()) ** 0.8; Lr = L / flat; Lr /= Lr.mean()
    rel = C / L[..., None]; rel /= rel.mean((0, 1)); d = (rel - 1).reshape(-1, 3); w, v = np.linalg.eigh(np.cov(d.T)); ax = v[:, -1]; ax = ax if ax[0] > 0 or abs(ax[0]) < .1 else -ax
    q = (d @ ax).reshape(S, S); q -= blur(q, S / 9) * 0.5; sd = q.std() * 2.5 + 1e-6
    nx, ny = N[..., 0] / np.maximum(N[..., 2], .3), N[..., 1] / np.maximum(N[..., 2], .3)
    # a real surface has no curl, which tells which way the green channel points
    cx = np.gradient(nx, axis=0).ravel(); cy = np.gradient(ny, axis=1).ravel(); r = np.corrcoef(cx, cy)[0, 1]; ny = -ny if r > 0 else ny
    nx -= nx.mean(); ny -= ny.mean(); ns = max(nx.std(), ny.std()) * 3.2
    P = np.stack([np.sqrt(np.clip(Lr / 4, 0, 1)), np.clip(nx / ns, -1, 1) * .5 + .5, np.clip(ny / ns, -1, 1) * .5 + .5], -1)
    Image.fromarray((P * 255 + .5).astype('uint8')).save(OUT + name + '.jpg', quality=84, subsampling=0, optimize=True)
    Image.fromarray(((np.clip(q / sd, -1, 1) * .5 + .5) * 255).astype('uint8')).resize((S // 2, S // 2), Image.LANCZOS).save(OUT + name + '_c.jpg', quality=80, optimize=True)
    print(f'{name}: axis [{", ".join(f"{x*sd:.3f}" for x in ax)}] slope range {ns:.2f} contrast {Lr.std():.2f} green {"down" if r > 0 else "up"} ({r:.2f}) mean', (C.mean((0, 1)) ** (1/2.2) * 255).astype(int))
for name, f in [('bark_oak', 'Bark001'), ('bark_pine', 'Bark002')]:
    Image.open(B + f + '_Color.jpg').convert('RGB').resize((512, 512), Image.LANCZOS).save(OUT + name + '.jpg', quality=85, optimize=True)
