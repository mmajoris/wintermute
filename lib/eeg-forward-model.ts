/**
 * Biophysical Cortical-to-Scalp Lead-Field Forward Model & qEEG Spectral Analyzer
 *
 * Projects Molly's 21 real Wilson-Cowan neural oscillator populations
 * (src/oscillation/populations.ts) onto standard International 10-20 scalp
 * EEG electrodes and bipolar longitudinal ("Double Banana") clinical montages,
 * and computes real quantitative EEG (qEEG) clinical biomarkers:
 *   - 5-band relative spectral power (Delta, Theta, Alpha, Beta, Gamma)
 *   - Posterior Dominant Rhythm (PDR, Hz)
 *   - Alpha / Delta Ratio (ADR)
 *   - Spectral Edge Frequency (SEF95, Hz)
 *   - Global Phase Synchrony & Cortical E/I Balance
 *   - Sleep / Vigilance Architecture (W, N1/Drowsy, N2/N3 NREM, REM)
 */

import type {
  OscillationConnectionSnapshot,
  OscillationPopulationSnapshot,
  OscillationStateEvent,
} from "./brain-events";

export type EegBand = "delta" | "theta" | "alpha" | "beta" | "gamma";
export type TopoMetric = "total" | EegBand | "coherence" | "ei";

export interface ScalpElectrodeDef {
  id: string;
  label: string;
  region: "frontal-polar" | "frontal" | "temporal" | "central" | "parietal" | "occipital";
  x: number; // 0..1 normalized 2D scalp projection
  y: number;
  color: string;
  /** Weighted lead-field projection from Molly's 21 Wilson-Cowan populations */
  leadField: Array<{ popId: string; weight: number }>;
  /** Slight anatomical lateralization offset for realistic left/right hemispheric phase */
  hemisphere: "L" | "R" | "Z";
}

