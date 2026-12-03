/**
 * Clinical Neurological Assessment & Bedside State Synthesis Engine
 *
 * Synthesizes Molly's real multi-system telemetry (oscillations, HPA axis,
 * autonomic balance, circadian SCN clock, Global Workspace, Panksepp affect,
 * dopamine, ACC, PFC, vigilance/fatigue) into an authentic, real-time hospital
 * neurologist's bedside assessment — strictly grounded in live state values.
 */

import type { LiveStore } from "./live-store";
import { computeQuantitativeEeg, type QuantitativeEegSummary } from "./eeg-forward-model";

export interface ClinicalNeuroAssessment {
  // Primary vigilance / sleep stage classification
  vigilanceCode: "W-ALERT" | "W-QUIET" | "W-FATIGUED" | "NREM-SWS" | "REM" | "STANDBY";
  vigilanceLabel: string;
  vigilanceColor: string;

  // Large-scale functional network state
  networkCode: "DMN" | "CEN" | "SN-SWITCH" | "SWS-OFFLINE";
  networkLabel: string;
  networkColor: string;

  // Autonomic & stress status
  autonomicLabel: string;
  autonomicColor: string;
  stressLabel: "Baseline" | "Mild Activation" | "Elevated HPA" | "Allostatic Load";
  stressColor: string;

  // Neuromodulatory state
  lcModeLabel: string;
  daStateLabel: string;
  affectDominant: string;

  // Quantitative EEG summary
  qeeg: QuantitativeEegSummary;

  // Neurologist's live clinical summary note (1-2 authentic clinical sentences)
  clinicalImpression: string;
  shortStatusLine: string;
}

