"""Generates every texture (.jpg) and low-poly model (.glb). Run: python3 tools/make_assets.py (needs numpy, Pillow)."""
import json, math, os, struct
import numpy as np
from PIL import Image, ImageDraw
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
rng = np.random.default_rng(7)
S = 1024

def fbm(beta, seed):
    """Seamlessly tiling fractal noise, 0..1."""
    r = np.random.default_rng(seed)
    f = np.hypot(*np.meshgrid(np.fft.fftfreq(S), np.fft.fftfreq(S))); f[0, 0] = 1
    n = np.real(np.fft.ifft2(np.fft.fft2(r.normal(size=(S, S))) / f ** beta))
    return (n - n.min()) / (n.max() - n.min())

def save(name, arr, q=72):
    Image.fromarray(np.clip(arr, 0, 255).astype('uint8')).save(f'assets/textures/{name}.jpg', quality=q, optimize=True)

def normal(name, h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * strength
    n = np.stack([-dx, -dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    save(name + '_n', (n * .5 + .5) * 255, 80)

def shade(dark, light, t): return np.array(dark) + (np.array(light) - dark) * t[..., None]

yy, xx = np.mgrid[0:S, 0:S]
fine, mid, big = fbm(.6, 1), fbm(1.4, 2), fbm(2.0, 3)
save('grass', shade((46, 76, 26), (128, 158, 66), np.clip(.7 * fine + .5 * mid - .1, 0, 1)))
normal('grass', fine, 3)
ripple = .5 + .5 * np.sin((yy / S * 9 + big * 2.5) * 2 * math.pi)
save('sand', shade((197, 166, 118), (240, 218, 172), np.clip(.55 * fine + .3 * mid + .2 * ripple, 0, 1)))
normal('sand', ripple * .5 + fine * .35, 3)
save('plaster', shade((222, 214, 198), (244, 239, 228), .5 * fine + .5 * big)); normal('plaster', fine * .6 + mid * .4, 2)
save('asphalt', shade((45, 45, 49), (100, 98, 98), fine)); normal('asphalt', fine, 3)

grain = fbm(1.2, 4)
stretched = np.array(Image.fromarray((grain * 255).astype('uint8')).resize((S, S * 8)))[:S] / 255
plank = yy // 128
wood = shade((92, 56, 32), (176, 126, 80), np.clip(.7 * stretched + .2 * fine + ((plank * 37) % 5) * .05, 0, 1))
gap = (yy % 128 < 5) | (((xx + plank * 397) % S < 5))
wood[gap] *= .5
save('wood', wood); normal('wood', np.where(gap, 0, .5 + stretched * .15), 4)

def tiles(name, dark, light, step, grout, seed):
    cell = np.random.default_rng(seed).random((S // step, S // step))[yy // step, xx // step]
    img = shade(dark, light, np.clip(.4 * mid + .3 * fine + .4 * cell, 0, 1))
    g = (xx % step < 5) | (yy % step < 5); img[g] = grout
    save(name, img); normal(name, np.where(g, 0, 1 + fine * .15), 2)
tiles('tile', (200, 188, 168), (236, 228, 212), 256, (160, 150, 135), 5)
tiles('stone', (128, 124, 116), (172, 167, 157), 512, (96, 88, 78), 6)

row = yy // 64
u = (xx + (row % 2) * 32) % 64
curve = np.sin(u / 64 * math.pi)
edge = (yy % 64) / 64
h = curve * .7 + edge * .5
roof = shade((112, 44, 28), (198, 100, 66), np.clip(.35 * curve + .35 * edge + .4 * mid, 0, 1))
roof[yy % 64 < 5] *= .55
save('roof', roof); normal('roof', h, 5)

wn = fbm(1.7, 8)
normal('water', wn, 22)
yw, xw = yy / S * 2 * math.pi, xx / S * 2 * math.pi
caustic = (1 - np.abs(np.sin(3 * xw + 6 * big) + np.sin(3 * yw + 6 * mid)) / 2) ** 5
save('water', shade((22, 140, 170), (150, 230, 232), caustic))

vein = np.abs(np.sin((xx + yy) / S * 2 * math.pi * 2 + fbm(1.6, 21) * 14))
marble = shade((168, 158, 148), (240, 236, 228), np.clip(vein ** .25 * .85 + fine * .15, 0, 1))
marble[(xx % 512 < 3) | (yy % 512 < 3)] = (180, 170, 156)
save('marble', marble, 80); normal('marble', fine * .1, 1)

# Modern finishes: fair-faced concrete and vertical walnut slats.
pores = np.where(fbm(.2, 31) > .76, -22, 0)
save('concrete', shade((150, 148, 143), (186, 183, 176), np.clip(.6 * big + .3 * mid + .2 * fine, 0, 1)) + pores[..., None], 80)
normal('concrete', fine * .25 + mid * .3, 2)
slat = xx % 64
body = slat < 46
w2 = shade((78, 48, 30), (150, 104, 66), np.clip(.75 * stretched.T + .25 * fine, 0, 1))
w2[~body] = (24, 20, 18)
save('walnut', w2, 80); normal('walnut', np.where(body, np.sin(np.clip(slat / 46, 0, 1) * math.pi) ** .4, 0), 3)

# Glazed washroom tiles: 0.5 m squares in soft aqua with white grout.
step = S // 4
tint = np.random.default_rng(41).random((4, 4))[yy // step, xx // step]
wt = shade((150, 196, 196), (192, 224, 220), np.clip(.55 * tint + .45 * big, 0, 1))
edge = np.minimum(np.minimum(xx % step, step - xx % step), np.minimum(yy % step, step - yy % step))
wt[edge < 4] = (246, 246, 242)
save('washtile', wt, 85); normal('washtile', np.clip(edge / 14, 0, 1), 6)

# Alpha cut-outs: a palm frond, a leafy clump and sea foam.
def png(name, img): img.save(f'assets/textures/{name}.png', optimize=True)
L = Image.new('RGBA', (512, 160), (60, 110, 40, 0)); d = ImageDraw.Draw(L)
r = np.random.default_rng(9)
for i in range(54):
    x = 10 + i * 8.8; ln = 74 * math.sin(math.pi * min(.93, (i + 6) / 62))
    for side in (-1, 1):
        g = int(r.integers(95, 150))
        d.polygon([(x - 6, 80), (x + 5, 80), (x + 40, 80 + side * ln)], fill=(int(g * .55), g, 38, 255))
d.line([(0, 80), (500, 80)], fill=(150, 140, 60, 255), width=5)
png('frond', L.quantize(32))
L = Image.new('RGBA', (256, 256), (50, 95, 40, 0)); d = ImageDraw.Draw(L)
for i in range(420):
    a, rad = r.random() * 6.283, math.sqrt(r.random()) * 112
    x, y = 128 + rad * math.cos(a), 128 + rad * math.sin(a); t = r.random() * 3.14
    dx, dy = 17 * math.cos(t), 17 * math.sin(t); g = int(r.integers(80, 160))
    d.polygon([(x - dx, y - dy), (x - dy * .45, y + dx * .45), (x + dx, y + dy), (x + dy * .45, y - dx * .45)], fill=(int(g * .5), g, 40, 255))
png('leaves', L.quantize(32))
f = np.clip((fbm(1.1, 11) - .45) * 4, 0, 1) * np.sin(yy / S * math.pi)
foam = np.dstack([np.full((S, S, 3), 255), f * 255]).astype('uint8')
png('foam', Image.fromarray(foam).resize((256, 128)).quantize(32))

# ---------- Models ----------
def rot(v, r):
    x, y, z = v; rx, ry, rz = [math.radians(a) for a in r]
    y, z = y * math.cos(rx) - z * math.sin(rx), y * math.sin(rx) + z * math.cos(rx)
    x, y = x * math.cos(rz) - y * math.sin(rz), x * math.sin(rz) + y * math.cos(rz)
    x, z = x * math.cos(ry) + z * math.sin(ry), -x * math.sin(ry) + z * math.cos(ry)
    return np.array([x, y, z])

built = {}
class Model:
    """Collects smooth-shaded triangles, grouped by colour."""
    def __init__(self): self.parts = {}
    def grid(self, color, P, N, pos, r):
        out = self.parts.setdefault(color, [])
        rows, cols = P.shape[:2]
        for i in range(rows - 1):
            for j in range(cols - 1):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j), (i + 1, j + 1), (i, j + 1)]
                for k in (0, 3):
                    t = q[k:k + 3]; a, b, c = [P[x] for x in t]
                    n = np.cross(b - a, c - a)
                    if np.linalg.norm(n) < 1e-10: continue
                    if np.dot(n, sum(N[x] for x in t)) < 0: t = [t[0], t[2], t[1]]
                    for x in t: out.append((rot(P[x], r) + pos, rot(N[x], r)))
    def box(self, c, size, pos, r=(0, 0, 0)):
        """Box with rounded edges."""
        h = np.array(size) / 2; rad = min(.07, h.min() * .8)
        inner = h - rad
        for axis in range(3):
            u, v = (axis + 1) % 3, (axis + 2) % 3
            for sign in (-1, 1):
                line = lambda k: [-h[k], -inner[k] - rad * .5, -inner[k], inner[k], inner[k] + rad * .5, h[k]]
                P, N = np.zeros((6, 6, 3)), np.zeros((6, 6, 3))
                for i, a in enumerate(line(u)):
                    for j, b in enumerate(line(v)):
                        p = np.zeros(3); p[axis], p[u], p[v] = sign * h[axis], a, b
                        core = np.clip(p, -inner, inner); d = (p - core) / np.linalg.norm(p - core)
                        P[i, j], N[i, j] = core + d * rad, d
                self.grid(c, P, N, pos, r)
    def cyl(self, c, r0, r1, h, pos, r=(0, 0, 0), n=16):
        ang = np.linspace(0, 2 * math.pi, n + 1)
        ring = lambda rad, y: np.stack([rad * np.sin(ang), np.full(n + 1, y), rad * np.cos(ang)], 1)
        side = np.stack([np.sin(ang), np.full(n + 1, (r0 - r1) / h), np.cos(ang)], 1)
        side /= np.linalg.norm(side, axis=1, keepdims=True)
        self.grid(c, np.stack([ring(r0, -h/2), ring(r1, h/2)]), np.stack([side, side]), pos, r)
        for rad, y, d in ((r1, h/2, 1), (r0, -h/2, -1)):
            self.grid(c, np.stack([ring(0, y), ring(rad, y)]), np.tile([0, d, 0], (2, n + 1, 1)).astype(float), pos, r)
    def ball(self, c, rad, pos):
        N = np.array([[[math.sin(a) * math.sin(b), math.cos(a), math.sin(a) * math.cos(b)] for b in np.linspace(0, 2 * math.pi, 11)] for a in np.linspace(0, math.pi, 7)])
        self.grid(c, N * rad, N, pos, (0, 0, 0))

    def save(self, name):
        built[name] = self
        blob, views, acc, prims, mats = b'', [], [], [], []
        for color, verts in self.parts.items():
            if not verts: continue
            # shared vertices are stored once and referenced by index, which keeps the files small
            data = np.array([np.concatenate(v) for v in verts], dtype='<f4').round(4)
            unique, order = np.unique(data, axis=0, return_inverse=True)
            ids = []
            for k in (0, 1):
                arr = np.ascontiguousarray(unique[:, k * 3:k * 3 + 3])
                views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': arr.nbytes, 'target': 34962})
                a = {'bufferView': len(views) - 1, 'componentType': 5126, 'count': len(arr), 'type': 'VEC3'}
                if k == 0: a.update(min=arr.min(0).tolist(), max=arr.max(0).tolist())
                acc.append(a); ids.append(len(acc) - 1); blob += arr.tobytes()
            index = order.reshape(-1).astype('<u4' if len(unique) > 65535 else '<u2')
            views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': index.nbytes, 'target': 34963})
            acc.append({'bufferView': len(views) - 1, 'componentType': 5125 if len(unique) > 65535 else 5123, 'count': len(index), 'type': 'SCALAR'})
            blob += index.tobytes(); blob += b'\0' * (-len(blob) % 4)
            lin = [(int(color[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
            metal, rough = {'d4af37': (1, .22), 'e8e2d8': (0, .12), '101418': (.4, .08), '1c1d20': (.85, .3), 'a8adb3': (1, .2),
                             'f7f6f3': (0, .18), 'cfe6ee': (1, .03), '6b4128': (0, .4), 'b9c4cc': (.9, .08), 'eef0f2': (.45, .12), '17191d': (.8, .1), 'a8141c': (.6, .12), 'b87333': (1, .28),
                             '17427f': (.7, .12), '9aa2aa': (.9, .22), 'd2691e': (.55, .14), '2f5d46': (.55, .14), '2f7fb5': (.65, .14), '3a3f47': (.8, .14), '7a1018': (.65, .12), '0b1218': (.95, .04)}.get(color, (0, .8))
            mats.append({'doubleSided': name in ('rest_decor', 'recep_decor', 'kitchen', 'flowers', 'vase', 'plant', 'dining', 'media'), 'pbrMetallicRoughness': {'baseColorFactor': lin + [1], 'metallicFactor': metal, 'roughnessFactor': rough}})
            prims.append({'attributes': {'POSITION': ids[0], 'NORMAL': ids[1]}, 'material': len(mats) - 1, 'indices': len(acc) - 1})
        doc = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
               'meshes': [{'primitives': prims}], 'materials': mats, 'accessors': acc, 'bufferViews': views,
               'buffers': [{'byteLength': len(blob)}]}
        js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
        with open(f'assets/models/{name}.glb', 'wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)))
            f.write(struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob)

WOOD, DARK, WHITE, METAL, BLACK, BLUE, RED, GREEN, LEAF = '8a5a36','4a3322','f4f1ea','a8adb3','222428','2f6f9f','d9573b','3f8f4a','2f7a45'
m = Model()  # bed with bedside lamp
m.box(DARK,(2,.4,2.4),(0,.2,0)); m.box(WHITE,(1.9,.25,2.2),(0,.52,.05)); m.box(BLUE,(1.95,.08,1.3),(0,.68,.5))
m.box(DARK,(2.1,1.2,.15),(0,.6,-1.22))
for x in (-.45,.45): m.box('ffffff',(.7,.18,.4),(x,.73,-.8))
m.box(WOOD,(.5,.5,.5),(1.35,.25,-.95)); m.cyl(METAL,.03,.03,.35,(1.35,.68,-.95)); m.cyl('ffd98a',.2,.1,.22,(1.35,.93,-.95))
m.save('bed')
m = Model()  # dining set
m.cyl(WHITE,.75,.75,.06,(0,.76,0),n=12); m.cyl(DARK,.08,.08,.74,(0,.37,0)); m.cyl(DARK,.4,.4,.05,(0,.03,0))
for s in (-1,1):
    m.box(WOOD,(.5,.08,.5),(s*1.05,.46,0)); m.box(WOOD,(.08,.6,.5),(s*1.29,.8,0))
    for dx in (-.2,.2):
        for dz in (-.2,.2): m.box(DARK,(.05,.44,.05),(s*1.05+dx,.22,dz))
    m.cyl('dfe8ee',.2,.2,.03,(s*.4,.81,0)); m.cyl('9fd4e8',.05,.06,.18,(s*.3,.88,.3))
m.cyl(RED,.07,.1,.2,(0,.89,0)); m.ball('f5c542',.1,(0,1.08,0))
m.save('dining')
m = Model()  # sofa and coffee table
m.box(BLUE,(2.6,.4,.95),(0,.35,0)); m.box(BLUE,(2.6,.7,.25),(0,.8,-.4))
for x in (-1.35,1.35): m.box(BLUE,(.25,.7,.95),(x,.5,0))
for x in (-.65,.65): m.box('f2b134',(.5,.4,.15),(x,.75,-.2),(-12,0,0))
m.box(WOOD,(1.3,.08,.7),(0,.45,1.35)); m.box(DARK,(1.1,.4,.5),(0,.2,1.35))
m.save('sofa')
m = Model()  # sun lounger
m.box(WOOD,(.8,.25,1.9),(0,.2,0)); m.box(WHITE,(.75,.12,1.3),(0,.38,.25)); m.box(WHITE,(.75,.12,.75),(0,.6,-.65),(38,0,0))
m.box(RED,(.6,.14,.3),(0,.48,.6))
m.save('lounger')
m = Model()  # parasol
m.cyl(METAL,.04,.04,2.5,(0,1.25,0)); m.cyl(RED,1.5,.05,.55,(0,2.6,0),n=10); m.cyl(DARK,.3,.3,.08,(0,.04,0))
m.save('parasol')
m = Model()  # park bench
for z in (-.18,0,.18): m.box(WOOD,(1.8,.07,.15),(0,.48,z))
for y in (.72,.92): m.box(WOOD,(1.8,.15,.06),(0,y,-.3))
for x in (-.8,.8): m.box(BLACK,(.08,.5,.5),(x,.24,0)); m.box(BLACK,(.08,.6,.06),(x,.75,-.33))
m.save('bench')
m = Model()  # treadmill
m.box(BLACK,(.9,.2,2),(0,.15,0)); m.box('50545a',(.65,.05,1.7),(0,.28,.1))
for x in (-.4,.4): m.box(METAL,(.07,1.2,.07),(x,.8,-.85),(-10,0,0)); m.box(METAL,(.06,.06,.7),(x,1.15,-.55))
m.box(BLUE,(.7,.35,.1),(0,1.45,-.98),(-20,0,0))
m.save('treadmill')
m = Model()  # dumbbell rack and bench press
for y in (.45,.9):
    m.box(METAL,(2,.08,.4),(0,y,0))
    for i in range(5):
        x = -.8+i*.4; m.cyl(METAL,.03,.03,.4,(x,y+.16,0),(90,0,0))
        for z in (-.18,.18): m.cyl(BLACK,.13,.13,.1,(x,y+.16,z),(90,0,0))
for x in (-.95,.95): m.box(BLACK,(.1,1,.4),(x,.5,0))
m.box(RED,(.45,.15,1.4),(0,.5,1.8))
for z in (1.3,2.3): m.box(BLACK,(.4,.45,.08),(0,.22,z))
for x in (-.5,.5): m.box(METAL,(.08,1.2,.08),(x,.6,1.2))
m.cyl(METAL,.035,.035,1.9,(0,1.2,1.2),(0,0,90))
for x in (-.85,.85): m.cyl(BLACK,.28,.28,.1,(x,1.2,1.2),(0,0,90),n=12)
m.save('weights')

GOLD, IVORY, MARBLE, SCREEN = 'd4af37','f3ede0','e8e2d8','101418'
GRAPHITE, GLOSS, WALNUT, LINEN, GREIGE, TEAL, SAND, MIRROR = '1c1d20','f7f6f3','6b4128','d9d4ca','8d877e','1f6f73','c9a27a','cfe6ee'
m = Model()  # low platform king bed with a wide panelled headboard and floating bedside shelves
m.box(GRAPHITE,(2.3,.14,2.3),(0,.07,0)); m.box(WALNUT,(2.85,.16,2.75),(0,.22,0)); m.box(GLOSS,(2.45,.32,2.45),(0,.45,.1))
m.box(LINEN,(2.52,.1,1.7),(0,.62,.5)); m.box(TEAL,(2.56,.08,.55),(0,.66,1.05))
for i in range(4):
    m.box(GREIGE,(.93,1.15,.14),(-1.41+i*.94,.9,-1.42))
m.box(WALNUT,(4.5,1.45,.06),(0,.78,-1.52))
for x in (-.62,.62):
    m.box(GLOSS,(1.0,.22,.55),(x,.76,-.92),(-14,0,0)); m.box(SAND,(.6,.3,.14),(x*.85,.83,-.56),(-18,0,0))
for x in (-1.85,1.85):
    m.box(GRAPHITE,(.7,.14,.5),(x,.45,-1.22)); m.cyl(GRAPHITE,.012,.012,.7,(x,1.75,-1.3)); m.cyl('ffe7b0',.09,.09,.3,(x,1.3,-1.3))
m.box(GREIGE,(1.7,.2,.5),(0,.42,1.78))
for x in (-.78,.78): m.box(GRAPHITE,(.04,.34,.46),(x,.17,1.78))
m.save('suite_bed')

def lounge_seat(m, w, x=0, z=0, color=LINEN):
    m.box(GRAPHITE,(w-.2,.08,.75),(x,.08,z)); m.box(color,(w,.26,.95),(x,.26,z))
    n = max(1, round(w/.9))
    for i in range(n):
        cx = x - w/2 + (i+.5)*w/n
        m.box(color,(w/n-.03,.18,.75),(cx,.47,z+.08)); m.box(color,(w/n-.05,.5,.24),(cx,.7,z-.34),(-9,0,0))
    for s in (-1,1): m.box(color,(.18,.3,.95),(x+s*(w/2+.08),.5,z))

m = Model()  # low modular sofa with a stone coffee table
lounge_seat(m, 2.4, 0, -.25)
m.box(TEAL,(.5,.38,.14),(-.75,.74,-.4),(-12,0,8)); m.box(SAND,(.5,.38,.14),(.75,.74,-.4),(-12,0,-8))
m.cyl(SCREEN,.55,.55,.05,(.1,.38,.95),n=40); m.cyl(GRAPHITE,.28,.34,.34,(.1,.18,.95),n=30); m.ball(SAND,.09,(.3,.49,.95))
m.save('suite_lounge')
m = Model()  # reception lounge
lounge_seat(m, 2.6, 0, -.1, GREIGE)
for x in (-.65,.65): m.box(TEAL,(.5,.4,.15),(x,.76,-.25),(-12,0,0))
m.box(MARBLE,(1.4,.07,.65),(0,.38,1.25)); m.box(GRAPHITE,(.9,.34,.4),(0,.17,1.25))
m.save('sofa')
m = Model()  # round pedestal table with moulded shell chairs
m.cyl(GLOSS,.72,.72,.04,(0,.76,0),n=40); m.cyl(GRAPHITE,.05,.09,.72,(0,.38,0)); m.cyl(GRAPHITE,.38,.4,.03,(0,.02,0),n=30)
for s in (-1,1):
    m.box(SAND,(.5,.09,.52),(s*1.02,.47,0)); m.box(SAND,(.09,.52,.5),(s*1.29,.76,0),(0,0,-s*10))
    for z in (-.23,.23): m.box(SAND,(.4,.17,.05),(s*1.08,.57,z))
    for dx in (-.18,.18):
        for dz in (-.18,.18): m.cyl(GRAPHITE,.018,.018,.45,(s*1.02+dx,.22,dz),n=8)
    m.cyl(MIRROR,.19,.19,.02,(s*.4,.79,0),n=28); m.cyl('b9c4cc',.045,.03,.17,(s*.3,.87,.3))
m.cyl(GRAPHITE,.07,.05,.16,(0,.86,0))
m.save('dining')
m = Model()  # handle-less wardrobe wall with a lit niche
m.box(GLOSS,(1.4,2.7,.6),(-.3,1.35,0)); m.box(WALNUT,(.6,2.7,.6),(.7,1.35,0))
for x in (-.53,-.07): m.box(GRAPHITE,(.012,2.66,.012),(x,1.35,.305))
for x in (-.55,-.5,-.1,-.05): m.box(GRAPHITE,(.014,.7,.025),(x,1.25,.31))
for y in (.8,1.35,1.9): m.box(GRAPHITE,(.56,.025,.04),(.7,y,.3))
m.ball(SAND,.09,(.62,.91,.34)); m.cyl(GLOSS,.05,.08,.2,(.82,1.47,.34))
m.save('wardrobe')
m = Model()  # floating console and large thin television
m.box(WALNUT,(2.6,.3,.45),(0,.45,0)); m.box(MARBLE,(2.64,.03,.48),(0,.62,0))
m.box(GRAPHITE,(2.1,1.2,.03),(0,1.6,-.18)); m.box(SCREEN,(2.06,1.16,.01),(0,1.6,-.16))
m.box(GRAPHITE,(1.2,.07,.08),(0,.75,.02))
m.cyl(GLOSS,.09,.12,.34,(-1.05,.8,0)); m.save('media')
m = Model()  # wall-hung toilet
m.box(WALNUT,(.14,1.2,.7),(-.34,.6,0)); m.box(GRAPHITE,(.02,.1,.18),(-.26,1.0,0))
m.box(GLOSS,(.55,.26,.42),(0,.4,0)); m.box(GLOSS,(.5,.05,.4),(.02,.555,0))
m.save('toilet')
m = Model()  # floating vanity with a round backlit mirror
m.box(WALNUT,(1.4,.35,.55),(0,.66,0)); m.box(MARBLE,(1.46,.06,.6),(0,.86,0))
m.cyl(GLOSS,.26,.2,.15,(0,.96,.02),n=24); m.cyl(MIRROR,.22,.22,.01,(0,1.04,.02),n=24)
m.cyl(GRAPHITE,.018,.018,.34,(0,1.05,-.22)); m.box(GRAPHITE,(.03,.03,.2),(0,1.22,-.14))
m.cyl('ffe7b0',.55,.55,.02,(0,1.82,-.285),(90,0,0),n=48); m.cyl(MIRROR,.5,.5,.04,(0,1.82,-.27),(90,0,0),n=48)
m.save('vanity')
m = Model()  # walk-in rain shower
m.box(GRAPHITE,(1.4,.05,1.5),(0,.025,0)); m.box(GRAPHITE,(.04,2.3,.04),(-.66,1.15,0)); m.box(GRAPHITE,(.55,.03,.03),(-.4,2.3,0))
m.box(GRAPHITE,(.45,.035,.45),(-.15,2.27,0)); m.box(GRAPHITE,(.05,.25,.1),(-.63,1.15,0))
m.box(WALNUT,(.3,.06,.8),(-.5,.5,.55)); m.cyl(GLOSS,.05,.05,.22,(-.5,.64,.4)); m.cyl(TEAL,.045,.045,.18,(-.5,.62,.62))
m.save('shower')
for name, paint in (('quad_red','c8322b'), ('quad_blue','1f5fbf'), ('quad_yellow','f0b323')):
    m = Model()  # beach quad bike
    for x in (-.7,.7):
        for z in (-.52,.52):
            m.cyl(BLACK,.34,.34,.3,(x,.34,z),(90,0,0),n=20); m.cyl(METAL,.16,.16,.32,(x,.34,z),(90,0,0))
        m.box(paint,(.6,.1,.46),(x,.76,0)); 
        for z in (-.52,.52): m.box(paint,(.62,.07,.36),(x,.73,z))
        m.cyl(METAL,.05,.05,.9,(x,.36,0),(90,0,0))
    m.box('33363b',(1.3,.3,.4),(0,.48,0)); m.box(paint,(.75,.32,.5),(.2,.74,0)); m.box(BLACK,(.8,.14,.36),(-.3,.95,0))
    m.cyl(METAL,.035,.035,.55,(.55,1.05,0),(0,0,20)); m.cyl(BLACK,.03,.03,.85,(.46,1.3,0),(90,0,0))
    m.box('fff6c8',(.06,.14,.22),(1.02,.8,0)); m.box(METAL,(.1,.06,.7),(1.08,.55,0)); m.cyl(METAL,.06,.06,.5,(-.95,.5,.2),(0,0,90))
    m.save(name)
# ---------- Flowers, plants and cars ----------
def petal(m, color, base, yaw, length, width, lift, curl, n=5):
    """A cupped, tapering petal or leaf growing from base towards compass angle yaw."""
    a = math.radians(yaw)
    out, side, up = np.array([math.sin(a), 0, math.cos(a)]), np.array([math.cos(a), 0, -math.sin(a)]), np.array([0, 1.0, 0])
    P = np.zeros((n, 3, 3))
    for i in range(n):
        t = i / (n - 1)
        el = math.radians(lift + curl * t)
        if i == 0: at = np.array(base, float)
        else: at = P[i - 1, 1] + (out * math.cos(el) + up * math.sin(el)) * length / (n - 1)
        w = width * math.sin(math.pi * (.12 + .83 * t))
        for j, k in enumerate((-1, 0, 1)):
            P[i, j] = at + side * k * w / 2 + up * abs(k) * w * .18 - (up * abs(k) * w * .18 if j == 1 else 0)
    P[:, 1] = P[:, [0, 2]].mean(1) - up * np.linspace(.2, .05, n)[:, None] * width
    N = np.zeros_like(P)
    for i in range(n):
        for j in range(3):
            d1 = P[min(i + 1, n - 1), j] - P[max(i - 1, 0), j]
            d2 = P[i, min(j + 1, 2)] - P[i, max(j - 1, 0)]
            v = np.cross(d1, d2); v /= (np.linalg.norm(v) + 1e-9)
            N[i, j] = v if v[1] >= 0 else -v
    m.grid(color, P, N, np.zeros(3), (0, 0, 0))

def bloom(m, kind, color, c, s, turn):
    """One flower head: rose, tulip or daisy."""
    c = np.array(c, float)
    if kind == 'rose':
        for ring, (count, length, lift) in enumerate(((7, .1, 8), (6, .085, 32), (5, .065, 58), (4, .045, 76))):
            for i in range(count):
                petal(m, color, c + (0, ring * .006 * s, 0), turn + i * 360 / count + ring * 29, length * s, .085 * s * (1 - ring * .12), lift, 30)
    elif kind == 'tulip':
        for i in range(6):
            petal(m, color, c, turn + i * 60, .15 * s, .09 * s, 45 + (i % 2) * 8, 52)
    else:
        for i in range(13):
            petal(m, color, c, turn + i * 360 / 13, .1 * s, .032 * s, 18, -22, n=4)
        m.cyl('e3a400', .028 * s, .02 * s, .022 * s, tuple(c + (0, .01 * s, 0)), n=8)

def stem(m, c, h, turn):
    x, y, z = c
    m.cyl('3d7a32', .009, .009, h, (x, y + h / 2, z), n=4)
    for i in range(2):
        petal(m, '4c8c3a', (x, y + h * (.25 + .3 * i), z), turn + i * 170, .13, .06, 35, -50, n=4)

REDS, PINK, YELLOW, WHITE_P, PURPLE, ORANGE = 'c4122f', 'ee6f9b', 'f6c220', 'fbfaf4', '8e52c4', 'ee7420'

def bouquet(m, c, r, h, count, s, seed, colors=(REDS, PINK, WHITE_P, ORANGE, PURPLE)):
    g = np.random.default_rng(seed)
    x, y, z = c
    for i in range(count):
        rad, a = r * math.sqrt((i + .5) / count), i * 2.39996
        px, pz = x + rad * math.cos(a), z + rad * math.sin(a)
        top = h * (1.05 - .35 * rad / r) + g.uniform(-.03, .03)
        stem(m, (px, y, pz), top, g.uniform(0, 360))
        bloom(m, ('rose', 'daisy', 'tulip')[i % 3], colors[i % len(colors)], (px, y + top, pz), s, g.uniform(0, 360))

m = Model()  # flower bed: clumps of roses, tulips and daisies in leafy soil
m.box('3a2a1c', (2.4, .2, 1), (0, .1, 0))
g = np.random.default_rng(4)
for i in range(70):  # ground foliage
    petal(m, ('3f7d33', '55923f', '2f6a2c')[i % 3], (g.uniform(-1.05, 1.05), .2, g.uniform(-.38, .38)), g.uniform(0, 360), g.uniform(.14, .24), .09, g.uniform(20, 65), -55, n=4)
for i, (kind, color) in enumerate((('rose', REDS), ('daisy', WHITE_P), ('tulip', YELLOW), ('rose', PINK), ('daisy', PURPLE), ('tulip', ORANGE))):
    cx, cz = -.8 + (i % 3) * .8, -.22 + (i // 3) * .44
    for j in range(5):
        px, pz = cx + .2 * math.cos(j * 1.26) * (j > 0), cz + .15 * math.sin(j * 1.26) * (j > 0)
        h = g.uniform(.24, .4)
        stem(m, (px, .2, pz), h, g.uniform(0, 360))
        bloom(m, kind, color, (px, .2 + h, pz), 1.25, g.uniform(0, 360))
m.save('flowers')

m = Model()  # tall ceramic urn with a flower arrangement
m.cyl('1c1d20', .2, .32, .75, (0, .375, 0), n=32); m.cyl('d4af37', .325, .325, .03, (0, .75, 0), n=32)
for i in range(28):
    petal(m, ('3f7d33', '55923f')[i % 2], (0, .74, 0), i * 137, .55, .15, 62 - (i % 4) * 14, -45)
bouquet(m, (0, .72, 0), .34, .62, 24, 1.35, 11)
m.save('vase')

m = Model()  # indoor palm in a white planter
m.cyl('f7f6f3', .24, .34, .6, (0, .3, 0), n=32); m.cyl('3a2a1c', .3, .3, .02, (0, .6, 0), n=24)
for k, (dx, dz, h) in enumerate(((0, 0, 1.3), (.12, .06, .95), (-.1, -.08, 1.05))):
    m.cyl('6b4128', .022, .03, h, (dx, .6 + h / 2, dz), n=8)
    for i in range(9):
        petal(m, ('2f6a2c', '3f7d33', '55923f')[(i + k) % 3], (dx, .6 + h, dz), i * 40 + k * 17, .75, .17, 50 - (i % 3) * 18, -85, n=7)
m.save('plant')

m = Model()  # reception armchair
lounge_seat(m, .95, 0, 0, TEAL)
m.save('armchair')

# Modern cars: smooth lofted bodies with wheel arches, glass canopies, alloy wheels and LED light bars.
def curve(points):
    px, py = zip(*points)
    def f(x):  # piecewise-linear profile, averaged over a small window to round the corners
        return float(np.mean([np.interp(x + d, px, py) for d in np.linspace(-.12, .12, 9)]))
    return f

def loft(m, xs, section, paint_of, arch=None):
    """Skins cross-sections running along x. paint_of(x, around) picks each panel's colour."""
    P = np.array([section(x) for x in xs])
    du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1)
    N = np.cross(du, dv)
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
    centre = P[:, :-1].mean(1, keepdims=True)
    if (N * (P - centre)).sum() < 0: N = -N
    cut = np.zeros(P.shape[:2], bool)
    if arch:  # trim the sides up over the wheels, after the normals are worked out
        for i, x in enumerate(xs):
            cut[i] = P[i, :, 1] < arch(x) - .005
            P[i, :, 1] = np.maximum(P[i, :, 1], arch(x))
    n = P.shape[1] - 1
    for i in range(len(xs) - 1):
        for j in range(n):
            color = paint_of((xs[i] + xs[i + 1]) / 2, (j + .5) / n)
            if cut[i:i + 2, j:j + 2].all() and abs((xs[i] + xs[i + 1]) / 2) < 2: color = '222428'  # arch cladding
            m.grid(color, P[i:i + 2, j:j + 2], N[i:i + 2, j:j + 2], np.zeros(3), (0, 0, 0))
    for i, d in ((0, -1), (-1, 1)):  # close the nose and tail
        mid = P[i, :-1].mean(0)
        for j in range(n):
            Q = np.array([[mid, mid], [P[i, j], P[i, j + 1]]])
            m.grid(paint_of(xs[i], 0), Q, np.tile([float(d), 0, 0], (2, 2, 1)), np.zeros(3), (0, 0, 0))

def ring(x, lo, hi, half, taper, power, k=28):
    """A rounded cross-section; taper pulls the upper part inwards."""
    t = np.linspace(0, 2 * math.pi, k + 1)
    c, s = np.cos(t), np.sin(t)
    z = np.sign(c) * np.abs(c) ** (2 / power) * half
    v = (np.sign(s) * np.abs(s) ** (2 / power) + 1) / 2
    return np.stack([np.full(k + 1, x), lo + (hi - lo) * v, z * (1 - taper * v)], 1)

TYRE, GLASSC, CHROME, TRIM, HEAD, TAIL = '222428', '0b1218', 'a8adb3', '1c1d20', 'fff6c8', 'c4121f'
STYLES = {  # nose-to-tail profiles (x, height); original designs, one per body type
    'compact_sedan':  dict(belt=[(-2.2,.9),(-1.75,1.03),(-.9,.98),(.9,.9),(1.7,.78),(2.25,.58)], roof=[(-1.75,1.0),(-.95,1.36),(-.25,1.46),(.35,1.41),(1.15,.9)], top=(-.75,.45), wheel=.37, lift=0),
    'midsize_sedan':  dict(belt=[(-2.45,.86),(-2.0,1.02),(-1.2,.99),(.9,.89),(1.9,.76),(2.45,.55)], roof=[(-1.75,.99),(-.9,1.34),(-.2,1.45),(.45,1.4),(1.3,.88)], top=(-.7,.55), wheel=.38, lift=0),
    'compact_cross':  dict(belt=[(-2.2,1.04),(-1.8,1.14),(-.9,1.08),(.9,1.0),(1.75,.9),(2.25,.68)], roof=[(-2.05,1.12),(-1.6,1.6),(-.5,1.68),(.35,1.62),(1.15,1.0)], top=(-1.5,.45), wheel=.41, lift=.09),
    'boxy_suv':       dict(belt=[(-2.25,1.1),(-2.1,1.16),(-.9,1.12),(.9,1.08),(1.85,1.0),(2.3,.76)], roof=[(-2.22,1.15),(-2.08,1.8),(-.6,1.86),(.55,1.8),(1.05,1.08)], top=(-1.95,.55), wheel=.42, lift=.1),
    'three_row_suv':  dict(belt=[(-2.6,1.08),(-2.3,1.16),(-.9,1.1),(.9,1.04),(2.0,.95),(2.55,.7)], roof=[(-2.55,1.15),(-2.25,1.76),(-.8,1.86),(.45,1.78),(1.35,1.04)], top=(-2.1,.6), wheel=.43, lift=.07, xw=1.6),
    'luxury_cross':   dict(belt=[(-2.3,1.0),(-1.85,1.15),(-.9,1.08),(.9,.97),(1.85,.86),(2.35,.62)], roof=[(-2.05,1.1),(-1.35,1.6),(-.4,1.7),(.35,1.62),(1.2,.96)], top=(-1.2,.45), wheel=.42, lift=.05),
    'compact_pickup': dict(belt=[(-2.5,.86),(-2.45,.88),(-.8,.9),(.9,1.04),(1.9,.96),(2.45,.74)], roof=[(-.72,.92),(-.6,1.7),(.2,1.78),(.75,1.7),(1.35,1.02)], top=(-.55,.72), wheel=.42, lift=.08, xw=1.6, bed=-.74),
    'luxury_suv':     dict(belt=[(-2.45,1.05),(-2.15,1.18),(-.9,1.12),(.9,1.05),(1.95,.96),(2.45,.72)], roof=[(-2.3,1.14),(-1.85,1.7),(-.7,1.82),(.35,1.76),(1.25,1.06)], top=(-1.7,.5), wheel=.44, lift=.07, xw=1.55),
    'electric_cross': dict(belt=[(-2.35,.98),(-1.95,1.13),(-.9,1.06),(.9,.92),(1.85,.8),(2.35,.55)], roof=[(-2.1,1.08),(-1.3,1.5),(-.35,1.68),(.45,1.62),(1.45,.88)], top=(-1.2,.7), wheel=.42, lift=.04, glassroof=True),
    'fullsize_pickup':dict(belt=[(-2.9,1.04),(-2.85,1.06),(-.95,1.08),(.9,1.18),(2.3,1.12),(2.85,.92)], roof=[(-.88,1.1),(-.76,2.0),(.2,2.06),(.85,1.98),(1.45,1.18)], top=(-.7,.82), wheel=.47, lift=.14, xw=1.9, bed=-.9),
}

def car(name, paint, style):
    m = Model(); st = STYLES[style]
    belt, roof = curve(st['belt']), curve(st['roof'])
    x0, x1 = st['belt'][0][0], st['belt'][-1][0]
    r, xw, lift, bed = st['wheel'], st.get('xw', 1.45), st['lift'], st.get('bed')
    width = curve([(x0, .76), (x0 + .35, .91), (-xw, .97), (0, .93), (xw, .97), (x1 - .5, .9), (x1, .66)])
    def base(x): return .27 + lift + max(0, abs(x) - xw - .45) * .35
    def bottom(x):
        y = base(x)
        for c in (-xw, xw):
            if abs(x - c) < r + .08: y = max(y, r + math.sqrt((r + .08) ** 2 - (x - c) ** 2))
        return y
    xs = np.unique(np.concatenate([np.linspace(x0, x1, 30), [c + d for c in (-xw, xw) for d in np.linspace(-r - .08, r + .08, 11)]]))
    loft(m, xs, lambda x: ring(x, base(x), max(belt(x), bottom(x) + .06), width(x), .06, 7),
         lambda x, a: TRIM if .62 < a < .88 else paint, arch=bottom)
    g0, g1 = st['roof'][0][0], st['roof'][-1][0]
    t0, t1 = st['top']
    def glass_or_roof(x, a):
        if .17 < a < .33 and t0 < x < t1: return TRIM if st.get('glassroof') else paint   # roof panel
        if abs(x + .28) < .05 and (a < .12 or .38 < a < .5 or a > .9): return TRIM      # centre pillar
        if (.12 < a < .17 or .33 < a < .38): return paint                               # roof rails and pillars
        return GLASSC
    loft(m, np.linspace(g0, g1, 28), lambda x: ring(x, belt(x) - .12, max(roof(x), belt(x) - .09), width(x) * .88, .3, 3.6), glass_or_roof)
    m.box(TRIM, (x1 - x0 - .9, .34, 1.2), (0, .46 + lift, 0))
    if bed is not None:  # open load bed: floor liner, side walls and tailgate
        length, mid, top = bed - x0, (x0 + bed) / 2, belt(x0 + .5)
        m.box(TRIM, (length - .1, .03, 1.62), (mid, top + .01, 0))
        for side in (-1, 1):
            m.box(paint, (length, .34, .1), (mid, top + .17, side * .84)); m.box(TRIM, (length, .04, .13), (mid, top + .36, side * .84))
        m.box(paint, (.1, .34, 1.72), (x0 + .05, top + .17, 0))
    for x in (-xw, xw):
        for side in (-1, 1):
            z = side * .8
            m.cyl(TYRE, r + .11, r + .11, .06, (x, r, side * .6), (90, 0, 0), n=28)  # wheel-well liner
            # smooth moulded trim following the wheel arch
            a = np.linspace(math.radians(-8), math.radians(188), 19)
            out = np.stack([np.cos(a), np.sin(a), np.zeros_like(a)], 1)
            hw, flat = width(x) * .965, np.array([0, 0, float(side)])
            edge = lambda rad, dz: np.array([x, r, 0]) + out * rad + flat * (hw + dz)
            for p0, p1, normal in ((edge(r + .045, .012), edge(r + .15, .012), flat), (edge(r + .045, -.16), edge(r + .045, .012), None)):
                N = np.tile(normal, (2, len(a), 1)) if normal is not None else np.stack([-out, -out])
                m.grid(TYRE, np.stack([p0, p1]), N, np.zeros(3), (0, 0, 0))
            m.cyl(TYRE, r - .035, r - .035, .3, (x, r, z), (90, 0, 0), n=24)
            m.cyl(TYRE, r, r, .22, (x, r, z), (90, 0, 0), n=24)
            face = z + side * .152
            m.cyl(CHROME, r * .7, r * .7, .012, (x, r, face), (90, 0, 0), n=24)
            m.cyl(TRIM, r * .62, r * .62, .012, (x, r, face + side * .006), (90, 0, 0), n=24)
            for i in range(10):
                a = i * 36 + (6 if i % 2 else -6)
                m.box(CHROME, (.035, r * .6, .022), (x - math.sin(math.radians(a)) * r * .33, r + math.cos(math.radians(a)) * r * .33, face + side * .018), (0, 0, a))
            m.cyl(CHROME, .07, .07, .06, (x, r, face + side * .02), (90, 0, 0), n=20)
    for side in (-1, 1):
        wz = side * width(.85)
        mx = g1 - .28
        m.box(TRIM, (.07, .05, .2), (mx, belt(mx) + .02, wz * 1.02)); m.box(paint, (.2, .11, .2), (mx - .02, belt(mx) + .08, wz * 1.14))
        for x in (-.75, .25): m.box(CHROME, (.2, .028, .02), (x, belt(x) - .17, side * width(x) * .975))
        # slim headlights and tail lights wrapping the corners
        m.box(HEAD, (.09, .05, .42), (x1 - .02, belt(x1 - .02) - .1, side * .39))
        m.box(TAIL, (.07, .06, .3), (x0 + .02, belt(x0 + .02) - .09, side * .52))
    m.box(TAIL, (.04, .025, .8), (x0, belt(x0) - .08, 0))
    m.box(TRIM, (.06, .17, .95), (x1 - .01, .43 + lift, 0))
    for x in (x0 - .012, x1 + .025): m.box('f7f6f3', (.015, .11, .44), (x, .55 + lift, 0))
    m.save(name)

for style, paint in (('compact_sedan', '17427f'), ('midsize_sedan', 'a8141c'), ('compact_cross', 'd2691e'), ('boxy_suv', '2f5d46'),
                     ('three_row_suv', '17191d'), ('luxury_cross', 'eef0f2'), ('compact_pickup', '2f7fb5'), ('luxury_suv', '3a3f47'),
                     ('electric_cross', '9aa2aa'), ('fullsize_pickup', '7a1018')):
    car('car_' + style, paint, style)

def add_to(name, fn):
    """Re-saves an already built model with flowers on it."""
    base = built[name]; fn(base); base.save(name)
add_to('dining', lambda m: bouquet(m, (0, .9, 0), .13, .17, 7, .75, 3))
add_to('media', lambda m: bouquet(m, (-1.05, .93, 0), .14, .22, 8, .8, 5))

def stool(m, x, z):
    m.cyl('1c1d20', .2, .22, .04, (x, .02, z)); m.cyl('a8adb3', .03, .03, .7, (x, .37, z)); m.cyl('1f6f73', .2, .2, .1, (x, .76, z))
    m.cyl('a8adb3', .15, .15, .025, (x, .28, z), n=20)
m = Model()  # open kitchen: cooking line, fridge, pass bar with stools, hanging pans, wine rack, produce
WALNUT, MARBLE, STEEL_, COPPER = '6b4128', 'ece9e2', 'a8adb3', 'b87333'
# back run of cabinets with worktop, doors and handles
m.box(WALNUT, (11.2, .86, .68), (-.75, .43, -4.45)); m.box(MARBLE, (11.3, .07, .76), (-.75, .9, -4.43))
for i in range(12):
    x = -5.9 + i * .93
    m.box('4a2c1c', (.84, .66, .02), (x, .42, -4.1)); m.box(STEEL_, (.34, .03, .03), (x, .68, -4.075))
# range with burners, oven door, pots and hood
m.box('1c1d20', (1.5, .03, .66), (-3.4, .95, -4.45)); m.box('101418', (1.2, .5, .02), (-3.4, .4, -4.08)); m.box(STEEL_, (1.1, .04, .04), (-3.4, .69, -4.05))
for i in range(3):
    for j in (-1, 1): m.cyl(STEEL_, .13, .13, .02, (-3.85 + i * .45, .975, -4.45 + j * .17))
for x, z, r, h, c in ((-3.85, -4.6, .17, .24, STEEL_), (-2.95, -4.6, .2, .18, COPPER), (-3.4, -4.3, .16, .08, '222428')):
    m.cyl(c, r, r, h, (x, .985 + h / 2, z), n=24); m.cyl('1c1d20', r * .95, r * .2, .05, (x, 1.01 + h, z), n=24); m.ball('1c1d20', .025, (x, 1.05 + h, z))
m.box('222428', (.3, .03, .04), (-3.12, 1.04, -4.3))
m.cyl(STEEL_, 1.05, .34, .45, (-3.4, 2.35, -4.45), n=4); m.box(STEEL_, (.42, 1.45, .36), (-3.4, 3.25, -4.55))
# sink and tap
m.box(STEEL_, (.8, .03, .5), (.2, .95, -4.45)); m.box('222428', (.62, .012, .36), (.2, .968, -4.42))
m.cyl(STEEL_, .025, .025, .4, (.2, 1.13, -4.68)); m.box(STEEL_, (.04, .04, .24), (.2, 1.32, -4.58))
# microwave, coffee machine, knife block, chopping board with vegetables, fruit, jars, plates
m.box(STEEL_, (.7, .42, .44), (-5.6, 1.16, -4.5)); m.box('101418', (.46, .3, .02), (-5.68, 1.16, -4.27))
m.box('a8141c', (.55, .52, .42), (3.9, 1.2, -4.5)); m.box(STEEL_, (.45, .12, .3), (3.9, 1.28, -4.2))
for x in (3.77, 4.03): m.cyl('f4f1ea', .055, .045, .1, (x, .99, -4.2))
m.box(WOOD, (.18, .28, .16), (-1.9, 1.07, -4.55), (-12, 0, 0))
for i in range(4): m.box('1c1d20', (.02, .14, .03), (-1.96 + i * .04, 1.27, -4.58), (-12, 0, 0))
m.box('c89a63', (.8, .04, .48), (-1.2, .955, -4.4))
for x, z, r, c in ((-1.45, -4.45, .08, 'd9372b'), (-1.28, -4.35, .075, 'd9372b'), (-1.02, -4.48, .09, '3f8f4a'), (-.92, -4.32, .06, 'f08a1d')): m.ball(c, r, (x, .975 + r, z))
for k, c in enumerate(('d9a441', 'f4f1ea', '8a3b22', '6f8f3a', 'e0782f', 'c9b28a')):
    x = 1.05 + k * .27
    m.cyl('cfe6ee', .1, .1, .26, (x, 1.06, -4.6)); m.cyl(c, .085, .085, .2, (x, 1.04, -4.51), n=12); m.cyl(WOOD, .105, .105, .04, (x, 1.21, -4.6))
for i in range(7): m.cyl('f7f6f3', .17, .17, .022, (2.95, .95 + i * .028, -4.45), n=24)
# tall double-door fridge
m.box('eef0f2', (1.5, 2.2, .72), (5.75, 1.1, -4.45)); m.box('222428', (.02, 2.1, .02), (5.75, 1.1, -4.08))
for x in (5.62, 5.88): m.box('1c1d20', (.045, .8, .06), (x, 1.3, -4.06))
# pass bar with fruit, cake stand, glasses, bottles and flowers
m.box(WALNUT, (7.0, 1.0, .46), (0, .5, -2.62)); m.box(MARBLE, (7.3, .08, .64), (0, 1.04, -2.6))
for i in range(23): m.box('4a2c1c', (.09, .82, .02), (-3.3 + i * .3, .53, -2.385))
m.cyl('d4af37', .26, .16, .09, (-2.6, 1.125, -2.6), n=24)
for dx, dy, dz, c in ((-.11, 0, 0, 'd9372b'), (.1, 0, .05, 'f08a1d'), (0, 0, -.11, '8ab82e'), (0, .11, 0, 'f5c542'), (.06, .02, -.08, 'f08a1d')): m.ball(c, .085, (-2.6 + dx, 1.21 + dy, -2.6 + dz))
m.cyl(STEEL_, .12, .05, .14, (-1.2, 1.15, -2.6)); m.cyl(STEEL_, .27, .27, .02, (-1.2, 1.23, -2.6), n=28)
m.cyl('f3d9b1', .2, .2, .14, (-1.2, 1.31, -2.6), n=28); m.cyl('e8748a', .205, .205, .035, (-1.2, 1.395, -2.6), n=28)
for i in range(6): m.ball('b3122a', .03, (-1.2 + .12 * math.cos(i), 1.43, -2.6 + .12 * math.sin(i)))
for i in range(5): m.cyl('cfe6ee', .05, .035, .15, (.2 + i * .14, 1.155, -2.55), n=12)
for x, c in ((1.4, '2f6b3a'), (1.6, '7a1018'), (1.8, 'd9a441')):
    m.cyl(c, .07, .07, .26, (x, 1.21, -2.62)); m.cyl(c, .07, .025, .08, (x, 1.38, -2.62)); m.cyl(c, .025, .025, .09, (x, 1.46, -2.62))
m.cyl('1f6f73', .09, .13, .24, (2.9, 1.2, -2.6)); bouquet(m, (2.9, 1.34, -2.6), .14, .22, 9, .8, 7)
for x in (-2.7, -1.6, -.5, .6, 1.7, 2.8): stool(m, x, -1.98)
# hanging rack with copper pans and herbs
m.box('1c1d20', (3.2, .05, .05), (-.4, 2.55, -2.9)); m.box('1c1d20', (3.2, .05, .05), (-.4, 2.55, -2.5))
for x in (-2.0, -1.2, -.4, .4, 1.2): m.box('1c1d20', (.04, .05, .45), (x, 2.55, -2.7))
for x in (-1.9, 1.1): m.cyl('1c1d20', .012, .012, 1.4, (x, 3.25, -2.7), n=8)
for x, r in ((-1.6, .2), (-1.05, .15), (-.5, .22), (.15, .17), (.7, .13)):
    m.box('1c1d20', (.02, .22, .02), (x, 2.42, -2.7)); m.cyl(COPPER, r, r * .85, .08, (x, 2.3 - r, -2.7), (90, 0, 0), n=24); m.box(COPPER, (.04, .12, .03), (x, 2.33, -2.7))
# wine rack on the left wall, vegetable crates on the right
for y in (.05, .55, 1.05, 1.55, 2.05): m.box(WALNUT, (.36, .05, 1.9), (-6.66, y, -3.2))
for z in (-4.15, -2.25): m.box(WALNUT, (.38, 2.08, .05), (-6.66, 1.04, z))
for k, y in enumerate((.17, .67, 1.17, 1.67)):
    for i in range(10):
        z = -4.02 + i * .18
        m.cyl(('2f6b3a', '7a1018', '222428')[(i + k) % 3], .065, .065, .26, (-6.68, y, z), (0, 0, 90), n=12); m.cyl('d4af37', .025, .025, .09, (-6.5, y, z), (0, 0, 90), n=10)
for n, (z, y, c) in enumerate(((-3.0, 0, 'd9372b'), (-2.35, 0, 'f08a1d'), (-2.7, .42, '8ab82e'))):
    m.box('c89a63', (.56, .34, .6), (6.55, y + .19, z))
    for i in range(3):
        for j in range(3): m.ball(c, .095, (6.38 + i * .17, y + .39 + ((i + j) % 2) * .025, z - .18 + j * .18))
# herb pots on the worktop
for x in (-.55, -.2, 4.6):
    m.cyl('c4673c', .09, .12, .18, (x, 1.03, -4.62), n=16)
    for i in range(14):
        a = i * 2.4
        m.ball('3f8f4a' if i % 2 else '2f7a45', .05, (x + .09 * math.cos(a) * (i % 3) / 2, 1.16 + (i % 5) * .035, -4.62 + .09 * math.sin(a) * (i % 3) / 2))
m.save('kitchen')
def foliage(m, c, r, n, seed):
    g = np.random.default_rng(seed)
    for i in range(n):
        d = g.normal(size=3); d *= r * g.uniform(.3, 1) / np.linalg.norm(d)
        m.ball(('3f7d33', '55923f', '2f6a2c')[i % 3], g.uniform(.06, .1), (c[0] + d[0], c[1] + d[1], c[2] + d[2]))

m = Model()  # restaurant: table settings, garlands, festoon lights, lanterns, planters, palms and art
for x in (-4, 0, 4):
    for z in (-.1, 2.7):
        for dx in (-.24, .24):
            m.cyl('f4ead2', .028, .028, .14, (x + dx, .86, z - .25), n=10); m.ball('ffb84d', .028, (x + dx, .955, z - .25))
        for s in (-1, 1):
            m.cyl('cfe6ee', .045, .045, .008, (x + s * .3, .795, z - .25), n=14); m.cyl('cfe6ee', .006, .006, .09, (x + s * .3, .845, z - .25), n=6); m.cyl('cfe6ee', .045, .022, .08, (x + s * .3, .925, z - .25), n=14)
            m.box('a8141c', (.14, .012, .22), (x + s * .46, .797, z + .12))
for z in (1.3, 4.3):  # leafy garlands with blossom, strung across the room with warm bulbs
    for i in range(49):
        x = -6.6 + i * .275; y = 3.62 - .3 * abs(math.sin(i * math.pi / 16))
        foliage(m, (x, y, z), .11, 4, i)
        if i % 3 == 0: m.ball(('e8748a', 'f7f6f3', 'f5c542')[(i // 3) % 3], .055, (x, y - .1, z + .05))
        if i % 4 == 2: m.cyl('1c1d20', .006, .006, .14, (x, y - .12, z), n=6); m.ball('ffd98a', .05, (x, y - .22, z))
for x in (-2, 2):  # rattan lanterns
    for z in (1.3, 4.3):
        m.cyl('1c1d20', .008, .008, .75, (x, 3.45, z), n=6); m.cyl('c89a63', .14, .22, .12, (x, 3.02, z)); m.ball('ffd98a', .14, (x, 2.86, z)); m.cyl('c89a63', .2, .1, .08, (x, 2.71, z))
for x in (-6.5, 6.5):  # flower planters along the side glass, potted palms at the front corners
    for k, z in enumerate((-.6, 1.0, 2.6)):
        m.box('6b4128', (.5, .5, 1.3), (x, .25, z)); m.box('d4af37', (.52, .04, 1.32), (x, .46, z))
        foliage(m, (x, .6, z - .35), .24, 20, k); foliage(m, (x, .6, z + .35), .24, 20, k + 9)
        bouquet(m, (x, .5, z), .17, .32, 9, .85, 20 + k)
    m.cyl('e8e2d8', .3, .22, .55, (x * .98, .28, 4.35), n=28); m.cyl('6b4128', .05, .08, 1.7, (x * .98, 1.4, 4.35))
    for i in range(11):
        a = i * 2 * math.pi / 11
        for k in range(1, 7):
            m.ball('2f7a45' if i % 2 else '3f8f4a', .11 - k * .009, (x * .98 + math.sin(a) * k * .12, 2.25 + .11 * k - .028 * k * k, 4.35 + math.cos(a) * k * .12))
for x in (-6.82, 6.82):  # framed seascapes on the solid part of the side walls
    s = 1 if x < 0 else -1
    m.box('d4af37', (.04, .8, 1.5), (x, 1.75, -4.1)); m.box('9fd4e8', (.05, .68, 1.38), (x + s * .005, 1.75, -4.1))
    m.box('17427f', (.055, .28, 1.38), (x + s * .008, 1.55, -4.1)); m.ball('f08a1d', .09, (x + s * .02, 1.88, -3.8))
m.save('rest_decor')

m = Model()  # reception: flower urns, fish tank, floor lamps, desk pieces, cushions, hanging greenery, sunburst art
for x in (-2.25, 2.25):  # tall urns either side of the entrance
    m.cyl('d4af37', .24, .24, .05, (x, .03, 3.7)); m.cyl('e8e2d8', .12, .26, .7, (x, .4, 3.7), n=28); m.cyl('e8e2d8', .28, .12, .2, (x, .85, 3.7), n=28)
    foliage(m, (x, 1.02, 3.7), .26, 30, 3); bouquet(m, (x, .94, 3.7), .22, .5, 16, 1.0, 31)
for x in (-6.35, 6.35):  # lit fish tanks on walnut cabinets
    m.box('6b4128', (.6, .75, 2.2), (x, .38, 1.9)); m.box('1c1d20', (.54, .06, 2.1), (x, .78, 1.9))
    m.box('2f9fc4', (.44, .7, 2.0), (x, 1.16, 1.9)); m.box('1c1d20', (.54, .08, 2.1), (x, 1.56, 1.9)); m.box('d9c08f', (.47, .09, 2.02), (x, .85, 1.9))
    for z in (.87, 2.93): m.box('1c1d20', (.52, .72, .05), (x, 1.17, z))
    face = x - .235 if x > 0 else x + .235
    for i, (dy, dz, c) in enumerate(((.12, -.65, 'f08a1d'), (-.08, -.2, 'f5c542'), (.18, .25, 'd9372b'), (-.12, .6, 'f08a1d'), (.02, .1, 'f7f6f3'))):
        m.ball(c, .055, (face, 1.2 + dy, 1.9 + dz)); m.box(c, (.02, .07, .07), (face, 1.2 + dy, 1.9 + dz - .08), (45, 0, 0))
    for z in (1.1, 1.5, 2.7):
        for k in range(5): m.ball('2f7a45', .035, (face, .93 + k * .07, z + .025 * (k % 2)))
for x in (-2.9, 2.9):  # arc floor lamps behind the armchairs
    lx = x * 2.05
    m.cyl('1c1d20', .2, .2, .04, (lx, .02, -1.2)); m.cyl('d4af37', .022, .022, 1.85, (lx, .95, -1.2)); m.cyl('f4ead2', .2, .28, .3, (lx, 1.95, -1.2), n=28)
m.box('1c1d20', (.55, .34, .03), (-.9, 1.47, -2.1)); m.box('1c1d20', (.05, .1, .05), (-.9, 1.29, -2.1))  # desk monitor
m.cyl('cfe6ee', .08, .06, .2, (1.6, 1.35, -1.95), n=20); bouquet(m, (1.6, 1.38, -1.95), .14, .28, 11, .75, 8)
for x, z, c in ((.6, -1.85, '1f6f73'), (.95, -1.9, 'f7f6f3')): m.box(c, (.24, .05, .18), (x, 1.28, z))
for s in (-1, 1):  # cushions
    for k, dx in enumerate((-.8, .8)):
        m.box(('f5c542', 'e8748a')[k], (.42, .4, .14), (s * 4.6 + dx, .8, -3.37), (-14, 0, 0))
for x in (-3.3, 3.3):  # hanging greenery
    for z in (-1.0, 2.6):
        m.cyl('d4af37', .008, .008, .8, (x, 3.45, z), n=6); m.cyl('e8e2d8', .22, .15, .2, (x, 2.98, z), n=24); foliage(m, (x, 3.1, z), .24, 26, 5)
        for i in range(6):
            a = i * 1.05
            for k in range(5): m.ball('3f7d33', .045, (x + .23 * math.cos(a), 2.94 - k * .09, z + .23 * math.sin(a)))
for x in (-3.1, 3.1):  # gold sunburst pieces on the walnut wall
    m.cyl('d4af37', .2, .2, .04, (x, 2.7, -4.25), (90, 0, 0), n=32)
    for i in range(16):
        a = i * math.pi / 8
        m.box('d4af37', (.025, .34 if i % 2 else .48, .02), (x + .38 * math.sin(a), 2.7 + .38 * math.cos(a), -4.26), (0, 0, -math.degrees(a)))
m.save('recep_decor')
m = Model()  # boardroom table with laptops
m.box('6b4128', (5.6, .09, 1.7), (0, .76, 0)); m.box('1c1d20', (4.6, .02, .12), (0, .815, 0))
for x in (-1.9, 1.9): m.box('1c1d20', (.16, .72, 1.1), (x, .36, 0)); m.box('1c1d20', (.7, .04, 1.3), (x, .02, 0))
for x in (-1.9, -.65, .65, 1.9):
    for side in (-1, 1):
        m.box('a8adb3', (.42, .02, .3), (x, .815, side * .55)); m.box('101418', (.42, .28, .018), (x, .955, side * .39), (side * 14, 0, 0))
        m.cyl('cfe6ee', .035, .03, .13, (x + .36, .87, side * .55), n=12)
m.save('conf_table')
m = Model()  # high-back swivel chair, facing +z
m.box('1c1d20', (.56, .1, .54), (0, .5, 0)); m.box('1c1d20', (.54, .7, .08), (0, .95, -.27), (-9, 0, 0))
m.box('1f6f73', (.46, .5, .05), (0, .95, -.21), (-9, 0, 0))
for x in (-.32, .32): m.box('a8adb3', (.06, .04, .36), (x, .7, -.02)); m.box('a8adb3', (.04, .2, .04), (x, .6, -.08))
m.cyl('a8adb3', .035, .035, .38, (0, .28, 0))
for i in range(5):
    a = math.radians(i * 72); x, z = math.sin(a) * .18, math.cos(a) * .18
    m.box('a8adb3', (.05, .045, .38), (x, .09, z), (0, i * 72, 0)); m.ball('1c1d20', .045, (x * 2, .045, z * 2))
m.save('office_chair')
m = Model()  # golf cart
m.box('f7f6f3', (2.3, .34, 1.2), (0, .55, 0)); m.box('f7f6f3', (.6, .4, 1.2), (.85, .85, 0)); m.box('1c1d20', (2.35, .1, 1.24), (0, .36, 0))
for z in (-.54, .54):
    m.cyl('1c1d20', .025, .025, 1.25, (.72, 1.55, z), (0, 0, 8)); m.cyl('1c1d20', .025, .025, 1.45, (-.75, 1.42, z))
    for x in (-.8, .8):
        m.cyl('222428', .3, .3, .22, (x, .3, z * 1.12), (90, 0, 0), n=24); m.cyl('a8adb3', .15, .15, .24, (x, .3, z * 1.12), (90, 0, 0), n=20)
m.box('f7f6f3', (1.75, .09, 1.34), (-.05, 2.18, 0)); m.box('d9d4ca', (.45, .14, 1.05), (-.3, .9, 0)); m.box('d9d4ca', (.12, .5, 1.05), (-.55, 1.2, 0))
m.cyl('1c1d20', .17, .17, .04, (.42, 1.15, .25), (0, 0, 65))
for z in (-.25, .2): m.cyl('1f6f73', .13, .11, .75, (-1.1, 1.05, z), (0, 0, 10)); m.cyl('a8adb3', .02, .02, .5, (-1.2, 1.6, z), (0, 0, 10))
m.save('golf_cart')

BK, ST, TL, YL = '222428', 'a8adb3', '1f6f73', 'e8a81c'
m = Model()  # exercise bike, facing +x
m.box(BK,(1.1,.08,.14),(0,.05,0)); m.box(BK,(.1,.08,.55),(-.5,.05,0)); m.box(BK,(.1,.08,.55),(.5,.05,0))
m.cyl(TL,.3,.3,.1,(.28,.4,0),(90,0,0),n=28); m.cyl(ST,.1,.1,.14,(.28,.4,0),(90,0,0))
m.box(BK,(.09,.75,.09),(-.2,.5,0),(0,0,14)); m.box(BK,(.3,.08,.2),(-.3,.92,0))
m.box(BK,(.09,.95,.09),(.45,.6,0),(0,0,-14)); m.box(BK,(.06,.06,.5),(.57,1.1,0)); m.box('101418',(.05,.2,.28),(.55,1.24,0),(0,0,20))
for z in (-.14,.14): m.box(ST,(.03,.3,.03),(0,.36,z),(0,0,40)); m.box(BK,(.16,.03,.1),(.1,.24,z))
m.save('exercise_bike')
m = Model()  # rowing machine, along x
for z in (-.07,.07): m.box(ST,(2,.06,.05),(0,.28,z))
m.box(BK,(.1,.28,.5),(-.95,.14,0)); m.box(BK,(.1,.28,.5),(.95,.14,0))
m.cyl(BK,.32,.32,.22,(.85,.48,0),(90,0,0),n=28); m.cyl(TL,.2,.2,.24,(.85,.48,0),(90,0,0),n=24)
m.box(BK,(.32,.1,.3),(-.3,.38,0))
for z in (-.16,.16): m.box(BK,(.3,.28,.06),(.45,.42,z),(0,0,35))
m.cyl(ST,.02,.02,.5,(.35,.72,0),(90,0,0)); m.box('101418',(.04,.2,.26),(.72,1.0,0),(0,0,25)); m.box(BK,(.04,.4,.04),(.8,.8,0))
m.save('rower')
m = Model()  # cable crossover station, facing +z
for x in (-1.25,1.25):
    for dx in (-.14,.14): m.box(BK,(.07,2.3,.07),(x+dx,1.15,-.2))
    for i in range(9): m.box(ST,(.24,.07,.14),(x,.14+i*.085,-.2))
    m.cyl(TL,.09,.09,.05,(x*.92,2.1,0),(0,0,90)); m.cyl(ST,.008,.008,1.0,(x*.92,1.6,.06)); m.box(BK,(.06,.2,.06),(x*.92,1.06,.06))
    m.box(BK,(.45,.07,.9),(x,.035,0))
m.box(BK,(2.8,.1,.1),(0,2.3,-.2)); m.cyl(ST,.02,.02,1.6,(0,2.18,.05),(0,0,90))
m.save('cable_station')
m = Model()  # two-tier kettlebell stand
for y in (.3,.75): m.box(BK,(1.8,.05,.4),(0,y,0))
for x in (-.88,.88): m.box(BK,(.07,.8,.4),(x,.4,0))
for row, y in enumerate((.3,.75)):
    for i, c in enumerate((TL,YL,'c4122f',BK,TL)):
        x = -.66+i*.33; m.ball(c,.11,(x,y+.13,0))
        for dx in (-.06,.06): m.cyl(c,.02,.02,.1,(x+dx,y+.27,0))
        m.cyl(c,.02,.02,.14,(x,y+.32,0),(0,0,90))
m.save('kettlebells')
m = Model()  # punching bag on its own stand
m.cyl(BK,.55,.6,.07,(0,.035,-.45),n=28); m.box(BK,(.1,2.5,.1),(0,1.25,-.75)); m.box(BK,(.08,.08,.8),(0,2.45,-.38)); m.box(BK,(.08,.08,.6),(0,.07,-.6))
m.cyl(ST,.012,.012,.45,(0,2.22,0)); m.cyl('a8141c',.22,.22,1.1,(0,1.45,0),n=24); m.cyl(BK,.225,.225,.14,(0,1.9,0),n=24)
m.save('punching_bag')
