
import * as THREE from 'three';

export const COLORS = {
  EMERALD: '#004d33',
  GOLD_BRIGHT: '#ffd700',
  GOLD_DEEP: '#b8860b',
  GOLD_HIGHLIGHT: '#fff8e1',
  RICH_RED: '#b22222',
  CHAMPAGNE: '#f7e7ce',
};

export const TREE_CONFIG = {
  HEIGHT: 12,
  RADIUS: 5.5,
  FOLIAGE_COUNT: 0, // Increased for a more "solid" look
  ORNAMENT_BALL_COUNT: 130,
  LIGHTS_COUNT: 300,
  CHAOS_SPHERE_RADIUS: 20,
};

export const PHOTO_RESOURCES = Array.from(
  { length: 17 },
  (_, i) => import.meta.env.BASE_URL + 'prints/' + (245 + i) + '.webp'
);

export const createGoldMaterial = () => new THREE.MeshStandardMaterial({
  color: COLORS.GOLD_BRIGHT,
  metalness: 1,
  roughness: 0.1,
  emissive: COLORS.GOLD_DEEP,
  emissiveIntensity: 0.2,
});

