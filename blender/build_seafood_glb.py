import bpy
import glob
import math
import os
import random
from mathutils import Vector, Euler
from mathutils.noise import noise

DL_DIR = r"C:\Users\user\.gemini\antigravity\brain\fad35041-36e7-491d-b0dc-97b51b785665\browser_sandbox\downloads"
AINUSHA_RAW = r"c:\Users\user\Desktop\ainusha-3d\blender\meshy_raw"
OUT_GLB = r"c:\Users\user\Desktop\more-produktov-astana-3d\public\models\seafood_foods.glb"


def set_smooth(obj):
    if obj.type == "MESH":
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
        obj.data.update()


def make_mat(name, base_color, roughness=0.35, metallic=0.0):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return m


def add_planar_uv(obj):
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    xs = [v.co.x for v in verts]
    ys = [v.co.y for v in verts]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    sx = max(0.001, max_x - min_x)
    sy = max(0.001, max_y - min_y)
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = verts[mesh.loops[li].vertex_index].co
            uv_layer[li].uv = ((v.x - min_x) / sx, (v.y - min_y) / sy)


def ground_and_center(obj):
    mesh = obj.data
    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    cx = (min(xs) + max(xs)) * 0.5
    cy = (min(ys) + max(ys)) * 0.5
    min_z = min(zs)
    for v in mesh.vertices:
        v.co.x -= cx
        v.co.y -= cy
        v.co.z -= min_z
    mesh.update()


def find_first(paths, pattern):
    for root in paths:
        matches = glob.glob(os.path.join(root, "**", pattern), recursive=True)
        if matches:
            return matches[0]
    return None


