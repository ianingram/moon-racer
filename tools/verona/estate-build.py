# The Capulet estate, stage 1: the house round its courtyard, the garden front with the loggia and Juliet's balcony,
# the orchard behind its wall, and the lane where Romeo leaps the wall (Act II, Scenes I and II).
# Blender coordinates: x east, y north, z up, metres. glTF export turns this into three.js x east, y up, z = -north.
# The house: x -14..14, y 0..26. The orchard: y -30..0, walls at x = +-14 and y = -30. The lane: x -19..-14.
import bpy, json, bmesh, math, random, os, sys
from mathutils import Vector, Matrix
VARIANT = os.environ.get('VARIANT', 'capulet'); CAP = VARIANT == 'capulet'   # (21 Dec) 'neighbour': the same house for the quarter round it, without Juliet's balcony, ivy and shrine
random.seed(11 if CAP else 23)
HERE = os.path.dirname(os.path.abspath(__file__))
FAB = os.path.join(HERE, 'fab'); TEX = os.path.join(HERE, 'tex')

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

# ---------------------------------------------------------------- materials
GT = os.path.join(HERE, 'game_tex'); os.makedirs(GT, exist_ok=True)
def prep(path, tint=None, size=1024, alpha=False):
    """a game-ready copy: the tint multiplied in, resized; png when it carries alpha"""
    import numpy as np
    base = os.path.splitext(os.path.basename(path))[0] + ('_t' + '_'.join('%d' % (t * 100) for t in tint) if tint else '') + '_%d' % size
    out = os.path.join(GT, base + ('.png' if alpha else '.jpg'))
    if os.path.exists(out): return out
    import cv2
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if im.ndim == 2: im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
    im = cv2.resize(im, (size, int(size * im.shape[0] / im.shape[1])), interpolation=cv2.INTER_AREA)
    if tint:
        f = np.array([tint[2], tint[1], tint[0]] + ([1.0] if im.shape[2] == 4 else []), np.float32)
        im = np.clip(im.astype(np.float32) * f, 0, 255).astype(np.uint8)
    if alpha: cv2.imwrite(out, im)
    else: cv2.imwrite(out, im[..., :3], [cv2.IMWRITE_JPEG_QUALITY, 86])
    return out
def img(path, data=False):
    im = bpy.data.images.load(path, check_existing=True)
    if data: im.colorspace_settings.name = 'Non-Color'
    return im