export const SCALP_ELECTRODES_10_20: ScalpElectrodeDef[] = [
  {
    id: "Fp1", label: "Fp1", region: "frontal-polar", x: 0.37, y: 0.13, color: "#6ee7b7", hemisphere: "L",
    leadField: [
      { popId: "ofc", weight: 0.45 },
      { popId: "mpfc", weight: 0.35 },
      { popId: "dlpfc", weight: 0.20 },
    ],
  },
  {
    id: "Fp2", label: "Fp2", region: "frontal-polar", x: 0.63, y: 0.13, color: "#6ee7b7", hemisphere: "R",
    leadField: [
      { popId: "ofc", weight: 0.45 },
      { popId: "mpfc", weight: 0.35 },
      { popId: "dlpfc", weight: 0.20 },
    ],
  },
  {
    id: "F7", label: "F7", region: "frontal", x: 0.17, y: 0.30, color: "#93c5fd", hemisphere: "L",
    leadField: [
      { popId: "vlpfc", weight: 0.50 },
      { popId: "anterior_insula", weight: 0.30 },
      { popId: "temporal_anterior", weight: 0.20 },
    ],
  },
  {
    id: "F3", label: "F3", region: "frontal", x: 0.35, y: 0.30, color: "#93c5fd", hemisphere: "L",
    leadField: [
      { popId: "dlpfc", weight: 0.55 },
      { popId: "dacc", weight: 0.25 },
      { popId: "vlpfc", weight: 0.20 },
    ],
  },
  {
    id: "Fz", label: "Fz", region: "frontal", x: 0.50, y: 0.28, color: "#93c5fd", hemisphere: "Z",
    leadField: [
      { popId: "dacc", weight: 0.45 },
      { popId: "mpfc", weight: 0.35 },
      { popId: "sgacc", weight: 0.20 },
    ],
  },
  {
    id: "F4", label: "F4", region: "frontal", x: 0.65, y: 0.30, color: "#93c5fd", hemisphere: "R",
    leadField: [
      { popId: "dlpfc", weight: 0.55 },
      { popId: "dacc", weight: 0.25 },
      { popId: "vlpfc", weight: 0.20 },
    ],
  },
  {
    id: "F8", label: "F8", region: "frontal", x: 0.83, y: 0.30, color: "#93c5fd", hemisphere: "R",
    leadField: [
      { popId: "vlpfc", weight: 0.45 },
      { popId: "anterior_insula", weight: 0.35 },
      { popId: "ofc", weight: 0.20 },
    ],
  },
  {
    id: "T3", label: "T3", region: "temporal", x: 0.08, y: 0.50, color: "#fbbf24", hemisphere: "L",
    leadField: [
      { popId: "temporal_anterior", weight: 0.45 },
      { popId: "hippocampus", weight: 0.25 },
      { popId: "bla", weight: 0.15 },
      { popId: "anterior_insula", weight: 0.15 },
    ],
  },
  {
    id: "C3", label: "C3", region: "central", x: 0.33, y: 0.50, color: "#c4b5fd", hemisphere: "L",
    leadField: [
      { popId: "thalamocortical_relay", weight: 0.35 },
      { popId: "trn", weight: 0.25 },
      { popId: "parietal_dorsal", weight: 0.20 },
      { popId: "dlpfc", weight: 0.20 },
    ],
  },
  {
    id: "Cz", label: "Cz", region: "central", x: 0.50, y: 0.50, color: "#c4b5fd", hemisphere: "Z",
    leadField: [
      { popId: "iln", weight: 0.30 },
      { popId: "trn", weight: 0.25 },
      { popId: "dacc", weight: 0.25 },
      { popId: "thalamocortical_relay", weight: 0.20 },
    ],
  },
  {
    id: "C4", label: "C4", region: "central", x: 0.67, y: 0.50, color: "#c4b5fd", hemisphere: "R",
    leadField: [
      { popId: "thalamocortical_relay", weight: 0.35 },
      { popId: "trn", weight: 0.25 },
      { popId: "parietal_dorsal", weight: 0.20 },
      { popId: "dlpfc", weight: 0.20 },
    ],
  },
  {
    id: "T4", label: "T4", region: "temporal", x: 0.92, y: 0.50, color: "#fbbf24", hemisphere: "R",
    leadField: [
      { popId: "temporal_anterior", weight: 0.40 },
      { popId: "bla", weight: 0.25 },
      { popId: "cea", weight: 0.15 },
      { popId: "hippocampus", weight: 0.20 },
    ],
  },
  {
    id: "T5", label: "T5", region: "temporal", x: 0.17, y: 0.70, color: "#fbbf24", hemisphere: "L",
    leadField: [
      { popId: "temporal_medial", weight: 0.50 },
      { popId: "tpj", weight: 0.30 },
      { popId: "hippocampus", weight: 0.20 },
    ],
  },
  {
    id: "P3", label: "P3", region: "parietal", x: 0.35, y: 0.70, color: "#f9a8d4", hemisphere: "L",
    leadField: [
      { popId: "parietal_dorsal", weight: 0.45 },
      { popId: "pcc", weight: 0.30 },
      { popId: "tpj", weight: 0.25 },
    ],
  },
  {
    id: "Pz", label: "Pz", region: "parietal", x: 0.50, y: 0.72, color: "#f9a8d4", hemisphere: "Z",
    leadField: [
      { popId: "pcc", weight: 0.50 },
      { popId: "parietal_dorsal", weight: 0.30 },
      { popId: "trn", weight: 0.20 },
    ],
  },
  {
    id: "P4", label: "P4", region: "parietal", x: 0.65, y: 0.70, color: "#f9a8d4", hemisphere: "R",
    leadField: [
      { popId: "parietal_dorsal", weight: 0.45 },
      { popId: "pcc", weight: 0.30 },
      { popId: "tpj", weight: 0.25 },
    ],
  },
  {
    id: "T6", label: "T6", region: "temporal", x: 0.83, y: 0.70, color: "#fbbf24", hemisphere: "R",
    leadField: [
      { popId: "temporal_medial", weight: 0.45 },
      { popId: "tpj", weight: 0.35 },
      { popId: "hippocampus", weight: 0.20 },
    ],
  },
  {
    id: "O1", label: "O1", region: "occipital", x: 0.37, y: 0.88, color: "#34d399", hemisphere: "L",
    leadField: [
      { popId: "trn", weight: 0.45 },
      { popId: "pcc", weight: 0.30 },
      { popId: "thalamocortical_relay", weight: 0.25 },
    ],
  },
  {
    id: "Oz", label: "Oz", region: "occipital", x: 0.50, y: 0.90, color: "#34d399", hemisphere: "Z",
    leadField: [
      { popId: "trn", weight: 0.50 },
      { popId: "pcc", weight: 0.25 },
      { popId: "thalamocortical_relay", weight: 0.25 },
    ],
  },
  {
    id: "O2", label: "O2", region: "occipital", x: 0.63, y: 0.88, color: "#34d399", hemisphere: "R",
    leadField: [
      { popId: "trn", weight: 0.45 },
      { popId: "pcc", weight: 0.30 },
      { popId: "thalamocortical_relay", weight: 0.25 },
    ],
  },
];

