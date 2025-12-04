'use client';

import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sky, Environment, PerspectiveCamera } from '@react-three/drei';
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing';
import * as THREE from 'three';
import FloatingIsland from './FloatingIsland';
import ForceField from './ForceField';
import Building from './Building';

// City configuration matching Blender script
const CITY_CONFIG = {
  num_islands: 5,
  island_spacing: 80.0,
  buildings_per_island: [8, 12, 15, 10, 6],
};

function CityScene() {
  const groupRef = useRef<THREE.Group>(null);

  // Slow rotation animation
  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.05;
    }
  });

  // Generate island positions
  const islands = useMemo(() => {
    const result = [];
    for (let i = 0; i < CITY_CONFIG.num_islands; i++) {
      const angle = (2 * Math.PI / CITY_CONFIG.num_islands) * i;
      const radius = CITY_CONFIG.island_spacing;

      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle);
      const z = Math.random() * 20;

      result.push({
        id: i,
        position: [x, z, y] as [number, number, number],
        radius: 18 + Math.random() * 7,
        numBuildings: CITY_CONFIG.buildings_per_island[i],
      });
    }
    return result;
  }, []);

  return (
    <group ref={groupRef}>
      {islands.map((island) => (
        <group key={island.id}>
          <FloatingIsland
            position={island.position}
            radius={island.radius}
          />
          <ForceField
            position={[island.position[0], island.position[1] - 5, island.position[2]]}
            radius={island.radius + 2}
          />
          <Buildings
            islandPosition={island.position}
            islandRadius={island.radius}
            numBuildings={island.numBuildings}
          />
        </group>
      ))}
    </group>
  );
}

interface BuildingsProps {
  islandPosition: [number, number, number];
  islandRadius: number;
  numBuildings: number;
}

function Buildings({ islandPosition, islandRadius, numBuildings }: BuildingsProps) {
  const buildings = useMemo(() => {
    const result = [];
    const positions: [number, number, number][] = [];
    const minDistance = 8.0;
    let attempts = 0;
    const maxAttempts = numBuildings * 10;

    while (result.length < numBuildings && attempts < maxAttempts) {
      attempts++;

      const angle = Math.random() * 2 * Math.PI;
      const radius = Math.random() * islandRadius * 0.7;

      const x = islandPosition[0] + radius * Math.cos(angle);
      const y = islandPosition[1] + 3.0;
      const z = islandPosition[2] + radius * Math.sin(angle);

      // Check distance to other buildings
      let tooClose = false;
      for (const pos of positions) {
        const dist = Math.sqrt((x - pos[0]) ** 2 + (z - pos[2]) ** 2);
        if (dist < minDistance) {
          tooClose = true;
          break;
        }
      }

      if (!tooClose) {
        const width = 4 + Math.random() * 4;
        const depth = 4 + Math.random() * 4;
        const height = 10 + Math.random() * 15;

        const position: [number, number, number] = [x, y, z];
        result.push({
          id: result.length,
          position,
          width,
          depth,
          height,
        });
        positions.push(position);
      }
    }

    return result;
  }, [islandPosition, islandRadius, numBuildings]);

  return (
    <>
      {buildings.map((building) => (
        <Building
          key={building.id}
          position={building.position}
          width={building.width}
          depth={building.depth}
          height={building.height}
        />
      ))}
    </>
  );
}

export default function Scene() {
  return (
    <Canvas
      shadows
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.2,
      }}
    >
      {/* Camera */}
      <PerspectiveCamera makeDefault position={[0, 80, 150]} fov={60} />
      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={50}
        maxDistance={300}
        maxPolarAngle={Math.PI / 2}
      />

      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <directionalLight
        position={[50, 100, 50]}
        intensity={2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={500}
        shadow-camera-left={-200}
        shadow-camera-right={200}
        shadow-camera-top={200}
        shadow-camera-bottom={-200}
      />
      <pointLight position={[-50, 50, -50]} intensity={0.5} color="#4080ff" />

      {/* Environment */}
      <Sky
        distance={450000}
        sunPosition={[100, 20, 100]}
        inclination={0.6}
        azimuth={0.25}
      />
      <Environment preset="sunset" />

      {/* Scene */}
      <CityScene />

      {/* Post-processing Effects */}
      <EffectComposer>
        <Bloom
          intensity={0.8}
          luminanceThreshold={0.3}
          luminanceSmoothing={0.9}
        />
        <ToneMapping />
      </EffectComposer>

      {/* Fog */}
      <fog attach="fog" args={['#202040', 100, 400]} />
    </Canvas>
  );
}
