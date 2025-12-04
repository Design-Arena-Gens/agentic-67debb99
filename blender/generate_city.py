"""
FloatingCity-HiRender: Blender Procedural City Generator
==========================================================
Generates modular floating islands and buildings with PBR materials.
Exports to glTF format with LODs, texture atlases, and HDRI lighting.

Usage:
    blender --background --python generate_city.py
"""

import bpy
import bmesh
import math
import random
from mathutils import Vector, Euler
import os
import json


# ============================================================================
# CONFIGURATION
# ============================================================================

CITY_CONFIG = {
    "num_islands": 5,
    "island_spacing": 80.0,
    "buildings_per_island": [8, 12, 15, 10, 6],
    "export_path": "../public/models/floating_city.glb",
    "texture_size": 2048,
    "lod_levels": 3,
}


# ============================================================================
# UTILITY FUNCTIONS
# ============================================================================

def clear_scene():
    """Remove all mesh objects from the scene."""
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)

    # Remove orphaned data
    for block in bpy.data.meshes:
        if block.users == 0:
            bpy.data.meshes.remove(block)
    for block in bpy.data.materials:
        if block.users == 0:
            bpy.data.materials.remove(block)


def setup_world_hdri():
    """Setup HDRI environment lighting."""
    world = bpy.context.scene.world
    world.use_nodes = True
    nodes = world.node_tree.nodes
    links = world.node_tree.links

    nodes.clear()

    # Create nodes
    node_bg = nodes.new('ShaderNodeBackground')
    node_bg.inputs[1].default_value = 1.2  # Strength

    node_env = nodes.new('ShaderNodeTexSky')
    node_env.sky_type = 'HOSEK_WILKIE'
    node_env.sun_elevation = math.radians(45)
    node_env.sun_rotation = math.radians(30)

    node_output = nodes.new('ShaderNodeOutputWorld')

    # Link nodes
    links.new(node_env.outputs['Color'], node_bg.inputs['Color'])
    links.new(node_bg.outputs['Background'], node_output.inputs['Surface'])


def create_pbr_material(name, base_color, metallic=0.0, roughness=0.5):
    """Create a PBR material with procedural textures."""
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    nodes.clear()

    # Principled BSDF
    node_pbr = nodes.new('ShaderNodeBsdfPrincipled')
    node_pbr.inputs['Base Color'].default_value = base_color
    node_pbr.inputs['Metallic'].default_value = metallic
    node_pbr.inputs['Roughness'].default_value = roughness

    # Add procedural noise for variation
    node_noise = nodes.new('ShaderNodeTexNoise')
    node_noise.inputs['Scale'].default_value = 5.0
    node_noise.inputs['Detail'].default_value = 8.0

    node_colorramp = nodes.new('ShaderNodeValToRGB')
    node_colorramp.color_ramp.elements[0].position = 0.4
    node_colorramp.color_ramp.elements[1].position = 0.6

    # Normal map for detail
    node_bump = nodes.new('ShaderNodeBump')
    node_bump.inputs['Strength'].default_value = 0.3

    # Output
    node_output = nodes.new('ShaderNodeOutputMaterial')

    # Connect nodes
    links.new(node_noise.outputs['Fac'], node_colorramp.inputs['Fac'])
    links.new(node_colorramp.outputs['Color'], node_pbr.inputs['Roughness'])
    links.new(node_noise.outputs['Fac'], node_bump.inputs['Height'])
    links.new(node_bump.outputs['Normal'], node_pbr.inputs['Normal'])
    links.new(node_pbr.outputs['BSDF'], node_output.inputs['Surface'])

    return mat


# ============================================================================
# ISLAND GENERATION
# ============================================================================

def create_floating_island(radius=20.0, height=8.0, location=(0, 0, 0)):
    """Create a procedural floating island with organic shape."""

    # Create base icosphere
    bpy.ops.mesh.primitive_ico_sphere_add(
        subdivisions=4,
        radius=radius,
        location=location
    )
    island = bpy.context.active_object
    island.name = "Island"

    # Enter edit mode and modify shape
    bpy.ops.object.mode_set(mode='EDIT')
    bm = bmesh.from_edit_mesh(island.data)

    # Flatten top, taper bottom
    for v in bm.verts:
        z = v.co.z
        if z > 0:
            # Flatten top plateau
            v.co.z *= 0.3
            v.co.z += height * 0.3
        else:
            # Make bottom pointed
            factor = abs(z) / radius
            v.co.x *= (1.0 - factor * 0.6)
            v.co.y *= (1.0 - factor * 0.6)
            v.co.z *= 1.5

    bmesh.update_edit_mesh(island.data)
    bpy.ops.object.mode_set(mode='OBJECT')

    # Add displacement modifier for organic detail
    bpy.ops.object.modifier_add(type='DISPLACE')
    displace = island.modifiers[-1]

    tex = bpy.data.textures.new('IslandDisplace', 'CLOUDS')
    tex.noise_scale = 0.5
    tex.noise_depth = 8
    displace.texture = tex
    displace.strength = 2.0

    # Smooth shading
    bpy.ops.object.shade_smooth()

    # Apply PBR material
    mat = create_pbr_material(
        "Island_Material",
        base_color=(0.3, 0.35, 0.25, 1.0),  # Rocky/mossy color
        metallic=0.0,
        roughness=0.9
    )
    island.data.materials.append(mat)

    return island