MATS = {}
def material(name, base, normal=None, rough=.8, tile=(2, 2), tint=None, alpha=None, emit=None, metal=0, nstrength=1.0, orm=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if base:
        if alpha and alpha != 'self':   # fold the opacity map into the colour image's alpha channel
            import cv2, numpy as np
            merged = os.path.join(GT, os.path.splitext(os.path.basename(base))[0] + '_rgba.png')
            if not os.path.exists(merged):
                c = cv2.imread(base); a_ = cv2.imread(alpha, cv2.IMREAD_GRAYSCALE); a_ = cv2.resize(a_, (c.shape[1], c.shape[0]))
                cv2.imwrite(merged, np.dstack([c, a_]))
            base = merged; alpha = 'self'
        base = prep(base, tint, 1024, alpha == 'self'); tint = None
        t = N.new('ShaderNodeTexImage'); t.image = img(base); src = t.outputs['Color']
        if tint:
            mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
            L.new(src, mix.inputs[6]); mix.inputs[7].default_value = (*tint, 1); src = mix.outputs[2]
        L.new(src, b.inputs['Base Color'])
        if alpha == 'self': L.new(t.outputs['Alpha'], b.inputs['Alpha'])
        elif alpha:
            a = N.new('ShaderNodeTexImage'); a.image = img(alpha, True); L.new(a.outputs['Color'], b.inputs['Alpha']); m.blend_method = 'CLIP' if hasattr(m, 'blend_method') else None
    if normal:
        normal = prep(normal, None, 1024)
        tn = N.new('ShaderNodeTexImage'); tn.image = img(normal, True); nm = N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstrength
        L.new(tn.outputs['Color'], nm.inputs['Color']); L.new(nm.outputs['Normal'], b.inputs['Normal'])
    if emit:
        b.inputs['Emission Color'].default_value = (*emit[0], 1); b.inputs['Emission Strength'].default_value = emit[1]
    m['tile'] = tile; MATS[name] = m; return m

def fabfile(folder, suffix):
    for root, _, files in os.walk(os.path.join(FAB, folder)):
        for f in files:
            if f.endswith(suffix): return os.path.join(root, f)
    return None
ST = 'stucco_facade_wfnhfaq_2k'
material('plaster', fabfile(ST, 'BaseColor.jpg'), fabfile(ST, 'Normal.jpg'), .9, (2.2, 2.2), tint=(.95, .74, .5))
material('fresco', os.path.join(TEX, 'fresco.jpg'), fabfile(ST, 'Normal.jpg'), .85, (4, 1))
material('stone', os.path.join(TEX, 'stone.jpg'), None, .75, (1.5, 1.5))
material('ashlar', os.path.join(TEX, 'ashlar.jpg'), None, .8, (2.4, 2.4))
material('brick', fabfile('red_brick_floor_tj0lac0fw_2k_ue_mid', '_B.png'), fabfile('red_brick_floor_tj0lac0fw_2k_ue_mid', '_N.png'), .9, (1.6, 1.6))
material('pave', fabfile('red_brick_floor_tj0lac0fw_2k_ue_mid', '_B.png'), fabfile('red_brick_floor_tj0lac0fw_2k_ue_mid', '_N.png'), .85, (2, 2))
material('limestone', fabfile('dirty_roof_tiles_sh5kswn_2k_ue_mid', '_B.png'), fabfile('dirty_roof_tiles_sh5kswn_2k_ue_mid', '_N.png'), .8, (2, 2))
material('roof', fabfile('roof_tiles_tlwmdb1ew_2k_ue_mid', '_B.png'), fabfile('roof_tiles_tlwmdb1ew_2k_ue_mid', '_N.png'), .7, (2, 2), tint=(1.0, .82, .66))
material('grass', os.path.join(TEX, 'grass.jpg'), None, .95, (3, 3))
material('meadow', os.path.join(TEX, 'grass.jpg'), None, .95, (3, 3))
material('hedge', os.path.join(TEX, 'hedge.jpg'), None, .9, (1.2, 1.2))
material('cypress', os.path.join(TEX, 'cypress.jpg'), None, .9, (1.5, 1.5))
material('bark', fabfile('hazel_bark_wkmocids_2k_ue_mid', '_B.png'), fabfile('hazel_bark_wkmocids_2k_ue_mid', '_N.png'), .9, (1, 1))
LV = 'unidnetified_tree_leaves_qgcol2_2k'
material('leaves', fabfile(LV, 'BaseColor.jpg'), None, .6, (1, 1), alpha=fabfile(LV, 'Opacity.jpg'), tint=(.62, .72, .5))
material('cyleaf', fabfile(LV, 'BaseColor.jpg'), None, .7, (1, 1), alpha=fabfile(LV, 'Opacity.jpg'), tint=(.32, .42, .3))
material('ivy', fabfile('hanging_vine_tfynwbh_2k_ue_mid', '_B-O.png'), fabfile('hanging_vine_tfynwbh_2k_ue_mid', '_N.png'), .6, (1, 1), alpha='self', tint=(.5, .6, .4))
material('gravel', fabfile('gravel_road_vddobbx_2k_ue_mid', '_B.png'), fabfile('gravel_road_vddobbx_2k_ue_mid', '_N.png'), .95, (2, 2))
material('pot', fabfile('roof_tiles_tlwmdb1ew_2k_ue_mid', '_B.png'), fabfile('roof_tiles_tlwmdb1ew_2k_ue_mid', '_N.png'), .85, (.8, .8), tint=(1.15, .95, .8))
material('citrus', fabfile(LV, 'BaseColor.jpg'), None, .35, (1, 1), alpha=fabfile(LV, 'Opacity.jpg'), tint=(.42, .55, .34))
material('orange', None, None, .45)
material('shutter', os.path.join(TEX, 'shutter.jpg'), None, .6, (1.2, 1.2))
SHUT = ['shut_rose', 'shut_lozenge', 'shut_sun', 'shut_knot', 'shut_scroll']
for n_ in SHUT + ['shut_hat']: material(n_, os.path.join(TEX, n_ + '.jpg'), os.path.join(TEX, n_ + '_n.png'), .55, (1, 1), nstrength=1.6)
material('oak', os.path.join(TEX, 'oak.jpg'), None, .6, (1.5, 1.5), tint=(.62, .52, .45))   # (21 Dec) darker, richer: the hall's dado and gallery
material('glass', None, None, .15); MATS['glass'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.03, .035, .04, 1)
material('glasslit', None, None, .3, emit=((1.0, .58, .25), 1.6)); MATS['glasslit'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.3, .2, .1, 1)
material('iron', None, None, .5, metal=1); MATS['iron'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.06, .055, .05, 1)
material('water', None, None, .05); MATS['water'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.05, .09, .1, 1)
material('fruit', None, None, .4); MATS['fruit'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.42, .03, .03, 1)
material('rose', None, None, .6); MATS['orange'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.95, .38, .03, 1)
MATS['rose'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.6, .05, .08, 1)

# (21 Dec, Ian: "tennis courts, clay and grass both") the club's surfaces
material('clay', os.path.join(TEX, 'clay.jpg'), None, .95, (4, 4))
material('courtgrass', os.path.join(TEX, 'courtgrass.jpg'), None, .9, (3, 3))
material('net', os.path.join(TEX, 'net.png'), None, .8, (.36, .36), alpha='self')
material('line', None, None, .7); MATS['line'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.92, .92, .9, 1)
material('pooltile', os.path.join(TEX, 'pooltile.jpg'), None, .3, (.6, .6))
material('poolwater', None, None, .03); MATS['poolwater'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.1, .36, .44, 1)
material('straw', None, None, .9); MATS['straw'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.62, .5, .22, 1)
MBL = 'marble_tiles_tjemebuew_2k_ue_mid'
material('marble', fabfile(MBL, '_B.png'), fabfile(MBL, '_N.png'), .25, (1.5, 1.5))
material('railtile', os.path.join(TEX, 'railtile.jpg'), fabfile(MBL, '_N.png'), .25, (.45, .45))   # (23 Dec, Ian: "that Turkish white and blue tile ... on the railings") marble octagons with cobalt joints and diamonds (tex/railtile.jpg, from the inlaid marble), 15 cm a tile
material('floortile', os.path.join(TEX, 'railtile.jpg'), fabfile(MBL, '_N.png'), .2, (1.2, 1.2))   # (23 Dec, Ian) the same white-and-blue tile laid on the colonnades' floors, 40 cm a tile
material('marblew', os.path.join(TEX, 'stone.jpg'), None, .35, (1.2, 1.2), tint=(1.32, 1.3, 1.24))   # (23 Dec) plain white marble for the classical dress: columns, pilasters, balustrades, urns
material('tapestry', os.path.join(TEX, 'tapestry.jpg'), None, .95, (4, 3))
material('flame', None, None, .5, emit=((1.0, .55, .18), 9.0)); MATS['flame'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, .6, .2, 1)
material('linen', None, None, .8); MATS['linen'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.86, .83, .76, 1)
material('pewter', None, None, .35, metal=1); MATS['pewter'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.55, .55, .52, 1)
material('pane', None, None, .1); MATS['pane'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.0
try: MATS['pane'].blend_method = 'BLEND'
except Exception: pass
material('canvas', None, None, .9); MATS['canvas'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.05, .16, .09, 1)
# ---------------------------------------------------------------- geometry, one bmesh per material
BM = {}
def bm(mat):
    if mat not in BM: BM[mat] = bmesh.new()
    return BM[mat]
def quad(mat, pts, flip=False):
    b = bm(mat); vs = [b.verts.new(p) for p in (reversed(pts) if flip else pts)]; return b.faces.new(vs)
def box(mat, c, s, rz=0.0, faces=('px', 'nx', 'py', 'ny', 'pz', 'nz')):
    cx, cy, cz = c; sx, sy, sz = s[0] / 2, s[1] / 2, s[2] / 2
    R = Matrix.Rotation(rz, 3, 'Z')
    P = lambda x, y, z: tuple(Vector((cx, cy, cz)) + R @ Vector((x, y, z)))
    F = {'px': [(sx, -sy, -sz), (sx, sy, -sz), (sx, sy, sz), (sx, -sy, sz)], 'nx': [(-sx, sy, -sz), (-sx, -sy, -sz), (-sx, -sy, sz), (-sx, sy, sz)],
         'py': [(sx, sy, -sz), (-sx, sy, -sz), (-sx, sy, sz), (sx, sy, sz)], 'ny': [(-sx, -sy, -sz), (sx, -sy, -sz), (sx, -sy, sz), (-sx, -sy, sz)],
         'pz': [(-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz)], 'nz': [(-sx, sy, -sz), (sx, sy, -sz), (sx, -sy, -sz), (-sx, -sy, -sz)]}
    for f in faces: quad(mat, [P(*p) for p in F[f]])
def prism(mat, poly2d, origin, ux, uy, depth):
    """extrude a 2D polygon (in the plane spanned by ux, uy at origin) by depth along ux x uy"""
    o, ux, uy = Vector(origin), Vector(ux), Vector(uy); n = ux.cross(uy).normalized() * depth
    b = bm(mat); front = [b.verts.new(o + ux * u + uy * v) for u, v in poly2d]; back = [b.verts.new(o + ux * u + uy * v + n) for u, v in poly2d]
    try: b.faces.new(list(reversed(front))); b.faces.new(back)
    except ValueError: pass
    k = len(poly2d)
    for i in range(k): j = (i + 1) % k; b.faces.new([front[i], front[j], back[j], back[i]])
def cyl(mat, c, r, h, seg=12, r2=None, caps=True):
    b = bm(mat); r2 = r if r2 is None else r2; cx, cy, cz = c
    lo = [b.verts.new((cx + r * math.cos(a), cy + r * math.sin(a), cz)) for a in [i / seg * 2 * math.pi for i in range(seg)]]
    hi = [b.verts.new((cx + r2 * math.cos(a), cy + r2 * math.sin(a), cz + h)) for a in [i / seg * 2 * math.pi for i in range(seg)]]
    for i in range(seg): j = (i + 1) % seg; b.faces.new([lo[i], lo[j], hi[j], hi[i]])
    if caps: b.faces.new(list(reversed(lo))); b.faces.new(hi)
def lathe(mat, prof, c, seg=14, jitter=0.0):
    """profile [(r, z)] spun round the z axis at c"""
    b = bm(mat); cx, cy, cz = c; rings = []
    for r, z in prof:
        ring = []
        for i in range(seg):
            a = i / seg * 2 * math.pi; rr = r * (1 + (random.random() - .5) * jitter) if 0 < r else 0
            ring.append(b.verts.new((cx + rr * math.cos(a), cy + rr * math.sin(a), cz + z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(seg): j = (i + 1) % seg
        for i in range(seg):
            j = (i + 1) % seg
            try: b.faces.new([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]])
            except ValueError: pass

# ---- a wall with openings: p0 start, along unit d (in XY), outward normal nrm; openings (u0, u1, v0, v1, arch?)
def wall(mat, p0, d, nrm, length, z0, z1, th, openings=(), base_mat=None, base_h=0):
    p0, d, nrm = Vector(p0), Vector(d), Vector(nrm)
    us = sorted({0, length, *[o[0] for o in openings], *[o[1] for o in openings]})
    vs = sorted({z0, z1, *[o[2] for o in openings], *[(o[3] if not (len(o) > 4 and o[4]) else o[3] + (o[1] - o[0]) / 2) for o in openings], *([z0 + base_h] if base_h else [])})
    vs = [v for v in vs if z0 <= v <= z1]
    for i in range(len(us) - 1):
        for j in range(len(vs) - 1):
            uc, vc = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
            hole = False
            for o in openings:
                top = o[3] + ((o[1] - o[0]) / 2 if len(o) > 4 and o[4] else 0)
                if o[0] < uc < o[1] and o[2] < vc < top: hole = True
            if hole: continue
            m = base_mat if (base_mat and vc < z0 + base_h) else mat
            a = p0 + d * us[i]; bb = p0 + d * us[i + 1]
            c = (a + bb) / 2 - nrm * th / 2; w = us[i + 1] - us[i]
            ang = math.atan2(d.y, d.x)
            box(m, (c.x, c.y, (vs[j] + vs[j + 1]) / 2), (w, th, vs[j + 1] - vs[j]), ang)
    # arch infill: the corners between a round head and its rectangle
    for o in openings:
        if not (len(o) > 4 and o[4]): continue
        u0, u1, spring = o[0], o[1], o[3]; r = (u1 - u0) / 2; uc = (u0 + u1) / 2; m = mat
        arc = [(uc + r * math.cos(t), spring + r * math.sin(t)) for t in [math.pi * k / 12 for k in range(13)]]   # right to left over the top
        left = [(u0, spring), (u0, spring + r), (uc, spring + r)] + [p for p in arc[6:13][::-1]][::-1]
        left = [(u0, spring), (u0, spring + r), (uc, spring + r)] + arc[7:12]
        right = [(u1, spring), (u1, spring + r)] + [(uc, spring + r)] + arc[1:6][::-1][::-1]
        right = [(uc, spring + r), (u1, spring + r), (u1, spring)] + arc[1:6]
        org = p0 - nrm * 0; ang = d
        for poly in (left, right):
            q0 = p0 - nrm * th
            prism(m, poly, (q0.x, q0.y, 0), (d.x, d.y, 0), (0, 0, 1), th)
        # the stone ring of the arch
        ring_o = [(uc + (r + .28) * math.cos(t), spring + (r + .28) * math.sin(t)) for t in [math.pi * k / 16 for k in range(17)]]
        ring_i = [(uc + r * math.cos(t), spring + r * math.sin(t)) for t in [math.pi * k / 16 for k in range(17)]]
        for k in range(16):
            poly = [ring_i[k], ring_o[k], ring_o[k + 1], ring_i[k + 1]]
            prism('stone', poly, tuple(p0 + nrm * .06), (d.x, d.y, 0), (0, 0, 1), .12)

# ---- a window: dark glass set back, a stone surround, a sill, a cornice over it, and green shutters folded back
WIN_N = [0]
def window(p0, d, nrm, u0, u1, v0, v1, lit=False, pediment=False, shutters=True, bars=False):
    p0, d, nrm = Vector(p0), Vector(d), Vector(nrm); ang = math.atan2(d.y, d.x); w = u1 - u0; h = v1 - v0
    c = p0 + d * ((u0 + u1) / 2)
    gl = c - nrm * .32
    hallwin = CAP and 17.9 < c.y < 26.1 and v0 > P1   # (21 Dec) the great hall's windows: open, so the hall is lit and seen
    box('pane' if hallwin else 'glasslit' if lit else 'glass', (gl.x, gl.y, (v0 + v1) / 2), (w, .04, h), ang, faces=('py', 'ny'))
    # reveals (the depth of the wall round the opening)
    for uu in (u0, u1):
        q = p0 + d * uu - nrm * .17; box('plaster', (q.x, q.y, (v0 + v1) / 2), (.02, .34, h), ang)
    q = c - nrm * .17; box('stone', (q.x, q.y, v0), (w, .34, .02), ang); box('plaster', (q.x, q.y, v1), (w, .34, .02), ang)
    # surround
    f = .18; s = c + nrm * .04
    for uu in (u0 - f / 2, u1 + f / 2):
        q = p0 + d * uu + nrm * .04; box('stone', (q.x, q.y, (v0 - f + v1) / 2), (f, .1, h + f), ang)   # posts stop under the lintel (overlapping solids rendered black)
    box('stone', (s.x, s.y, v1 + f / 2), (w + 2 * f, .1, f), ang)
    sill = c + nrm * .1; box('stone', (sill.x, sill.y, v0 - .06), (w + .5, .24, .12), ang)
    if pediment:
        cor = c + nrm * .16; box('stone', (cor.x, cor.y, v1 + f + .09), (w + .7, .28, .14), ang)
        cor2 = c + nrm * .12; box('stone', (cor2.x, cor2.y, v1 + f + .2), (w + .55, .2, .08), ang)
    if shutters:
        WIN_N[0] += 1; des = SHUT[(WIN_N[0] * 7) % len(SHUT)]   # each window its own carving
        for side in (-1, 1):
            q = p0 + d * ((u0 if side < 0 else u1) + side * (w / 4 + f)) + nrm * .06
            box(des, (q.x, q.y, (v0 + v1) / 2), (w / 2, .06, h), ang)
    if bars:
        for k in range(1, 5):
            q = p0 + d * (u0 + w * k / 5) - nrm * .1; cyl('iron', (q.x, q.y, v0), .015, h, 6)

# ================================================================ THE HOUSE
G0, P1, P2, TOP = 0.0, 4.4, 9.4, 12.4          # ground, piano nobile floor (the balcony), attic floor, eaves
TH = .5
def facade(p0, d, nrm, length, wins, portal=None, loggia=None, base='ashlar', balcony=None, fresco=True, lit=(), door=None):
    """a full-height outer wall with three storeys of windows"""
    ops = []
    for i, u in enumerate(wins):
        ops.append((u - .55, u + .55, 1.3, 3.1))               # ground storey: smaller barred windows
        ops.append((u - .7, u + .7, P1 + .9, P1 + 3.6))        # piano nobile: tall windows
        ops.append((u - .5, u + .5, P2 + .7, P2 + 1.9))        # attic: square lights
    if portal: ops = [o for o in ops if not (o[0] < portal[1] and o[1] > portal[0] and o[2] < P1)] + [(portal[0], portal[1], 0, 3.2, True)]
    if loggia:
        ops = [o for o in ops if not (o[2] < P1 and any(o[0] < a + w and o[1] > a for a, w in loggia))]
        ops += [(a, a + w, 0, 2.6, True) for a, w in loggia]
    if balcony: ops = [o for o in ops if not (o[2] > P1 and o[2] < P2 and o[0] < balcony[1] and o[1] > balcony[0])] + [(balcony[0], balcony[1], P1 + .05, P1 + 3.0)]
    if door: ops = [o for o in ops if not (o[2] > P1 and o[2] < P2 and o[0] < door[1] and o[1] > door[0])] + [(door[0], door[1], P1 + .05, P1 + 3.2, True)]
    wall('plaster', p0, d, nrm, length, G0, TOP, TH, ops, base_mat=base, base_h=P1 - .2)
    if door:   # oak double doors stood open, a stone frame and a pediment
        dv0, nv0 = Vector(d), Vector(nrm); ang0 = math.atan2(dv0.y, dv0.x); q = Vector(p0) + dv0 * ((door[0] + door[1]) / 2); w_ = door[1] - door[0]
        for sd in (-1, 1): z_ = q + dv0 * (sd * w_ / 2) - nv0 * (.3 + w_ / 4); box('oak', (z_.x, z_.y, P1 + 1.6), (.08, w_ / 2, 3.0), ang0)
        for uu in (door[0] - .12, door[1] + .12): z_ = Vector(p0) + dv0 * uu + nv0 * .05; box('stone', (z_.x, z_.y, P1 + 1.7), (.24, .12, 3.4), ang0)
        z_ = q + nv0 * .1; prism('stone', [(-w_ / 2 - .5, 0), (w_ / 2 + .5, 0), (0, .7)], (z_.x, z_.y, P1 + 3.45), (dv0.x, dv0.y, 0), (0, 0, 1), .25)
    p0v, dv, nv = Vector(p0), Vector(d), Vector(nrm); ang = math.atan2(dv.y, dv.x)
    for o in ops:
        if len(o) > 4 and o[4]: continue
        if balcony and o[0] == balcony[0] and o[2] == P1 + .05:
            q = p0v + dv * ((o[0] + o[1]) / 2) - nv * .3; w_, h_ = o[1] - o[0], o[3] - o[2]
            box('glasslit', (q.x, q.y, (o[2] + o[3]) / 2), (w_, .04, h_), ang, faces=('py', 'ny'))
            f_ = q + nv * .04
            for uu in (-w_ / 2 + .05, 0, w_ / 2 - .05): z_ = f_ + dv * uu; box('oak', (z_.x, z_.y, (o[2] + o[3]) / 2), (.1, .06, h_), ang)
            for k in range(5): z2 = f_ + nv * .012; box('oak', (z2.x, z2.y, o[2] + .05 + k * (h_ - .1) / 4), (w_ - .2, .06, .08), ang)   # rails stand a hair proud of the stiles: no coincident faces
            for uu in (-w_ / 4, w_ / 4): z_ = f_ - nv * .008 + dv * uu; box('oak', (z_.x, z_.y, (o[2] + o[3]) / 2), (.04, .05, h_ - .2), ang)
            for uu in (-w_ / 2 - .09, w_ / 2 + .09): z_ = q + nv * .34 + dv * uu; box('stone', (z_.x, z_.y, (o[2] + o[3]) / 2), (.18, .1, h_), ang)
            z_ = q + nv * .34; box('stone', (z_.x, z_.y, o[3] + .18), (w_ + .36, .1, .18), ang); box('stone', (z_.x, z_.y + 0, o[3] + .36), (w_ + .8, .26, .14), ang)
            for sd in (-1, 1): z_ = q + nv * .36 + dv * (sd * (w_ / 2 + .18 + w_ / 4)); box('shut_hat', (z_.x, z_.y, (o[2] + o[3]) / 2), (w_ / 2, .06, h_), ang)   # Juliet's shutters carry the Capulet hat
            # (21 Dec, Ian: "a triangle above the door of the balcony") a triangular pediment: raking cornices over a plain tympanum
            pw = w_ + 1.1; pz = o[3] + .43; ph = .62; pq = q + nv * .3 - dv * (pw / 2)
            prism('stone', [(0, 0), (pw, 0), (pw / 2, ph)], (pq.x, pq.y, pz), (dv.x, dv.y, 0), (0, 0, 1), .2)
            pq2 = q + nv * .5 - dv * (pw / 2 + .1)
            for (a0, a1) in [((0, 0), (pw / 2 + .1, ph + .08)), ((pw / 2 + .1, ph + .08), (pw + .2, 0))]:
                ln = math.hypot(a1[0] - a0[0], a1[1] - a0[1]); ux_, uy_ = (a1[0] - a0[0]) / ln, (a1[1] - a0[1]) / ln
                prism('stone', [(a0[0], a0[1]), (a1[0], a1[1]), (a1[0] - uy_ * .13, a1[1] + ux_ * .13), (a0[0] - uy_ * .13, a0[1] + ux_ * .13)], (pq2.x, pq2.y, pz - .02), (dv.x, dv.y, 0), (0, 0, 1), .28)
            continue
        storey = 0 if o[2] < P1 else (1 if o[2] < P2 else 2)
        window(p0, d, nrm, o[0], o[1], o[2], o[3], lit=(storey, round((o[0] + o[1]) / 2, 1)) in lit, pediment=storey == 1, shutters=storey == 1, bars=storey == 0)
    # string course at the piano nobile and the cornice at the eaves
    mid = p0v + dv * (length / 2)
    sc = mid + nv * .08; box('stone', (sc.x, sc.y, P1 - .15), (length + .3, .22, .3), ang)
    co = mid + nv * .35; box('stone', (co.x, co.y, TOP - .1), (length + .9, .75, .22), ang)
    co2 = mid + nv * .22; box('stone', (co2.x, co2.y, TOP - .32), (length + .6, .5, .22), ang)
    if fresco:   # Verona, urbs picta: a painted frieze under the cornice and between the storeys
        fr = mid + nv * .005
        box('fresco', (fr.x, fr.y, TOP - .95), (length - .2, .02, 1.0), ang, faces=('py', 'ny'))
        box('fresco', (fr.x, fr.y, P2 + .25), (length - .2, .02, .5), ang, faces=('py', 'ny'))

# north: the street front, with the great arched portal
facade((14, 26, 0), (-1, 0, 0), (0, 1, 0), 28, [2.5, 6.5, 10.5, 17.5, 21.5, 25.5], portal=(12.4, 15.6), lit={(1, 6.5)})
# south: the garden front, a three-arch loggia on the ground, Juliet's balcony door above its centre
facade((-14, 0, 0), (1, 0, 0), (0, -1, 0), 28, [2.5, 6.5, 10.5, 17.5, 21.5, 25.5], loggia=[(9.4, 2.6), (12.7, 2.6), (16.0, 2.6)], balcony=(13.25, 14.75) if CAP else None, lit={(1, 21.5), (1, 14.0)} if CAP else {(1, 6.5)})
# east and west
# (21 Dec, Ian: "open up the square buildings, remove a side") the east wing is gone: the courtyard opens east through a gate
facade((14, 0, 0), (0, 1, 0), (1, 0, 0), 8, [4], base='ashlar'); facade((14, 18, 0), (0, 1, 0), (1, 0, 0), 8, [4], base='ashlar')
facade((-14, 26, 0), (0, -1, 0), (-1, 0, 0), 26, [4, 9, 17, 22], base='ashlar', lit={(1, 9.0)})
# the inner courtyard walls (x -6..6, y 8..18), plainer, with a stair hall door
facade((-6, 8, 0), (1, 0, 0), (0, 1, 0), 20, [2, 6, 10, 14, 18], fresco=False, base='plaster', portal=(4.6, 7.4))   # (21 Dec) the androne: street portal, courtyard, this door, the loggia, the garden, all on one axis
facade((14, 18, 0), (-1, 0, 0), (0, -1, 0), 20, [2, 6, 10, 14, 18], fresco=False, base='plaster', portal=(12.6, 15.4), door=(9.3, 10.7) if CAP else None)
facade((-6, 18, 0), (0, -1, 0), (1, 0, 0), 10, [2.5, 7.5], fresco=False, base='plaster')
# the loggia: a vaulted porch behind the three arches, its floor paved, its back wall opening to the courtyard passage
box('limestone', (0, 4, .02), (12, 8, .04), faces=('pz',)); box('pave', (0, 4, .015), (27, 7.2, .03), faces=('pz',))   # floors under the rooms either side, seen through the arches
box('plaster', (0, 4, P1 - .3), (10, 7, .1), faces=('nz',))
# the passage through to the courtyard and the street portal (floors)
box('pave', (4, 13, .02), (20, 10, .04), faces=('pz',))
# the open side: two gate piers with stone balls, a low balustraded wall either side of the gateway
for yy in (8.45, 17.55): box('stone', (14.3, yy, 1.4), (.7, .7, 2.8)); box('stone', (14.3, yy, 2.86), (.84, .84, .12)); lathe('stone', [(0, 0), (.2, .05), (.3, .3), (.2, .55), (0, .6)], (14.3, yy, 2.92), 10)
for (a, b) in ((8.8, 11.2), (14.8, 17.2)):
    box('stone', (14.3, (a + b) / 2, .25), (.5, b - a, .5)); box('stone', (14.3, (a + b) / 2, 1.0), (.56, b - a, .1))
    for k in range(int((b - a) / .4)): lathe('stone', [(0, 0), (.1, .05), (.07, .2), (.12, .45), (.07, .6), (.09, .7), (0, .7)], (14.3, a + .2 + k * .4, .5), 8)
box('pave', (14.45, 13, .02), (.9, 10, .04), faces=('pz',))
# stone quoins up every outer corner (they also close the wall ends at the open side)
for (x, y) in [(-14, 0), (14, 0), (-14, 26), (14, 26), (14, 8), (14, 18)]: box('stone', (x - .2 * (1 if x > 0 else -1), y + (.2 if y in (0, 18) else -.2), TOP / 2), (.9, .9, TOP - .1))
box('limestone', (0, 22, .02), (3.6, 8, .04), faces=('pz',))
# floors/ceilings to hide the void inside the blocks (seen through windows)
for (cx, cy, sx, sy) in [(0, 22, 28, 8), (0, 4, 28, 8), (-10, 13, 8, 10)]:
    box('plaster', (cx, cy, P1 - .05), (sx - 1, sy - 1, .1))
    if not (CAP and cy == 22): box('plaster', (cx, cy, P2 - .05), (sx - 1, sy - 1, .1))   # the great hall rises through two storeys

# ================================================================ (23 Dec, Ian: "needs more classical styling ... more classical styling on the
# main building") the Capulet house dressed in the classical manner of a Veronese palazzo of Sanmicheli's day: a giant order of
# pilasters through the piano nobile and the attic, Ionic, on the rusticated base; a pediment crowning the middle of the garden
# front over Juliet's balcony and of the street front over the portal; Tuscan columns before the loggia's piers; a balustrade
# along the roofline with urns over the pilasters
def urn(x, y, z, k=1.0):
    lathe('marblew', [(0, 0), (.22 * k, 0), (.22 * k, .08 * k), (.1 * k, .14 * k), (.1 * k, .22 * k), (.26 * k, .36 * k), (.3 * k, .5 * k), (.24 * k, .66 * k), (.12 * k, .72 * k), (.16 * k, .78 * k), (.06 * k, .86 * k), (0, .9 * k)], (x, y, z), 12)
def baluster(x, y, z, h=.62):
    lathe('marblew', [(0, 0), (.09, 0), (.09, .06), (.055, .1), (.1, .26 * h / .62), (.05, .44 * h / .62), (.065, .52 * h / .62), (.08, h - .04), (.08, h), (0, h)], (x, y, z), 8)
def balustrade(P, ang, u0, u1, z, t):   # P(u, t, z) -> point on the facade; a plinth, balusters at 0.34 m, the rail
    a, b = P(u0, t, z), P(u1, t, z); mid = (a + b) / 2; L = (b - a).length
    box('railtile', (mid.x, mid.y, z + .1), (L, .4, .2), ang); box('railtile', (mid.x, mid.y, z + .92), (L, .42, .14), ang)   # (23 Dec, Ian) the rail and plinth in the white-and-blue inlaid marble
    n = int(L / .34)
    for k in range(n): q = P(u0 + (k + .5) * L / n, t, z + .2); baluster(q.x, q.y, q.z)
def classical(p0, d, nrm, length, PU, ped=None, loggia_cols=()):
    p0, d, nrm = Vector(p0), Vector(d), Vector(nrm); ang = math.atan2(d.y, d.x)
    P = lambda u, t, z: p0 + d * u + nrm * t + Vector((0, 0, z))
    z0, z1 = P1 - .05, TOP - .45
    for u in PU:   # the giant order: pilaster, its base, an Ionic capital with its volutes
        q = P(u, .09, 0); box('marblew', (q.x, q.y, (z0 + z1) / 2), (.62, .18, z1 - z0), ang)
        q = P(u, .13, 0); box('marblew', (q.x, q.y, z0 + .17), (.8, .26, .34), ang); box('marblew', (q.x, q.y, z1 - .14), (.84, .28, .3), ang)
        for sd in (-1, 1): v = P(u + sd * .36, .2, 0); cyl('marblew', (v.x, v.y, z1 - .36), .1, .2, 10)
    if ped:   # the crowning pediment: tympanum, raking cornices, and acroteria urns
        u0, u1 = ped; w = u1 - u0; h = w * .26; o = P(u0, -.1, TOP + .02)
        prism('marblew', [(0, 0), (w, 0), (w / 2, h)], (o.x, o.y, o.z), (d.x, d.y, 0), (0, 0, 1), .62)
        o2 = P(u0 - .15, .5, TOP + .0)
        for (a0, a1) in [((0, 0), (w / 2 + .15, h + .1)), ((w / 2 + .15, h + .1), (w + .3, 0))]:
            ln = math.hypot(a1[0] - a0[0], a1[1] - a0[1]); ux_, uy_ = (a1[0] - a0[0]) / ln, (a1[1] - a0[1]) / ln
            prism('marblew', [(a0[0], a0[1]), (a1[0], a1[1]), (a1[0] - uy_ * .2, a1[1] + ux_ * .2), (a0[0] - uy_ * .2, a0[1] + ux_ * .2)], (o2.x, o2.y, o2.z), (d.x, d.y, 0), (0, 0, 1), .75)
        m = P((u0 + u1) / 2, .55, TOP + h * .42); lathe('marblew', [(0, 0), (.55, 0), (.6, .06), (.6, .14), (.55, .2), (0, .2)], (m.x, m.y, m.z - .1), 16)   # the roundel in the tympanum
        for uu, zz in ((u0, TOP + .1), (u1, TOP + .1), ((u0 + u1) / 2, TOP + h + .12)): q = P(uu, .25, 0); urn(q.x, q.y, zz, 1.1)
    segs = [(.7, length - .7)] if not ped else [(.7, ped[0] - .2), (ped[1] + .2, length - .7)]
    for (a, b) in segs: balustrade(P, ang, a, b, TOP + .02, .3)
    for u in PU + [.7, length - .7]:
        if ped and ped[0] - .3 < u < ped[1] + .3: continue
        q = P(u, .3, 0); box('marblew', (q.x, q.y, TOP + .6), (.5, .5, 1.16), ang); urn(q.x, q.y, TOP + 1.18, .9)
    for u in loggia_cols:   # Tuscan columns before the loggia's piers, carrying a short entablature block
        q = P(u, .32, 0); box('marblew', (q.x, q.y, .1), (.62, .62, .2), ang)
        lathe('marblew', [(0, 0), (.26, 0), (.26, .08), (.21, .14)] + [(.21 - .035 * t * t, .14 + t * 3.4) for t in (0, .3, .6, 1)] + [(.2, 3.6), (.27, 3.7), (.3, 3.82), (0, 3.82)], (q.x, q.y, .2), 14)
        box('marblew', (q.x, q.y, 4.08), (.7, .7, .14), ang)
if CAP or VARIANT == 'neighbour':   # (23 Dec, Ian: "1-7") the neighbours' houses in the same classical dress
    PU = [4.5, 8.5, 12.0, 16.0, 19.5, 23.5]
    classical((-14, 0, 0), (1, 0, 0), (0, -1, 0), 28, PU, ped=(10.9, 17.1), loggia_cols=[9.05, 12.35, 15.65, 18.95])   # the garden front, Juliet's balcony in the middle bay
    classical((14, 26, 0), (-1, 0, 0), (0, 1, 0), 28, PU, ped=(10.9, 17.1))                                             # the street front, over the portal


# ================================================================ (21 Dec, Ian: "then work on the great hall") THE GREAT HALL, stage 2:
# Act I, Scene 5, "A hall in Capulet's house" - the feast, the masquers, the dance where Romeo first sees Juliet. On the piano
# nobile over the street, the whole length of the street block (27 x 7 m) and open through two storeys (4.4 to 12.4 m), reached
# by an open stone stair from the courtyard, Veronese fashion. Marble floor, oak dado, painted frieze, coffered ceiling, the great
# fireplace ("quench the fire, the room is grown too hot"), the musicians' gallery, the tables turned up along the wall ("turn
# the tables up"), torches on the walls and candle wheels overhead ("she doth teach the torches to burn bright")
HALL_LIGHTS = []
if CAP:
    HX0, HX1, HY0, HY1, HZ, HT = -13.5, 13.5, 18.5, 25.5, P1, TOP - .2
    box('marble', (0, 22, HZ + .012), (27, 7, .02), faces=('pz',))
    # the oak dado round the walls (broken at the door), the painted frieze above the windows
    for (a, b) in ((-13.5, 3.2), (4.8, 13.5)): box('oak', ((a + b) / 2, HY0 + .03, HZ + .45), (b - a, .06, .9)); box('stone', ((a + b) / 2, HY0 + .07, HZ + .92), (b - a, .1, .06))
    box('oak', (0, HY1 - .03, HZ + .45), (27, .06, .9)); box('stone', (0, HY1 - .07, HZ + .92), (27, .1, .06))
    for x in (HX0 + .03, HX1 - .03): box('oak', (x, 22, HZ + .45), (.06, 7, .9))
    for y, f in ((HY0 + .02, 'py'), (HY1 - .02, 'ny')): box('fresco', (0, y, HZ + 4.3), (27, .02, 1.1), faces=(f,))
    for x, f in ((HX0 + .02, 'px'), (HX1 - .02, 'nx')): box('fresco', (x, 22, HZ + 4.3), (.02, 7, 1.1), faces=(f,))
    # the coffered ceiling: oak beams across and along, painted panels between
    box('fresco', (0, 22, HT + .05), (27, 7, .02), faces=('nz',))
    for k in range(13): box('oak', (HX0 + 1.0 + k * 2.08, 22, HT - .17), (.32, 7, .34))
    for y in (19.9, 24.1): box('oak', (0, y, HT - .14), (27, .26, .28))
    box('stone', (0, HY0 + .15, HT - .35), (27, .3, .3)); box('stone', (0, HY1 - .15, HT - .35), (27, .3, .3))
    # the great fireplace on the west wall: jambs, a carved lintel, a hooded chimney-breast up to the frieze, a fire on the dogs
    FX = HX0 + .02
    for y in (20.6, 23.4): box('stone', (FX + .3, y, HZ + .95), (.6, .5, 1.9)); box('stone', (FX + .45, y, HZ + 1.95), (.9, .65, .12))
    box('stone', (FX + .45, 22, HZ + 2.3), (.9, 3.6, .6)); box('stone', (FX + .62, 22, HZ + 2.68), (.6, 3.8, .16))
    prism('stone', [(20.2, 0), (23.8, 0), (23.2, 3.0), (20.8, 3.0)], (FX, 0, HZ + 2.76), (0, 1, 0), (0, 0, 1), -.55)
    box('ashlar', (FX + .12, 22, HZ + 1.0), (.1, 2.3, 1.95)); box('stone', (FX + .3, 22, HZ + .06), (.6, 2.3, .12))
    for y in (21.5, 22.5): cyl('iron', (FX + .35, y, HZ + .1), .04, .35, 6)
    for k in range(3): o_ = cyl('bark', (FX + .3, 21.4 + k * .6, HZ + .32), .09, .6, 7)
    for k in range(9): box('flame', (FX + .3 + random.uniform(-.1, .1), 21.3 + k * .17, HZ + .55 + random.uniform(0, .25)), (.12, .1, .35 + random.uniform(0, .3)), random.uniform(0, 3))
    HALL_LIGHTS.append(((FX + .8, 22, HZ + .9), 600, (1.0, .55, .2)))
    # the musicians' gallery across the east end: an oak loft on brackets with a turned balustrade; stools, stands, a lute and a viol
    GX = HX1 - 2.4; GZ = HZ + 3.6
    box('oak', ((GX + HX1) / 2, 22, GZ), (HX1 - GX, 7, .16)); box('oak', (GX + .05, 22, GZ - .25), (.12, 7, .35))
    for y in (19.2, 22, 24.8): prism('oak', [(0, 0), (1.2, 0), (0, -1.0)], (HX1, y - .1, GZ - .08), (-1, 0, 0), (0, 0, 1), .2)
    for k in range(29): lathe('oak', [(0, 0), (.05, .02), (.035, .25), (.06, .45), (.035, .7), (.05, .82), (0, .84)], (GX + .06, 18.65 + k * .24, GZ + .08), 6)
    box('oak', (GX + .06, 22, GZ + .95), (.12, 7, .08))
    for (y, ins) in ((19.4, 'lute'), (21.0, 'viol'), (22.8, 'lute'), (24.4, 'drum')):
        x_ = GX + 1.2; box('oak', (x_, y, GZ + .3), (.4, .4, .04)); [box('oak', (x_ + dx, y + dy, GZ + .15), (.04, .04, .3)) for dx in (-.16, .16) for dy in (-.16, .16)]
        cyl('iron', (x_ - .55, y, GZ + .08), .012, 1.0, 5); box('oak', (x_ - .55, y, GZ + 1.1), (.04, .45, .3), 0)
        if ins == 'lute': lathe('oak', [(0, 0), (.16, .05), (.2, .18), (.14, .32), (.02, .38), (0, .38)], (x_ + .1, y + .1, GZ + .36), 10); box('oak', (x_ + .1, y + .1, GZ + .95), (.05, .05, .5))
        elif ins == 'viol': lathe('oak', [(0, 0), (.17, .05), (.13, .22), (.18, .4), (.1, .58), (0, .6)], (x_ + .25, y, GZ + .1), 10); box('oak', (x_ + .25, y, GZ + 1.0), (.05, .05, .6))
        else: cyl('oak', (x_ + .3, y, GZ + .08), .22, .32, 12); cyl('linen', (x_ + .3, y, GZ + .4), .21, .01, 12)
    # the tables turned up along the courtyard wall: linen, pewter, candles, bread and fruit; benches along the street wall
    for (a, b) in ((-11.0, -1.6), (5.6, 11.0)):
        L_ = b - a; cx_ = (a + b) / 2; y_ = HY0 + .75
        box('oak', (cx_, y_, HZ + .76), (L_, .9, .05)); box('linen', (cx_, y_ - .02, HZ + .79), (L_ + .1, .96, .01)); box('linen', (cx_, y_ - .49, HZ + .62), (L_ + .1, .01, .34))
        for x_ in (a + .4, cx_, b - .4): box('oak', (x_, y_, HZ + .38), (.08, .7, .76))
        for k in range(int(L_ / .9)):
            x_ = a + .45 + k * .9; lathe('pewter', [(0, 0), (.13, .005), (.14, .02), (0, .02)], (x_, y_ - .2, HZ + .8), 10)
            if k % 2 == 0: lathe('pot', [(0, 0), (.07, .02), (.09, .12), (.05, .22), (.04, .3), (0, .3)], (x_, y_ + .2, HZ + .8), 8)
            if k % 3 == 1:
                lathe('pewter', [(0, 0), (.07, .01), (.02, .05), (.015, .2), (.04, .22), (0, .22)], (x_ + .2, y_ + .15, HZ + .8), 8); cyl('linen', (x_ + .2, y_ + .15, HZ + 1.02), .012, .2, 6); box('flame', (x_ + .2, y_ + .15, HZ + 1.27), (.02, .02, .05))
            if k % 3 == 2: lathe('straw', [(0, 0), (.12, .03), (.11, .08), (0, .1)], (x_, y_ + .05, HZ + .8), 8); [lathe('orange', [(0, -.035), (.035, 0), (0, .035)], (x_ + random.uniform(-.1, .1), y_ + .3 + random.uniform(-.05, .05), HZ + .85), 6) for _ in range(3)]
    for (a, b) in ((-12.5, -4.5), (-2.5, 2.5), (4.5, 12.5)): box('oak', ((a + b) / 2, HY1 - .4, HZ + .45), (b - a, .4, .06)); [box('oak', (x_, HY1 - .4, HZ + .22), (.06, .35, .44)) for x_ in (a + .2, b - .2)]
    # Capulet's chair and his cousin's by the fire ("Nay, sit, nay, sit, good cousin Capulet")
    for y in (20.2, 23.8):
        x_ = FX + 2.1; box('oak', (x_, y, HZ + .48), (.55, .55, .06)); box('oak', (x_ - .25, y, HZ + 1.15), (.06, .6, 1.4)); [box('oak', (x_ + dx, y + dy, HZ + .24), (.05, .05, .48)) for dx in (-.24, .24) for dy in (-.24, .24)]
        box('fruit', (x_, y, HZ + .52), (.5, .5, .04)); lathe('oak', [(0, 0), (.05, .05), (0, .12)], (x_ - .25, y - .27, HZ + 1.85), 6); lathe('oak', [(0, 0), (.05, .05), (0, .12)], (x_ - .25, y + .27, HZ + 1.85), 6)
    # the tapestry between the street windows, facing the door
    box('tapestry', (0, HY1 - .04, HZ + 2.6), (5.2, .03, 3.4), faces=('ny',)); box('iron', (0, HY1 - .1, HZ + 4.35), (5.6, .04, .04))
    # torches in iron sconces between the windows, both long walls
    for (y, sgn) in ((HY0, 1), (HY1, -1)):
        for x in (-9.5, -5.5, 5.5, 9.5) if sgn > 0 else (-9.5, -5.5, 5.5, 9.5):
            yy = y + sgn * .22; box('iron', (x, y + sgn * .1, HZ + 2.3), (.06, .2, .06)); lathe('iron', [(0, 0), (.04, .02), (.08, .22), (0, .22)], (x, yy, HZ + 2.3), 6)
            cyl('bark', (x, yy, HZ + 2.45), .03, .3, 5); box('flame', (x, yy, HZ + 2.86), (.08, .08, .22), .4)
            HALL_LIGHTS.append(((x, yy + sgn * .3, HZ + 2.9), 60, (1.0, .6, .25)))
    # three candle wheels hung from the beams
    for cx_ in (-7.0, 0.0, 7.0):
        cz = HZ + 5.4; R_ = 1.0
        for k in range(24): a = k / 24 * 2 * math.pi; box('iron', (cx_ + R_ * math.cos(a), 22 + R_ * math.sin(a), cz), (.28, .05, .05), a + math.pi / 2)
        cyl('iron', (cx_, 22, cz), .015, HT - cz - .3, 4)
        for k in range(12):
            a = k / 12 * 2 * math.pi; x_, y_ = cx_ + R_ * math.cos(a), 22 + R_ * math.sin(a); cyl('linen', (x_, y_, cz + .03), .02, .22, 5); box('flame', (x_, y_, cz + .3), (.025, .025, .06))
        HALL_LIGHTS.append(((cx_, 22, cz + .2), 260, (1.0, .7, .35)))
    # the open stair in the courtyard, up to the hall door: twenty-eight stone steps on a wall, a balustrade, a landing
    LX0, LX1 = 2.5, 5.5; SW0, SW1 = 16.3, 18.0; NST = 28; RUN = 7.0 / NST
    box('stone', ((LX0 + LX1) / 2, (SW0 + SW1) / 2, P1 / 2), (LX1 - LX0, SW1 - SW0, P1))
    for k in range(NST):
        x0_ = LX1 + k * RUN; h_ = P1 - (k + 1) * P1 / NST; box('stone', (x0_ + RUN / 2, (SW0 + SW1) / 2, h_ / 2 + .001), (RUN, SW1 - SW0, h_ + .002))
    for k in range(NST // 2):
        x_ = LX1 + k * RUN * 2 + RUN; z_ = P1 - (k * 2 + 1) * P1 / NST; lathe('stone', [(0, 0), (.06, .02), (.045, .3), (.075, .55), (.045, .8), (.055, .9), (0, .9)], (x_, SW0 + .1, z_), 6)
    rl = Vector((7.0, 0, -P1)); ln_ = rl.length; ux_ = rl / ln_; uy_ = Vector((-ux_.z, 0, ux_.x))   # the sloping handrail
    prism('stone', [(0, 0), (ln_, 0), (ln_, .1), (0, .1)], (LX1, SW0 + .18, P1 + .9), tuple(ux_), tuple(uy_), .16)
    for x_ in (LX0 + .2, LX0 + 1.2, LX0 + 2.2): lathe('stone', [(0, 0), (.06, .02), (.045, .3), (.075, .55), (.045, .8), (.055, .9), (0, .9)], (x_, SW0 + .1, P1), 6)
    box('stone', ((LX0 + LX1) / 2, SW0 + .1, P1 + .92), (LX1 - LX0, .16, .08))
# ---- roofs: hipped over the street and garden blocks, gabled over the wings; terracotta, eaves overhang .9
def hip(x0, x1, y0, y1, z, rise, ov=.9):
    x0, x1, y0, y1 = x0 - ov, x1 + ov, y0 - ov, y1 + ov; w, h = x1 - x0, y1 - y0
    if w >= h: r = h / 2; a, b = (x0 + r, (y0 + y1) / 2, z + rise), (x1 - r, (y0 + y1) / 2, z + rise)
    else: r = w / 2; a, b = ((x0 + x1) / 2, y0 + r, z + rise), ((x0 + x1) / 2, y1 - r, z + rise)
    c00, c10, c11, c01 = (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)
    if w >= h:
        quad('roof', [c00, c10, b, a]); quad('roof', [c11, c01, a, b]); quad('roof', [c10, c11, b]); quad('roof', [c01, c00, a])
    else:
        quad('roof', [c10, c11, b, a]); quad('roof', [c01, c00, a, b]); quad('roof', [c00, c10, a]); quad('roof', [c11, c01, b])
    box('plaster', ((x0 + x1) / 2, (y0 + y1) / 2, z - .02), (w, h, .04), faces=('nz',))
hip(-14, 14, 18, 26, TOP, 3.2); hip(-14, 14, 0, 8, TOP, 3.2)
def gable(x0, x1, y0, y1, z, rise, ov=.9):
    x0, x1 = x0 - ov, x1 + ov; xm = (x0 + x1) / 2
    quad('roof', [(x0, y0, z), (xm, y0, z + rise), (xm, y1, z + rise), (x0, y1, z)], flip=True)
    quad('roof', [(x1, y0, z), (x1, y1, z), (xm, y1, z + rise), (xm, y0, z + rise)], flip=True)
gable(-14, -6, 7, 19, TOP, 2.8)
# chimneys: tall Veronese stacks with flared tops
for (x, y) in [(-9, 23), (9, 23), (-9, 3), (9, 4), (-11, 12)]:
    box('plaster', (x, y, TOP + 2.6), (.9, .9, 3.6)); cyl('brick', (x, y, TOP + 4.4), .4, .8, 10, r2=.7); box('stone', (x, y, TOP + 5.25), (1.2, 1.2, .1))

if CAP:
    # ---- Juliet's balcony: a stone slab on three carved brackets, a balustrade, over the centre arch of the loggia
    BX, BY, BZ = 14 - 14, 0, P1     # centre on the garden front (x = 0)
    box('stone', (BX, BY - .62, BZ), (2.8, 1.25, .22))
    box('stone', (BX, BY - 1.2, BZ + 1.02), (2.8, .14, .1)); [box('stone', (BX + sx, BY - .65, BZ + 1.02), (.12, 1.2, .1)) for sx in (-1.38, 1.38)]
    for i in range(11): lathe('stone', [(.045, 0), (.06, .12), (.035, .3), (.075, .55), (.04, .8), (.05, .9)], (BX - 1.25 + i * .25, BY - 1.2, BZ + .11), 8)
    for sx in (-1.3, 1.3):
        for i in range(4): lathe('stone', [(.045, 0), (.06, .12), (.035, .3), (.075, .55), (.04, .8), (.05, .9)], (BX + sx, BY - .3 - i * .25, BZ + .11), 8)
    for sx in (-1, 0, 1):
        prism('stone', [(0, 0), (.75, 0), (.75, .15), (.1, -.6), (0, -.6)], (BX + sx - .11, BY - .02, BZ - .11), (0, -1, 0), (0, 0, 1), .22)

    # (21 Dec, Ian: "some ivy around the columns climbing up to the balcony") real scanned ivy: layered cards on the faces of
    # the two piers under the balcony, wrapping their sides, climbing the balcony's ends and spilling over its rail; woody stems at the foot
    def ivy_card(c, ux, uy, w, h, u0=None, v0=None):
        b = bm('ivy'); u0 = random.random() if u0 is None else u0; v0 = random.random() if v0 is None else v0
        c, ux, uy = Vector(c), Vector(ux).normalized(), Vector(uy).normalized()
        vs = [b.verts.new(c - ux * w / 2), b.verts.new(c + ux * w / 2), b.verts.new(c + ux * w / 2 + uy * h), b.verts.new(c - ux * w / 2 + uy * h)]
        f = b.faces.new(vs); f.smooth = False
        IVY_UV.append((f, [(u0, v0), (u0 + w / 1.1, v0), (u0 + w / 1.1, v0 + h / 1.1), (u0, v0 + h / 1.1)]))
    IVY_UV = []
    for px in (-1.65, 1.65):
        for layer in range(7):   # the pier's face, seven layers a few cm apart so the ivy has body
            y = -.03 - layer * .035; wob = random.uniform(-.2, .2)
            ivy_card((px + wob, y, 0), (1, 0, 0), (0, 0, 1), 1.15 - layer * .08, 4.6 - layer * .25)
        for k in range(10):      # leafy clumps standing off the wall, turned a little, so it reads as a mass and not a painting
            a_ = random.uniform(-.6, .6); z_ = random.uniform(.2, 4.0)
            ivy_card((px + random.uniform(-.4, .4), -.12 - random.uniform(0, .15), z_), (math.cos(a_), math.sin(a_), 0), (0, 0, 1), .6, .7)
        for sd in (-1, 1):       # round the pier's sides into the arches
            ivy_card((px + sd * .36, -.02 + .2, .1), (0, 1, 0), (0, 0, 1), .5, 3.2 + random.uniform(-.4, .3))
        # up the end of the balcony, from the pier's head to the rail
        ex = 1.42 * (1 if px > 0 else -1)
        ivy_card((ex + (.03 if px > 0 else -.03), -.62, 3.7), (0, 1, 0), (0, 0, 1), 1.3, 1.5)
        ivy_card((px * .92, -.05, 3.9), (1, 0, 0), (0, 0, 1), 1.4, .9)
        # woody stems, rooted in the bed at the pier's foot
        for k in range(3):
            p = Vector((px + random.uniform(-.25, .25), -.12, 0))
            for seg in range(7):
                q = p + Vector((random.uniform(-.2, .2), random.uniform(-.02, .02), .6))
                d = q - p; cyl('bark', tuple(p), .035 - seg * .004, d.length, 5); p = q
    # over the rail and hanging down the slab's face
    for x0 in (-1.2, -.7, -.35, .5, .85, 1.15):
        for layer in range(2): ivy_card((x0, -1.31 - layer * .04, 3.4 + random.uniform(-.2, .15)), (1, 0, 0), (0, 0, 1), .6 + random.uniform(0, .3), 1.5)
    for px in (-1.42, 1.42):
        for layer in range(3): ivy_card((px + (.03 + layer * .04) * (1 if px > 0 else -1), -.62, 3.5 + layer * .1), (0, 1, 0), (0, 0, 1), 1.3, 1.7)
    # a bed of ivy and earth at each pier's foot
    for px in (-1.65, 1.65): box('gravel', (px, -.5, .04), (1.4, .9, .08))
# ================================================================ THE ORCHARD
def shrub(x, y, r=.38, h=.8):
    b = bm('leaves')
    for k in range(60):
        c = Vector((x + random.gauss(0, r * .55), y + random.gauss(0, r * .55), max(.08, random.gauss(h * .55, h * .22))))
        a = random.uniform(0, math.pi); s = random.uniform(.08, .12)
        ux = Vector((math.cos(a), math.sin(a), 0)) * s; uz = Vector((random.uniform(-.5, .5), random.uniform(-.5, .5), 1)).normalized() * s
        b.faces.new([b.verts.new(c - ux - uz), b.verts.new(c + ux - uz), b.verts.new(c + ux + uz), b.verts.new(c - ux + uz)])
def ground(mat, x0, x1, y0, y1, z=0):
    quad(mat, [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)])
# walls: brick, 3.4 m, a stone coping; a gate in the east wall
WH = 3.4
def gwall(p0, d, nrm, length, ops=()):
    wall('brick', p0, d, nrm, length, 0, WH, .45, ops)
    p0, d, nrm = Vector(p0), Vector(d), Vector(nrm); mid = p0 + d * (length / 2) - nrm * .225
    box('stone', (mid.x, mid.y, WH + .06), (length + .1 if abs(d.x) > .5 else .62, .62 if abs(d.x) > .5 else length + .1, .12))
gwall((-14, -30, 0), (1, 0, 0), (0, -1, 0), 28)
gwall((-14, 0, 0), (0, -1, 0), (-1, 0, 0), 30)
gwall((14, -30, 0), (0, 1, 0), (1, 0, 0), 30, [(19, 21, 0, 2.4, True)])
# the lane (Act II Scene I): cobbled, between the orchard wall and a neighbour's wall
ground('limestone', -19.5, -14.45, -34, 26)    # the lane (21 Dec: the street in front is the city's own now, Via Cappello)
wall('plaster', (-19.5, 30, 0), (0, -1, 0), (1, 0, 0), 64, 0, 7.5, .5, [(10, 11.5, 2.5, 4.5), (30, 31.5, 2.5, 4.5), (48, 49.5, 2.5, 4.5)], base_mat='ashlar', base_h=1.0)
# (21 Dec) the houses across the street are the quarter's own estates now: no wall drawn opposite
# garden ground: lawn quarters, gravel paths, a terrace along the house
ground('limestone', -13.55, 13.55, -3, 0, .03)
ground('gravel', -1.2, 1.2, -29.55, -3, .02); ground('gravel', -13.55, 13.55, -16.2, -13.8, .021)
IN_ = 1.2 if CAP else 3.9   # the neighbours' beds stand back from the pool deck
XE = 10.05 if CAP else 13.55   # (23 Dec) the Capulets' lawns stop at the colonnades
for (x0, x1, y0, y1) in [(-XE, -IN_, -13.8, -3), (IN_, XE, -13.8, -3), (-XE, -IN_, -29.55, -16.2), (IN_, XE, -29.55, -16.2)]:
    ground('grass', x0, x1, y0, y1, .01)
    # low box hedges edging each quarter, an Italian parterre
    for (a, b, c, e) in [(x0 + .3, x1 - .3, y0 + .3, y0 + .7), (x0 + .3, x1 - .3, y1 - .7, y1 - .3), (x0 + .3, x0 + .7, y0 + .7, y1 - .7), (x1 - .7, x1 - .3, y0 + .7, y1 - .7)]:
        box('hedge', ((a + b) / 2, (c + e) / 2, .3), (b - a, e - c, .6))
    # roses inside the hedges
    for k in range(int((x1 - x0) / 1.4)):
        for yy in (y0 + 1.3, y1 - 1.3):
            x = x0 + 1.2 + k * 1.4
            if x < x1 - 1: shrub(x, yy); [lathe('rose', [(0, 0), (.06, .03), (.05, .08), (0, .09)], (x + random.uniform(-.3, .3), yy + random.uniform(-.3, .3), .6 + random.uniform(0, .2)), 6) for _ in range(5)]
ground('pave', -13.55, -14.45, -34, 30, 0)
ground('meadow', -60, 60, -60, -30.45, -.01)   # beyond the south wall (a neighbour's orchard, seen over the wall)
# the fountain at the crossing: an octagonal basin, a column, a bowl
if CAP:
    # (23 Dec, Ian: "1-7") a grander fountain: a three-tiered marble fountain in an octagonal basin with a moulded rim, water
    # standing in each bowl and falling in veils from the two upper bowls into the ones below, a pine-cone finial on top
    FX, FY = 0, -15
    lathe('marblew', [(2.35, 0), (2.4, .1), (2.4, .5), (2.5, .58), (2.5, .66), (2.2, .66), (2.12, .58), (2.1, .15)], (FX, FY, 0), 8); lathe('water', [(2.12, .5), (0, .5)], (FX, FY, 0), 8)
    lathe('marblew', [(.5, 0), (.42, .3), (.3, .5), (.26, 1.1), (.34, 1.2), (1.2, 1.3), (1.32, 1.42), (1.3, 1.52), (.3, 1.4), (.2, 1.5)], (FX, FY, 0), 18)   # the lower bowl on its baluster
    lathe('water', [(1.22, 1.47), (0, 1.47)], (FX, FY, 0), 18)
    lathe('marblew', [(.2, 1.5), (.14, 1.9), (.18, 2.2), (.7, 2.3), (.78, 2.4), (.76, 2.48), (.18, 2.4), (.12, 2.5)], (FX, FY, 0), 16)   # the middle bowl
    lathe('water', [(.7, 2.44), (0, 2.44)], (FX, FY, 0), 16)
    lathe('marblew', [(.12, 2.5), (.09, 2.85), (.12, 3.0), (.36, 3.08), (.4, 3.16), (.1, 3.14), (.16, 3.3), (.12, 3.5), (.05, 3.62), (0, 3.66)], (FX, FY, 0), 14)   # the top cup and its pine cone
    lathe('water', [(.36, 3.13), (0, 3.13)], (FX, FY, 0), 14)   # water standing in the top cup (the falling water is the game's: the veils read as a solid cone)
else:   # (21 Dec, Ian: "add some swimming pools, this is a nice neighbourhood") the neighbours swim: a raised pool on the garden's axis
    PX, PY0, PY1, PZ = 2.2, -23.0, -7.0, .45
    ground('limestone', -3.8, 3.8, PY0 - 1.4, PY1 + 1.4, .03)                       # the deck
    for (cx_, cy_, sx_, sy_) in [(0, PY0 - .2, 2 * PX + .8, .4), (0, PY1 + .2, 2 * PX + .8, .4), (-PX - .2, (PY0 + PY1) / 2, .4, PY1 - PY0), (PX + .2, (PY0 + PY1) / 2, .4, PY1 - PY0)]:
        box('stone', (cx_, cy_, PZ / 2), (sx_, sy_, PZ)); box('stone', (cx_, cy_, PZ + .04), (sx_ + .12, sy_ + .12, .08))
    box('pooltile', (0, (PY0 + PY1) / 2, .2), (2 * PX, PY1 - PY0, .04), faces=('pz',))
    for (cx_, cy_, sx_, sy_, f_) in [(0, PY0 + .01, 2 * PX, .02, 'py'), (0, PY1 - .01, 2 * PX, .02, 'ny'), (-PX + .01, (PY0 + PY1) / 2, .02, PY1 - PY0, 'px'), (PX - .01, (PY0 + PY1) / 2, .02, PY1 - PY0, 'nx')]:
        box('pooltile', (cx_, cy_, .3), (sx_, sy_, .2), faces=(f_,))
    quad('poolwater', [(-PX, PY0, PZ - .06), (PX, PY0, PZ - .06), (PX, PY1, PZ - .06), (-PX, PY1, PZ - .06)])
    for k in range(3): box('stone', (0, PY1 + .55 + k * .35, .08 + k * .12), (1.6, .35, .16 + k * .24))          # steps up to the rim at the house end
    for sx in (-1, 1):                                                                  # two loungers on the deck
        x = sx * 4.6; box('oak', (x, -15, .3), (.7, 1.9, .06)); box('oak', (x, -15.75, .55), (.7, .5, .06), 0); [box('oak', (x + dx, -15 + dy, .15), (.06, .06, .3)) for dx in (-.3, .3) for dy in (-.85, .85)]
POOL_POTS = [] if CAP else [(-3.4, -6.0), (3.4, -6.0), (-3.4, -24.0), (3.4, -24.0)]   # planted once orange_tree is defined, below
# stone benches facing the fountain
for (x, y, r) in ([(3.6, -15, math.pi / 2), (-3.6, -15, math.pi / 2)] if CAP else []):
    box('stone', (x, y, .45), (.5, 2.2, .1), r); box('stone', (x, y - .8, .22), (.4, .3, .44), r); box('stone', (x, y + .8, .22), (.4, .3, .44), r)

# ---- trees: a cypress (a flame of foliage on a straight trunk); a fruit tree (bark limbs, leaf cards)
def cypress(x, y, h):
    # a flame of dense dark foliage: a smooth spindle for the shadowed core, covered in small leaf cards on its skin
    cyl('bark', (x, y, 0), .14, 1.2, 8)
    prof = lambda z: (.55 + .25 * (z / (h * .3)) if z < h * .3 else .8 * math.sqrt(max(0, 1 - ((z - h * .3) / (h * .72)) ** 2)) + .05)
    lathe('cypress', [(0, .8)] + [(prof(z) * .78, z) for z in [1.0 + k * (h - 1.2) / 10 for k in range(11)]] + [(0, h)], (x, y, 0), 16, .05)
    b = bm('cyleaf')
    for k in range(700):
        z = random.uniform(1.0, h * .97); a = random.uniform(0, 2 * math.pi); rr = prof(z) * random.uniform(.85, 1.05)
        c = Vector((x + rr * math.cos(a), y + rr * math.sin(a), z)); s_ = random.uniform(.12, .2)
        ux = Vector((-math.sin(a), math.cos(a), 0)) * s_; uz = Vector((random.uniform(-.3, .3), random.uniform(-.3, .3), 1)).normalized() * s_ * 1.4
        b.faces.new([b.verts.new(c - ux - uz), b.verts.new(c + ux - uz), b.verts.new(c + ux + uz), b.verts.new(c - ux + uz)])
def limb(p, dirv, length, r, depth, leaves):
    q = p + dirv * length
    seg = 6; b = bm('bark'); up = dirv.orthogonal().normalized(); side = dirv.cross(up).normalized()
    ring0 = [b.verts.new(p + (up * math.cos(t) + side * math.sin(t)) * r) for t in [i / seg * 2 * math.pi for i in range(seg)]]
    ring1 = [b.verts.new(q + (up * math.cos(t) + side * math.sin(t)) * r * .7) for t in [i / seg * 2 * math.pi for i in range(seg)]]
    for i in range(seg): j = (i + 1) % seg; b.faces.new([ring0[i], ring0[j], ring1[j], ring1[i]])
    if depth == 0: leaves.append(q); return
    for k in range(3 if depth > 2 else 2):
        nd = (dirv + Vector((random.uniform(-1.1, 1.1), random.uniform(-1.1, 1.1), random.uniform(.0, .6)))).normalized()
        limb(q, nd, length * .68, r * .6, depth - 1, leaves)
def fruit_tree(x, y, h, fruit=True, slim=1.0, dense=1.0):   # dense: shade trees in the public gardens carry more, bigger leaves
    leaves = []; limb(Vector((x, y, 0)), Vector((0, 0, 1)), h * .32, .09 * slim, 4, leaves)
    b = bm('leaves')
    for q in leaves:
        for k in range(int(48 * dense)):   # leaf cards: small quads, each carrying the scan's two leaves, scattered round each twig end
            c = q + Vector((random.gauss(0, .45), random.gauss(0, .45), random.gauss(.1, .35))) * slim * (1 + (dense - 1) * .5)
            a = random.uniform(0, math.pi); s = random.uniform(.1, .15) * (1 + (dense - 1) * .6)
            ux = Vector((math.cos(a), math.sin(a), 0)) * s; uz = Vector((random.uniform(-.3, .3), random.uniform(-.3, .3), 1)).normalized() * s
            vs = [b.verts.new(c - ux - uz), b.verts.new(c + ux - uz), b.verts.new(c + ux + uz), b.verts.new(c - ux + uz)]; f = b.faces.new(vs)
            f.material_index = 0
        if fruit:
            for k in range(2):
                c = q + Vector((random.uniform(-.6, .6), random.uniform(-.6, .6), random.uniform(-.5, .2)))
                lathe('fruit', [(0, -.04), (.04, -.03), (.045, 0), (.04, .03), (.015, .045), (0, .05)], tuple(c), 8)
def lite_tree(x, y, h):   # a shade tree for the commons: a trunk, three limbs, a crown of big leaf cards (light for the 2014 iMac)
    cyl('bark', (x, y, 0), .16, h * .45, 7, r2=.11)
    for k in range(3):
        a = k * 2.1 + random.uniform(-.3, .3); d = Vector((math.cos(a) * .5, math.sin(a) * .5, 1)).normalized()
        limb(Vector((x, y, h * .42)), d, h * .25, .08, 0, [])
    b = bm('leaves'); cz = h * .7; R_ = h * .32
    for k in range(110):
        v = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, .8))).normalized() * R_ * random.uniform(.55, 1.0)
        c = Vector((x, y, cz)) + Vector((v.x * 1.1, v.y * 1.1, v.z * .75)); a = random.uniform(0, math.pi); s_ = random.uniform(.35, .5)
        ux = Vector((math.cos(a), math.sin(a), 0)) * s_; uz = Vector((random.uniform(-.4, .4), random.uniform(-.4, .4), 1)).normalized() * s_
        b.faces.new([b.verts.new(c - ux - uz), b.verts.new(c + ux - uz), b.verts.new(c + ux + uz), b.verts.new(c - ux + uz)])
    lathe('hedge', [(0, cz - R_ * .5), (R_ * .7, cz - R_ * .3), (R_ * .8, cz), (R_ * .6, cz + R_ * .4), (0, cz + R_ * .55)], (x, y, 0), 9, .15)   # the crown's shaded heart
# Juliet's pomegranate ("nightly she sings on yon pomegranate tree", III.5) below and to the left of her balcony
if CAP: fruit_tree(-4.2, -6.5, 4.6, fruit=True, slim=.85)
# fruit trees in the lawn quarters
for (x, y) in [(-7.5, -9), (7.5, -9), (-7.5, -22.5), (7.5, -22.5)]: fruit_tree(x, y, 4.2, fruit=random.random() < .5)

# (23 Dec, Ian: "a marble column walkway in the back yard") the Capulets' orchard colonnades: along both side walls a covered
# walk of white marble, eleven Ionic columns on each side carrying an entablature, a coffered ceiling back to the wall (faced in
# plaster to the roof), a marble floor, and on the roof a terrace behind a balustrade; the east one opens on the garden gate
def ionic(x, y, h=4.0, r=.21):
    lathe('marblew', [(0, 0), (r * 1.5, 0), (r * 1.5, .1), (r * 1.28, .15), (r * 1.34, .22), (r * 1.06, .3)] + [(r * (1.0 - .13 * t ** 1.6), .3 + t * (h - .78)) for t in (0, .2, .4, .6, .8, 1)] + [(r * .9, h - .44), (r * 1.08, h - .4), (r * 1.18, h - .32), (0, h - .32)], (x, y, 0), 14)
    box('marblew', (x, y, h - .25), (r * 3.0, r * 2.6, .14)); box('marblew', (x, y, h - .08), (r * 3.4, r * 3.4, .16))
    for sd in (-1, 1): cyl('marblew', (x + sd * r * 1.35, y - r * 1.25, h - .42), .085, .2, 10); cyl('marblew', (x + sd * r * 1.35, y + r * 1.05, h - .42), .085, .2, 10)
if CAP:
    H_, YS = 4.0, [-28.0 + k * 2.4 for k in range(11)]
    for s_ in (-1, 1):
        X = s_ * 10.5; XW = s_ * 13.55; xc = (X + XW) / 2; wd = abs(XW - X) + .5
        box('floortile', (s_ * 12.0, -16.25, .035), (3.4, 26.6, .07))                                  # the floor
        for y in YS: box('marblew', (X, y, .1), (.7, .7, .2)); ionic(X, y + 0, H_)                  # the columns on their plinths
        box('marblew', (X, -16.0, H_ + .22), (.62, 25.4, .44))                                         # architrave
        box('stone', (X, -16.0, H_ + .62), (.56, 25.4, .36))                                          # frieze
        box('marblew', (X, -16.0, H_ + .88), (.86, 25.8, .18))                                         # cornice
        box('marblew', (xc, -16.0, H_ + .94), (wd, 25.8, .14))                                         # the roof slab
        for k in range(12): box('marblew', (xc, -27.0 + k * 2.4 - 1.2 + 1.2, H_ + .78), (wd - .3, .12, .2))   # coffering beams under it
        for (y0, y1) in ([(-29.55, -3.0)] if s_ < 0 else [(-29.55, -11.2), (-8.8, -3.0)]):          # the back wall faced in plaster up to the roof
            box('plaster', (s_ * 13.5, (y0 + y1) / 2, (H_ + .9) / 2), (.12, y1 - y0, H_ + .9))
            box('stone', (s_ * 13.78, (y0 + y1) / 2, (3.4 + H_ + .9) / 2), (.5, y1 - y0, H_ + .9 - 3.4))   # the wall carried up behind it
        Pb = lambda u, t, z, s_=s_: Vector((s_ * 10.5 - s_ * t * 0, -29.0 + u, z))
        balustrade(Pb, math.pi / 2, .4, 25.6, H_ + 1.01, 0)                                          # the roof terrace's balustrade
        for y in (YS[0], YS[5], YS[-1]): urn(X, y, H_ + 1.95, 1.0)
        for y in (YS[0] - .9, YS[-1] + .9): box('marblew', (X, y, (H_ + 1.0) / 2), (.9, .9, H_ + 1.0))   # square end piers
# cypresses along the side walls (the neighbours'; the Capulets have their colonnades) and the south wall
if not CAP:
    for y in range(-27, -3, 4): cypress(-12.6, y, 9 + random.uniform(-1, 1.5)); cypress(12.6, y, 9 + random.uniform(-1, 1.5))
for x in (-8, -4, 4, 8): cypress(x, -28.6, 8 + random.uniform(-1, 1))
# the well in the courtyard
WX = -3.6   # the well, off the axis so the way through from street to garden is clear
lathe('stone', [(1.0, 0), (1.0, .9), (.8, .9), (.8, .1)], (WX, 13, 0), 10); box('iron', (WX, 13, 2.2), (.06, 1.8, .06)); [box('iron', (WX, yy, 1.5), (.06, .06, 1.4)) for yy in (12.1, 13.9)]

# (21 Dec, Ian: "some orange trees in 10 gallon planters") ten-gallon terracotta pots (about 45 cm across, 40 high) with a garland
# band, each with a little standard orange: a clear stem and a round, dense, glossy crown hung with fruit
def orange_tree(x, y):
    lathe('pot', [(0, 0), (.16, 0), (.17, .02), (.21, .26), (.235, .27), (.235, .31), (.215, .32), (.225, .36), (.25, .37), (.25, .41), (.22, .41), (.2, .38), (0, .38)], (x, y, 0), 16)
    lathe('gravel', [(.2, .37), (0, .375)], (x, y, 0), 12)
    cyl('bark', (x, y, .37), .025, .85, 6, r2=.02)
    b = bm('citrus'); cz = 1.45 + random.uniform(-.06, .06)
    for k in range(150):
        v = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized() * .42 * random.uniform(.75, 1.0)
        c = Vector((x, y, cz)) + Vector((v.x, v.y, v.z * .9)); a = random.uniform(0, math.pi); s_ = random.uniform(.07, .1)
        ux = Vector((math.cos(a), math.sin(a), 0)) * s_; uz = Vector((random.uniform(-.5, .5), random.uniform(-.5, .5), 1)).normalized() * s_
        b.faces.new([b.verts.new(c - ux - uz), b.verts.new(c + ux - uz), b.verts.new(c + ux + uz), b.verts.new(c - ux + uz)])
    lathe('citrus' if False else 'hedge', [(0, cz - .36), (.3, cz - .2), (.34, cz), (.3, cz + .2), (0, cz + .34)], (x, y, 0), 10, .1)   # the dense shaded heart of the crown
    for k in range(14):
        v = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(-.3, 1))).normalized() * .4
        lathe('orange', [(0, -.035), (.028, -.025), (.036, 0), (.028, .025), (0, .035)], (x + v.x, y + v.y, cz + v.z * .85), 8)