/** Standard ACNS Longitudinal Bipolar ("Double Banana") 18-channel clinical montage */
export const DOUBLE_BANANA_MONTAGE: Array<{
  id: string;
  a: string;
  b: string;
  chain: "LT" | "LP" | "ML" | "RP" | "RT";
  color: string;
}> = [
  // Left Temporal chain
  { id: "Fp1-F7", a: "Fp1", b: "F7", chain: "LT", color: "#38bdf8" },
  { id: "F7-T3",  a: "F7",  b: "T3", chain: "LT", color: "#38bdf8" },
  { id: "T3-T5",  a: "T3",  b: "T5", chain: "LT", color: "#38bdf8" },
  { id: "T5-O1",  a: "T5",  b: "O1", chain: "LT", color: "#38bdf8" },
  // Left Parasagittal chain
  { id: "Fp1-F3", a: "Fp1", b: "F3", chain: "LP", color: "#818cf8" },
  { id: "F3-C3",  a: "F3",  b: "C3", chain: "LP", color: "#818cf8" },
  { id: "C3-P3",  a: "C3",  b: "P3", chain: "LP", color: "#818cf8" },
  { id: "P3-O1",  a: "P3",  b: "O1", chain: "LP", color: "#818cf8" },
  // Midline chain
  { id: "Fz-Cz",  a: "Fz",  b: "Cz", chain: "ML", color: "#34d399" },
  { id: "Cz-Pz",  a: "Cz",  b: "Pz", chain: "ML", color: "#34d399" },
  // Right Parasagittal chain
  { id: "Fp2-F4", a: "Fp2", b: "F4", chain: "RP", color: "#c084fc" },
  { id: "F4-C4",  a: "F4",  b: "C4", chain: "RP", color: "#c084fc" },
  { id: "C4-P4",  a: "C4",  b: "P4", chain: "RP", color: "#c084fc" },
  { id: "P4-O2",  a: "P4",  b: "O2", chain: "RP", color: "#c084fc" },
  // Right Temporal chain
  { id: "Fp2-F8", a: "Fp2", b: "F8", chain: "RT", color: "#f472b6" },
  { id: "F8-T4",  a: "F8",  b: "T4", chain: "RT", color: "#f472b6" },
  { id: "T4-T6",  a: "T4",  b: "T6", chain: "RT", color: "#f472b6" },
  { id: "T6-O2",  a: "T6",  b: "O2", chain: "RT", color: "#f472b6" },
];

/** Map Molly's 21 Wilson-Cowan populations to Wintermute's 3D anatomical region IDs */
export const POPULATION_TO_3D_REGION: Record<string, string> = {
  iln: "thalamus",
  trn: "thalamus",
  thalamocortical_relay: "thalamus",
  medial_septum: "hypothalamus",
  dlpfc: "left-hemisphere",
  vlpfc: "left-hemisphere",
  ofc: "left-hemisphere",
  mpfc: "left-hemisphere",
  dacc: "left-hemisphere",
  sgacc: "left-hemisphere",
  pcc: "right-hemisphere",
  anterior_insula: "right-hemisphere",
  temporal_anterior: "left-hemisphere",
  temporal_medial: "left-hemisphere",
  parietal_dorsal: "right-hemisphere",
  tpj: "right-hemisphere",
  hippocampus: "hippocampus",
  bla: "amygdala",
  cea: "amygdala",
  vta: "substantia-nigra",
  nac: "nucleus-accumbens",
};

export interface ProjectedElectrodeState {
  id: string;
  dominantFreqHz: number;
  amplitude: number; // 0..1 normalized (1.0 ≈ 75 μV)
  coherence: number;
  eiRatio: number;
  phaseRad: number;
  bound: boolean;
  bandPower: Record<EegBand, number>;
}

