# The Circus Maximus as in AD 64 (Amenti Studios, 2 Jan 2027). Blender: X east, Y north, Z up; origin = arena centre on the floor.
import bpy, bmesh, math
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
BRG = 122.0                                  # bearing of the long axis, toward the curved (south-east) end
AX = Vector((math.sin(math.radians(BRG)), math.cos(math.radians(BRG)), 0)); PV = Vector((-AX.y, AX.x, 0))   # PV: left of the axis = north-east, the Palatine
def W(u, v, z): return AX * u + PV * v + Vector((0, 0, z))
MATS = {}
def mat(name, rgb, rough=.85, metal=0.):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[(.82 * c) ** 2.2 for c in rgb], 1)   # the colours are written as seen (sRGB); glTF wants them linear, and a little darker under the game's sun; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    MATS[name] = m; return m
M = dict(sand=mat('sand', (.78, .64, .42)), marble=mat('marble', (.86, .84, .79), .5), tufa=mat('tufa', (.72, .63, .48)), trav=mat('travertine', (.83, .78, .67), .7),
         wood=mat('timber', (.47, .33, .2)), woodsun=mat('timber_seat', (.58, .43, .27)), plaster=mat('plaster', (.88, .82, .7)), dark=mat('shadow', (.08, .06, .05), 1),
         tile=mat('rooftile', (.62, .28, .17)), gold=mat('gilt', (.95, .72, .28), .25, 1.), water=mat('water', (.18, .33, .36), .1), bronze=mat('bronze', (.42, .32, .18), .35, .8),
         red=mat('red_granite', (.55, .35, .3), .5), brick=mat('brick', (.66, .38, .26)))
ORDER = list(M)
bm = bmesh.new(); mi = {k: i for i, k in enumerate(ORDER)}
def quad(a, b, c, d, m):
    vs = [bm.verts.new(p) for p in (a, b, c, d)]
    try: f = bm.faces.new(vs); f.material_index = mi[m]
    except ValueError: pass
def tri(a, b, c, m):
    vs = [bm.verts.new(p) for p in (a, b, c)]
    try: f = bm.faces.new(vs); f.material_index = mi[m]
    except ValueError: pass
def box(c, hu, hv, z0, z1, m, rot=0.0, top=True, bottom=False):   # a box in (u, v) about centre c=(u, v), turned rot radians in the plan
    cu, cv = c; cs, sn = math.cos(rot), math.sin(rot)
    P = [W(cu + a * cs - b * sn, cv + a * sn + b * cs, 0) for a, b in ((-hu, -hv), (hu, -hv), (hu, hv), (-hu, hv))]
    lo = [p + Vector((0, 0, z0)) for p in P]; hi = [p + Vector((0, 0, z1)) for p in P]
    for i in range(4): j = (i + 1) % 4; quad(lo[i], lo[j], hi[j], hi[i], m)
    if top: quad(hi[0], hi[1], hi[2], hi[3], m)
    if bottom: quad(lo[3], lo[2], lo[1], lo[0], m)
def cone(c, r, h, z0, m, n=12, r1=0.0):
    cu, cv = c; base = W(cu, cv, z0)
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p0 = base + AX * (r * math.cos(a0)) + PV * (r * math.sin(a0)); p1 = base + AX * (r * math.cos(a1)) + PV * (r * math.sin(a1))
        q0 = base + AX * (r1 * math.cos(a0)) + PV * (r1 * math.sin(a0)) + Vector((0, 0, h)); q1 = base + AX * (r1 * math.cos(a1)) + PV * (r1 * math.sin(a1)) + Vector((0, 0, h))
        if r1 > 0: quad(p0, p1, q1, q0, m)
        else: tri(p0, p1, base + Vector((0, 0, h)), m)
def cyl(c, r, z0, z1, m, n=10): cone(c, r, z1 - z0, z0, m, n, r)