# a row along the terrace in front of the loggia, and four round the fountain
for x in (-11, -8, -5, 5, 8, 11): orange_tree(x, -1.8)
for (x, y) in ([(-2.6, -12.4), (2.6, -12.4), (-2.6, -17.6), (2.6, -17.6)] if CAP else []): orange_tree(x, y)
for (x, y) in POOL_POTS: orange_tree(x, y)

# (21 Dec, Ian: "some statues in the garden") the household shrine: a stone aedicule against the south wall at the end of
# the main path, a round-headed niche between pilasters under a pediment, for the Madonna; plinths for the antique statues
NX, NY = 0, -29.55
box('stone', (NX, NY + .35, .5), (1.5, .7, 1.0))                       # the altar plinth
box('stone', (NX, NY + .72, 1.05), (1.7, .12, .1))
box('plaster', (NX, NY + .06, 2.3), (1.3, .12, 2.6))                   # the niche's back, washed blue-grey
for sx in (-.78, .78): box('stone', (NX + sx, NY + .16, 2.3), (.26, .3, 2.6))
prism('stone', [(-.92, 0), (.92, 0), (0, .55)], (NX, NY + .32, 3.62), (1, 0, 0), (0, 0, 1), -.3)
box('stone', (NX, NY + .17, 3.6), (1.84, .32, .12))
ring = [(.65 * math.cos(t), 3.0 + .65 * math.sin(t)) for t in [math.pi * k / 12 for k in range(13)]]
prism('stone', [(.65, 3.6), (-.65, 3.6)] + ring[::-1][::-1][12:0:-1][::-1][::-1] if False else [(.65, 3.6), (.65, 3.0)] + ring[1:12] + [(-.65, 3.0), (-.65, 3.6)], (NX, NY + .3, 0), (1, 0, 0), (0, 0, 1), -.24)
if CAP:
    STATUE_SPOTS = [(-3.0, -8.6, 0), (3.0, -8.6, 0), (-3.0, -21.4, 0), (3.0, -21.4, 0)]
    for (x, y, _) in STATUE_SPOTS:
        box('stone', (x, y, .55), (.8, .8, 1.1)); box('stone', (x, y, 1.12), (.95, .95, .08)); box('stone', (x, y, .05), (.95, .95, .1))

