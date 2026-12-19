"""
Melukis tirai tema Panggung Cat Air: tirai tengah, tirai samping, dan lambrekin (tirai gantung atas).
Gaya lukisan: lipatan kain bulat dengan cahaya dari kiri atas, kilau beludru di punggung lipatan,
dan tekstur krayon/kanvas (goresan miring bersilang yang tidak menutup penuh butiran kertas).
Semua gambar dibuat dari angka acak bertetapan, jadi hasilnya sama setiap dijalankan.

Pemakaian: python3 -I scripts/assets/panggung-tirai.py public/themes/panggung-cat-air
Jalankan sebelum scripts/assets/panggung-cat-air.mjs (gambar katalog memakai hasil file ini).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = sys.argv[1] if len(sys.argv) > 1 else "public/themes/panggung-cat-air"
os.makedirs(OUT, exist_ok=True)
RNG = np.random.default_rng(2028)

# Merah bata yang doff (tidak mengilap), seperti cat air di atas kertas bertekstur.
SHADOW = np.array([0.24, 0.035, 0.045])
BASE = np.array([0.55, 0.115, 0.12])
LIGHT = np.array([0.78, 0.36, 0.34])
GLINT = np.array([0.95, 0.74, 0.70])
PAPER = np.array([0.97, 0.88, 0.84])


def smooth_noise(w, h, cell, rng=RNG):
    """Derau halus: kisi acak kecil yang diperbesar bikubik, nilainya sekitar -1..1."""
    gw, gh = max(2, int(w / cell) + 3), max(2, int(h / cell) + 3)
    g = (rng.random((gh, gw)) * 255).astype(np.uint8)
    big = Image.fromarray(g).resize((int(gw * cell), int(gh * cell)), Image.BICUBIC)
    a = np.asarray(big, dtype=np.float32)[:h, :w] / 127.5 - 1
    return a


def streaks(w, h, angle, length, rng=RNG):
    """Goresan krayon searah sudut tertentu: derau halus yang ditarik memanjang lalu diputar."""
    d = int(np.hypot(w, h)) + 8
    n = (rng.random((d, d)) * 255).astype(np.uint8)
    img = Image.fromarray(n).resize((d, max(8, d // length)), Image.BILINEAR).resize((d, d), Image.BICUBIC)
    img = img.rotate(angle, resample=Image.BICUBIC)
    x0, y0 = (d - w) // 2, (d - h) // 2
    return np.asarray(img, dtype=np.float32)[y0:y0 + h, x0:x0 + w] / 127.5 - 1


def crayon_texture(w, h):
    """Tekstur goresan bersilang + butiran kertas; mengembalikan (pengali terang, tutupan krayon)."""
    a = streaks(w, h, 38, 26)
    b = streaks(w, h, -52, 22)
    tooth = smooth_noise(w, h, 1.6) * 0.6 + smooth_noise(w, h, 3.2) * 0.4
    hatch = 0.55 * a + 0.45 * b
    fine = streaks(w, h, 38, 9) * 0.5 + streaks(w, h, -52, 9) * 0.5
    # Butiran kertas bertekstur silang (seperti krayon di atas kertas cat air), sedikit bergoyang supaya tak kaku.
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    jit = smooth_noise(w, h, 40) * 2.5
    weave = np.sin((xx + yy + jit) * 2 * np.pi / 7.5) * np.sin((xx - yy - jit) * 2 * np.pi / 9)
    weave = weave * (0.6 + 0.4 * smooth_noise(w, h, 24))
    shade = 1 + 0.11 * hatch + 0.08 * fine + 0.06 * tooth + 0.1 * weave
    skip = np.clip((tooth * 0.7 + hatch * 0.5 + fine * 0.4 + weave * 0.6) - 0.38, 0, 1) * 1.3  # bagian kertas yang tak tertutup krayon
    return shade, skip


def paint_folds(p, depth, fold_gain, light_dir=(-0.55, 0.835)):
    """Warna kain dari fase lipatan p (0..1 di tiap lipatan)."""
    nx = np.cos(np.pi * p)  # kemiringan permukaan: kiri lipatan menghadap kiri
    nz = np.sin(np.pi * p)
    lx, lz = light_dir
    diffuse = np.clip(-nx * lx + nz * lz, 0, 1) ** 1.25
    diffuse = diffuse * fold_gain + (1 - fold_gain) * 0.6
    crease = np.exp(-(np.minimum(p, 1 - p) / 0.07) ** 2)  # lekukan gelap di antara lipatan
    sheen = np.exp(-((p - 0.34) / 0.09) ** 2)  # garis kilau tipis di punggung lipatan
    rim = (1 - nz) ** 4 * (nx < 0)  # kilau beludru di tepi yang menghadap cahaya
    t = np.clip(diffuse, 0, 1)[..., None]
    col = SHADOW * (1 - t) ** 1.6 + BASE * (1 - np.abs(t - 0.62) * 1.2).clip(0, 1) + LIGHT * np.clip(t - 0.62, 0, 1) * 1.6
    col = col / np.maximum(1e-3, (1 - t) ** 1.6 + (1 - np.abs(t - 0.62) * 1.2).clip(0, 1) + np.clip(t - 0.62, 0, 1) * 1.6)
    col = col * (1 - 0.72 * crease[..., None] * depth[..., None])
    col = col + GLINT * (0.1 * sheen + 0.04 * rim)[..., None] * depth[..., None]
    return col, sheen


def finish(col, alpha, w, h, sheen=None):
    # Sapuan kuas kering: bercak terang memanjang searah lipatan, lebih banyak di bagian yang terkena cahaya.
    lum0 = col.mean(axis=2)
    patch = np.clip(streaks(w, h, 90, 7) * 0.8 + smooth_noise(w, h, 45) * 1.1 - 0.15, 0, 1) ** 0.8
    dark = np.clip(streaks(w, h, 90, 6) * 0.8 + smooth_noise(w, h, 60) * 0.9 - 0.25, 0, 1)
    lit = np.clip(lum0 * 2.4 - 0.25, 0, 1)
    col = col + (np.array([0.84, 0.47, 0.44]) - col) * (patch * lit * 0.8)[..., None]
    col = col * (1 - 0.5 * dark * (1 - lit * 0.7))[..., None]
    shade, skip = crayon_texture(w, h)
    mottle = 1 + 0.09 * smooth_noise(w, h, 110) + 0.05 * smooth_noise(w, h, 35) + 0.05 * streaks(w, h, 90, 60)
    col = col * (shade * mottle)[..., None]
    lum = col.mean(axis=2, keepdims=True)
    cover = (skip * (0.18 + 0.5 * np.clip(lum[..., 0] * 1.6, 0, 1)))[..., None]
    col = col * (1 - cover) + PAPER * cover * np.clip(lum * 2.2, 0.35, 1)
    if sheen is not None:  # goresan krayon terang mengikuti garis kilau, putus-putus
        broken = np.clip(streaks(w, h, 90, 30) * 1.4 + 0.2, 0, 1)
        col = col + GLINT * (sheen * broken * 0.12)[..., None]
    rgb = (np.clip(col, 0, 1) * 255).astype(np.uint8)
    a = (np.clip(alpha, 0, 1) * 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, a]), "RGBA")


def hem_alpha(y, edge, soft=2.5):
    h, w = y.shape
    rag = smooth_noise(w, h, 7) * 3 + smooth_noise(w, h, 26) * 4  # tepi kertas yang tidak rata
    return np.clip((edge + rag - y) / soft + 0.5, 0, 1)


def center_curtain(w=900, h=1600, folds=11):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    drift = smooth_noise(w, h, 700)  # lipatan hampir lurus, hanya bergeser pelan dari atas ke bawah
    spread = 1 + 0.06 * (y / h)  # sedikit melebar ke bawah
    xs = (x - w / 2) / spread + w / 2
    u = xs / (w / folds) + 0.28 * np.sin(xs / w * 17.3) + 0.12 * np.sin(xs / w * 41) + 0.18 * drift
    idx = np.floor(u)
    p = u - idx
    gain = 0.75 + 0.25 * np.cos(idx * 2.3) ** 2
    depth = np.clip(0.75 + 0.25 * np.sin(idx * 1.7 + 0.4), 0, 1) * np.ones_like(p)
    col, sheen = paint_folds(p, depth, gain)
    col = col * (0.82 + 0.18 * np.clip(y / (h * 0.18), 0, 1))[..., None]  # bayang di bawah lambrekin
    hem = h * 0.93 + np.sin(np.pi * p) * h * 0.035 + smooth_noise(w, h, 18)[0] * 3
    col = col * (1 - 0.35 * np.exp(-((hem - y) / 26) ** 2))[..., None]  # tepi bawah lebih gelap
    return finish(col, hem_alpha(y, hem), w, h, sheen)


def side_drape(w=400, h=1600, folds=6):
    """Tirai samping kiri (cermin untuk kanan): tepi dalam melengkung seperti diikat di tengah."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    t = y / h
    inner = w * (0.985 - 0.26 * np.sin(np.pi * np.clip(t * 1.05, 0, 1)) * np.where(t < 0.62, 1, 1 - (t - 0.62) * 0.9))
    inner = inner + smooth_noise(w, h, 200)[:, :1] * 4
    q = x / inner
    u = q * folds + 0.25 * np.sin(q * 11.7) + smooth_noise(w, h, 700) * 0.12
    idx = np.floor(u)
    p = u - idx
    gain = 0.75 + 0.25 * np.cos(idx * 1.9 + 1) ** 2
    depth = np.ones_like(p)
    col, sheen = paint_folds(p, depth, gain)
    col = col * (0.82 + 0.18 * np.clip(y / (h * 0.18), 0, 1))[..., None]
    col = col * (1 - 0.55 * np.exp(-((inner - x) / 22) ** 2))[..., None]  # bayang di tepi dalam
    hem = h * 0.955 + np.sin(np.pi * p) * h * 0.03
    col = col * (1 - 0.35 * np.exp(-((hem - y) / 24) ** 2))[..., None]
    rag = smooth_noise(w, h, 7) * 2.5 + smooth_noise(w, h, 30) * 3.5
    alpha = hem_alpha(y, hem) * np.clip((inner + rag - x) / 2 + 0.5, 0, 1)
    return finish(col, alpha, w, h, sheen)


