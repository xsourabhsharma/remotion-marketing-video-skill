"""A station tracking shot. Render in a new Blender background process."""

import argparse
import math
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector


def parameters():
    parser = argparse.ArgumentParser()
    parser.add_argument("plates", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--optix", action="store_true")
    parser.add_argument("--proof", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Use a fresh background session without a .blend file.")
    for i in range(121):
        path = args.plates / f"element-{i:03}.png"
        if not path.is_file() or path.is_symlink() or not 0 < path.stat().st_size < 16_000_000:
            raise ValueError(f"Expected a rendered poster at {path}")
    if args.output.exists():
        raise FileExistsError("Supply a new output directory.")
    return args


def surface(name, color, rough=0.32, metal=0, light=0, texture=None):
    mat = bpy.data.materials.new(name)
    if bpy.app.version < (5, 0, 0):
        mat.use_nodes = True
    graph = mat.node_tree
    bs = graph.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*color, 1)
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    if light:
        bs.inputs["Emission Color"].default_value = (*color, 1)
        bs.inputs["Emission Strength"].default_value = light
    if texture:
        scale, amount, distance = texture
        coord = graph.nodes.new("ShaderNodeTexCoord")
        noise = graph.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = scale
        noise.inputs["Detail"].default_value = 4
        noise.inputs["Roughness"].default_value = 0.67
        graph.links.new(coord.outputs["Object"], noise.inputs["Vector"])
        bump = graph.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = amount
        bump.inputs["Distance"].default_value = distance
        graph.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        graph.links.new(bump.outputs["Normal"], bs.inputs["Normal"])
        tint = graph.nodes.new("ShaderNodeValToRGB")
        tint.color_ramp.elements[0].position = 0.29
        tint.color_ramp.elements[1].position = 0.72
        tint.color_ramp.elements[0].color = (*[c * 0.5 for c in color], 1)
        tint.color_ramp.elements[1].color = (*color, 1)
        graph.links.new(noise.outputs["Fac"], tint.inputs["Fac"])
        graph.links.new(tint.outputs[0], bs.inputs["Base Color"])
        gloss = graph.nodes.new("ShaderNodeMapRange")
        gloss.inputs[3].default_value = rough * 0.43
        gloss.inputs[4].default_value = min(1, rough * 1.55)
        graph.links.new(noise.outputs["Fac"], gloss.inputs[0])
        graph.links.new(gloss.outputs[0], bs.inputs["Roughness"])
    return mat


def link(scene, name, data, xyz):
    obj = bpy.data.objects.new(name, data)
    obj.location = xyz
    scene.collection.objects.link(obj)
    return obj


def box(scene, name, mat, xyz, size, radius=0, parts=2):
    x, y, z = [d / 2 for d in size]
    coords = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
              (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(coords, [], faces)
    mesh.materials.append(mat)
    obj = link(scene, name, mesh, xyz)
    if radius:
        bevel = obj.modifiers.new("Profile", "BEVEL")
        bevel.width = radius
        bevel.segments = parts
        bevel.harden_normals = True
    return obj


def label(scene, text, position, size, mat):
    letters = bpy.data.curves.new(text, "FONT")
    letters.body = text
    letters.align_y = "CENTER"
    letters.size = size
    letters.extrude = 0.001
    letters.materials.append(mat)
    obj = link(scene, text, letters, position)
    obj.rotation_euler.x = math.pi / 2
    return obj


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def soft(scene, xyz, target, watts, width, height, rgb):
    data = bpy.data.lights.new("Tube bounce", "AREA")
    data.shape = "RECTANGLE"
    data.energy = watts
    data.size, data.size_y = width, height
    data.color = rgb
    lamp = link(scene, "Tube bounce", data, xyz)
    aim(lamp, target)
    return lamp


def tiled(scene, name, mat, records, bevel):
    mesh = bpy.data.meshes.new(name)
    vertices, faces = [], []
    for x, y, z, width, depth, height in records:
        n = len(vertices)
        for plane in [z - height / 2, z + height / 2]:
            for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                vertices.append((x + u * width / 2, y + v * depth / 2, plane))
        for face in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
                     (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]:
            faces.append(tuple(n + i for i in face))
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    obj = link(scene, name, mesh, (0, 0, 0))
    mod = obj.modifiers.new("Glazed edge", "BEVEL")
    mod.width = bevel
    mod.segments = 2
    mod.harden_normals = True


def screen(scene, plates):
    frame = surface("Oxide", (0.03, 0.03, 0.024), 0.26, 0.65)
    trim = surface("Trim", (0.27, 0.26, 0.22), 0.27, 0.9)
    box(scene, "Back", frame, (0, -0.095, 1.586), (4.33, 0.143, 2.46), 0.022, 4)
    box(scene, "Brushed trim", trim, (0, -0.164, 1.586), (4.293, 0.028, 2.42), 0.009, 3)
    box(scene, "Seal", frame, (0, -0.177, 1.586), (4.275, 0.014, 2.406), 0.005, 3)
    mat = surface("Print behind glass", (0.95, 0.95, 0.95), 0.15)
    graph = mat.node_tree
    bs = graph.nodes.get("Principled BSDF")
    bs.inputs["Emission Strength"].default_value = 1.06
    bs.inputs["Coat Weight"].default_value = 0.10
    bs.inputs["Specular IOR Level"].default_value = 0.24
    bs.inputs["Coat Roughness"].default_value = 0.09
    tex = graph.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str((plates / "element-000.png").resolve()))
    if tuple(tex.image.size) != (1920, 1080):
        raise ValueError("Render the posters at 1920x1080 first.")
    tex.extension = "EXTEND"
    for socket in ["Base Color", "Emission Color"]:
        graph.links.new(tex.outputs["Color"], bs.inputs[socket])
    mesh = bpy.data.meshes.new("Print")
    mesh.from_pydata([(-2.096, 0, -1.179), (2.096, 0, -1.179),
                      (2.096, 0, 1.179), (-2.096, 0, 1.179)], [], [(0, 1, 2, 3)])
    mesh.materials.append(mat)
    uv = mesh.uv_layers.new(name="Poster")
    for i, xy in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = xy
    link(scene, "Artwork", mesh, (0, -0.186, 1.586))
    return tex.image


def platform(scene):
    randomizer = random.Random(338)
    black = surface("Painted iron", (0.016, 0.021, 0.024), 0.29, 0.45, texture=(17, 0.21, 0.002))
    grout = surface("Grout", (0.14, 0.15, 0.14), 0.54)
    chrome = surface("Brushed steel", (0.4, 0.45, 0.47), 0.24, 0.91, texture=(100, 0.17, 0.001))
    wall = surface("Porcelain", (0.52, 0.57, 0.495), 0.19, texture=(3.9, 0.33, 0.002))
    jade = surface("Bottle green", (0.018, 0.136, 0.119), 0.23, 0.17, texture=(8.4, 0.19, 0.0024))
    stone = surface("Basalt", (0.103, 0.11, 0.09), 0.2, 0.18, texture=(34, 0.32, 0.002))
    concrete = surface("Cast panel", (0.205, 0.213, 0.198), 0.63, texture=(25, 0.62, 0.015))
    lettering = surface("Lettering", (1, 0.994, 0.948), light=0.65)
    amber = surface("Yellow enamel", (0.88, 0.45, 0.013), 0.27, 0.15)
    tube = surface("Diffuser", (1, 0.93, 0.75), light=4)
    red = surface("Oxblood PVC", (0.42, 0.041, 0.01), 0.25, 0.16)
    box(scene, "Mortar", grout, (0, 0.054, 1.9), (34, 0.11, 4.1))
    box(scene, "Foundation", grout, (0, -6.5, -0.061), (34, 13, 0.095))
    box(scene, "Ceiling", black, (0, -6, 3.765), (34, 12, 0.25))
    tiled(scene, "Stones", stone, [
        (i * 0.76, -0.354 - j * 0.7, -0.025, 0.758, 0.698, 0.05)
        for i in range(-20, 21) for j in range(17)
    ], 0.0014)
    for mat, rows in [(wall, [*range(4, 12), *range(13, 16), 18, 19, 20]),
                      (jade, [0, 1, 2, 3, 12, 16, 17])]:
        tiled(scene, "Subway tile", mat, [
            (i * 0.432 + (j % 2) * 0.216, -0.012 + randomizer.uniform(-0.001, 0.001),
             0.18 * j + 0.09, 0.427, 0.029, 0.176)
            for i in range(-33, 34) for j in rows
        ], 0.0059)
    box(scene, "Skirting", black, (0, -0.04, 0.051), (34, 0.05, 0.104), 0.006)
    box(scene, "Waist rail", chrome, (0, -0.06, 0.71), (34, 0.044, 0.028), 0.007)
    box(scene, "Skirting cap", chrome, (0, -0.07, 0.109), (34, 0.047, 0.012), 0.003)
    for i in range(-9, 10):
        x = 1.4 * i
        box(scene, "Lintel", concrete, (x, -4.5, 3.58), (0.192, 9, 0.29), 0.009)
        box(scene, "Soffit", concrete, (x, -4.5, 3.618), (1.396, 9, 0.09))
        for y in [-0.71, -3.55]:
            box(scene, "Housing", black, (x, y, 3.369), (1.384, 0.187, 0.121), 0.009)
            box(scene, "Lamp", tube, (x, y, 3.3), (1.323, 0.121, 0.031), 0.009)
    for j in range(7):
        box(scene, "Duct", black if j != 2 else red, (0, -1.21 - j * 0.09, 3.368),
            (28, 0.077, 0.085), 0.036, 4)
    for x in [-10, -5, 0, 5, 10]:
        soft(scene, (x, -0.68, 3.25), (x, -0.36, 1), 31, 4.72, 0.12, (0.81, 1, 0.83))
        soft(scene, (x, -3.54, 3.23), (x, -2.8, 0), 21, 4.7, 0.135, (0.61, 0.87, 1))
        soft(scene, (x, -7.9, 2.83), (x, -3.8, 1.7), 50, 4.67, 0.425, (0.66, 0.9, 1))
    for sign in [-1, 1]:
        x = sign * 3.745
        box(scene, "Station board", black, (x, -0.079, 1.903), (2.254, 0.091, 0.51), 0.019)
        box(scene, "Route", amber, (x - 0.851, -0.139, 1.9), (0.36, 0.04, 0.36), 0.018)
        label(scene, "3", (x - 0.937, -0.163, 1.906), 0.29, black)
        label(scene, "North Hall" if sign == 1 else "West Exit", (x - 0.536, -0.142, 1.906), 0.317, lettering)
        box(scene, "Track info", black, (x, -0.052, 1.371), (0.586, 0.051, 0.76), 0.009)
        box(scene, "Route map", wall, (x, -0.081, 1.37), (0.564, 0.016, 0.719), 0.003)
        for j, col in enumerate([black, jade, red, amber, black, black]):
            box(scene, "Line", col, (x - 0.093 + j * 0.037, -0.093, 1.397),
                (0.009, 0.009, 0.535 * (1 - (j % 4) * 0.08)))
        for j in range(15):
            box(scene, "Stops", black, (x, -0.092, 1.135 + j * 0.034),
                (0.437 - randomizer.uniform(0.01, 0.11), 0.009, 0.006))
        for i in range(3):
            x = sign * (2.868 + i * 4.4)
            box(scene, "Column", black, (x, -3.61, 1.75), (0.61, 0.648, 3.51), 0.057, 5)
            for j in range(17):
                box(scene, "Tile", jade, (x, -3.61, 0.1 + j * 0.207), (0.62, 0.66, 0.204), 0.012, 3)
            box(scene, "Boot", black, (x, -3.61, 0.154), (0.63, 0.67, 0.306), 0.022)
            box(scene, "Strip", amber, (x, -3.61, 1.575), (0.626, 0.664, 0.047), 0.016, 4)
        x = sign * 6.124
        for s in [-1, 1]:
            box(scene, "Bench legs", chrome, (x + s * 0.799, -0.51, 0.204), (0.065, 0.47, 0.401), 0.019)
        for j in range(8):
            box(scene, "Seat rails", chrome, (x, -0.277 - j * 0.061, 0.435), (2.15, 0.052, 0.084), 0.017)
        for j in range(13):
            box(scene, "Glazing", jade, (x + sign * (1.55 + j * 1.05), -0.171, 1.64),
                (1.033, 0.091, 2.964), 0.014)
    for y in [-2.84, -2.804]:
        box(scene, "Safety strip", amber, (0, y, 0.001), (31, 0.025, 0.003))
    tiled(scene, "Tactile paving", chrome, [
        (i * 0.15, -2.639 + j * 0.071, 0.004, 0.128, 0.023, 0.009)
        for i in range(-100, 101) for j in range(4)
    ], 0.004)


def shoot(scene, frame):
    t = frame / 191
    x = 8.06 * (t - 0.5)
    cam = scene.camera
    cam.location = (x, -5.5 - 0.48 * math.sin(t * math.pi), 1.106 + 0.09 * t + 0.007 * math.sin(t * math.pi * 5))
    point = (x * 0.026, -0.162, 1.471)
    aim(cam, point)
    cam.data.dof.focus_distance = (cam.location - Vector(point)).length
    for prop in ["location", "rotation_euler"]:
        cam.keyframe_insert(data_path=prop, frame=frame + 1)
    cam.data.keyframe_insert(data_path="dof.focus_distance", frame=frame + 1)


def main():
    args = parameters()
    scene = bpy.data.scenes.new("North Hall")
    bpy.context.window.scene = scene
    scene.render.engine = "CYCLES"
    if args.optix:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "OPTIX"
        devices = prefs.get_devices_for_type("OPTIX")
        if not any(d.type == "OPTIX" for d in devices):
            raise RuntimeError("No OptiX device. Omit --optix to use CPU.")
        for device in devices:
            device.use = device.type == "OPTIX"
        scene.cycles.device = "GPU"
        scene.cycles.denoiser = "OPTIX"
    scene.cycles.max_bounces = 5
    scene.cycles.sample_clamp_indirect = 3
    scene.cycles.samples = 9 if args.proof else 40
    scene.cycles.use_denoising = True
    scene.render.use_persistent_data = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.compression = 18
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 50 if args.proof else 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.use_overwrite = False
    scene.render.fps = 30
    lens = bpy.data.cameras.new("Tracking")
    lens.lens = 31.2
    lens.dof.use_dof = True
    lens.dof.aperture_fstop = 1.65
    scene.camera = link(scene, "Camera", lens, (0, -6, 1.4))
    platform(scene)
    plate = screen(scene, args.plates)
    args.output.mkdir()
    for mark in range(-1, 193):
        shoot(scene, mark)
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.49
    for frame in ([0, 24, 42, 72, 95, 149, 171, 180] if args.proof else range(181)):
        scene.frame_set(frame + 1)
        view = round(max(0, min(1, (frame - 46) / 99)) * 120)
        path = str((args.plates / f"element-{view:03}.png").resolve())
        if plate.filepath != path:
            plate.filepath = path
            plate.reload()
            if tuple(plate.size) != (1920, 1080):
                raise ValueError(f"Expected a 1920x1080 RGB or RGBA image at {path}")
        target = args.output / f"{frame:03}.png"
        scene.render.filepath = str(target.resolve())
        bpy.ops.render.render(write_still=True)
        if not target.is_file() or not target.stat().st_size:
            raise RuntimeError(f"Missing frame {target}")


if __name__ == "__main__":
    main()