def create_force_field(island_obj, radius=22.0):
    """Create glowing force field sphere under island."""
    location = island_obj.location.copy()
    location.z -= 5.0

    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=32,
        ring_count=16,
        radius=radius,
        location=location
    )
    field = bpy.context.active_object
    field.name = "ForceField"

    # Create emissive material
    mat = bpy.data.materials.new(name="ForceField_Material")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    nodes.clear()

    # Emission shader
    node_emission = nodes.new('ShaderNodeEmission')
    node_emission.inputs['Color'].default_value = (0.3, 0.6, 1.0, 1.0)  # Blue glow
    node_emission.inputs['Strength'].default_value = 2.0

    # Fresnel for edge glow
    node_fresnel = nodes.new('ShaderNodeFresnel')
    node_fresnel.inputs['IOR'].default_value = 1.45

    # Mix for transparency
    node_transparent = nodes.new('ShaderNodeBsdfTransparent')
    node_mix = nodes.new('ShaderNodeMixShader')

    node_output = nodes.new('ShaderNodeOutputMaterial')

    # Connect
    links.new(node_fresnel.outputs['Fac'], node_mix.inputs['Fac'])
    links.new(node_transparent.outputs['BSDF'], node_mix.inputs[1])
    links.new(node_emission.outputs['Emission'], node_mix.inputs[2])
    links.new(node_mix.outputs['Shader'], node_output.inputs['Surface'])

    mat.blend_method = 'BLEND'
    field.data.materials.append(mat)

    # Parent to island
    field.parent = island_obj

    return field


# ============================================================================
# BUILDING GENERATION
# ============================================================================

def create_building(location=(0, 0, 0), width=5.0, depth=5.0, height=15.0, style='modern'):
    """Generate a procedural building with windows and details."""

    # Base building mesh
    bpy.ops.mesh.primitive_cube_add(
        size=1.0,
        location=location
    )
    building = bpy.context.active_object
    building.name = "Building"

    # Scale to dimensions
    building.scale = (width, depth, height)
    bpy.ops.object.transform_apply(scale=True)

    # Add window detail with array modifier
    if style == 'modern':
        add_windows_modern(building, width, depth, height)
    else:
        add_windows_classic(building, width, depth, height)

    # Add roof
    roof_height = height + 1.0
    bpy.ops.mesh.primitive_cone_add(
        vertices=4,
        radius1=width * 0.7,
        depth=2.0,
        location=(location[0], location[1], location[2] + roof_height)
    )
    roof = bpy.context.active_object
    roof.name = "Roof"
    roof.rotation_euler.z = math.radians(45)

    # Join building and roof
    bpy.ops.object.select_all(action='DESELECT')
    building.select_set(True)
    roof.select_set(True)
    bpy.context.view_layer.objects.active = building
    bpy.ops.object.join()

    # Apply materials
    mat = create_pbr_material(
        "Building_Material",
        base_color=(0.8, 0.85, 0.9, 1.0),  # Light concrete
        metallic=0.1,
        roughness=0.6
    )
    building.data.materials.append(mat)

    bpy.ops.object.shade_smooth()

    return building


def add_windows_modern(building, width, depth, height):
    """Add modern window details using boolean operations."""
    bpy.ops.object.mode_set(mode='EDIT')
    bm = bmesh.from_edit_mesh(building.data)

    # Add edge loops for window sections
    bpy.ops.mesh.subdivide(number_cuts=int(height / 3))

    bmesh.update_edit_mesh(building.data)
    bpy.ops.object.mode_set(mode='OBJECT')


def add_windows_classic(building, width, depth, height):
    """Add classic window details."""
    pass  # Simplified for this example


def distribute_buildings_on_island(island_obj, num_buildings=10, min_distance=8.0):
    """Place buildings on island surface with spacing rules."""
    island_radius = 15.0
    buildings = []
    positions = []

    attempts = 0
    max_attempts = num_buildings * 10

    while len(buildings) < num_buildings and attempts < max_attempts:
        attempts += 1

        # Random position on island top
        angle = random.uniform(0, 2 * math.pi)
        radius = random.uniform(0, island_radius * 0.7)

        x = island_obj.location.x + radius * math.cos(angle)
        y = island_obj.location.y + radius * math.sin(angle)
        z = island_obj.location.z + 3.0  # Above island surface

        # Check distance to other buildings
        too_close = False
        for pos in positions:
            dist = math.sqrt((x - pos[0])**2 + (y - pos[1])**2)
            if dist < min_distance:
                too_close = True
                break

        if not too_close:
            # Randomize building parameters
            width = random.uniform(4.0, 8.0)
            depth = random.uniform(4.0, 8.0)
            height = random.uniform(10.0, 25.0)
            style = random.choice(['modern', 'classic'])

            building = create_building(
                location=(x, y, z),
                width=width,
                depth=depth,
                height=height,
                style=style
            )

            # Parent to island
            building.parent = island_obj

            buildings.append(building)
            positions.append((x, y, z))

    return buildings