# ---- the plan: arena 568 m from the gates to the curve, 80 m wide; the stands 19 m deep; outside 621 x 118 m
U0, UC, RA, D = -285.0, 251.5, 40.0, 19.0      # gates line, centre of the curve, arena half-width, depth of the stands
def boundary(step=4.0):                         # the arena's edge, walked from the gates along the north-east side, round the curve, back along the south-west
    pts = []
    n = int((UC - U0) / step)
    for i in range(n + 1): u = U0 + (UC - U0) * i / n; pts.append((u, RA, 0.0, 1.0))               # (u, v, normal-u, normal-v) normal points outward
    k = 36
    for i in range(1, k): a = math.pi / 2 - math.pi * i / k; pts.append((UC + RA * math.cos(a), RA * math.sin(a), math.cos(a), math.sin(a)))
    for i in range(n + 1): u = UC - (UC - U0) * i / n; pts.append((u, -RA, 0.0, -1.0))
    return pts
B = boundary()
# the stands' section, outward from the arena edge: (out, up, material of the surface from the previous point)
SEC = [(0, 0, None), (0, 3.6, 'marble'), (1.2, 3.6, 'marble')]
d, z = 1.2, 3.6
for i in range(8): SEC += [(d, z + .42, 'marble'), (d + .78, z + .42, 'marble')]; d += .78; z += .42          # the stone seats (the senators' and knights' rows)
SEC += [(d, z + 1.1, 'trav'), (d + 1.4, z + 1.1, 'trav')]; d += 1.4; z += 1.1                                  # the gangway (praecinctio) and its wall
while d < D - .8: SEC += [(d, z + .4, 'wood'), (d + .7, z + .4, 'woodsun')]; d += .7; z += .4                 # the timber stands, the people's seats
SEC += [(d, z + 1.2, 'plaster'), (D, z + 1.2, 'plaster')]; TOP = z + 1.2                                       # the parapet at the back
print('stands rise to', round(TOP, 1), 'm over', D, 'm')
def P(b, out, up): u, v, nu, nv = b; return W(u + nu * out, v + nv * out, up)
for i in range(len(B) - 1):
    a, b = B[i], B[i + 1]
    if abs(a[0] - b[0]) < 1e-6 and abs(a[1] - b[1]) < 1e-6: continue
    for s in range(1, len(SEC)):
        (o0, z0, _), (o1, z1, m) = SEC[s - 1], SEC[s]
        quad(P(a, o0, z0), P(b, o0, z0), P(b, o1, z1), P(a, o1, z1), m)
# ---- the outer wall: an arcade of shops in tufa and travertine below, timber galleries above
FH = TOP + 2.0
ob = [(u, v, nu, nv) for (u, v, nu, nv) in B]
for i in range(len(ob) - 1):
    a, b = ob[i], ob[i + 1]
    if abs(a[0] - b[0]) < 1e-6 and abs(a[1] - b[1]) < 1e-6: continue
    quad(P(a, D, -5), P(b, D, -5), P(b, D, 8.2), P(a, D, 8.2), 'tufa')                  # the ground storey
    quad(P(a, D, 8.2), P(b, D, 8.2), P(b, D, 9.0), P(a, D, 9.0), 'trav')                # string course
    quad(P(a, D, 9.0), P(b, D, 9.0), P(b, D, FH), P(a, D, FH), 'plaster')               # the galleries
    quad(P(a, D, FH), P(b, D, FH), P(b, D - 1.2, TOP), P(a, D - 1.2, TOP), 'tile')      # the gallery roof over the back rows
# arches, piers and windows along the outside, every 4.6 m of wall
def walk(step):
    L = [0.0]
    for i in range(len(ob) - 1): L.append(L[-1] + (Vector(P(ob[i + 1], D, 0)) - Vector(P(ob[i], D, 0))).length)
    out = []; s = step / 2
    while s < L[-1]:
        j = max(k for k in range(len(L)) if L[k] <= s); j = min(j, len(ob) - 2); t = (s - L[j]) / max(1e-6, L[j + 1] - L[j])
        a, b = ob[j], ob[j + 1]; out.append(tuple(a[k] + (b[k] - a[k]) * t for k in range(4))); s += step
    return out