def import_meshy_mesh(glb_path, target_name, target_xy, target_tris=3000, scale_xyz=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb_path)
    imported = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in imported if o.type == "MESH"]
    empties = [o for o in imported if o.type != "MESH"]

    for o in meshes:
        world_m = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = world_m
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    for e in empties:
        bpy.data.objects.remove(e, do_unlink=True)

    obj = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.select_all(action="DESELECT")
        for m in meshes:
            m.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.join()

    obj.name = target_name
    obj.rotation_mode = "XYZ"
    bpy.context.view_layer.update()

    # Automatically lay flat so Z is the smallest thickness axis!
    dims = obj.dimensions
    dx, dy, dz = dims.x, dims.y, dims.z
    if dz > min(dx, dy) * 1.15:
        if dx <= dy and dx < dz:
            obj.rotation_euler = Euler((0.0, math.pi * 0.5, 0.0), "XYZ")
        elif dy < dx and dy < dz:
            obj.rotation_euler = Euler((math.pi * 0.5, 0.0, 0.0), "XYZ")
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.transform_apply(rotation=True)
        bpy.context.view_layer.update()

    ground_and_center(obj)
    dims = obj.dimensions
    cur_xy = max(0.001, dims.x, dims.y)
    s = target_xy / cur_xy
    if scale_xyz is not None:
        obj.scale = (s * scale_xyz[0], s * scale_xyz[1], s * scale_xyz[2])
    else:
        obj.scale = (s, s, s)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(scale=True)
    ground_and_center(obj)

    tri_count = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
    if tri_count > target_tris:
        mod = obj.modifiers.new("DecimateWeb", "DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = max(0.0005, min(1.0, target_tris / float(tri_count)))
        bpy.ops.object.modifier_apply(modifier=mod.name)

    new_tris = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
    dims = obj.dimensions
    print(f"[MESHY SEAFOOD] {target_name}: tris {tri_count} -> {new_tris}, size=({dims.x:.3f}, {dims.y:.3f}, {dims.z:.3f})")

    for slot in obj.material_slots:
        mat = slot.material
        if not mat:
            continue
        if not mat.name.startswith("Meshy_"):
            mat.name = f"Meshy_{target_name}"
        if mat.use_nodes and mat.node_tree:
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image:
                    img = node.image
                    if max(img.size[0], img.size[1]) > 512:
                        img.scale(512, 512)
                        img.pack()

    return obj


def build_caviar_tartlet():
    # Deep golden toasted brioche canape base (LINEAR RGB -> crisp rich crust tone!)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.31, depth=0.105, location=(0, 0, 0.052))
    base = bpy.context.active_object
    base.name = "CaviarToastBase"
    for v in base.data.vertices:
        ang = math.atan2(v.co.y, v.co.x)
        v.co.x *= 1.04 + 0.045 * math.sin(ang * 3.0)
        v.co.y *= 0.96 + 0.045 * math.cos(ang * 2.0)
        if v.co.z > 0.04:
            v.co.x *= 0.94
            v.co.y *= 0.94
    set_smooth(base)
    m_bread = make_mat("Meshy_CaviarToast", (0.56, 0.27, 0.075), roughness=0.58)
    base.data.materials.append(m_bread)

    # Rich whipped golden dairy butter cushion
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=0.255, depth=0.036, location=(0, 0, 0.11))
    butter = bpy.context.active_object
    butter.name = "CaviarButter"
    set_smooth(butter)
    m_butter = make_mat("Meshy_CaviarButter", (0.86, 0.62, 0.14), roughness=0.22)
    butter.data.materials.append(m_butter)

    # Deep amber-crimson roe cushion core so zero pale gap shows between glass pearls!
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.225, location=(0, 0, 0.125))
    roe_bed = bpy.context.active_object
    for v in roe_bed.data.vertices:
        if v.co.z < 0:
            v.co.z = 0
        else:
            v.co.z *= 0.28
    set_smooth(roe_bed)
    m_roe_bed = make_mat("Meshy_CaviarRoeBed", (0.32, 0.014, 0.001), roughness=0.12)
    roe_bed.data.materials.append(m_roe_bed)

    # ~96 tightly packed, dome-mounded jewel ruby-orange salmon/keta roe pearls
    m_roe = make_mat("Meshy_CaviarRoe", (0.58, 0.036, 0.0025), roughness=0.04)
    rng = random.Random(42)
    roe_objs = []
    rings = [
        (1, 0.0, 0.195),
        (7, 0.048, 0.188),
        (14, 0.095, 0.175),
        (20, 0.142, 0.160),
        (26, 0.186, 0.144),
        (28, 0.222, 0.126),
    ]
    for ring_i, (count, r_rad, z_off) in enumerate(rings):
        for k in range(count):
            a = (k / max(1, count)) * math.tau + ring_i * 0.31 + rng.uniform(-0.07, 0.07)
            rr = r_rad + rng.uniform(-0.007, 0.007)
            x = math.cos(a) * rr
            y = math.sin(a) * rr
            z = z_off + rng.uniform(-0.004, 0.007)
            rad = rng.uniform(0.029, 0.035)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rad, location=(x, y, z))
            r_obj = bpy.context.active_object
            set_smooth(r_obj)
            r_obj.data.materials.append(m_roe)
            roe_objs.append(r_obj)

    bpy.ops.object.select_all(action="DESELECT")
    for o in [base, butter, roe_bed] + roe_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    base.name = "Seafood_Caviar"
    add_planar_uv(base)
    ground_and_center(base)
    return base


def build_mussel_piece():
    # Glossy wet obsidian-navy mussel half-shell + vivid saffron meat + ruby sun-dried tomato
    bpy.ops.mesh.primitive_uv_sphere_add(segments=22, ring_count=14, radius=0.26, location=(0, 0, 0))
    shell = bpy.context.active_object
    for v in shell.data.vertices:
        if v.co.z > 0.02:
            v.co.z = 0.02 - (v.co.z - 0.02) * 0.35
        t = (v.co.x + 0.26) / 0.52
        taper = 0.55 + 0.65 * math.sin(t * math.pi * 0.85)
        v.co.x *= 1.32
        v.co.y *= 0.68 * taper
        v.co.z *= 0.48
    set_smooth(shell)
    shell.data.materials.append(make_mat("Meshy_MusselShell", (0.015, 0.022, 0.045), roughness=0.14))

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.15, location=(0.03, 0, 0.062))
    meat = bpy.context.active_object
    for v in meat.data.vertices:
        v.co.x *= 1.36
        v.co.y *= 0.74
        v.co.z *= 0.54
        n = noise(Vector((v.co.x * 12, v.co.y * 12, v.co.z * 12))) * 0.016
        v.co.x += n
        v.co.y += n
    set_smooth(meat)
    meat.data.materials.append(make_mat("Meshy_MusselMeat", (0.62, 0.18, 0.025), roughness=0.10))

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.058, location=(-0.05, 0.03, 0.115))
    tomato = bpy.context.active_object
    tomato.scale = (1.3, 0.68, 0.44)
    bpy.ops.object.transform_apply(scale=True)
    set_smooth(tomato)
    tomato.data.materials.append(make_mat("Meshy_MusselTomato", (0.44, 0.015, 0.008), roughness=0.12))

    bpy.ops.object.select_all(action="DESELECT")
    for o in (shell, meat, tomato):
        o.select_set(True)
    bpy.context.view_layer.objects.active = shell
    bpy.ops.object.join()
    shell.name = "Seafood_Mussel"
    add_planar_uv(shell)
    ground_and_center(shell)
    return shell