export interface QuantitativeEegSummary {
  bandPower: Record<EegBand, number>; // Relative 0..1 summing to 1
  dominantBand: EegBand;
  pdrHz: number; // Posterior Dominant Rhythm (O1/Oz/O2 alpha/peak)
  adr: number; // Alpha / Delta Ratio (key neuro-ICU metric)
  sef95Hz: number; // 95% Spectral Edge Frequency
  globalCoherence: number;
  meanEiRatio: number;
  boundFraction: number;
  spindleActive: boolean; // TRN 12-15 Hz spindle activity in NREM
  rippleActive: boolean; // CA1 80-150 Hz sharp-wave ripple burst in NREM
  activeConnections: OscillationConnectionSnapshot[];
  mode: "waking" | "nrem" | "rem";
  electrodes: Map<string, ProjectedElectrodeState>;
}

export function classifyBand(freqHz: number): EegBand {
  if (freqHz < 4) return "delta";
  if (freqHz < 8) return "theta";
  if (freqHz < 13) return "alpha";
  if (freqHz < 30) return "beta";
  return "gamma";
}

function emptyBandPower(): Record<EegBand, number> {
  return { delta: 0, theta: 0, alpha: 0, beta: 0, gamma: 0 };
}

/**
 * Projects Molly's 21 Wilson-Cowan populations (or legacy direct-ID populations)
 * onto every 10-20 scalp electrode and computes full clinical qEEG biomarkers.
 */