for (u, v, nu, nv) in walk(4.6):
    n = Vector((nu, nv)).normalized(); rot = math.atan2(n.y, n.x) - math.pi / 2
    cu, cv = u + nu * (D + .35), v + nv * (D + .35)
    box((cu, cv), .3, .35, -5, 8.2, 'trav', rot)                                                    # pier
    e = lambda o, zz, t: W(u + nu * (D + o) + (-nv) * t, v + nv * (D + o) + nu * t, zz)
    quad(e(.02, 0, -1.7), e(.02, 0, 1.7), e(.02, 5.6, 1.7), e(.02, 5.6, -1.7), 'dark')                 # the shop door under the arch
    for k in range(8):                                                                             # the arch head, a half round
        a0 = math.pi * k / 8; a1 = math.pi * (k + 1) / 8
        tri(e(.02, 5.6, 0), e(.02, 5.6 + 1.7 * math.sin(a0), 1.7 * math.cos(a0)), e(.02, 5.6 + 1.7 * math.sin(a1), 1.7 * math.cos(a1)), 'dark')
    box((u + nu * (D + .15), v + nv * (D + .15)), .16, .15, 9.0, FH, 'wood', rot)                    # gallery post
    for zz in (10.5, 10.5 + (FH - 9) / 2):
        quad(e(.02, zz, -1.2), e(.02, zz, 1.2), e(.02, zz + 2.2, 1.2), e(.02, zz + 2.2, -1.2), 'dark')  # gallery windows
# ---- the starting gates (carceres): twelve stalls in a slight curve, a tower at each end, the magistrates' box over the middle
for k in range(12):
    vv = -RA + 5 + (2 * RA - 10) * (k + .5) / 12; uu = U0 - 2 + 0.004 * vv * vv * 0   # a straight line here; the real line was set askew so no team had the shorter run
    uu = U0 - 2 - (vv + RA) * 0.06
    box((uu - 6, vv), 6, 3.0, -3, 9, 'trav', 0)
    e = lambda t, zz: W(uu + .02, vv + t, zz)
    quad(e(-2.2, 0), e(2.2, 0), e(2.2, 5.5), e(-2.2, 5.5), 'dark')
    box((uu + .2, vv - 2.6), .3, .3, 0, 7.5, 'marble'); box((uu + .2, vv + 2.6), .3, .3, 0, 7.5, 'marble')   # herms between the stalls
box((U0 - 8, 0), 7, 8, 9, 16, 'marble'); box((U0 - 8, 0), 7.5, 8.5, 16, 16.6, 'tile')                          # the magistrates' box
for s in (-1, 1): box((U0 - 10, s * (RA + 6)), 9, 7, -3, 22, 'brick'); box((U0 - 10, s * (RA + 6)), 9.4, 7.4, 22, 23, 'tile')   # the towers (oppida)
box((U0 - 16, 0), 4, RA + 12, -3, 10, 'tufa')                                                                   # the back of the gates
# ---- the arena floor (sand) and the chalk line
quad(W(U0, -RA, .04), W(UC, -RA, .04), W(UC, RA, .04), W(U0, RA, .04), 'sand')
for i in range(36): a0 = -math.pi / 2 + math.pi * i / 36; a1 = a0 + math.pi / 36; tri(W(UC, 0, .04), W(UC + RA * math.cos(a0), RA * math.sin(a0), .04), W(UC + RA * math.cos(a1), RA * math.sin(a1), .04), 'sand')
# ---- the central barrier (euripus): a water channel between low marble walls, 335 m, the turning posts at each end
S0, S1 = -170.0, 165.0
box(((S0 + S1) / 2, 0), (S1 - S0) / 2, 4.2, 0, 1.3, 'marble')
box(((S0 + S1) / 2, 0), (S1 - S0) / 2 - 1, 3.2, 1.3, 1.31, 'water')
for mu, sg in ((S0 - 6, -1), (S1 + 6, 1)):                                                                      # the turning posts: three gilt cones on a half-round base
    cyl((mu, 0), 6, 0, 2.2, 'marble', 16)
    for t in (-3.2, 0, 3.2): cyl((mu, t), .9, 2.2, 3.0, 'marble', 8); cone((mu, t), .85, 6.0, 3.0, 'gold', 10)