def build_squid_ring():
    bpy.ops.mesh.primitive_torus_add(major_segments=32, minor_segments=14, major_radius=0.175, minor_radius=0.058, location=(0, 0, 0))
    ring = bpy.context.active_object
    ring.name = "Seafood_SquidRing"
    for v in ring.data.vertices:
        ang = math.atan2(v.co.y, v.co.x)
        ripple = 1.0 + 0.08 * math.sin(ang * 3.0) + 0.05 * math.cos(ang * 5.0)
        v.co.x *= 1.08 * ripple
        v.co.y *= 0.94 * ripple
        v.co.z *= 0.88 + 0.12 * math.sin(ang * 2.0)
    set_smooth(ring)
    add_planar_uv(ring)
    ground_and_center(ring)
    ring.data.materials.append(make_mat("Meshy_SquidPearl", (0.68, 0.48, 0.28), roughness=0.12))
    return ring


def build_white_fillet():
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.25, location=(0, 0, 0))
    f = bpy.context.active_object
    f.name = "Seafood_WhiteFillet"
    for v in f.data.vertices:
        v.co.x *= 1.24
        v.co.y *= 0.76
        v.co.z *= 0.36
        flake = math.sin(v.co.x * 26.0 + v.co.y * 10.0) * 0.014
        v.co.z += flake
    set_smooth(f)
    add_planar_uv(f)
    ground_and_center(f)
    f.data.materials.append(make_mat("Meshy_WhiteFillet", (0.76, 0.62, 0.40), roughness=0.16))
    return f


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    exported = []

    fish_glb = find_first([DL_DIR], "*Atlantic_salmon_fish*.glb")
    if fish_glb:
        exported.append(import_meshy_mesh(fish_glb, "Seafood_WholeFish", 1.56, 3600))

    fillet_glb = find_first([DL_DIR], "*Grilled_Salmon_Fillet*.glb")
    if fillet_glb:
        exported.append(import_meshy_mesh(fillet_glb, "Seafood_SalmonFillet", 0.76, 3000))

    shrimp_glb = find_first([DL_DIR], "*model_generate_1.glb") or find_first([DL_DIR], "*shrimp*.glb")
    if shrimp_glb:
        exported.append(import_meshy_mesh(shrimp_glb, "Seafood_Shrimp", 0.56, 2800, scale_xyz=(1.0, 1.0, 2.8)))

    nugget_glb = find_first([DL_DIR], "*Chicken_Nugget*.glb")
    if nugget_glb:
        exported.append(import_meshy_mesh(nugget_glb, "Seafood_Cutlet", 0.62, 2600))

    gyoza_src = find_first([AINUSHA_RAW], "*plump_Russian_pelmeni*.glb")
    if gyoza_src:
        exported.append(import_meshy_mesh(gyoza_src, "Seafood_Gyoza", 0.58, 2200, scale_xyz=(1.28, 0.74, 0.95)))

    mussel_glb = find_first([DL_DIR], "*Mussels*.glb")
    if mussel_glb:
        exported.append(import_meshy_mesh(mussel_glb, "Seafood_Mussel", 0.56, 2600))
    else:
        exported.append(build_mussel_piece())

    exported.append(build_caviar_tartlet())
    exported.append(build_squid_ring())
    exported.append(build_white_fillet())

    bpy.ops.object.select_all(action="DESELECT")
    for o in exported:
        o.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
        export_image_format="JPEG",
        export_jpeg_quality=85,
    )
    print(f"[SEAFOOD EXPORT] {OUT_GLB} = {os.path.getsize(OUT_GLB)/1024:.1f} KB")


if __name__ == "__main__":
    main()