def valance(w=1080, h=360):
    """Tiga lengkung kain gantung (swag) berlipit melintang, tali emas, dan dua rumbai."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)
    sheen_all = np.zeros((h, w), np.float32)
    gold = np.zeros((h, w), np.float32)
    swags = [(-140, 300, 205), (760, 1220, 205), (240, 840, 245)]  # yang tengah digambar terakhir (di depan)
    for a, b, d in swags:
        c, half = (a + b) / 2, (b - a) / 2
        s = np.clip(1 - ((x - c) / half) ** 2, 0, 1)
        bottom = 22 + d * s
        inside = (y <= bottom) & (s > 0)
        tt = np.clip((y - 10) / np.maximum(bottom - 10, 1), 0, 1)
        p = (tt * 5.2 + 0.15) % 1
        col_s, sh = paint_folds(p, np.ones_like(p), np.full_like(p, 0.9), light_dir=(-0.2, 0.98))
        col_s = col_s * (0.8 + 0.2 * tt)[..., None]
        a_s = hem_alpha(y, bottom) * (s > 0)
        col = col * (1 - a_s[..., None]) + col_s * a_s[..., None]
        alpha = np.maximum(alpha, a_s)
        sheen_all = sheen_all * (1 - a_s) + sh * a_s
        cord = np.exp(-((y - bottom + 4) / 4.5) ** 2) * (s > 0.02)
        gold = np.maximum(gold * (1 - a_s), cord)
    top = np.clip((40 - y) / 3, 0, 1)  # papan kain lurus paling atas
    band, _ = paint_folds(np.full_like(x, 0.45), np.ones_like(x), np.full_like(x, 0.5))
    col = col * (1 - top[..., None]) + band * 0.7 * top[..., None]
    alpha = np.maximum(alpha, top)
    gold_col = np.array([0.86, 0.68, 0.33]) * (0.85 + 0.25 * smooth_noise(w, h, 3))[..., None]
    col = col * (1 - gold[..., None]) + gold_col * gold[..., None]
    img = finish(col, alpha, w, h, sheen_all * 0.6)
    # Rumbai emas di dua sambungan.
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    dr = ImageDraw.Draw(layer)
    for cx in (270, 810):
        dr.line([(cx, 40), (cx, 150)], fill=(176, 134, 58, 255), width=6)
        dr.ellipse([cx - 20, 12, cx + 20, 52], fill=(214, 172, 86, 255), outline=(140, 102, 40, 255), width=3)
        dr.polygon([(cx - 15, 150), (cx + 15, 150), (cx + 24, 232), (cx - 24, 232)], fill=(205, 162, 78, 255))
        dr.ellipse([cx - 17, 138, cx + 17, 166], fill=(222, 182, 96, 255), outline=(140, 102, 40, 255), width=2)
        for k in range(-4, 5):
            dr.line([(cx + k * 4.5, 170), (cx + k * 5.6, 232)], fill=(150, 112, 44, 170), width=2)
    layer = layer.filter(ImageFilter.GaussianBlur(0.6))
    tex = np.asarray(layer, dtype=np.float32) / 255
    shade, _ = crayon_texture(w, h)
    tex[..., :3] *= shade[..., None]
    img.alpha_composite(Image.fromarray((np.clip(tex, 0, 1) * 255).astype(np.uint8), "RGBA"))
    return img


def fabric(w, h, folds_hint=0):
    """Kain polos untuk versi 3D: hanya warna, sapuan kuas, dan tekstur krayon. Lipatannya dibuat oleh bentuk 3D."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    v = 0.55 + 0.1 * smooth_noise(w, h, 160) + 0.06 * streaks(w, h, 90, 40)
    col = SHADOW * (1 - v[..., None]) + BASE * v[..., None]
    col = col + (LIGHT - col) * np.clip(streaks(w, h, 90, 18) * 0.7 + smooth_noise(w, h, 70) * 0.6 - 0.2, 0, 1)[..., None] * 0.35
    return finish(col, np.ones((h, w), np.float32), w, h)