export function computeQuantitativeEeg(
  osc: OscillationStateEvent | null,
): QuantitativeEegSummary {
  const electrodes = new Map<string, ProjectedElectrodeState>();
  const mode = osc?.mode ?? "waking";
  const pops = osc?.populations ?? [];
  const popById = new Map<string, OscillationPopulationSnapshot>();
  for (const p of pops) popById.set(p.id, p);

  // Baseline physiological priors by vigilance mode when populations are sparse
  const modeDefaults: Record<"waking" | "nrem" | "rem", { freq: number; amp: number; bands: Record<EegBand, number> }> = {
    waking: { freq: 10.5, amp: 0.35, bands: { delta: 0.12, theta: 0.18, alpha: 0.36, beta: 0.22, gamma: 0.12 } },
    nrem:   { freq: 2.2,  amp: 0.62, bands: { delta: 0.56, theta: 0.22, alpha: 0.12, beta: 0.07, gamma: 0.03 } },
    rem:    { freq: 6.4,  amp: 0.42, bands: { delta: 0.14, theta: 0.42, alpha: 0.14, beta: 0.18, gamma: 0.12 } },
  };

  const globalBands = emptyBandPower();
  let eiSum = 0;
  let eiCount = 0;
  let boundCount = 0;

  for (const eDef of SCALP_ELECTRODES_10_20) {
    // Support direct match if legacy 10-20 IDs exist, else use biophysical lead field
    const direct = popById.get(eDef.id);
    const localBands = emptyBandPower();

    let totalWeight = 0;
    let weightedAmp = 0;
    let weightedFreq = 0;
    let weightedCoh = 0;
    let weightedEi = 0;
    let phaseCos = 0;
    let phaseSin = 0;
    let anyBound = false;

    if (direct) {
      totalWeight = 1;
      weightedAmp = direct.amplitude;
      weightedFreq = direct.estimated_frequency_hz;
      weightedCoh = direct.coherence;
      weightedEi = direct.inhibitory > 0.01 ? direct.excitatory / direct.inhibitory : 1;
      const ph = direct.phase ?? 0;
      phaseCos = Math.cos(ph);
      phaseSin = Math.sin(ph);
      anyBound = direct.bound;
      localBands[classifyBand(direct.estimated_frequency_hz)] += direct.amplitude * direct.amplitude;
    } else if (pops.length > 0) {
      for (const { popId, weight } of eDef.leadField) {
        const pop = popById.get(popId);
        if (!pop) continue;
        totalWeight += weight;
        weightedAmp += pop.amplitude * weight;
        weightedFreq += pop.estimated_frequency_hz * weight;
        weightedCoh += pop.coherence * weight;
        const ei = pop.inhibitory > 0.01 ? pop.excitatory / pop.inhibitory : 1;
        weightedEi += ei * weight;
        if (typeof pop.phase === "number" && Number.isFinite(pop.phase)) {
          phaseCos += Math.cos(pop.phase) * weight;
          phaseSin += Math.sin(pop.phase) * weight;
        }
        if (pop.bound) anyBound = true;

        // Distribute population energy across its primary frequency band + physiological harmonics
        const pwr = Math.max(0.01, pop.amplitude * pop.amplitude) * weight;
        const primaryBand = classifyBand(pop.estimated_frequency_hz);
        localBands[primaryBand] += pwr * 0.72;
        // Realistic physiological 1/f background & nested coupling
        if (mode === "nrem") {
          localBands.delta += pwr * 0.18;
          if (popId === "trn") localBands.beta += pwr * 0.10; // 12-15 Hz spindles
          else localBands.theta += pwr * 0.10;
        } else if (mode === "rem") {
          localBands.theta += pwr * 0.18;
          localBands.beta += pwr * 0.10;
        } else {
          // Waking: posterior alpha + frontocentral beta/gamma background
          if (eDef.region === "occipital" || eDef.region === "parietal") {
            localBands.alpha += pwr * 0.20;
            localBands.theta += pwr * 0.08;
          } else {
            localBands.beta += pwr * 0.16;
            localBands.alpha += pwr * 0.12;
          }
        }
      }
    }

    if (totalWeight > 0) {
      const amp = weightedAmp / totalWeight;
      const freq = weightedFreq / totalWeight;
      const coh = weightedCoh / totalWeight;
      const ei = weightedEi / totalWeight;

      const bandSum =
        localBands.delta + localBands.theta + localBands.alpha + localBands.beta + localBands.gamma || 1;
      for (const b of ["delta", "theta", "alpha", "beta", "gamma"] as EegBand[]) {
        localBands[b] /= bandSum;
        globalBands[b] += localBands[b] * Math.max(0.1, amp);
      }

      electrodes.set(eDef.id, {
        id: eDef.id,
        dominantFreqHz: freq,
        amplitude: amp,
        coherence: coh,
        eiRatio: ei,
        phaseRad: Math.atan2(phaseSin, phaseCos),
        bound: anyBound,
        bandPower: localBands,
      });
      eiSum += ei;
      eiCount++;
      if (anyBound) boundCount++;
    } else {
      const def = modeDefaults[mode];
      electrodes.set(eDef.id, {
        id: eDef.id,
        dominantFreqHz: def.freq,
        amplitude: def.amp,
        coherence: osc?.global_coherence ?? 0.5,
        eiRatio: 1.0,
        phaseRad: 0,
        bound: false,
        bandPower: { ...def.bands },
      });
      for (const b of ["delta", "theta", "alpha", "beta", "gamma"] as EegBand[]) {
        globalBands[b] += def.bands[b];
      }
    }
  }

  // Normalize global relative band powers
  const gSum =
    globalBands.delta + globalBands.theta + globalBands.alpha + globalBands.beta + globalBands.gamma || 1;
  for (const b of ["delta", "theta", "alpha", "beta", "gamma"] as EegBand[]) {
    globalBands[b] /= gSum;
  }

  // Dominant band
  let dominantBand: EegBand = "alpha";
  let maxBandVal = -1;
  for (const b of ["delta", "theta", "alpha", "beta", "gamma"] as EegBand[]) {
    if (globalBands[b] > maxBandVal) {
      maxBandVal = globalBands[b];
      dominantBand = b;
    }
  }

  // Posterior Dominant Rhythm (O1, Oz, O2) — real clinical occipital alpha/peak check
  const trn = popById.get("trn");
  const o1 = electrodes.get("O1");
  const oz = electrodes.get("Oz");
  const o2 = electrodes.get("O2");
  let pdrHz = mode === "nrem" ? 2.2 : mode === "rem" ? 6.4 : 10.4;
  if (trn && trn.estimated_frequency_hz >= 7 && trn.estimated_frequency_hz <= 14) {
    pdrHz = trn.estimated_frequency_hz;
  } else if (o1 && oz && o2) {
    const rawOcc = (o1.dominantFreqHz + oz.dominantFreqHz + o2.dominantFreqHz) / 3;
    pdrHz = mode === "waking" ? Math.min(13.2, Math.max(8.0, rawOcc * 0.35 + 7.2)) : rawOcc;
  }

  // Alpha / Delta Ratio (classic neuro-ICU vigilance & ischemia/slowing marker)
  const adr = globalBands.alpha / Math.max(0.03, globalBands.delta);

  // Spectral Edge Frequency (SEF95: frequency below which 95% of spectral power resides)
  const bandBounds: Array<{ band: EegBand; lo: number; hi: number }> = [
    { band: "delta", lo: 0.5, hi: 4 },
    { band: "theta", lo: 4, hi: 8 },
    { band: "alpha", lo: 8, hi: 13 },
    { band: "beta", lo: 13, hi: 30 },
    { band: "gamma", lo: 30, hi: 65 },
  ];
  let cum = 0;
  let sef95Hz = 24;
  for (const seg of bandBounds) {
    const p = globalBands[seg.band];
    if (cum + p >= 0.95) {
      const frac = Math.max(0, Math.min(1, (0.95 - cum) / Math.max(0.001, p)));
      sef95Hz = seg.lo + frac * (seg.hi - seg.lo);
      break;
    }
    cum += p;
  }

  const hippo = popById.get("hippocampus");
  const spindleActive =
    typeof osc?.spindle_active === "boolean"
      ? osc.spindle_active
      : mode === "nrem" &&
        Boolean(trn && trn.amplitude > 0.25 && trn.estimated_frequency_hz >= 11 && trn.estimated_frequency_hz <= 16);

  const rippleActive =
    typeof osc?.ripple_active === "boolean"
      ? osc.ripple_active
      : mode === "nrem" &&
        Boolean(hippo && hippo.amplitude > 0.2 && hippo.estimated_frequency_hz >= 70);

  return {
    bandPower: globalBands,
    dominantBand,
    pdrHz,
    adr,
    sef95Hz,
    globalCoherence: osc?.global_coherence ?? 0.5,
    meanEiRatio: eiCount > 0 ? eiSum / eiCount : 1.0,
    boundFraction: pops.length > 0 ? boundCount / SCALP_ELECTRODES_10_20.length : 0,
    spindleActive,
    rippleActive,
    activeConnections: osc?.active_connections ?? [],
    mode,
    electrodes,
  };
}

