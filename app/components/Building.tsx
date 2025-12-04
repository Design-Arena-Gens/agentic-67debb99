'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';

interface BuildingProps {
  position: [number, number, number];
  width?: number;
  depth?: number;
  height?: number;
}

export default function Building({
  position,
  width = 5,
  depth = 5,
  height = 15,
}: BuildingProps) {
  // Building geometry with roof
  const buildingGeometry = useMemo(() => {
    const shape = new THREE.Shape();

    // Building base
    shape.moveTo(-width / 2, 0);
    shape.lineTo(width / 2, 0);
    shape.lineTo(width / 2, height);
    shape.lineTo(-width / 2, height);
    shape.lineTo(-width / 2, 0);

    const extrudeSettings = {
      steps: 1,
      depth: depth,
      bevelEnabled: false,
    };

    return new THREE.ExtrudeGeometry(shape, extrudeSettings);
  }, [width, depth, height]);

  // Roof geometry
  const roofGeometry = useMemo(() => {
    return new THREE.ConeGeometry(width * 0.7, 2, 4);
  }, [width]);

  // Building material with PBR
  const buildingMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.8, 0.85, 0.9),
      roughness: 0.6,
      metalness: 0.1,
      flatShading: false,
    });
  }, []);

  // Roof material
  const roofMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.4, 0.3, 0.25),
      roughness: 0.8,
      metalness: 0.0,
    });
  }, []);

  // Window lights (emissive material for night look)
  const windowMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(1.0, 0.9, 0.6),
      emissive: new THREE.Color(1.0, 0.9, 0.6),
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.0,
    });
  }, []);

  // Create window positions
  const windows = useMemo(() => {
    const windowArray = [];
    const floors = Math.floor(height / 3);
    const windowsPerFloor = Math.floor(width / 2);

    for (let floor = 0; floor < floors; floor++) {
      for (let i = 0; i < windowsPerFloor; i++) {
        const x = -width / 2 + (i + 0.5) * (width / windowsPerFloor);
        const y = (floor + 0.5) * (height / floors);

        windowArray.push({
          position: [x, y, depth + 0.1] as [number, number, number],
        });
      }
    }

    return windowArray;
  }, [width, depth, height]);

  return (
    <group position={position}>
      {/* Main building */}
      <mesh
        geometry={buildingGeometry}
        material={buildingMaterial}
        castShadow
        receiveShadow
        rotation={[0, Math.PI / 2, 0]}
        position={[0, 0, -depth / 2]}
      />

      {/* Roof */}
      <mesh
        geometry={roofGeometry}
        material={roofMaterial}
        castShadow
        position={[0, height + 1, 0]}
        rotation={[0, Math.PI / 4, 0]}
      />

      {/* Windows */}
      {windows.map((window, index) => (
        <mesh
          key={index}
          position={window.position}
          material={windowMaterial}
        >
          <boxGeometry args={[0.8, 1.2, 0.1]} />
        </mesh>
      ))}
    </group>
  );
}
