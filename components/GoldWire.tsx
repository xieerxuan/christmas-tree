import { useMemo, useRef, type ComponentRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';

interface GoldWireProps {
  anchors: THREE.Vector3[];
  progress: number;
  dim: boolean;
}

const steps = 24;

// The original photos advance by the golden angle. Visit each group of five
// in angular order so that the wire winds around the tree without doubling back.
function wireOrder(anchors: THREE.Vector3[]) {
  const ordered: THREE.Vector3[] = [];
  for (let i = 0; i < anchors.length; i += 5) {
    for (const offset of [0, 3, 1, 4, 2]) {
      if (anchors[i + offset]) ordered.push(anchors[i + offset]);
    }
  }
  return ordered;
}

export default function GoldWire({ anchors, progress, dim }: GoldWireProps) {
  const ref = useRef<ComponentRef<typeof Line>>(null);
  const lastProgress = useRef(-1);
  const pins = useMemo(() => wireOrder(anchors), [anchors]);
  const points = useMemo(() => Array.from(
    { length: (pins.length - 1) * steps + 1 }, () => new THREE.Vector3()
  ), [pins]);
  const colors = useMemo(() => points.map((_, i) => {
    const sheen = 0.82 + 0.16 * Math.sin(i * 0.37) + 0.1 * Math.cos(i * 0.13);
    return new THREE.Color(1.8, 0.91, 0.26).multiplyScalar(sheen);
  }), [points]);

  // Polaroid updates the pins before this frame callback. Reuse the buffer
  // while the tree changes shape and leave it alone during camera movement.
  useFrame(() => {
    if (!ref.current || progress === lastProgress.current) return;
    const { instanceStart, instanceEnd } = ref.current.geometry.attributes;
    for (let i = 0; i < pins.length - 1; i++) {
      const a = pins[i], b = pins[i + 1];
      const angle = Math.atan2(a.z, a.x);
      const arc = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z);
      const ra = Math.hypot(a.x, a.z), rb = Math.hypot(b.x, b.z);
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const sag = Math.sin(Math.PI * t) ** 2;
        const r = THREE.MathUtils.lerp(ra, rb, t) * (1 - 0.012 * sag);
        const y = THREE.MathUtils.lerp(a.y, b.y, THREE.MathUtils.smoothstep(t, 0, 1)) - 0.135 * sag;
        const x = r * Math.cos(angle + t * arc);
        const z = r * Math.sin(angle + t * arc);
        const index = i * steps + j;
        if (j < steps) instanceStart.setXYZ(index, x, y, z);
        if (j > 0) instanceEnd.setXYZ(index - 1, x, y, z);
      }
    }
    instanceStart.needsUpdate = instanceEnd.needsUpdate = true;
    lastProgress.current = progress;
  });

  return (
    <Line ref={ref} points={points} vertexColors={colors} lineWidth={1.25}
      transparent opacity={dim ? 0.35 : 0.92} depthWrite={false} frustumCulled={false}
      raycast={() => {}} />
  );
}