export function synthesizeClinicalAssessment(
  state: Pick<
    LiveStore,
    | "mollyAwake"
    | "oscillationState"
    | "phenomenalBinding"
    | "networkSwitch"
    | "circadianState"
    | "autonomicBalance"
    | "hpaAxisState"
    | "neurochemistryState"
    | "dopamineState"
    | "dopamineLevel"
    | "affectCircuits"
    | "emotionalState"
    | "accState"
    | "pfcRegulation"
    | "bnstState"
    | "vigilanceState"
    | "cognitiveFatigue"
    | "lastThalamicGate"
    | "homeostasisState"
  >,
): ClinicalNeuroAssessment {
  const qeeg = computeQuantitativeEeg(state.oscillationState);

  if (!state.mollyAwake) {
    return {
      vigilanceCode: "STANDBY",
      vigilanceLabel: "Awaiting Telemetry",
      vigilanceColor: "#64748b",
      networkCode: "SWS-OFFLINE",
      networkLabel: "No Active Signal",
      networkColor: "#64748b",
      autonomicLabel: "—",
      autonomicColor: "#64748b",
      stressLabel: "Baseline",
      stressColor: "#64748b",
      lcModeLabel: "—",
      daStateLabel: "—",
      affectDominant: "—",
      qeeg,
      clinicalImpression:
        "No active electrophysiological or neurochemical acquisition detected. Standing by for live telemetry feed.",
      shortStatusLine: "Telemetry standby — awaiting electrophysiological signal.",
    };
  }

  // 1. Vigilance / Sleep-Wake Classification
  const oscMode = state.oscillationState?.mode ?? state.phenomenalBinding?.dominant_oscillation_mode ?? "waking";
  const alertness = state.circadianState?.alertness ?? state.emotionalState?.arousal ?? 0.72;
  const fatigue = state.cognitiveFatigue?.fatigue_load ?? 0;
  const sleepProp = state.circadianState?.combined_sleep_propensity ?? 0.2;

  let vigilanceCode: ClinicalNeuroAssessment["vigilanceCode"] = "W-ALERT";
  let vigilanceLabel = "Wakefulness · Alert";
  let vigilanceColor = "#22c55e";

  if (oscMode === "nrem" || state.phenomenalBinding?.workspace_mode === "sleep") {
    vigilanceCode = "NREM-SWS";
    vigilanceLabel = qeeg.spindleActive ? "NREM · Spindle/SWS" : "NREM Slow-Wave Sleep";
    vigilanceColor = "#60a5fa";
  } else if (oscMode === "rem") {
    vigilanceCode = "REM";
    vigilanceLabel = "REM Sleep · θ/γ Active";
    vigilanceColor = "#a78bfa";
  } else if (fatigue > 0.65 || sleepProp > 0.75 || alertness < 0.35) {
    vigilanceCode = "W-FATIGUED";
    vigilanceLabel = "Wake · Drowsy / Fatigued";
    vigilanceColor = "#f59e0b";
  } else if (alertness < 0.58 && state.phenomenalBinding?.workspace_mode === "idle") {
    vigilanceCode = "W-QUIET";
    vigilanceLabel = "Quiet Wakefulness";
    vigilanceColor = "#38bdf8";
  }

  // 2. Large-Scale Functional Network
  let networkCode: ClinicalNeuroAssessment["networkCode"] = "DMN";
  let networkLabel = "Default Mode Network (DMN)";
  let networkColor = "#a78bfa";

  if (vigilanceCode === "NREM-SWS") {
    networkCode = "SWS-OFFLINE";
    networkLabel = "Hippocampo-Cortical Replay";
    networkColor = "#60a5fa";
  } else if (
    state.networkSwitch?.to_network === "CEN" ||
    state.phenomenalBinding?.workspace_mode === "conversation"
  ) {
    networkCode = "CEN";
    networkLabel = "Central Executive Network (CEN)";
    networkColor = "#34d399";
  } else if (state.networkSwitch && state.networkSwitch.salience_score > 0.75) {
    networkCode = "SN-SWITCH";
    networkLabel = "Salience Network Switching";
    networkColor = "#fbbf24";
  }

  // 3. Autonomic & HPA Stress Axis
  const domBranch = state.autonomicBalance?.dominant_branch;
  const vagal = state.autonomicBalance?.vagal_tone;
  const cortisol = state.hpaAxisState?.cortisol ?? state.neurochemistryState?.cortisol ?? 0.2;
  const anxiety = state.bnstState?.sustained_anxiety ?? state.hpaAxisState?.crh_npy_anxiety_index ?? 0.15;
  const alloMode = state.homeostasisState?.mode;

  const autonomicLabel =
    domBranch === "sympathetic"
      ? "Sympathetic Predominant"
      : domBranch === "parasympathetic"
        ? `Parasympathetic (Vagal ${Math.round((vagal ?? 0.65) * 100)}%)`
        : cortisol > 0.6
          ? "Sympathetic-Biased"
          : "Balanced Vagal Tone";
  const autonomicColor = domBranch === "sympathetic" || cortisol > 0.65 ? "#f59e0b" : "#34d399";

  let stressLabel: ClinicalNeuroAssessment["stressLabel"] = "Baseline";
  let stressColor = "#34d399";
  if (alloMode === "allostatic_overload" || cortisol > 0.72 || anxiety > 0.7) {
    stressLabel = "Allostatic Load";
    stressColor = "#ef4444";
  } else if (cortisol > 0.5 || anxiety > 0.48) {
    stressLabel = "Elevated HPA";
    stressColor = "#f97316";
  } else if (cortisol > 0.32 || anxiety > 0.3) {
    stressLabel = "Mild Activation";
    stressColor = "#fbbf24";
  }

  // 4. Neuromodulatory State (Locus Coeruleus NE + VTA/NAc DA)
  const neMode = state.neurochemistryState?.norepinephrine_mode;
  const lcModeLabel =
    neMode === "high_tonic"
      ? "LC High-Tonic (Scanning)"
      : neMode === "low_tonic"
        ? "LC Low-Tonic (Restorative)"
        : "LC Phasic-Adaptive";

  const daTonic = state.dopamineState?.tonic ?? state.dopamineLevel;
  const rpe = state.dopamineState?.last_prediction_error ?? 0;
  const daStateLabel =
    rpe > 0.12
      ? `DA Tonic ${(daTonic * 100).toFixed(0)}% (+RPE)`
      : rpe < -0.12
        ? `DA Tonic ${(daTonic * 100).toFixed(0)}% (−RPE)`
        : `DA Tonic ${(daTonic * 100).toFixed(0)}%`;

  // 5. Dominant Panksepp Affective Circuit
  let affectDominant = "Euthymic";
  if (state.affectCircuits) {
    const entries: Array<[string, number]> = [
      ["SEEKING (Exploratory)", state.affectCircuits.seeking],
      ["CARE (Affiliative)", state.affectCircuits.care],
      ["PLAY (Social-Positive)", state.affectCircuits.play],
      ["FEAR (Defensive)", state.affectCircuits.fear],
      ["RAGE (Frustration)", state.affectCircuits.rage],
      ["PANIC/GRIEF (Distress)", state.affectCircuits.panic_grief],
    ];
    entries.sort((a, b) => b[1] - a[1]);
    if (entries[0][1] > 0.25) {
      affectDominant = entries[0][0];
    }
  } else if (state.emotionalState?.mood) {
    affectDominant = state.emotionalState.mood;
  }

  // 6. Synthesize Authentic Bedside Neurologist's Clinical Impression
  const rhythmDesc =
    vigilanceCode === "NREM-SWS"
      ? `high-amplitude δ slowing (${(qeeg.bandPower.delta * 100).toFixed(0)}% rel. power)${qeeg.spindleActive ? " with 12–15 Hz TRN sleep spindles" : ""}${qeeg.rippleActive ? " and CA1 sharp-wave ripples" : ""}`
      : vigilanceCode === "REM"
        ? `desynchronized θ-dominant background (${(qeeg.bandPower.theta * 100).toFixed(0)}%) with preserved γ binding`
        : `well-organized ${qeeg.pdrHz.toFixed(1)} Hz posterior dominant rhythm (ADR ${qeeg.adr.toFixed(1)}, γ-coh ${(qeeg.globalCoherence * 100).toFixed(0)}%)`;

  const eiDesc =
    qeeg.meanEiRatio > 1.4
      ? "mild cortical hyperexcitability"
      : qeeg.meanEiRatio < 0.78
        ? "elevated GABAergic inhibitory tone"
        : "balanced cortical E/I homeostasis";

  const networkDesc =
    networkCode === "CEN"
      ? "task-positive frontoparietal CEN engagement"
      : networkCode === "SWS-OFFLINE"
        ? "hippocampo-cortical consolidation replay"
        : networkCode === "SN-SWITCH"
          ? "anterior insula salience-driven network transition"
          : "internally directed mPFC–PCC Default Mode activity";

  const stressDesc =
    stressLabel === "Allostatic Load"
      ? `elevated HPA cortisol (${(cortisol * 100).toFixed(0)}%) with heightened sympathetic/BNST tone`
      : stressLabel === "Elevated HPA"
        ? `moderately active HPA stress axis (cortisol ${(cortisol * 100).toFixed(0)}%)`
        : `calm autonomic baseline (${domBranch ?? "parasympathetic"}, cortisol ${(cortisol * 100).toFixed(0)}%)`;

  const accNote =
    state.accState && state.accState.conflict_level > 0.55
      ? ` ${state.accState.subdivision} conflict monitoring is active (${(state.accState.conflict_level * 100).toFixed(0)}%).`
      : "";

  const clinicalImpression = `${vigilanceLabel} demonstrating ${rhythmDesc} and ${eiDesc}. Functional connectivity shows ${networkDesc} alongside ${stressDesc}, with ${affectDominant.toLowerCase()} affective predominance.${accNote}`;

  const gateTxt = state.lastThalamicGate
    ? state.lastThalamicGate.gate_open
      ? "Thalamic Gate OPEN"
      : "Thalamic Gate GATED"
    : "Thalamic Relay Active";

  const shortStatusLine = `${rhythmDesc.charAt(0).toUpperCase() + rhythmDesc.slice(1)} · ${gateTxt} · E/I ${qeeg.meanEiRatio.toFixed(2)}`;

  return {
    vigilanceCode,
    vigilanceLabel,
    vigilanceColor,
    networkCode,
    networkLabel,
    networkColor,
    autonomicLabel,
    autonomicColor,
    stressLabel,
    stressColor,
    lcModeLabel,
    daStateLabel,
    affectDominant,
    qeeg,
    clinicalImpression,
    shortStatusLine,
  };
}
