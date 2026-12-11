"""
Menyiapkan aset tema Vintage Burgundy dari file asli (file asli tidak diubah).
Pemakaian: python -I scripts/assets/burgundy.py "<folder berisi file asli>" public/themes/burgundy

Hasil (semua WebP):
  frame.webp, door-left.webp, door-right.webp  -> kanvas sama persis dengan bingkai (1024x1535),
                                                   jadi ketiganya bisa ditumpuk tanpa penyelarasan ulang.
  backdrop.webp                                 -> latar utama
  flower-left.webp, flower-branch.webp, flower-right.webp -> dipisah dari clipart set
  meta.json                                     -> posisi engsel & lubang bingkai (persen)
"""
import json, os, sys
from PIL import Image, ImageChops, ImageFilter, ImageStat

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
P = lambda n: os.path.join(src, n)

# ---------- Bingkai & lubang ----------
frame = Image.open(P("door-container.png")).convert("RGBA")
W, H = frame.size
fa = frame.getchannel("A")
cx = W // 2

# Lubang = piksel transparan yang tersambung ke tengah (flood fill), dibatasi di atas alas pilar.
hole = Image.new("L", (W, H), 0)
hp = hole.load(); ap = fa.load()
stack = [(cx, H // 2)]
FLOOR = 1518
while stack:
    x, y = stack.pop()
    if x < 0 or x >= W or y < 0 or y >= FLOOR or hp[x, y] or ap[x, y] > 20:
        continue
    hp[x, y] = 255
    stack.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
# Panel pintu sedikit masuk ke bawah bingkai agar tidak ada celah di tepi.
hole_big = hole.filter(ImageFilter.MaxFilter(13))
# Tutup sampai bawah (pintu menyentuh lantai/alas)
hb = hole_big.load()
for y in range(FLOOR, H):
    for x in range(W):
        if hb[x, FLOOR - 1]:
            hb[x, y] = 255
bbox = hole.getbbox()  # (x0, y0, x1, y1)
hx0, hy0, hx1, hy1 = bbox
seam = (hx0 + hx1) // 2
print("lubang", bbox, "garis tengah", seam)

def crop_panel(path, x0, x1):
    im = Image.open(path).convert("RGBA")
    a = im.getchannel("A")
    # baris teratas panel di kolom area panel
    ys = [y for y in range(im.size[1]) if a.crop((x0, y, x1, y + 1)).getextrema()[1] > 200]
    return im.crop((x0, ys[0], x1, ys[-1] + 1))

# Pilar (ornamen bingkai yang dobel) dibuang: hanya area panel yang diambil.
left = crop_panel(P("door-left.png"), 280, 713)
right = crop_panel(P("door-right.png"), 218, 729)

def fit(panel, box_w, box_h, anchor):
    """Skala seragam berdasarkan tinggi; lebar dipotong/diperpanjang di sisi engsel, sisi tengah (pegangan) tetap."""
    s = box_h / panel.size[1]
    p = panel.resize((max(1, round(panel.size[0] * s)), box_h), Image.LANCZOS)
    canvas = Image.new("RGBA", (box_w, box_h), (0, 0, 0, 0))
    if anchor == "right":  # pintu kiri: tepi kanan (pegangan) menempel garis tengah
        canvas.alpha_composite(p, (box_w - p.size[0], 0))
        if p.size[0] < box_w:  # isi sisi engsel dengan potongan tepi panel
            edge = p.crop((0, 0, 24, box_h)).resize((box_w - p.size[0] + 24, box_h))
            canvas.alpha_composite(edge, (0, 0)); canvas.alpha_composite(p, (box_w - p.size[0], 0))
    else:
        canvas.alpha_composite(p, (0, 0))
        if p.size[0] < box_w:
            edge = p.crop((p.size[0] - 24, 0, p.size[0], box_h)).resize((box_w - p.size[0] + 24, box_h))
            canvas.alpha_composite(edge, (p.size[0] - 24, 0)); canvas.alpha_composite(p, (0, 0))
    return canvas

# Kotak pintu: lebar setengah lubang (+tumpang 6px di bawah bingkai), tinggi dari puncak lengkung sampai bawah kanvas.
top = hy0 - 8
over = 8
lw = seam - (hx0 - over) + 1
rw = (hx1 + over) - seam
bh = H - top
L = fit(left, lw, bh, "right")
R = fit(right, rw, bh, "left")

# Samakan warna & kecerahan: kedua pintu dibawa ke rata-rata keduanya (per kanal, mean & std).
def stats(im):
    a = im.getchannel("A").point(lambda v: 255 if v > 200 else 0)
    st = ImageStat.Stat(im.convert("RGB"), mask=a)
    return st.mean, st.stddev
(ml, sl), (mr, sr) = stats(L), stats(R)
tm = [(a + b) / 2 for a, b in zip(ml, mr)]; ts = [(a + b) / 2 for a, b in zip(sl, sr)]
def match(im, m, s):
    r, g, b, a = im.split()
    chans = [c.point(lambda v, i=i: max(0, min(255, round((v - m[i]) * (ts[i] / max(s[i], 1)) + tm[i])))) for i, c in enumerate((r, g, b))]
    return Image.merge("RGBA", (*chans, a))
L, R = match(L, ml, sl), match(R, mr, sr)

def place(panel, x):
    # Lapisan kayu gelap di belakang panel: menutup sisa lubang di lengkung atas.
    full = Image.new("RGBA", (W, H), (58, 34, 22, 255))
    full.alpha_composite(panel, (x, top))
    return full
Lf = place(L, hx0 - over)
Rf = place(R, seam + 1)

# Potong mengikuti bentuk lubang bingkai (lengkung atas), masing-masing hanya di setengahnya.
def half_mask(side):
    m = hole_big.copy(); mp = m.load()
    for y in range(H):
        for x in range(W):
            if (side == "L" and x > seam) or (side == "R" and x <= seam):
                mp[x, y] = 0
    return m
for img, side in ((Lf, "L"), (Rf, "R")):
    a = ImageChops.multiply(img.getchannel("A"), half_mask(side))
    img.putalpha(a)

# Cek celah: piksel lubang yang tidak tertutup pintu mana pun.
cover = ImageChops.lighter(Lf.getchannel("A"), Rf.getchannel("A")).point(lambda v: 255 if v > 128 else 0)
gap = ImageChops.subtract(hole, cover)
print("piksel celah:", sum(1 for v in gap.getdata() if v))

def save(im, name, q=88):
    im.save(os.path.join(out, name), "WEBP", quality=q, method=6)
    print(name, im.size, os.path.getsize(os.path.join(out, name)) // 1024, "KB")

save(frame, "frame.webp"); save(Lf, "door-left.webp"); save(Rf, "door-right.webp")

# ---------- Latar ----------
bg = Image.open(P("Vintage Burgundy Floral Backdrop.png")).convert("RGB")
save(bg, "backdrop.webp", 84)

# ---------- Clipart: pisahkan 3 elemen lewat komponen terhubung ----------
clip = Image.open(P("Burgundy Botanical Floral Clipart Set-1.png")).convert("RGBA")
ca = clip.getchannel("A")
cw, ch = clip.size
small = ca.resize((cw // 4, ch // 4)).point(lambda v: 255 if v > 12 else 0).filter(ImageFilter.MaxFilter(3))
sw, sh = small.size; sp = small.load(); seen = set(); comps = []
for yy in range(sh):
    for xx in range(sw):
        if sp[xx, yy] and (xx, yy) not in seen:
            st = [(xx, yy)]; seen.add((xx, yy)); pts = []
            while st:
                x, y = st.pop(); pts.append((x, y))
                for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                    if 0 <= nx < sw and 0 <= ny < sh and sp[nx, ny] and (nx, ny) not in seen:
                        seen.add((nx, ny)); st.append((nx, ny))
            comps.append(pts)
comps.sort(key=len, reverse=True)
big = comps[:3]
print("komponen terbesar:", [len(c) for c in comps[:6]])
# sisa komponen kecil ditempelkan ke komponen besar terdekat
owner = {}
for i, c in enumerate(big):
    for pt in c: owner[pt] = i
cent = [(sum(x for x, _ in c) / len(c), sum(y for _, y in c) / len(c)) for c in big]
for c in comps[3:]:
    mx = sum(x for x, _ in c) / len(c); my = sum(y for _, y in c) / len(c)
    i = min(range(3), key=lambda k: (cent[k][0]-mx)**2 + (cent[k][1]-my)**2)
    for pt in c: owner[pt] = i
order = sorted(range(3), key=lambda k: cent[k][0])
names = ["flower-left.webp", "flower-branch.webp", "flower-right.webp"]
for rank, k in enumerate(order):
    m = Image.new("L", (sw, sh), 0); mp = m.load()
    for (x, y), o in owner.items():
        if o == k: mp[x, y] = 255
    m = m.filter(ImageFilter.MaxFilter(3)).resize((cw, ch), Image.NEAREST)
    part = clip.copy(); part.putalpha(ImageChops.multiply(ca, m))
    part = part.crop(part.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox())
    save(part, names[rank], 86)

meta = {
    "canvas": [W, H],
    "hole": [round(hx0 / W * 100, 3), round(hy0 / H * 100, 3), round(hx1 / W * 100, 3), round(hy1 / H * 100, 3)],
    "hingeLeft": round((hx0 - over) / W * 100, 3),
    "hingeRight": round((hx1 + over) / W * 100, 3),
    "seam": round(seam / W * 100, 3),
}
json.dump(meta, open(os.path.join(out, "meta.json"), "w"), indent=2)
print(meta)