# ---------------------------------------------------------------- (23 Dec, Ian: "1-7") the rest of the Capulets' orchard:
# (1) arched niches in the colonnades' back walls, each with a marble figure, every other bay (the bays between are left plain
#     for the production's paintings, hung by the game); (3) lemon trees in pots along the colonnades, clipped topiary at the
#     corners of the paths, a pergola of vines over the far end of the main walk to the shrine; (4) the Capulet arms (Cappello:
#     a hat on a shield) in both pediments and over the street portal
NICHE_STATUES = []
def niche(s_, y):   # on the back wall at x = s_ * 13.44, facing in
    xw = s_ * 13.44; ux = (0, 1, 0) if s_ < 0 else (0, -1, 0); n = -s_
    box('stone', (xw + n * .05, y, .55), (.1, 1.5, 1.1)); box('stone', (xw + n * .3, y, 1.08), (.5, 1.2, .08))                # the plinth
    box('plaster', (xw + n * .02, y, 2.2), (.04, 1.1, 2.3))                                                                        # the niche's back
    for d in (-.66, .66): box('marblew', (xw + n * .1, y + d, 2.0), (.16, .24, 2.0))                                              # its pilasters
    o = (xw, y, 0); ring = [(.62 * math.cos(t), 3.05 + .62 * math.sin(t)) for t in [math.pi * k / 12 for k in range(13)]]
    pl = [(.78, 3.75), (.78, 3.05)] + ring[1:12] + [(-.78, 3.05), (-.78, 3.75)]
    if s_ > 0: pl = [(-a, b) for (a, b) in pl][::-1]
    prism('marblew', pl, (xw, y, 0), ux, (0, 0, 1), .2)                                                                          # the arch
    NICHE_STATUES.append((xw + n * .3, y, 1.12, math.pi / 2 if s_ < 0 else -math.pi / 2))