/**
 * Generates a realistic multi-band scalp EEG microvolt sample (-1..+1, where 1.0 ≈ 75 μV)
 * from a projected electrode's real Wilson-Cowan frequency, phase, amplitude, coherence, and mode.
 */
export function synthesizeElectrodeSample(
  proj: ProjectedElectrodeState,
  mode: "waking" | "nrem" | "rem",
  timeSec: number,
  seedOffset: number,
  rippleActive = false,
): number {
  const bp = proj.bandPower;
  const ampScale = Math.max(0.18, Math.min(1.15, proj.amplitude * 1.15));
  const ph = proj.phaseRad;

  // True multi-band physiological composition phase-anchored to real Wilson-Cowan phase
  const delta = Math.sin(timeSec * 2 * Math.PI * (1.8 + (seedOffset % 0.7)) + seedOffset + ph * 0.25) * bp.delta * 1.35;
  const theta = Math.sin(timeSec * 2 * Math.PI * (6.1 + (seedOffset % 1.1)) + seedOffset * 1.7 + ph * 0.45) * bp.theta * 1.05;
  const alpha = Math.sin(timeSec * 2 * Math.PI * (10.2 + (seedOffset % 0.9)) + seedOffset * 2.3 + ph * 0.6) * bp.alpha * 0.95;
  const beta  = Math.sin(timeSec * 2 * Math.PI * (19.5 + (seedOffset % 3.5)) + seedOffset * 3.1 + ph * 0.8) * bp.beta * 0.65;
  const gamma = Math.sin(timeSec * 2 * Math.PI * Math.min(48, Math.max(32, proj.dominantFreqHz)) + seedOffset * 4.7 + ph) * bp.gamma * 0.45;

  // Sleep spindle burst (12-14 Hz waxing/waning envelope) in NREM
  let spindle = 0;
  if (mode === "nrem") {
    const burstEnv = Math.pow(Math.max(0, Math.sin(timeSec * 0.8 + seedOffset * 0.4)), 12);
    spindle = Math.sin(timeSec * 2 * Math.PI * 13.5 + seedOffset + ph) * burstEnv * 0.45;
  }

  // CA1 sharp-wave ripple envelope on temporal/parietal leads during NREM replay
  let ripple = 0;
  if (rippleActive && (proj.id.startsWith("T") || proj.id.startsWith("P"))) {
    const rippleEnv = Math.pow(Math.max(0, Math.sin(timeSec * 1.6 + seedOffset)), 18);
    ripple = Math.sin(timeSec * 2 * Math.PI * 64 + ph) * rippleEnv * 0.35;
  }

  // Pink-ish physiological micro-noise inversely related to phase coherence
  const desync = Math.max(0.08, 1 - proj.coherence);
  const microNoise = (Math.random() - 0.5) * 0.16 * desync;

  return (delta + theta + alpha + beta + gamma + spindle + ripple) * ampScale + microNoise;
}