def paper(w=768, h=768):
    """Kertas cat air krem untuk latar bagian isi: butiran halus, noda lembut, bisa diulang tanpa sambungan terlihat."""
    base = np.array([0.965, 0.925, 0.86])
    n = 0.03 * smooth_noise(w, h, 90) + 0.02 * smooth_noise(w, h, 22) + 0.018 * smooth_noise(w, h, 2.2)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    weave = np.sin((xx + yy) * 2 * np.pi / (w / 96)) * np.sin((xx - yy) * 2 * np.pi / (w / 80)) * 0.012
    col = base * (1 + n + weave)[..., None]
    # Supaya bisa diulang: campur dengan dirinya yang digeser setengah, memakai bobot yang hilang di tepi.
    wx = np.sin(np.pi * xx / w) ** 2
    wy = np.sin(np.pi * yy / h) ** 2
    wgt = (wx * wy)[..., None]
    shifted = np.roll(np.roll(col, h // 2, 0), w // 2, 1)
    col = col * wgt + shifted * (1 - wgt)
    rgb = (np.clip(col, 0, 1) * 255).astype(np.uint8)
    return Image.fromarray(rgb, "RGB")


def save(img, name, size=None):
    if size:
        img = img.resize(size, Image.LANCZOS)
    img.save(os.path.join(OUT, f"{name}.webp"), "WEBP", quality=84, method=6)
    print("ok", name)


# Dilukis 1,25x lalu diperkecil supaya tepinya halus.
save(center_curtain(1125, 2000), "tirai", (900, 1600))
save(side_drape(500, 2000), "tirai-samping", (400, 1600))
save(valance(1350, 450), "lambrekin", (1080, 360))
save(fabric(1024, 1024), "kain-3d", (768, 768))
save(paper(), "kertas")
