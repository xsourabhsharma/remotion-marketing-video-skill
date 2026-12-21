"""Render original two-view lettering from a fresh Blender background process."""

import argparse
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

def load_model(path):
    if path.suffix.lower() != ".json" or path.stat().st_size > 2_000_000:
        raise ValueError("Supply the geometry.json from turn-geometry.mjs.")
    data = json.loads(path.read_text(encoding="utf-8"))
    parts, cameras = data["parts"], data["cameras"]
    if not 1 <= len(parts) <= 5000 or len(cameras) != 121:
        raise ValueError("Unexpected model size.")
    for rows, size in [(parts, 13), (cameras, 3)]:
        for row in rows:
            if len(row) != size or not all(type(n) in (int, float) and math.isfinite(n) and abs(n) <= 100 for n in row):
                raise ValueError("Invalid geometric coordinates.")
    return parts, cameras


def enamel(label, color, metal, rough):
    material = bpy.data.materials.new(label)
    if bpy.app.version < (5, 0, 0):
        material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.0)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Coat Weight"].default_value = 0.1
    shader.inputs["Coat Roughness"].default_value = 0.16
    return material


def sculpture(scene, palette, parts):
    vertices, quads = [], []
    for low, high, x0, x1, y0, y1, x2, x3, y2, y3, *_ in parts:
        n = len(vertices)
        vertices.extend([(x0, y0, low), (x1, y0, low), (x1, y1, low), (x0, y1, low),
                         (x2, y2, high), (x3, y2, high), (x3, y3, high), (x2, y3, high)])
        for face in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
                     (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]:
            quads.append(tuple(n + k for k in face))
    geometry = bpy.data.meshes.new("Orthogonal intersections")
    geometry.from_pydata(vertices, [], quads)
    geometry.update()
    for material in palette:
        geometry.materials.append(material)
    for face in geometry.polygons:
        face.material_index = [2, 2, 0, 1, 0, 1][face.index % 6]
    sculpture = bpy.data.objects.new("LOOK + AGAIN", geometry)
    scene.collection.objects.link(sculpture)
    edges = sculpture.modifiers.new("Machined edges", "BEVEL")
    edges.width = 0.002
    edges.segments = 3
    edges.harden_normals = True
    edges.material = -1
    print("Solid parts", len(vertices) // 8, flush=True)
    return sculpture

def look(obj, point=(0, 0, 0)):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()


def studio(scene):
    for name, xyz, w, h, watts, tint in [
        ("Softbox", (-3, -5, 4), 5, 2, 560, (1, 0.93, 0.85)),
        ("Window", (4.5, -2.7, 2.5), 2.1, 4, 330, (0.95, 0.98, 1)),
        ("Back strip", (-2.2, 2, 3), 3.8, 0.57, 720, (0.85, 0.93, 1)),
        ("Rim", (2.8, 3, 0), 4, 0.31, 270, (1, 0.92, 0.7)),
        ("Bounce", (-2, -3, -3.4), 4, 1.2, 185, (0.95, 0.96, 1)),
    ]:
        panel = bpy.data.lights.new(name, "AREA")
        panel.energy = watts * 0.6
        panel.shape = "RECTANGLE"
        panel.size = w
        panel.size_y = h
        panel.color = tint
        lamp = bpy.data.objects.new(name, panel)
        scene.collection.objects.link(lamp)
        lamp.location = xyz
        look(lamp)
    sky = bpy.data.worlds.new("Pale studio")
    if bpy.app.version < (5, 0, 0):
        sky.use_nodes = True
    sky.node_tree.nodes.get("Background").inputs["Color"].default_value = (0.19, 0.21, 0.26, 1)
    scene.world = sky
    lens = bpy.data.cameras.new("Projection")
    lens.type = "ORTHO"
    camera = bpy.data.objects.new("Projection", lens)
    scene.collection.objects.link(camera)
    scene.camera = camera
    return camera


def angle(camera, view):
    a, elevation, size = view
    camera.location = (9 * math.sin(a), -9 * math.cos(a), 9 * math.tan(elevation))
    camera.data.ortho_scale = size
    look(camera)


def render():
    parser = argparse.ArgumentParser()
    parser.add_argument("model", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--optix", action="store_true")
    parser.add_argument("--proof", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Run in a fresh background session without a .blend file.")
    parts, cameras = load_model(args.model)
    scene = bpy.data.scenes.new("Two readings")
    bpy.context.window.scene = scene
    scene.render.engine = "CYCLES"
    if args.optix:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "OPTIX"
        devices = prefs.get_devices_for_type("OPTIX")
        if not any(d.type == "OPTIX" for d in devices):
            raise RuntimeError("No OptiX device. Omit --optix for CPU rendering.")
        for device in devices:
            device.use = device.type == "OPTIX"
        scene.cycles.device = "GPU"
        scene.cycles.denoiser = "OPTIX"
    scene.cycles.max_bounces = 5
    scene.cycles.samples = 10 if args.proof else 32
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.use_persistent_data = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.compression = 18
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 50 if args.proof else 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.use_overwrite = False
    camera = studio(scene)
    sculpture(scene, [
        enamel("Mandarin", (0.89, 0.036, 0.002), 0.42, 0.32),
        enamel("Ultramarine", (0.006, 0.029, 0.60), 0.4, 0.36),
        enamel("Brushed aluminium", (0.34, 0.38, 0.47), 0.95, 0.22),
    ], parts)
    args.output.mkdir()
    for frame in ([0, 24, 60, 96, 120] if args.proof else range(len(cameras))):
        angle(camera, cameras[frame])
        target = args.output / f"{frame:03}.png"
        scene.render.filepath = str(target.resolve())
        bpy.ops.render.render(write_still=True)
        if not target.is_file() or not target.stat().st_size:
            raise RuntimeError(f"Missing frame {target}")


if __name__ == "__main__":
    render()