if CAP:
    for s_ in (-1, 1):
        for k in range(10):
            yb = -26.8 + k * 2.4
            if s_ > 0 and abs(yb + 10.0) < 1.3: continue   # the garden gate's bay
            if k % 2 == 1: niche(s_, yb)
        for k in range(11): orange_tree(s_ * 9.55, -28.0 + k * 2.4 + (1.2 if k < 10 else -1.2)) if False else None
        for k in range(10):
            yb = -26.8 + k * 2.4
            if s_ > 0 and abs(yb + 10.0) < 1.3: continue
            if k % 2 == 0: orange_tree(s_ * 9.6, yb)   # lemons in pots before the painting bays
    def topiary(x, y, kind):
        lathe('pot', [(0, 0), (.2, 0), (.22, .03), (.26, .34), (.29, .36), (.29, .42), (0, .42)], (x, y, 0), 12)
        if kind == 'ball': lathe('hedge', [(0, .42)] + [(.42 * math.sin(math.pi * t / 8), .82 + .42 * -math.cos(math.pi * t / 8)) for t in range(1, 8)] + [(0, 1.24)], (x, y, 0), 12)
        else: lathe('hedge', [(0, .42), (.36, .5), (.04, 2.0), (0, 2.05)], (x, y, 0), 12)
    for sx in (-1, 1):
        for (yy, kd) in ((-3.5, 'cone'), (-13.3, 'ball'), (-16.7, 'ball'), (-29.0, 'cone')): topiary(sx * (IN_ + .45), yy, kd)
        for yy in (-13.3, -16.7): topiary(sx * 9.4, yy, 'ball')
    # the pergola over the far end of the main walk, to the shrine: stone posts, oak beams, a roof of vine leaves
    for y in (-23.6, -25.2, -26.8, -28.4):
        for sx in (-1, 1): box('marblew', (sx * 1.45, y, 1.35), (.22, .22, 2.7)); box('marblew', (sx * 1.45, y, .08), (.34, .34, .16))
        box('oak', (0, y, 2.78), (3.4, .14, .16))
    for sx in (-1, 1): box('oak', (sx * 1.45, -26.0, 2.62), (.12, 5.4, .14))
    for k in range(10): box('oak', (0, -23.4 - k * .55, 2.92), (.08 * 0 + 3.2, .06, .06)) if False else box('oak', (-1.5 + k * .33, -26.0, 2.92), (.06, 5.4, .06))
    b = bm('leaves'); random.seed(41)
    for k in range(520):
        x = random.uniform(-1.9, 1.9); y = random.uniform(-29.0, -23.0); z = 2.95 + random.uniform(-.05, .28)
        if random.random() < .35: x = random.choice((-1, 1)) * random.uniform(1.4, 1.65); z = random.uniform(.6, 2.9)   # trailing down the posts' sides
        c = Vector((x, y, z)); a = random.uniform(0, math.pi); s_ = random.uniform(.16, .26)
        ux_ = Vector((math.cos(a), math.sin(a), random.uniform(-.3, .3))) * s_; uz_ = Vector((random.uniform(-.4, .4), random.uniform(-.4, .4), 1)).normalized() * s_
        b.faces.new([b.verts.new(c - ux_ - uz_), b.verts.new(c + ux_ - uz_), b.verts.new(c + ux_ + uz_), b.verts.new(c - ux_ + uz_)])
    for k in range(18): lathe('fruit', [(0, -.04), (.035, -.02), (.04, 0), (.035, .02), (0, .04)], (random.uniform(-1.6, 1.6), random.uniform(-28.8, -23.2), 2.75 + random.uniform(-.1, .05)), 6)   # grapes
    def arms(x, y, z, face, k=1.0):   # face -1: toward -y (the garden), +1: toward +y (the street)
        ux = (1, 0, 0) if face < 0 else (-1, 0, 0); o = (x, y + face * .02, z)
        sh = [(-.45, .55), (.45, .55), (.45, 0), (.32, -.36), (0, -.58), (-.32, -.36), (-.45, 0)]
        prism('marblew', [(a * k * 1.14, b * k * 1.12) for (a, b) in sh], (x, y - face * .02, z), ux, (0, 0, 1), .08)   # the cartouche
        prism('tapestry', [(a * k, b * k) for (a, b) in sh], (x, y + face * .04, z), ux, (0, 0, 1), .06)               # the field
        crown = [(.22 * math.cos(t), .06 + .22 * math.sin(t)) for t in [math.pi * i / 10 for i in range(11)]]
        hat = [(.4, -.02), (.37, .04), (.22, .06)] + crown[1:10] + [(-.22, .06), (-.37, .04), (-.4, -.02), (-.34, -.08), (.34, -.08)]
        prism('marblew', [(a * k, b * k) for (a, b) in hat], (x, y + face * .1, z), ux, (0, 0, 1), .05)                # the hat, the Cappello
        box('marblew', (x, y + face * .12, z - .02 * k), (.5 * k, .02, .03 * k), 0)                                     # its band
    arms(0, -.62, TOP + .62, -1, .7); arms(0, 26.62, TOP + .62, 1, .7)    # in the pediments' tympana
    arms(0, 26.3, 3.72, 1, .85)                                            # over the street portal


