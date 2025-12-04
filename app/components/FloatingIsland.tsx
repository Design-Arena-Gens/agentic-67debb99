'use client';

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface FloatingIslandProps {
  position: [number, number, number];
  radius?: number;
}

export default function FloatingIsland({ position, radius = 20 }: FloatingIslandProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  // Generate island geometry
  const geometry = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(radius, 4);
    const positions = geo.attributes.position;

    // Modify vertices to create island shape
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const z = positions.getZ(i);

      if (y > 0) {
        // Flatten top plateau
        positions.setY(i, y * 0.3 + 3);
      } else {
        // Make bottom pointed
        const factor = Math.abs(y) / radius;
        positions.setX(i, x * (1.0 - factor * 0.6));
        positions.setY(i, y * 1.5);
        positions.setZ(i, z * (1.0 - factor * 0.6));
      }
    }

    // Add organic noise displacement
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const z = positions.getZ(i);

      const noise =
        Math.sin(x * 0.3) * Math.cos(z * 0.3) * 2 +
        Math.sin(x * 0.1) * Math.cos(z * 0.1) * 1;

      positions.setX(i, x + noise * 0.5);
      positions.setY(i, y + noise * 0.3);
      positions.setZ(i, z + noise * 0.5);
    }

    geo.computeVertexNormals();
    return geo;
  }, [radius]);

  // Subtle floating animation
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.3) * 0.5;
    }
  });

  // PBR Material with procedural textures
  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.3, 0.35, 0.25),
      roughness: 0.9,
      metalness: 0.0,
      flatShading: false,
    });
  }, []);

  return (
    <mesh
      ref={meshRef}
      position={position}
      geometry={geometry}
      material={material}
      castShadow
      receiveShadow
    />
  );
}
