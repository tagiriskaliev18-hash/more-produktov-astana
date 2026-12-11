import bpy, glob, os
for f in sorted(glob.glob(r'C:\Users\user\.gemini\antigravity\brain\fad35041-36e7-491d-b0dc-97b51b785665\browser_sandbox\downloads\*.glb')):
    if 'cinnamon' in f.lower() or 'pizza' in f.lower() or 'central_asian' in f.lower() or '_1.glb' in f and 'salmon_fish' in f or '_2.glb' in f: continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try:
        bpy.ops.import_scene.gltf(filepath=f)
        ms = [o for o in bpy.data.objects if o.type=='MESH']
        mats = [m.name for m in bpy.data.materials]
        imgs = [(i.name, list(i.size)) for i in bpy.data.images if i.size[0]>0]
        print(os.path.basename(f), 'meshes:', [(m.name, [round(x,2) for x in m.dimensions], sum(max(1,len(p.vertices)-2) for p in m.data.polygons)) for m in ms], 'mats:', mats, 'imgs:', imgs)
    except Exception as e:
        print('ERR', os.path.basename(f), e)