# ================================================================ (21 Dec, Ian: "place more public gardens in the area") a public garden
# VARIANT park (PW m wide) or strip: the same plot frame as the houses (street at +y, ground y -34..26), everything else dropped
if VARIANT in ('park', 'strip'):
    BM.clear(); random.seed(5 if VARIANT == 'park' else 9)
    W = 34.0 if VARIANT == 'park' else 12.4; x0, x1, y0, y1 = -W / 2, W / 2, -34.0, 26.0; BIG = VARIANT == 'park'
    LIFT = .16
    ground('grass', x0, x1, y0, y1, LIFT)
    def fence(p, q, gaps):   # a low stone wall, coping and iron railings, broken by gateways with piers
        p, q = Vector(p), Vector(q); L = (q - p).length; d = (q - p) / L; ang = math.atan2(d.y, d.x)
        cuts = [0.0] + [v for g in gaps for v in g] + [L]
        for a, b in zip(cuts[0::2], cuts[1::2]):
            if b - a < .1: continue
            m = p + d * ((a + b) / 2); box('stone', (m.x, m.y, .35), (b - a, .45, .7), ang); box('stone', (m.x, m.y, .74), (b - a, .55, .08), ang)
            m2 = m; box('iron', (m2.x, m2.y, 1.75), (b - a, .05, .05), ang); box('iron', (m2.x, m2.y, .95), (b - a, .05, .05), ang)
            for k in range(int((b - a) / .22)):
                z = p + d * (a + .11 + k * .22); box('iron', (z.x, z.y, 1.3), (.03, .03, 1.1), ang)
        for g in gaps:
            for v in g:
                z = p + d * v; box('stone', (z.x, z.y, 1.1), (.7, .7, 2.2), ang); lathe('stone', [(0, 0), (.22, .05), (.32, .3), (.22, .55), (0, .6)], (z.x, z.y, 2.2), 10)
    gw = 4.0 if BIG else 2.4
    fence((x0, y1), (x1, y1), [(W / 2 - gw / 2, W / 2 + gw / 2)])                     # the street front, its gate on the axis
    sg = [(28.4, 31.6)] if BIG else []                                                # side gates onto the cross walk (y = -4)
    fence((x1, y1), (x1, y0), sg); fence((x0, y0), (x0, y1), sg); fence((x1, y0), (x0, y0), [])
    # paths: the axis from the gate, a cross walk, a walk round inside the fence
    ground('gravel', -1.5 if BIG else -1.1, 1.5 if BIG else 1.1, y0 + 1, y1, LIFT + .02)
    if BIG:
        ground('gravel', x0, x1, -5.6, -2.4, LIFT + .021)
        for (a, b, c, e) in [(x0 + .6, x0 + 2.2, y0 + .6, y1 - .6), (x1 - 2.2, x1 - .6, y0 + .6, y1 - .6), (x0 + .6, x1 - .6, y0 + .6, y0 + 2.2), (x0 + .6, x1 - .6, y1 - 2.2, y1 - .6)]: ground('gravel', a, b, c, e, LIFT + .019)
        FY = -4.0
        lathe('stone', [(3.4, 0), (3.4, .6), (3.1, .6), (3.1, .15)], (0, FY, 0), 16); lathe('water', [(3.12, .5), (0, .5)], (0, FY, 0), 16)
        lathe('stone', [(.4, 0), (.3, .4), (.22, 1.6), (1.1, 1.8), (1.2, 1.95), (.2, 2.05), (.12, 2.7), (.5, 2.85), (.55, 2.95), (.1, 3.0), (.07, 3.5), (0, 3.55)], (0, FY, 0), 16)
        # four parterre beds round the fountain, hedged, with roses, and a shade tree in each lawn beyond
        for (bx0, bx1, by0, by1) in [(2.2, 13, -2.0, 10), (-13, -2.2, -2.0, 10), (2.2, 13, -18, -6.0), (-13, -2.2, -18, -6.0)]:
            for (a, b, c, e) in [(bx0, bx1, by0, by0 + .45), (bx0, bx1, by1 - .45, by1), (bx0, bx0 + .45, by0, by1), (bx1 - .45, bx1, by0, by1)]: box('hedge', ((a + b) / 2, (c + e) / 2, .3), (b - a, e - c, .6))
            for k in range(int((bx1 - bx0 - 1.6) / 1.6)):
                for yy in (by0 + 1.2, by1 - 1.2): x = bx0 + 1.2 + k * 1.6; shrub(x, yy); [lathe('rose', [(0, 0), (.06, .03), (.05, .08), (0, .09)], (x + random.uniform(-.3, .3), yy + random.uniform(-.3, .3), .6 + random.uniform(0, .2)), 6) for _ in range(4)]
            fruit_tree((bx0 + bx1) / 2, (by0 + by1) / 2, 6.5, fruit=False, slim=1.0, dense=2.0)
        for (x, y) in [(-8, 18), (8, 18), (-8, -27), (8, -27)]: fruit_tree(x, y, 7.0, fruit=False, dense=2.0)
        for k in range(8): a = k * math.pi / 4 + math.pi / 8; orange_tree(4.4 * math.cos(a), FY + 4.4 * math.sin(a))
        for (x, y, r) in [(5.8, FY, math.pi / 2), (-5.8, FY, math.pi / 2), (0, FY + 7.5, 0), (0, FY - 7.5, 0)]:
            if r == 0: continue
            box('stone', (x, y, .45), (.5, 2.2, .1), r); box('stone', (x, y - .8, .22), (.4, .3, .44), r); box('stone', (x, y + .8, .22), (.4, .3, .44), r)
        for y in range(-30, 24, 5): cypress(x0 + 3.2, y, 8 + random.uniform(-1, 1.5)); cypress(x1 - 3.2, y, 8 + random.uniform(-1, 1.5))
        for x in range(-11, 12, 5): cypress(x, y0 + 3.2, 8 + random.uniform(-1, 1))
    else:
        for y in range(-29, 22, 6):
            cypress(x0 + 1.6, y, 7.5 + random.uniform(-1, 1.2)); cypress(x1 - 1.6, y, 7.5 + random.uniform(-1, 1.2))
            if y % 12 == 1:
                for sx in (-1, 1): box('stone', (sx * 2.0, y + 3, .45), (.5, 2.0, .1)); box('stone', (sx * 2.0, y + 2.3, .22), (.4, .3, .44)); box('stone', (sx * 2.0, y + 3.7, .22), (.4, .3, .44))
            else:
                for sx in (-1, 1): orange_tree(sx * 2.4, y + 3)
        # a wall fountain at the far end: a basin under a niche
        box('stone', (0, y0 + .5, 1.6), (3.0, .5, 3.2)); box('plaster', (0, y0 + .76, 1.8), (1.2, .04, 1.6)); lathe('stone', [(1.1, 0), (1.1, .55), (.9, .55), (.9, .1)], (0, y0 + 1.5, 0), 12); lathe('water', [(.92, .45), (0, .45)], (0, y0 + 1.5, 0), 12)


