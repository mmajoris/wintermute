/**
 * Exact 3D Centroids & Anatomical Exploded-View Vectors
 *
 * Derived directly from the actual vertex bounding boxes of data/models/brain/*.json:
 *   - Global brain bounding box center: (0.05, 7.11, -0.04)
 *   - left-hemisphere actual center:    (+4.01, 9.93, -0.01)  [anatomical left = +X]
 *   - right-hemisphere actual center:   (-3.91, 9.88, -0.08)  [anatomical right = -X]
 *   - cerebellum actual center:         (+0.18, 2.96, -4.55)
 *   - thalamus core anchor:             (-0.05, 7.59, -0.72)
 *
 * Every region expands strictly outward from the true anatomical center (0, 7.1, -0.4)
 * along clean non-intersecting radial tiers so halves never criss-cross and deep
 * subcortical structures fan open with museum-grade clarity.
 */

export const TRUE_BRAIN_CENTER: [number, number, number] = [0, 7.1, -0.4];

export const TRUE_MESH_CENTERS: Record<string, [number, number, number]> = {
  "left-hemisphere": [4.01, 9.93, -0.01],
  "right-hemisphere": [-3.91, 9.88, -0.08],
  cerebellum: [0.18, 2.96, -4.55],
  midbrain: [0.03, 5.28, -0.91],
  pons: [0.08, 3.33, -1.04],
  medulla: [0.09, 0.12, -2.03],
  hippocampus: [-0.2, 6.18, -0.62],
  amygdala: [0.02, 5.71, 1.69],
  hypothalamus: [0.13, 6.54, 0.92],
  "entorhinal-cortex": [-0.1, 5.89, -0.79],
  "dentate-gyrus": [-0.1, 6.34, -0.75],
  subiculum: [-0.11, 6.22, -0.84],
  thalamus: [-0.05, 7.59, -0.72],
  "corpus-callosum": [0.04, 9.64, 0.03],
  ventricles: [-0.14, 5.39, -1.33],
  pituitary: [0.17, 5.14, 1.15],
  "olfactory-bulb": [-0.03, 6.25, 7.2],
  "auditory-cortex": [0.01, 8.36, -0.78],
  "caudate-nucleus": [-0.08, 8.24, 0.21],
  putamen: [-0.02, 7.68, 0.61],
  "globus-pallidus": [0.04, 7.51, 0.38],
  "nucleus-accumbens": [0.14, 6.8, 2.14],
  "substantia-nigra": [0.11, 5.88, -0.1],
  "subthalamic-nucleus": [0.14, 6.12, -0.06],
  "cn-i": [0.06, 6.11, 3.51],
  "cn-ii": [-0.04, 6.05, 0.14],
  "cn-iii": [0.18, 5.06, 0.31],
  "cn-iv": [0.06, 5.03, -1.04],
  "cn-v": [0.0, 3.4, 0.28],
  "cn-vi": [0.14, 1.81, -0.51],
  "cn-vii": [0.02, 1.75, -1.05],
  "cn-viii": [-0.13, 1.7, -1.22],
  "cn-ix": [0.18, 1.39, -1.18],
  "cn-x": [0.13, 0.95, -1.15],
  "cn-xi": [0.15, -0.72, -1.9],
  "cn-xii": [0.08, 0.78, -1.02],
};

/**
 * Full-explosion (explodedAmount = 1.0) displacement vector [dx, dy, dz] per region.
 * Hemispheres open strictly outward along their TRUE signs (left -> +X, right -> -X),
 * roof structures lift dorsally (+Y), cerebellum pulls posteriorly (-Z, -Y),
 * brainstem telescopes inferiorly (-Y), and limbic/basal nuclei step cleanly outward.
 */
export const EXPLOSION_OFFSETS: Record<string, [number, number, number]> = {
  // Outer cortical shell — opens cleanly outward from midline (zero criss-cross!)
  "left-hemisphere": [7.2, 1.9, 0.0],
  "right-hemisphere": [-7.2, 1.9, 0.0],
  "auditory-cortex": [0.0, 3.4, -1.0],
  "corpus-callosum": [0.0, 4.2, 0.0],

  // Central diencephalic anchor
  thalamus: [0.0, 0.35, -0.15],
  ventricles: [0.0, 1.65, -2.0],

  // Basal ganglia — fan cleanly superior-anterior from thalamus
  "caudate-nucleus": [0.0, 2.5, 1.5],
  putamen: [0.0, 1.35, 2.5],
  "globus-pallidus": [0.0, 0.55, 1.3],
  "nucleus-accumbens": [0.0, -0.15, 3.7],
  "subthalamic-nucleus": [0.0, -0.75, 0.6],
  "substantia-nigra": [0.0, -1.4, -0.4],

  // Limbic & memory core — fan cleanly ventral-anterior / ventral-posterior
  "olfactory-bulb": [0.0, 0.25, 5.2],
  amygdala: [0.0, -1.1, 3.3],
  hypothalamus: [0.0, -0.55, 1.9],
  pituitary: [0.0, -2.15, 2.3],
  hippocampus: [0.0, -1.2, -1.2],
  "dentate-gyrus": [0.0, -0.55, -1.7],
  subiculum: [0.0, -1.7, -2.0],
  "entorhinal-cortex": [0.0, -2.35, -1.1],

  // Cerebellum — pulls cleanly posterior & inferior
  cerebellum: [0.0, -2.5, -5.4],

  // Brainstem column — telescopes smoothly downward
  midbrain: [0.0, -2.1, -1.0],
  pons: [0.0, -3.7, -1.4],
  medulla: [0.0, -5.5, -2.0],

  // Cranial nerves — travel smoothly with their parent anatomical level
  "cn-i": [0.0, -0.35, 4.1],
  "cn-ii": [0.0, -0.95, 2.9],
  "cn-iii": [0.0, -2.25, 0.9],
  "cn-iv": [0.0, -2.25, -1.6],
  "cn-v": [0.0, -3.7, 0.5],
  "cn-vi": [0.0, -4.6, -0.5],
  "cn-vii": [0.0, -4.6, -1.4],
  "cn-viii": [0.0, -4.6, -2.1],
  "cn-ix": [0.0, -5.5, -1.6],
  "cn-x": [0.0, -5.9, -1.8],
  "cn-xi": [0.0, -6.6, -2.5],
  "cn-xii": [0.0, -5.7, -0.7],
};

export function getExplosionOffset(id: string): [number, number, number] {
  const exact = EXPLOSION_OFFSETS[id];
  if (exact) return exact;

  const center = TRUE_MESH_CENTERS[id];
  if (center) {
    const dx = center[0] - TRUE_BRAIN_CENTER[0];
    const dy = center[1] - TRUE_BRAIN_CENTER[1];
    const dz = center[2] - TRUE_BRAIN_CENTER[2];
    const len = Math.hypot(dx, dy, dz);
    if (len > 0.05) {
      const scale = 2.6 / len;
      return [dx * scale, dy * scale, dz * scale];
    }
  }
  return [0, 0, 0];
}