# Augustus's obelisk from Heliopolis, midway along the barrier
box((0, 0), 2.6, 2.6, 1.3, 5.0, 'marble'); box((0, 0), 1.2, 1.2, 5.0, 28.0, 'red')
P0 = W(0, 0, 28); [tri(W(0 + a, 0 + b, 28), W(0 + c, 0 + d, 28), W(0, 0, 30.2), 'gold') for (a, b, c, d) in ((-1.2, -1.2, 1.2, -1.2), (1.2, -1.2, 1.2, 1.2), (1.2, 1.2, -1.2, 1.2), (-1.2, 1.2, -1.2, -1.2))]
# the lap counters: seven bronze dolphins on a frame, seven eggs on another
for fu, m in ((-95, 'bronze'), (95, 'marble')):
    for t in (-1.6, 1.6): box((fu, t * 1.2), .25, .25, 1.3, 7.5, 'marble')
    box((fu, 0), .3, 2.4, 7.3, 7.8, 'marble')
    for k in range(7): box((fu - 3 + k, 0), .28, .5, 7.8, 8.6, m)
# shrines and statues along the barrier
for su in (-140, -60, 45, 130):
    box((su, 0), 3, 2.2, 1.3, 7, 'marble'); box((su, 0), 3.3, 2.5, 7, 7.5, 'tile')
    for t in (-1, 1): cyl((su + 2.6 * t, 1.8), .25, 1.3, 7, 'marble', 6); cyl((su + 2.6 * t, -1.8), .25, 1.3, 7, 'marble', 6)
# ---- the gods' box (pulvinar) on the Palatine side, over the finish, and the temple of the Sun on the Aventine side
def temple(cu, cv, side, w, dpt, zb, col=6):
    box((cu, cv), w / 2, dpt / 2, zb - 1, zb, 'marble')
    box((cu, cv + side * dpt * .15), w / 2 - 1, dpt * .35, zb, zb + 9, 'marble')
    for k in range(col): cyl((cu - w / 2 + 1 + (w - 2) * k / (col - 1), cv - side * (dpt / 2 - 1.2)), .5, zb, zb + 9, 'marble', 8)
    a = W(cu - w / 2, cv - side * dpt / 2, zb + 9); b = W(cu + w / 2, cv - side * dpt / 2, zb + 9); c = W(cu + w / 2, cv + side * dpt / 2, zb + 9); d2 = W(cu - w / 2, cv + side * dpt / 2, zb + 9)
    r0 = W(cu, cv - side * dpt / 2, zb + 12); r1 = W(cu, cv + side * dpt / 2, zb + 12)
    tri(a, b, r0, 'marble'); tri(d2, c, r1, 'marble')
    quad(a, r0, r1, d2, 'tile'); quad(r0, b, c, r1, 'tile')
temple(30, RA + 9, 1, 14, 12, 12.5, 6)
temple(60, -RA - 9, -1, 12, 10, 11.5, 4)
# ---- the gate in the middle of the curve (the triumphal way out), the way processions left
box((UC + RA + D + 2.2, 0), 2.2, 7, -3, TOP + 5, 'trav'); box((UC + RA + D + 2.2, 0), 2.5, 7.3, TOP + 5, TOP + 6, 'marble')   # the gate's front, standing out from the wall
quad(W(UC + RA + D + 4.45, -3, 0), W(UC + RA + D + 4.45, 3, 0), W(UC + RA + D + 4.45, 3, 9), W(UC + RA + D + 4.45, -3, 9), 'dark')
for k in range(8):
    a0 = math.pi * k / 8; a1 = math.pi * (k + 1) / 8; x = UC + RA + D + 4.45
    tri(W(x, 0, 9), W(x, 3 * math.cos(a0), 9 + 3 * math.sin(a0)), W(x, 3 * math.cos(a1), 9 + 3 * math.sin(a1)), 'dark')
quad(W(UC + RA - .05, 3, 0), W(UC + RA - .05, -3, 0), W(UC + RA - .05, -3, 3.4), W(UC + RA - .05, 3, 3.4), 'dark')   # the way in, under the stands
me = bpy.data.meshes.new('circus'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001); bm.normal_update(); bm.to_mesh(me); bm.free()
for k in ORDER: me.materials.append(M[k])
ob_ = bpy.data.objects.new('circus_maximus', me); bpy.context.scene.collection.objects.link(ob_)
print('faces', len(me.polygons))
bpy.ops.export_scene.gltf(filepath='/home/claude/circus/circus.glb', export_format='GLB', export_apply=True)