# ================================================================ (21 Dec, Ian: "tennis courts, clay and grass both ... trees on the far
# edges, benches for spectators, walkways, a nice tennis setup, a fountain for cooling off, shaded groves") the quarter's tennis ground:
# x along the street (-32..32), y across it (-26..26). A red clay court and a grass court side by side, each in its full run-off
# (36.6 x 18.3 m), stone stands down the outer sides, a walk round, the club pavilion at one end, the fountain at the other,
# shade trees along the far edges and a shady grove in each corner
if VARIANT == 'tennis':
    BM.clear(); random.seed(15); LIFT = .16
    ground('grass', -35, 35, -26, 26, LIFT)
    ground('limestone', -29, 29, -20.6, 20.6, LIFT + .02)
    # (Ian: "a bit more space between the two courts, the avenue between them") a gravel avenue down the middle, potted orange trees along it
    ground('gravel', -2.4, 2.4, -26, 26, LIFT + .03)                     # the walk and the space round the courts
    def court(cx, mat):
        ground(mat, cx - 9.15, cx + 9.15, -18.3, 18.3, LIFT + .04)
        z = LIFT + .1; L, Wd, Ws, SV = 23.77 / 2, 10.97 / 2, 8.23 / 2, 6.40
        def ln(x0, x1, y0, y1): box('line', ((x0 + x1) / 2 + cx, (y0 + y1) / 2, z), (max(x1 - x0, .05), max(y1 - y0, .05), .01), faces=('pz',))
        for sx in (-Wd, -Ws, Ws, Wd): ln(sx - .025, sx + .025, -L, L)               # side lines, doubles and singles
        for sy in (-L, L): ln(-Wd, Wd, sy - .05, sy + .05); ln(-.025, .025, sy - (.1 if sy > 0 else -.1) - .05, sy - (.1 if sy > 0 else -.1) + .05)   # baselines, centre marks
        for sy in (-SV, SV): ln(-Ws, Ws, sy - .025, sy + .025)                   # service lines
        ln(-.025, .025, -SV, SV)                                                  # the centre service line
        # the net: posts .914 outside the doubles lines, 1.07 m at the posts, .914 at the centre strap
        for sx in (-Wd - .914, Wd + .914): cyl('iron', (cx + sx, 0, LIFT), .045, 1.1, 8); cyl('iron', (cx + sx, 0, LIFT + 1.1), .06, .03, 8)
        quad('net', [(cx - Wd - .9, 0, LIFT + .02), (cx + Wd + .9, 0, LIFT + .02), (cx + Wd + .9, 0, LIFT + 1.06), (cx, 0, LIFT + .914), (cx - Wd - .9, 0, LIFT + 1.06)])
        for (a0, a1) in [((cx - Wd - .9, LIFT + 1.06), (cx, LIFT + .914)), ((cx, LIFT + .914), (cx + Wd + .9, LIFT + 1.06))]:
            ln_ = math.hypot(a1[0] - a0[0], a1[1] - a0[1]); box('line', ((a0[0] + a1[0]) / 2, 0, (a0[1] + a1[1]) / 2), (ln_, .03, .06), 0)
        box('line', (cx, 0, LIFT + .45), (.05, .03, .914))                        # the centre strap
        # the umpire's chair at the net, beside the outer post; a dark green windbreak on the fence behind each baseline
        ux_ = cx + (Wd + 2.2) * (1 if cx > 0 else -1)
        for dx in (-.35, .35):
            for dy in (-.35, .35): box('oak', (ux_ + dx, dy, LIFT + .9), (.08, .08, 1.8))
        box('oak', (ux_, 0, LIFT + 1.85), (.8, .8, .08)); box('oak', (ux_, .35, LIFT + 2.25), (.8, .06, .8)); box('canvas', (ux_, 0, LIFT + 2.9), (1.0, 1.0, .05))
        for sy in (-18.3, 18.3):
            box('canvas', (cx, sy, LIFT + 1.2), (18.3, .04, 2.0), faces=('py', 'ny'))
            for k in range(7): box('iron', (cx - 9.15 + k * 3.05, sy, LIFT + 1.5), (.06, .06, 3.0))
            box('iron', (cx, sy, LIFT + 3.0), (18.3, .05, .05))
        for k in range(13):
            for sx in (-9.15, 9.15): box('iron', (cx + sx, -18.3 + k * 3.05, LIFT + .5), (.05, .05, 1.0))
        for sx in (-9.15, 9.15): box('iron', (cx + sx, 0, LIFT + 1.0), (.04, 36.6, .04))
    court(-14.0, 'clay'); court(14.0, 'courtgrass')
    # spectators' stands: three stone steps down each outer side, the top one with a back
    for sgn in (-1, 1):
        for k in range(3):
            x = sgn * (24.0 + k * .85); box('stone', (x, 0, LIFT + .23 + k * .42), (.8, 30, .46 + k * .84 if False else .46), 0)
            box('stone', (x, 0, LIFT + (.23 + k * .42) / 2), (.8, 30, .23 + k * .42))
        box('stone', (sgn * 26.2, 0, LIFT + 1.55), (.2, 30, .7))
        for k in range(5): orange_tree(sgn * 23.4, -12 + k * 6)                  # pots at the foot of the stands
    # the walk between the courts: benches facing each court
    for y in (-12, -4, 4, 12):
        orange_tree(0, y + 4) if y < 12 else None
        for sx in (-1, 1): box('oak', (sx * 3.4, y, LIFT + .45), (.45, 2.0, .06)); box('oak', (sx * 3.18, y, LIFT + .75), (.06, 2.0, .45)); box('iron', (sx * 3.4, y - .8, LIFT + .22), (.4, .06, .44)); box('iron', (sx * 3.4, y + .8, LIFT + .22), (.4, .06, .44))
    # the fountain for cooling off, at the south end: a wide basin with a low rim to sit on, a jet column, and a drinking spout
    FY = -23.2
    lathe('stone', [(3.0, 0), (3.0, .5), (2.7, .5), (2.7, .1)], (0, FY, LIFT), 16); lathe('water', [(2.72, .4), (0, .4)], (0, FY, LIFT), 16)
    lathe('stone', [(.35, 0), (.25, .3), (.18, 1.3), (.8, 1.45), (.9, 1.6), (.15, 1.7), (.1, 2.2), (0, 2.25)], (0, FY, LIFT), 14)
    box('stone', (4.4, FY, LIFT + .5), (.5, .5, 1.0)); box('stone', (4.4, FY, LIFT + 1.02), (.7, .7, .06)); cyl('iron', (4.4, FY + .1, LIFT + 1.0), .02, .25, 6)
    for x in (-6.0, 6.0): box('stone', (x, FY, LIFT + .45), (2.2, .5, .1)); box('stone', (x - .8, FY, LIFT + .22), (.3, .4, .44)); box('stone', (x + .8, FY, LIFT + .22), (.3, .4, .44))
    # the club pavilion at the north end: an open loggia of six columns under a hipped roof, a bench along its back
    PY = 23.0
    box('limestone', (0, PY, LIFT + .15), (12, 5, .3))
    for k in range(6):
        x = -5 + k * 2.0
        for y in (PY - 2.1,): cyl('stone', (x, y, LIFT + .3), .2, 3.2, 12); box('stone', (x, y, LIFT + 3.55), (.55, .55, .12))
    wall('plaster', (-6, PY + 2.4, LIFT + .3), (1, 0, 0), (0, 1, 0), 12, LIFT + .3, LIFT + 3.6, .3, base_mat='ashlar', base_h=1.0)
    for x in (-6, 6): box('plaster', (x, PY + .15, LIFT + 1.95), (.3, 4.7, 3.3))
    box('stone', (0, PY, LIFT + 3.66), (12.6, 5.4, .2)); hip(-6, 6, PY - 2.5, PY + 2.5, LIFT + 3.76, 1.8, ov=.4)
    box('oak', (0, PY + 1.9, LIFT + .75), (10, .45, .06)); box('oak', (0, PY + 2.15, LIFT + 1.1), (10, .06, .5))
    # shade trees along the far edges (east and west), and a grove in each corner with benches in its shade
    for y in range(-21, 22, 7):
        for sx in (-32.5, 32.5): lite_tree(sx, y + random.uniform(-.8, .8), 8.0 + random.uniform(-1, 1))
    for (gx, gy) in [(-30, -23), (30, -23), (-30, 23), (30, 23)]:
        for k in range(3): lite_tree(gx + random.uniform(-2.5, 2.5), gy + random.uniform(-1.6, 1.6), 6.5 + random.uniform(-1, 1))
        ground('gravel', gx - 3.5, gx + 3.5, gy - 2.4, gy + 2.4, LIFT + .02)
        for (bx, by, r) in [(gx - 2.2, gy, math.pi / 2), (gx + 2.2, gy, math.pi / 2)]: box('stone', (bx, by, LIFT + .45), (.5, 2.2, .1), r); box('stone', (bx, by - .8, LIFT + .22), (.4, .3, .44), r); box('stone', (bx, by + .8, LIFT + .22), (.4, .3, .44), r)
    for x in range(-27, 28, 6): cypress(x, -25.2, 7.5 + random.uniform(-1, 1)) if abs(x) > 8 else None
    for x in range(-27, 28, 6): cypress(x, 25.4, 7.5 + random.uniform(-1, 1)) if abs(x) > 8 else None


