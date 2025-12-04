'use client';

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ForceFieldProps {
  position: [number, number, number];
  radius?: number;
}

// Custom shader for force field effect
const forceFieldVertexShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const forceFieldFragmentShader = `
  uniform float time;
  uniform vec3 color;
  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    // Fresnel effect for edge glow
    vec3 viewDirection = normalize(cameraPosition - vPosition);
    float fresnel = pow(1.0 - dot(vNormal, viewDirection), 3.0);

    // Animated wave pattern
    float wave = sin(vPosition.y * 0.5 + time * 2.0) * 0.5 + 0.5;
    float pattern = sin(vPosition.x * 0.3 + time) * sin(vPosition.z * 0.3 + time * 1.3);
    pattern = pattern * 0.3 + 0.7;

    // Combine effects
    float intensity = fresnel * pattern * wave;
    vec3 finalColor = color * (1.0 + intensity * 2.0);
    float alpha = fresnel * 0.6 * pattern;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export default function ForceField({ position, radius = 22 }: ForceFieldProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  // Shader uniforms
  const uniforms = useMemo(
    () => ({
      time: { value: 0 },
      color: { value: new THREE.Color(0.3, 0.6, 1.0) },
    }),
    []
  );

  // Animate shader
  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.time.value = state.clock.elapsedTime;
    }
    // Rotate field slowly
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.2;
    }
  });

  return (
    <mesh ref={meshRef} position={position}>
      <sphereGeometry args={[radius, 32, 16]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={forceFieldVertexShader}
        fragmentShader={forceFieldFragmentShader}
        uniforms={uniforms}
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
