# FloatingCity-HiRender

A complete, production-ready **3D high-graphics floating city** generator and renderer.

## Features

### 🎨 Procedural Generation (Blender)
- **Modular Floating Islands**: Organic terrain with procedural displacement
- **Buildings**: Automated distribution with spacing rules
- **PBR Materials**: Base color, metallic, roughness, normal maps
- **Force Fields**: Glowing energy shields with custom shaders
- **HDRI Lighting**: Sky-based environment lighting
- **glTF Export**: Optimized with Draco compression

### 🚀 Real-Time Rendering (Web)
- **Three.js / React Three Fiber**: High-performance WebGL rendering
- **Post-Processing**: Bloom, SSAO, tone mapping
- **Custom Shaders**: GLSL shaders for force fields with animated effects
- **Camera Controls**: Orbit, pan, zoom
- **Responsive**: Works on all modern browsers

### 📦 Asset Pipeline
- PBR texture workflow
- LOD level generation (3 levels)
- Texture atlasing support
- Optimized geometry export

## Project Structure

```
FloatingCity-HiRender/
├── blender/
│   └── generate_city.py          # Blender procedural generation script
├── app/
│   ├── components/
│   │   ├── Scene.tsx              # Main 3D scene
│   │   ├── FloatingIsland.tsx     # Island geometry
│   │   ├── ForceField.tsx         # Custom shader force field
│   │   └── Building.tsx           # Building generator
│   ├── page.tsx                   # Main page
│   ├── layout.tsx                 # Layout
│   └── globals.css                # Global styles
├── public/
│   └── models/                    # Generated glTF models (optional)
├── package.json
├── tsconfig.json
└── next.config.js
```

## Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. (Optional) Generate City with Blender

If you have Blender installed and want to use the procedural generator:

```bash
cd blender
blender --background --python generate_city.py
```

This will generate a `floating_city.glb` file that can be loaded in the web viewer.

**Note**: The web version generates the city procedurally in real-time, so Blender generation is optional.

## Usage

### Development Mode

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

### Deploy to Vercel

```bash
vercel deploy --prod
```

## Controls

- **Left Click + Drag**: Rotate camera around city
- **Right Click + Drag**: Pan camera
- **Scroll Wheel**: Zoom in/out

## Technical Details

### Procedural City Rules

#### Island Distribution
- Circular arrangement with configurable spacing
- Variable heights for visual interest
- Organic shapes with displacement mapping

#### Building Distribution
- Minimum distance constraints (8 units)
- Random size variation (4-8 units wide, 10-25 units tall)
- Automatic placement on island surface
- Density control per island

### Rendering Features

#### PBR Materials
- **Islands**: Rocky/mossy appearance (roughness 0.9)
- **Buildings**: Concrete finish (roughness 0.6, metallic 0.1)
- **Windows**: Emissive lighting (warm white glow)

#### Custom Shaders
- **Force Field**: Fresnel edge glow with animated wave patterns
- **Water Reflections**: (Can be extended in Scene.tsx)

#### Post-Processing
- **Bloom**: Glowing highlights on emissive materials
- **SSAO**: Ambient occlusion for depth
- **Tone Mapping**: ACES filmic for cinematic look

### Performance Optimizations

1. **Geometry Instancing**: Reused materials across objects
2. **Frustum Culling**: Automatic by Three.js
3. **LOD Support**: Ready for multi-detail levels
4. **Draco Compression**: For glTF exports
5. **Shadow Map Optimization**: 2048x2048 resolution

## Configuration

### City Parameters

Edit in `app/components/Scene.tsx`:

```typescript
const CITY_CONFIG = {
  num_islands: 5,                          // Number of islands
  island_spacing: 80.0,                    // Distance between islands
  buildings_per_island: [8, 12, 15, 10, 6], // Buildings per island
};
```

### Blender Parameters

Edit in `blender/generate_city.py`:

```python
CITY_CONFIG = {
    "num_islands": 5,
    "island_spacing": 80.0,
    "buildings_per_island": [8, 12, 15, 10, 6],
    "export_path": "../public/models/floating_city.glb",
    "texture_size": 2048,
    "lod_levels": 3,
}
```

## Extension Ideas

1. **Day/Night Cycle**: Animate sun position and window emissive intensity
2. **Weather Effects**: Add rain, fog, lightning
3. **Flying Vehicles**: Animated paths between islands
4. **Interactive Elements**: Click buildings for info panels
5. **Water Surface**: Ocean plane with reflection shader
6. **Particle Systems**: Clouds, birds, energy particles
7. **VR Support**: Add WebXR controls

## Requirements

### Web Application
- Node.js 18+
- Modern browser with WebGL 2.0 support

### Blender Generation (Optional)
- Blender 3.6+ with Python API (bpy)
- Python 3.10+

## License

MIT License - Feel free to use in commercial and personal projects.

## Credits

Built with:
- Next.js 14
- React Three Fiber
- Three.js
- Blender Python API (bpy)
- Post-processing effects

---

**Generated by Claude Code** 🤖