# ================================================================ (21 Dec, Ian: "horse stables and carriage houses") the quarter's mews:
# a sanded stable yard closed on three sides by two-storey ranges (carriage house to the north, stables east and west, haylofts
# over), a gate to the paddock on the fourth, a stone trough and a mounting block; the paddock fenced in oak rails; trees round
if VARIANT == 'mews':
    BM.clear(); random.seed(21); LIFT = .16
    ground('grass', -32, 32, -26, 26, LIFT)
    ground('gravel', -15, 15, -8, 14, LIFT + .02)                                     # the yard
    ground('limestone', -15, 15, 12.6, 14, LIFT + .03); ground('limestone', -15, -13.6, -8, 14, LIFT + .03); ground('limestone', 13.6, 15, -8, 14, LIFT + .03)
    EH = 7.2
    def rng_(p0, d, nrm, L, doors, kind):
        """a range's yard wall: doors (u0, u1) of kind 'carriage' (tall arches) or 'stable' (Dutch doors), lofts over"""
        ops = []
        for (a, b) in doors:
            if kind == 'carriage': ops.append((a, b, 0, 3.6, True))
            else: ops.append((a, b, 0, 2.3))
            m_ = (a + b) / 2; ops.append((m_ - .45, m_ + .45, 4.2, 5.2) if kind == 'stable' else (m_ - .9, m_ + .9, 4.4, 5.8))
        wall('plaster', p0, d, nrm, L, 0, EH, .45, ops, base_mat='ashlar', base_h=.9)
        p0v, dv, nv = Vector(p0), Vector(d), Vector(nrm); ang = math.atan2(dv.y, dv.x)
        for o in ops:
            q = p0v + dv * ((o[0] + o[1]) / 2) - nv * .3; w_, h_ = o[1] - o[0], o[3] - o[2]
            if o[2] == 0 and kind == 'carriage':
                box('oak', (q.x, q.y, LIFT + 1.8), (w_, .08, 3.6), ang)                    # the carriage doors, boarded, with iron straps
                for zz in (1.0, 2.6): z_ = q + nv * .05; box('iron', (z_.x, z_.y, LIFT + zz), (w_ - .2, .03, .08), ang)
                z_ = q + nv * .05; box('oak', (z_.x, z_.y, LIFT + 1.8), (.06, .04, 3.6), ang)
            elif o[2] == 0:
                box('oak', (q.x, q.y, LIFT + .62), (w_, .08, 1.2), ang); z_ = q + nv * .03; box('oak', (z_.x, z_.y, LIFT + 1.8), (w_, .06, .95), ang)   # a Dutch door: the top half open
            else:
                box('oak' if kind == 'stable' else 'glass', (q.x, q.y, LIFT + (o[2] + o[3]) / 2), (w_, .06, h_), ang)   # hayloft doors / carriage-house lunettes
                s_ = q + nv * .38; box('stone', (s_.x, s_.y, LIFT + o[2] - .06), (w_ + .3, .2, .12), ang)
                if kind == 'stable': h2 = q + nv * 1.0; box('oak', (h2.x, h2.y, LIFT + o[3] + .5), (.18, 1.6, .18), ang); cyl('iron', (h2.x + nv.x * .7, h2.y + nv.y * .7, LIFT + o[3] - .3), .01, .8, 4)   # the hoist beam
        mid = p0v + dv * (L / 2); co = mid + nv * .3; box('stone', (co.x, co.y, LIFT + EH - .1), (L + .6, .6, .2), ang); sc = mid + nv * .06; box('stone', (sc.x, sc.y, LIFT + 3.95), (L, .14, .2), ang)
    # the ranges sit on the ground at LIFT: shift by building at z 0 then lift the whole lot would be simpler, so walls are built LIFT-free and stand .16 lower than the yard's surface by a hair; the plinth hides it
    rng_((-15, 14, 0), (1, 0, 0), (0, -1, 0), 30, [(2.4, 5.4), (7.8, 10.8), (13.2, 16.2), (18.6, 21.6), (24.6, 27.6)], 'carriage')
    rng_((-15, -8, 0), (0, 1, 0), (1, 0, 0), 22, [(1.4, 2.6), (4.6, 5.8), (7.8, 9.0), (11.0, 12.2), (14.2, 15.4), (17.4, 18.6)], 'stable')
    rng_((15, 14, 0), (0, -1, 0), (-1, 0, 0), 22, [(3.4, 4.6), (6.6, 7.8), (9.8, 11.0), (13.0, 14.2), (16.2, 17.4), (19.4, 20.6)], 'stable')
    # the ranges' outer walls (plain, small windows high up), ends, floors and roofs
    wall('plaster', (22, 21, 0), (-1, 0, 0), (0, 1, 0), 44, 0, EH, .45, [(k, k + .9, 4.4, 5.3) for k in range(3, 41, 5)], base_mat='ashlar', base_h=.9)
    wall('plaster', (-22, 21, 0), (0, -1, 0), (-1, 0, 0), 29, 0, EH, .45, [(k, k + .9, 4.4, 5.3) for k in range(4, 27, 5)], base_mat='ashlar', base_h=.9)
    wall('plaster', (22, -8, 0), (0, 1, 0), (1, 0, 0), 29, 0, EH, .45, [(k, k + .9, 4.4, 5.3) for k in range(4, 27, 5)], base_mat='ashlar', base_h=.9)
    wall('plaster', (-22, -8, 0), (1, 0, 0), (0, -1, 0), 7, 0, EH, .45, [], base_mat='ashlar', base_h=.9)
    wall('plaster', (15, -8, 0), (1, 0, 0), (0, -1, 0), 7, 0, EH, .45, [], base_mat='ashlar', base_h=.9)
    for (cx_, cy_, sx_, sy_) in [(0, 17.5, 44, 7), (-18.5, 3, 7, 22), (18.5, 3, 7, 22)]: box('plaster', (cx_, cy_, 3.9), (sx_ - .9, sy_ - .9, .1)); box('pave', (cx_, cy_, .05), (sx_ - .9, sy_ - .9, .04), faces=('pz',))
    hip(-22, 22, 14, 21, EH, 2.6); gable(-22, -15, -8, 14, EH, 2.4); gable(15, 22, -8, 14, EH, 2.4)
    for (xa, xb) in ((-22, -15), (15, 22)): prism('plaster', [(xa - .9, 0), (xb + .9, 0), ((xa + xb) / 2, 2.4)], (0, -7.98, EH), (1, 0, 0), (0, 0, 1), -.3)   # the gable ends, closed
    for (x, y) in [(-22, -8), (-15, -8), (15, -8), (22, -8), (-22, 21), (22, 21)]: box('stone', (x + (.2 if x in (-22, 15) else -.2), y + (.2 if y < 0 else -.2), EH / 2), (.8, .8, EH - .1))   # quoins
    box('plaster', (0, 17.5, EH + 3.1), (1.3, 1.3, 1.8)); box('stone', (0, 17.5, EH + 4.05), (1.6, 1.6, .12)); prism('roof', [(-.85, 0), (.85, 0), (0, .9)], (0, 18.3, EH + 4.1), (1, 0, 0), (0, 0, 1), 1.6)   # the bell turret on the carriage house ridge
    lathe('iron', [(0, 0), (.25, .02), (.28, .1), (0, .45)], (0, 17.5, EH + 2.2 + .05), 8) if False else None
    for (x, y) in [(-12, 20), (12, 20), (-18.5, -4), (18.5, -4)]: box('plaster', (x, y, EH + 2.6), (.8, .8, 2.4)); box('stone', (x, y, EH + 3.85), (1.0, 1.0, .1))
    # the yard: a long stone water trough on the axis, a mounting block, hitching rings on posts, a hay cart's worth of straw bales
    box('stone', (0, 4, LIFT + .4), (3.6, .9, .8)); quad('poolwater', [(-1.6, 3.65, LIFT + .72), (1.6, 3.65, LIFT + .72), (1.6, 4.35, LIFT + .72), (-1.6, 4.35, LIFT + .72)])
    cyl('stone', (0, 5.2, LIFT), .18, 1.3, 10); cyl('iron', (0, 4.9, LIFT + 1.0), .03, .25, 6)
    for k in range(3): box('stone', (-9.5, 9 + k * .45, LIFT + .15 + k * .2), (1.2, .45, .3 + k * .4))
    for x in (-10, -6, 6, 10): cyl('oak', (x, -2, LIFT), .1, 1.3, 8); lathe('iron', [(.1, 0), (.12, .02), (.1, .04)], (x, -1.9, LIFT + 1.0), 8)
    for k in range(6): box('canvas' if False else 'oak', (11.5 + (k % 3) * .62, 10.5 + (k // 3) * 1.05, LIFT + .22 + (k // 3 == 0) * 0), (.6, 1.0, .44)) if False else box('straw', (11.5 + (k % 3) * .62, 10.5 + (k // 3) * 1.05, LIFT + .22), (.58, 1.0, .44))
    # the gate onto the paddock: two piers with balls, oak gates swung open
    for x in (-2.4, 2.4): box('stone', (x, -8, LIFT + 1.3), (.7, .7, 2.6)); lathe('stone', [(0, 0), (.22, .05), (.32, .3), (.22, .55), (0, .6)], (x, -8, LIFT + 2.6), 10)
    wall('stone', (-15, -8.2, 0), (1, 0, 0), (0, -1, 0), 12.25, 0, 1.4, .4, []); wall('stone', (2.75, -8.2, 0), (1, 0, 0), (0, -1, 0), 12.25, 0, 1.4, .4, [])
    for sx in (-1, 1): box('oak', (sx * 2.0, -9.2, LIFT + .8), (.06, 2.0, 1.3))
    # the paddock: oak post-and-rail fence, a field shelter, a water trough; cypresses and shade trees on the far edges
    def rail(p, q_):
        p, q_ = Vector(p), Vector(q_); L = (q_ - p).length; d = (q_ - p) / L; ang = math.atan2(d.y, d.x)
        for k in range(int(L / 2.5) + 1): z = p + d * min(L, k * 2.5); box('oak', (z.x, z.y, LIFT + .7), (.14, .14, 1.4), ang)
        m = (p + q_) / 2
        for zz in (.55, 1.0, 1.35): box('oak', (m.x, m.y, LIFT + zz), (L, .07, .12), ang)
    rail((-28, -24), (28, -24)); rail((-28, -24), (-28, -9)); rail((28, -24), (28, -9)); rail((-28, -9), (-3, -9)); rail((3, -9), (28, -9))
    box('oak', (-20, -21.5, LIFT + 1.3), (6, .15, 2.6)); [box('oak', (-23 + k * 3, -18.8, LIFT + 1.1), (.15, .15, 2.2)) for k in range(3)]
    quad('roof', [(-23.4, -18.4, LIFT + 2.3), (-16.6, -18.4, LIFT + 2.3), (-16.6, -21.8, LIFT + 2.9), (-23.4, -21.8, LIFT + 2.9)], flip=True)
    box('stone', (18, -16, LIFT + .35), (2.4, .8, .7)); quad('poolwater', [(17, -16.3, LIFT + .62), (19, -16.3, LIFT + .62), (19, -15.7, LIFT + .62), (17, -15.7, LIFT + .62)])
    for y in range(-22, 22, 7):
        for sx in (-29.8, 29.8): lite_tree(sx, y + random.uniform(-.8, .8), 7.5 + random.uniform(-1, 1))
    for x in range(-24, 25, 6): cypress(x, -25.3, 7.5 + random.uniform(-1, 1))
    for x in (-27, -25, 25, 27): cypress(x, 24.5, 7.5 + random.uniform(-1, 1))


# ================================================================ (21 Dec, Ian: "we need more grass and trees in the empty space surrounding
# the tennis courts") the quarter's commons: lawn over the ground the old houses left, walks kept round every plot, shade trees
# and cypresses scattered through it, benches under some. Frame: the quarter's level, x along Via Cappello, y across (east +)
if VARIANT == 'commons':
    BM.clear(); random.seed(31); LIFT = .16
    CM = json.load(open(os.path.join(HERE, 'commons.json')))
    for (x0, x1, y0, y1) in CM['runs']: ground('grass', x0, x1, y0, y1, LIFT)
    for i, (x, y) in enumerate(CM['trees']):
        r = random.random()
        if r < .22: cypress(x, y, 7 + random.uniform(-1, 1.5))
        else: lite_tree(x + random.uniform(-.8, .8), y + random.uniform(-.8, .8), 7.5 + random.uniform(-1.5, 2.0))
        if i % 5 == 2:   # a bench in the tree's shade
            a = random.uniform(0, math.pi); bx, by = x + 2.2 * math.cos(a), y + 2.2 * math.sin(a)
            box('stone', (bx, by, LIFT + .45), (2.0, .5, .1), a + math.pi / 2 if False else a); box('stone', (bx + .8 * math.cos(a), by + .8 * math.sin(a), LIFT + .22), (.3, .4, .44), a); box('stone', (bx - .8 * math.cos(a), by - .8 * math.sin(a), LIFT + .22), (.3, .4, .44), a)


# ================================================================ (21 Dec) the city's trees, for the game to plant by the hundred as instances:
# a stone pine (the lite shade tree) at x = 0 and a cypress at x = 20, each on its own origin after export (split by the game)
if VARIANT == 'trees':
    BM.clear(); random.seed(41)
    (lite_tree(0, 0, 8.0) if os.environ.get('TREE', 'pine') == 'pine' else cypress(0, 0, 8.0))
# ---------------------------------------------------------------- build the objects, with world-projected UVs (tile = metres per texture repeat)
def make_objects():
    objs = []
    for name, b in BM.items():
        me = bpy.data.meshes.new(name); b.normal_update()
        uv = b.loops.layers.uv.new('UVMap'); tile = MATS[name]['tile']
        ivyuv = {}
        if name == 'ivy':
            for f, uvs in IVY_UV: ivyuv[f.index if f.is_valid else -1] = uvs
            b.faces.index_update(); ivyuv = {f.index: uvs for f, uvs in IVY_UV}
        for f in b.faces:
            n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
            if name == 'ivy':
                for i, l in enumerate(f.loops): l[uv].uv = ivyuv[f.index][i]
                continue
            if name.startswith('shut_'):
                t = Vector((-n.y, n.x, 0)); t = t.normalized() if t.length > 1e-6 else Vector((1, 0, 0))
                us_ = [l.vert.co.dot(t) for l in f.loops]; vs_ = [l.vert.co.z for l in f.loops]
                du, dv_ = (max(us_) - min(us_)) or 1, (max(vs_) - min(vs_)) or 1
                for l, uu, vv in zip(f.loops, us_, vs_): l[uv].uv = ((uu - min(us_)) / du, (vv - min(vs_)) / dv_)
                continue
            for l in f.loops:
                co = l.vert.co
                if name in ('leaves', 'cyleaf', 'citrus'):   # leaf cards: each quad maps the whole two-leaf image
                    i = list(f.loops).index(l); l[uv].uv = [(0, 0), (1, 0), (1, 1), (0, 1)][i % 4]; continue
                if ax == 2: u, v = co.x, co.y
                elif ax == 0: u, v = co.y * (1 if n.x > 0 else -1), co.z
                else: u, v = co.x * (-1 if n.y > 0 else 1), co.z
                l[uv].uv = (u / tile[0], v / tile[1])
        b.to_mesh(me); b.free()
        ob = bpy.data.objects.new(name, me); ob.data.materials.append(MATS[name]); scn.collection.objects.link(ob); objs.append(ob)
    return objs
OBJS = make_objects()
def place_scan(path, x, y, z, height, rotz=0, ratio=.45):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    for o in new:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix.Rotation(rotz, 4, 'Z') @ mw; bpy.context.view_layer.update()
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; zmin = min(v.z for v in bb); zmax = max(v.z for v in bb); cx = sum(v.x for v in bb) / 8; cy = sum(v.y for v in bb) / 8
        k = height / (zmax - zmin); o.scale = (o.scale[0] * k, o.scale[1] * k, o.scale[2] * k); pass
        bpy.context.view_layer.update(); bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        o.location += Vector((x - sum(v.x for v in bb) / 8, y - sum(v.y for v in bb) / 8, z - min(v.z for v in bb)))
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = ratio
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dec')
    for o in [o for o in bpy.data.objects if o not in before and o.type != 'MESH']: bpy.data.objects.remove(o)
    return new
MADONNA = CAP and place_scan(os.path.join(FAB, 'statue_scan_free.glb'), NX, NY + .4, 1.1, 1.6, math.pi)
for (x_, y_, z_, r_) in (NICHE_STATUES if CAP else []):   # (23 Dec) the colonnades' figures, sharing the Madonna's marble (one set of pictures, not ten)
    for o_ in place_scan(os.path.join(FAB, 'statue_scan_free.glb'), x_, y_, z_, 1.75, r_, .28):
        for k_, sl in enumerate(o_.material_slots): sl.material = MADONNA[0].material_slots[min(k_, len(MADONNA[0].material_slots) - 1)].material
# (21 Dec, Ian: "add horses to the stable and the outer lawn", "some Arabians would be nice") horses in the mews: one horse
# (Horse Rigged (Game Ready) by abhayexe, CC BY 4.0, via Sketchfab) in four coats, the Arabian grey above all
if VARIANT == 'mews':
    HD = os.path.join(HERE, 'horse')
    for c_ in ('grey', 'bay', 'chestnut', 'black'): material('horse_' + c_, os.path.join(HD, 'coat_' + c_ + '.jpg'), None, .75, (1, 1))
    bpy.ops.import_scene.gltf(filepath=os.path.join(HD, 'dec.glb'))
    H0 = [o for o in bpy.context.selected_objects if o.type == 'MESH'][0]; mw = H0.matrix_world.copy()
    for o in list(bpy.context.selected_objects):
        if o is not H0 and o.type != 'MESH': bpy.data.objects.remove(o)
    H0.parent = None; H0.matrix_world = mw
    HORSES = [   # x, y, facing (radians; 0 = head toward -y), coat
        (-15.95, -6.0, math.pi / 2, 'grey'), (-15.95, 0.4, math.pi / 2, 'bay'), (-15.95, 6.8, math.pi / 2, 'grey'),     # heads over the stable doors, west range
        (15.95, -2.8, -math.pi / 2, 'chestnut'), (15.95, 3.6, -math.pi / 2, 'grey'), (15.95, 10.0, -math.pi / 2, 'black'),    # and the east
        (-6.0, -3.2, 0, 'grey'), (0.0, 1.0, math.pi, 'bay'),                                                            # tied at a post; drinking at the trough
        (-18, -15, .7, 'grey'), (-9, -20, 2.4, 'grey'), (-2, -14, -1.2, 'chestnut'), (7, -19, .2, 'bay'), (15, -13, 3.0, 'black'), (22, -20, -2.2, 'grey'),   # the paddock
        (-30.5, 4, 1.6, 'bay'), (31, -2, -1.4, 'grey')]                                                                 # out on the lawn under the trees
    for k, (x, y, r, coat) in enumerate(HORSES):
        h = H0.copy(); h.data = H0.data.copy(); h.name = 'horse_%02d' % k; bpy.context.scene.collection.objects.link(h)
        h.data.materials.clear(); h.data.materials.append(MATS['horse_' + coat])
        h.matrix_world = Matrix.Translation((x, y, (.16 if abs(y) < 30 else .16) + .03)) @ Matrix.Rotation(r, 4, 'Z') @ mw
    bpy.data.objects.remove(H0)
print('objects', len(OBJS), 'faces', sum(len(o.data.polygons) for o in OBJS))
if CAP: json.dump(HALL_LIGHTS, open(os.path.join(HERE, 'hall_lights.json'), 'w'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'estate.blend' if CAP else VARIANT + '.blend'))
