# bake ambient occlusion into a second UV set (lightmap packed) for the house and for the garden; export the game glb
import bpy, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True)
RES = int(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else 4096
STEP = 1.5
SAMPLES = int(sys.argv[sys.argv.index('--') + 2]) if '--' in sys.argv else 48
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, 'estate.blend' if os.environ.get('VARIANT', 'capulet') == 'capulet' else os.environ['VARIANT'] + '.blend'))
scn = bpy.context.scene; scn.render.engine = 'CYCLES'; scn.cycles.device = 'CPU'; scn.cycles.samples = SAMPLES
scn.world = scn.world or bpy.data.worlds.new('w'); scn.world.light_settings.distance = 2.2   # contact shade, not the whole courtyard
FOLIAGE = {'leaves', 'cyleaf', 'citrus', 'ivy', 'meadow'}
HOUSE = {'plaster', 'fresco', 'ashlar', 'stone', 'roof', 'oak', 'glass', 'glasslit', 'iron'} | {m.name for m in bpy.data.materials if m.name.startswith('shut_')}
def group(names, label):
    obs = [o for o in scn.objects if o.type == 'MESH' and o.active_material and o.active_material.name in names]
    if label == 'house': obs += [o for o in scn.objects if o.type == 'MESH' and o.name.startswith('statue')]
    obs = [o for o in obs if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; ob.name = label
    # weld, then delete faces buried between the wall's blocks (pairs of coincident faces): they bake black and waste the atlas
    import bmesh
    bm_ = bmesh.new(); bm_.from_mesh(ob.data)
    seen = {}; dead = set()
    for f in bm_.faces:
        k = tuple(sorted((round(v.co.x, 3), round(v.co.y, 3), round(v.co.z, 3)) for v in f.verts))
        if k in seen: dead.add(f); dead.add(seen[k])
        else: seen[k] = f
    bmesh.ops.delete(bm_, geom=list(dead), context='FACES')
    bmesh.ops.remove_doubles(bm_, verts=bm_.verts, dist=.002)
    bm_.to_mesh(ob.data); bm_.free(); ob.data.update()
    print(label, 'buried faces removed', len(dead))
    bm_ = bmesh.new(); bm_.from_mesh(ob.data)
    for it in range(6):
        long = [e for e in bm_.edges if e.calc_length() > STEP]
        if not long: break
        bmesh.ops.subdivide_edges(bm_, edges=long, cuts=1, use_grid_fill=False)
        bmesh.ops.triangulate(bm_, faces=[f for f in bm_.faces if len(f.verts) > 4])
    bm_.to_mesh(ob.data); bm_.free(); ob.data.update()
    return ob
house = group(HOUSE, 'house')
garden_names = {o.active_material.name for o in scn.objects if o.type == 'MESH' and o.active_material and o.active_material.name not in FOLIAGE and o.name != 'house'}
garden = group(garden_names, 'garden')
for ob in (house, garden):
    ca = ob.data.color_attributes.new('AO', 'BYTE_COLOR', 'CORNER'); ob.data.color_attributes.active_color = ca
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    scn.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.bake(type='AO')
    import numpy as np
    # a corner that bakes black while its twin at the same point on the same face plane bakes light was buried in the next
    # block of wall: take the lightest of the twins, then lift the floor so nothing goes to pitch
    me = ob.data; n = len(me.loops); c = np.zeros(n * 4, np.float32); ca.data.foreach_get('color', c); c = c.reshape(-1, 4)
    co = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    vi = np.zeros(n, np.int32); me.loops.foreach_get('vertex_index', vi)
    nl = np.zeros(n * 3, np.float32); me.loops.foreach_get('normal', nl) if hasattr(me.loops[0], 'normal') else None; nl = nl.reshape(-1, 3)
    key = np.concatenate([np.round(co[vi] / .02), np.round(nl * 4)], 1).astype(np.int64)
    _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    mx = np.zeros(inv.max() + 1, np.float32); np.maximum.at(mx, inv, c[:, 0])
    v = .42 + .58 * mx[inv]; c[:, 0] = c[:, 1] = c[:, 2] = v; c[:, 3] = 1; ca.data.foreach_set('color', c.ravel())
    c = np.zeros(len(ca.data) * 4, np.float32); ca.data.foreach_get('color', c); print('baked', ob.name, len(ob.data.polygons), 'AO mean', round(float(c[0::4].mean()), 3))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, os.environ.get('VARIANT', 'capulet') + '_baked.blend'))
for o in list(scn.objects):
    if o.type != 'MESH' or o.name == 'meadow': bpy.data.objects.remove(o)   # the city brings its own ground beyond the walls
for im in bpy.data.images:   # scans arrive with 4K maps: 1K is plenty for a statue in a niche
    if im.size[0] > 1024 and not im.name.startswith('ao_'): im.scale(1024, 1024)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, os.environ.get('VARIANT', 'capulet') + '.glb'), export_format='GLB', export_texcoords=True, export_normals=True, export_apply=True, export_image_format='WEBP', export_image_quality=82, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False)
print('exported')