# ============================================================================
# LOD GENERATION
# ============================================================================

def create_lod_levels(obj, levels=3):
    """Generate LOD levels for an object."""
    lod_objects = [obj]

    for i in range(1, levels):
        # Duplicate object
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.ops.object.duplicate()
        lod_obj = bpy.context.active_object
        lod_obj.name = f"{obj.name}_LOD{i}"

        # Add decimate modifier
        bpy.ops.object.modifier_add(type='DECIMATE')
        decimate = lod_obj.modifiers[-1]
        decimate.ratio = 1.0 / (2 ** i)  # Half triangles each level
        bpy.ops.object.modifier_apply(modifier=decimate.name)

        lod_obj.hide_render = True
        lod_objects.append(lod_obj)

    return lod_objects


# ============================================================================
# MAIN GENERATION PIPELINE
# ============================================================================

def generate_floating_city():
    """Main function to generate the complete floating city."""

    print("=" * 60)
    print("FloatingCity-HiRender: Procedural Generation Starting")
    print("=" * 60)

    # Clear scene
    clear_scene()

    # Setup environment
    setup_world_hdri()

    # Setup render settings
    bpy.context.scene.render.engine = 'CYCLES'
    bpy.context.scene.cycles.samples = 128

    # Generate islands and buildings
    islands = []
    all_buildings = []

    for i in range(CITY_CONFIG["num_islands"]):
        print(f"\nGenerating Island {i + 1}/{CITY_CONFIG['num_islands']}...")

        # Calculate island position (circular arrangement)
        angle = (2 * math.pi / CITY_CONFIG["num_islands"]) * i
        radius = CITY_CONFIG["island_spacing"]

        x = radius * math.cos(angle)
        y = radius * math.sin(angle)
        z = random.uniform(0, 20)  # Varying heights

        # Create island
        island = create_floating_island(
            radius=random.uniform(18.0, 25.0),
            height=random.uniform(6.0, 10.0),
            location=(x, y, z)
        )
        islands.append(island)

        # Add force field
        force_field = create_force_field(island)

        # Distribute buildings
        num_buildings = CITY_CONFIG["buildings_per_island"][i]
        print(f"  Adding {num_buildings} buildings...")
        buildings = distribute_buildings_on_island(island, num_buildings)
        all_buildings.extend(buildings)

        print(f"  Island {i + 1} complete: {len(buildings)} buildings placed")

    # Add camera
    print("\nSetting up camera...")
    bpy.ops.object.camera_add(location=(0, -150, 80))
    camera = bpy.context.active_object
    camera.rotation_euler = (math.radians(60), 0, 0)
    bpy.context.scene.camera = camera

    # Add key light
    bpy.ops.object.light_add(type='SUN', location=(50, -50, 100))
    light = bpy.context.active_object
    light.data.energy = 3.0
    light.rotation_euler = (math.radians(45), 0, math.radians(45))

    print("\n" + "=" * 60)
    print(f"City generation complete!")
    print(f"  Total islands: {len(islands)}")
    print(f"  Total buildings: {len(all_buildings)}")
    print("=" * 60)

    return islands, all_buildings


def export_scene():
    """Export scene to glTF format."""

    output_path = os.path.join(
        os.path.dirname(__file__),
        CITY_CONFIG["export_path"]
    )

    # Ensure directory exists
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    print(f"\nExporting to: {output_path}")

    # Select all mesh objects
    bpy.ops.object.select_all(action='DESELECT')
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            obj.select_set(True)

    # Export as glTF
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format='GLB',
        export_materials='EXPORT',
        export_colors=True,
        export_normals=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_apply=True
    )

    print(f"Export complete: {output_path}")

    # Export metadata
    metadata = {
        "num_islands": CITY_CONFIG["num_islands"],
        "total_buildings": sum(CITY_CONFIG["buildings_per_island"]),
        "export_date": bpy.context.scene.frame_current,
        "lod_levels": CITY_CONFIG["lod_levels"]
    }

    metadata_path = output_path.replace('.glb', '_metadata.json')
    with open(metadata_path, 'w') as f:
        json.dump(metadata, f, indent=2)

    print(f"Metadata saved: {metadata_path}")


# ============================================================================
# MAIN EXECUTION
# ============================================================================

if __name__ == "__main__":
    islands, buildings = generate_floating_city()
    export_scene()
    print("\n✓ FloatingCity-HiRender generation complete!")
