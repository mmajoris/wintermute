/**
 * Clinical Electrophysiology & Functional Neuro-Event Translator
 *
 * Translates every BrainEvent from Molly's real cognitive architecture into
 * authentic hospital clinical neurophysiology annotations so no software/AI
 * terminology leaks into the bedside display.
 */

import type { BrainEvent } from "./brain-events";

export type ClinicalEventCategory = "all" | "cortical" | "limbic" | "neurochem" | "autonomic";

export interface ClinicalAnnotation {
  glyph: string;
  color: string;
  category: Exclude<ClinicalEventCategory, "all">;
  regionTag: string;
  headline: string;
  detail?: string;
}

const COLLECTION_CLINICAL_MAP: Record<string, { region: string; label: string; cat: Exclude<ClinicalEventCategory, "all"> }> = {
  memory_embeddings: { region: "CA1/CA3", label: "Episodic Trace", cat: "limbic" },
  memory_consolidation: { region: "CA1", label: "SWS Trace Consolidation", cat: "limbic" },
  pattern_completion: { region: "CA3", label: "Auto-Associative Recall", cat: "limbic" },
  pattern_separation: { region: "DG", label: "Dentate Pattern Separation", cat: "limbic" },
  state_modulators: { region: "BLA", label: "Amygdala Salience Tag", cat: "limbic" },
  narrative_engine: { region: "mPFC/PCC", label: "DMN Autobiographical Synthesis", cat: "cortical" },
  working_memory: { region: "dlPFC", label: "Working Memory Buffer", cat: "cortical" },
  cognitive_modules: { region: "PFC", label: "Prefrontal Association", cat: "cortical" },
  attention_router: { region: "aIns/Thal", label: "Salience Attention Gate", cat: "cortical" },
  signal_router: { region: "Thalamus", label: "Thalamocortical Relay", cat: "cortical" },
  action_selector: { region: "Striatum", label: "Basal Ganglia Selection", cat: "cortical" },
  action_dispatch: { region: "M1/Premotor", label: "Motor-Executive Efferent", cat: "cortical" },
  language_output: { region: "Broca", label: "Expressive Language Stream", cat: "cortical" },
  language_comprehension: { region: "Wernicke", label: "Receptive Semantic Parse", cat: "cortical" },
  sensory_encoders: { region: "S1/Assoc", label: "Somatosensory Encoding", cat: "cortical" },
  visual_processing: { region: "V1/V4", label: "Visual Pattern Cortex", cat: "cortical" },
  temporal_processing: { region: "MTL", label: "Temporal Sequence Encoding", cat: "limbic" },
  reward_signals: { region: "NAc", label: "Ventral Striatal Valuation", cat: "neurochem" },
  reward_signal: { region: "NAc", label: "Reward Valuation Signal", cat: "neurochem" },
  dopamine_regulation: { region: "VTA/SNc", label: "Dopaminergic Tone Update", cat: "neurochem" },
  motivation_signals: { region: "VTA", label: "Mesolimbic Drive Signal", cat: "neurochem" },
  mood_regulation: { region: "Raphe", label: "Serotonergic Baseline", cat: "neurochem" },
  mood_baseline: { region: "Raphe", label: "5-HT Affective Smoothing", cat: "neurochem" },
  error_correction: { region: "Cerebellum", label: "Climbing-Fiber Calibration", cat: "cortical" },
  movement_planning: { region: "Cerebellum", label: "Forward-Model Plan", cat: "cortical" },
  execution_monitor: { region: "Spinocereb", label: "Efference Copy Monitor", cat: "cortical" },
  balance_system: { region: "Vestibuloc", label: "Systemic Equilibrium", cat: "autonomic" },
  correction_output: { region: "Deep Nucl", label: "Cerebellar Correction", cat: "cortical" },
  inhibitory_gate: { region: "Purkinje", label: "GABAergic Restraint Gate", cat: "cortical" },
  homeostasis_controller: { region: "Hypothal", label: "Homeostatic Regulation", cat: "autonomic" },
  circadian_clock: { region: "SCN", label: "Circadian Phase Sync", cat: "autonomic" },
  conflict_monitor: { region: "dACC", label: "Anterior Cingulate Conflict", cat: "cortical" },
  hemisphere_bridge: { region: "Callosum", label: "Interhemispheric Binding", cat: "cortical" },
  body_state_monitor: { region: "Insula", label: "Interoceptive Integration", cat: "autonomic" },
  autonomic_engine: { region: "Medulla", label: "Autonomic Balance Control", cat: "autonomic" },
  cardiac_oscillator: { region: "Medulla", label: "Autonomic Pacemaker Beat", cat: "autonomic" },
  respiratory_oscillator: { region: "Pre-Bötz", label: "Respiratory Rhythm Cycle", cat: "autonomic" },
  vital_controllers: { region: "Medulla", label: "Brainstem Vital Homeostasis", cat: "autonomic" },
  alertness_state: { region: "LC", label: "Locus Coeruleus Gain", cat: "neurochem" },
  global_state_modifier: { region: "CN X", label: "Vagal Tone Modulation", cat: "autonomic" },
};

export const WORKER_CLINICAL_MAP: Record<string, { region: string; label: string }> = {
  "input-classifier": { region: "Thalamus", label: "Thalamic Sensory Relay" },
  "pattern-separator": { region: "DG", label: "Dentate Pattern Separation" },
  "emotional-tagger": { region: "BLA", label: "Amygdala Salience Circuit" },
  "memory-writer": { region: "CA1/CA3", label: "Hippocampal Encoding" },
  "memory-retriever": { region: "CA3", label: "Episodic Recall Cascade" },
  "action-gate": { region: "Striatum", label: "Striatal Go/NoGo Gating" },
  "reward-predictor": { region: "NAc", label: "Mesolimbic RPE Valuation" },
  "error-corrector": { region: "Cerebellum", label: "Cerebellar Forward-Model" },
  "sensory-integrator": { region: "Callosum", label: "Cross-Modal Binding" },
  "action-dispatcher": { region: "M1/Broca", label: "Cortical Efferent Output" },
  "executive-controller": { region: "dlPFC", label: "Executive Control Loop" },
  "narrative-engine": { region: "mPFC/PCC", label: "DMN Self-Referential Loop" },
};

function fmtMs(ms?: number): string {
  if (ms === undefined || ms === null) return "";
  return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`;
}

export function formatClinicalEvent(event: BrainEvent): ClinicalAnnotation {
  switch (event.type) {
    case "thought_loop_tick":
      return {
        glyph: "◉",
        color: "#818cf8",
        category: "cortical",
        regionTag: "Thal-Ctx",
        headline: event.impulse
          ? "Thalamocortical Ignition · Endogenous Cortical Burst"
          : "Thalamocortical Baseline Cycle",
        detail: `Alertness ${Math.round((event.energy ?? 0) * 100)}%`,
      };

    case "collection_activity": {
      const mapped = COLLECTION_CLINICAL_MAP[event.collection];
      const opLabel =
        event.operation === "write" ? "Encoding" : event.operation === "delete" ? "Pruning" : "Retrieval";
      return {
        glyph: "◆",
        color: "#34d399",
        category: mapped?.cat ?? "limbic",
        regionTag: mapped?.region ?? "Cortex",
        headline: `${mapped?.label ?? event.collection.replace(/_/g, " ")} · ${opLabel}`,
        detail: `×${event.count}`,
      };
    }

    case "worker_activity": {
      const mapped = WORKER_CLINICAL_MAP[event.worker];
      const statusTxt =
        event.status === "started" ? "engaged" : event.status === "failed" ? "mismatch" : "resolved";
      return {
        glyph: "◎",
        color: event.status === "failed" ? "#ef4444" : "#f59e0b",
        category: "cortical",
        regionTag: mapped?.region ?? "Circuit",
        headline: `${mapped?.label ?? event.worker.replace(/-/g, " ")} ${statusTxt}`,
        detail: fmtMs(event.duration_ms),
      };
    }

    case "queue_metrics":
      return {
        glyph: "▤",
        color: "#06b6d4",
        category: "autonomic",
        regionTag: "Thal-Relay",
        headline: `Afferent Relay Load · ${event.active} active / ${event.pending} queued`,
      };

    case "oscillation_state":
      return {
        glyph: "∿",
        color: "#34d399",
        category: "cortical",
        regionTag: "qEEG",
        headline: `Cortical Oscillation Sync (${event.mode.toUpperCase()})`,
        detail: `γ-coh ${Math.round(event.global_coherence * 100)}%`,
      };

    case "phenomenal_binding":
      return {
        glyph: "⨀",
        color: "#818cf8",
        category: "cortical",
        regionTag: "GWS",
        headline: `Global Workspace · ${event.workspace_mode} (${event.content_admitted ? "bound" : "subthreshold"})`,
        detail: `γ ${Math.round(event.global_coherence * 100)}%`,
      };

    case "network_switch":
      return {
        glyph: "⇄",
        color: "#a78bfa",
        category: "cortical",
        regionTag: "aIns-SN",
        headline: `Network Transition ${event.from_network} → ${event.to_network}`,
        detail: `r=${event.anti_correlation_strength.toFixed(2)}`,
      };

    case "salience_evaluation":
      return {
        glyph: "◈",
        color: "#f97316",
        category: "cortical",
        regionTag: "aIns",
        headline: `Anterior Insula Salience ${Math.round(event.salience_score * 100)}%`,
        detail: event.outcome === "pass" ? "recruited" : "gated",
      };

    case "thalamic_gate":
      return {
        glyph: "⊙",
        color: event.gate_open ? "#22c55e" : "#64748b",
        category: "cortical",
        regionTag: "Thal-TRN",
        headline: `Thalamic Relay Gate ${event.gate_open ? "OPEN" : "CLOSED"}`,
        detail: `sig ${Math.round(event.signal_strength * 100)}%`,
      };

    case "hippocampal_cascade":
      return {
        glyph: "◎",
        color: "#14b8a6",
        category: "limbic",
        regionTag: "CA3/CA1",
        headline: `Hippocampal Associative Cascade`,
        detail: `${event.total_activated} engrams`,
      };

    case "memory_event":
      return {
        glyph: "◇",
        color: "#14b8a6",
        category: "limbic",
        regionTag: "Hipp",
        headline: `Hippocampal ${event.operation === "consolidate" ? "Systems Consolidation" : event.operation === "decay" ? "Synaptic Downscaling" : event.operation === "write" ? "Episodic Encoding" : "Trace Retrieval"}`,
      };

    case "consolidation_stats":
      return {
        glyph: "⧉",
        color: "#14b8a6",
        category: "limbic",
        regionTag: "CA1-Ctx",
        headline: `Memory Consolidation +${event.consolidated} stabilized · ${event.replay_boosted} replayed`,
      };

    case "dentate_gyrus_neurogenesis":
      return {
        glyph: "❀",
        color: "#14b8a6",
        category: "limbic",
        regionTag: "DG",
        headline: `Dentate Gyrus Neurogenesis (${event.phase})`,
        detail: `${(event.neurogenesis_rate * 100).toFixed(1)}%`,
      };

    case "directed_forgetting":
      return {
        glyph: "⊘",
        color: "#f87171",
        category: "limbic",
        regionTag: "vmPFC-Hipp",
        headline: `Prefrontal Trace Suppression (${event.targeted_memory_count} engrams)`,
      };

    case "emotional_state":
      return {
        glyph: "♥",
        color: event.valence > 0.25 ? "#34d399" : event.valence < -0.25 ? "#f87171" : "#fbbf24",
        category: "limbic",
        regionTag: "Limbic",
        headline: `Affective State · V ${event.valence >= 0 ? "+" : ""}${event.valence.toFixed(2)} / A ${event.arousal.toFixed(2)}`,
      };

    case "affect_circuits":
      return {
        glyph: "♥",
        color: "#f59e0b",
        category: "limbic",
        regionTag: "Panksepp",
        headline: `Subcortical Affect Circuits · V ${event.valence >= 0 ? "+" : ""}${event.valence.toFixed(2)}`,
        detail: `A ${event.arousal.toFixed(2)}`,
      };

    case "mood_snapshot":
      return {
        glyph: "◐",
        color: "#fbbf24",
        category: "limbic",
        regionTag: "Affect",
        headline: `Affective Baseline · V ${event.valence.toFixed(2)} A ${event.arousal.toFixed(2)} D ${event.dominance.toFixed(2)}`,
      };

    case "neurochemistry_state":
      return {
        glyph: "⬡",
        color: "#34d399",
        category: "neurochem",
        regionTag: "Modulators",
        headline: `Neuromodulator Assay · DA ${Math.round((event.dopamine_tonic ?? 0) * 100)}% · 5-HT ${Math.round((event.serotonin ?? 0) * 100)}%`,
        detail: `CORT ${Math.round(event.cortisol * 100)}%`,
      };

    case "dopamine_state":
      return {
        glyph: "◈",
        color: "#6366f1",
        category: "neurochem",
        regionTag: "VTA/NAc",
        headline: `Mesolimbic DA Tonic ${Math.round(event.tonic * 100)}%`,
        detail: `RPE ${event.last_prediction_error >= 0 ? "+" : ""}${event.last_prediction_error.toFixed(2)}`,
      };

    case "reward_signal":
      return {
        glyph: "★",
        color: event.prediction_error >= 0 ? "#34d399" : "#f87171",
        category: "neurochem",
        regionTag: "NAc",
        headline: `Ventral Striatal RPE ${event.prediction_error >= 0 ? "+" : ""}${event.prediction_error.toFixed(2)}`,
      };

    case "hpa_axis_state":
      return {
        glyph: "⌘",
        color: event.cortisol > 0.65 ? "#ef4444" : "#f59e0b",
        category: "neurochem",
        regionTag: "HPA",
        headline: `HPA Axis · Cortisol ${Math.round(event.cortisol * 100)}% · CRH ${Math.round(event.crh * 100)}%`,
        detail: `NPY ${Math.round(event.npy * 100)}%`,
      };

    case "endorphin_dynamics":
      return {
        glyph: "✶",
        color: "#f59e0b",
        category: "neurochem",
        regionTag: "PAG",
        headline: `PAG Endogenous Opioid ${Math.round(event.endorphin * 100)}%`,
        detail: event.refractory_active ? "refractory" : "responsive",
      };

    case "circadian_state":
      return {
        glyph: "◔",
        color: "#06b6d4",
        category: "autonomic",
        regionTag: "SCN",
        headline: `SCN Circadian CT ${event.circadian_time_hours.toFixed(1)}h · Alertness ${Math.round(event.alertness * 100)}%`,
      };

    case "autonomic_balance":
      return {
        glyph: "↔",
        color: event.dominant_branch === "parasympathetic" ? "#22c55e" : "#f59e0b",
        category: "autonomic",
        regionTag: "ANS/CN X",
        headline: `Autonomic ${event.dominant_branch} dominance`,
        detail: `vagal ${Math.round(event.vagal_tone * 100)}%`,
      };

    case "bnst_state":
      return {
        glyph: "▩",
        color: event.outcome === "elevated" ? "#ef4444" : "#34d399",
        category: "limbic",
        regionTag: "BNST",
        headline: `Extended Amygdala Sustained Threat ${Math.round(event.sustained_anxiety * 100)}%`,
        detail: event.outcome,
      };

    case "homeostasis_state":
      return {
        glyph: "≡",
        color: event.mode === "homeostatic" ? "#22c55e" : event.mode === "allostatic_overload" ? "#ef4444" : "#f59e0b",
        category: "autonomic",
        regionTag: "Hypothal",
        headline: `Allostatic State · ${event.mode.replace(/_/g, " ")}`,
      };

    case "system_vitals":
      return {
        glyph: "♡",
        color: event.heartbeat_ok ? "#34d399" : "#ef4444",
        category: "autonomic",
        regionTag: "Medulla",
        headline: `Medullary Autonomic Rhythm · ${event.heartbeat_ok ? "Regular" : "Irregular"}`,
        detail: `Load ${Math.round(event.cpu_percent)}%`,
      };

    case "system_status":
      return {
        glyph: "⏻",
        color: event.status === "awake" ? "#22c55e" : "#60a5fa",
        category: "autonomic",
        regionTag: "ARAS",
        headline: `Reticular Arousal State · ${event.status === "awake" ? "Wakefulness" : "Sleep"}`,
      };

    case "acc_state":
      return {
        glyph: "▥",
        color: "#f59e0b",
        category: "cortical",
        regionTag: event.subdivision,
        headline: `${event.subdivision} Conflict ${Math.round(event.conflict_level * 100)}% → ${event.outcome.replace(/_/g, " ")}`,
      };

    case "pfc_regulation":
      return {
        glyph: "▨",
        color: "#8b5cf6",
        category: "cortical",
        regionTag: "vmPFC",
        headline: `Prefrontal Top-Down Regulation ${Math.round(event.regulation_capacity * 100)}%`,
        detail: event.outcome.replace(/_/g, " "),
      };

    case "metacognition":
      return {
        glyph: "▣",
        color: "#a78bfa",
        category: "cortical",
        regionTag: "aPFC",
        headline: `Metacognitive Monitoring · ${event.feeling.replace(/_/g, " ")}`,
        detail: `clarity ${Math.round(event.clarity * 100)}%`,
      };

    case "expression_inhibition":
      return {
        glyph: "✘",
        color: event.outcome === "expressed" ? "#34d399" : "#f87171",
        category: "cortical",
        regionTag: "rIFG-STN",
        headline: `Response Inhibition Gate · ${event.outcome}`,
        detail: `Go ${event.go_strength.toFixed(2)} / Stop ${event.stop_strength.toFixed(2)}`,
      };

    case "basal_ganglia_strategy":
      return {
        glyph: "⚙",
        color: "#f472b6",
        category: "cortical",
        regionTag: "Striatum",
        headline: `Basal Ganglia ${event.phase} · Go ${event.go_drive.toFixed(2)} / NoGo ${event.no_go_drive.toFixed(2)}`,
      };

    case "cerebellar_prediction":
      return {
        glyph: "◈",
        color: "#34d399",
        category: "cortical",
        regionTag: "Cereb",
        headline: `Cerebellar Forward-Model (${event.phase})`,
        detail: `conf ${Math.round(event.aggregate_confidence * 100)}%`,
      };

    case "action_monitoring":
      return {
        glyph: "⌖",
        color: event.outcome === "match" ? "#34d399" : "#f87171",
        category: "cortical",
        regionTag: "ERN/ACC",
        headline: `Efference Comparator · ${event.outcome === "match" ? "Confirmed" : "Error-Related Negativity"}`,
      };

    case "sense_of_agency":
      return {
        glyph: "➡",
        color: "#818cf8",
        category: "cortical",
        regionTag: "TPJ-SMA",
        headline: `Agency Attribution · ${event.attribution.replace(/_/g, " ")}`,
        detail: `${Math.round(event.agency_level * 100)}%`,
      };

    case "llm_call": {
      const order =
        event.tier === "opus" || event.tier === "o1"
          ? "Deep Associative"
          : event.tier === "sonnet" || event.tier === "4o"
            ? "Executive Cortical"
            : "Rapid Perceptual";
      return {
        glyph: "⧫",
        color: "#60a5fa",
        category: "cortical",
        regionTag: "Neocortex",
        headline: `${order} Synthesis ${event.status === "completed" ? "resolved" : event.status}`,
        detail: fmtMs(event.duration_ms),
      };
    }

    case "soul_cycle":
      return {
        glyph: "✧",
        color: "#a78bfa",
        category: "cortical",
        regionTag: "DMN",
        headline: `Self-Referential DMN Integration (${event.tier})`,
        detail: event.status,
      };

    case "telegram_message":
      return {
        glyph: event.direction === "received" ? "←" : "→",
        color: "#60a5fa",
        category: "cortical",
        regionTag: event.direction === "received" ? "Wernicke" : "Broca",
        headline:
          event.direction === "received"
            ? "Receptive Linguistic Input"
            : "Expressive Linguistic Output",
      };

    case "action_dispatch":
      return {
        glyph: "→",
        color: "#fb923c",
        category: "cortical",
        regionTag: "M1",
        headline: `Cortical Efferent Execution (${event.status})`,
      };

    case "tool_execution":
      return {
        glyph: "⌖",
        color: event.success ? "#34d399" : "#f87171",
        category: "cortical",
        regionTag: "Premotor",
        headline: `Goal-Directed Motor Sequence · ${event.success ? "Completed" : "Fault"}`,
        detail: fmtMs(event.duration_ms),
      };

    case "budget_status": {
      const reserve = Math.max(0, Math.min(100, (1 - event.today_spend / Math.max(0.01, event.daily_limit)) * 100));
      return {
        glyph: "◉",
        color: "#fbbf24",
        category: "autonomic",
        regionTag: "Metabolic",
        headline: `Cortical Metabolic Reserve ${reserve.toFixed(0)}%`,
      };
    }

    case "per_turn_learning":
      return {
        glyph: "⚡",
        color: "#22d3ee",
        category: "cortical",
        regionTag: "LTP",
        headline: `Cortical Synaptic Plasticity Update`,
        detail: `elig ${event.plasticity_eligibility.toFixed(2)}`,
      };

    case "plasticity_gate_fire":
      return {
        glyph: "◈",
        color: event.decision === "fire" ? "#22c55e" : event.decision === "habituate" ? "#f97316" : "#64748b",
        category: "neurochem",
        regionTag: "ACh-Gate",
        headline: `Cholinergic Plasticity Gate · ${event.decision === "fire" ? "LTP Induced" : event.decision}`,
      };

    case "adapter_state_snapshot":
      return {
        glyph: "◈",
        color: "#38bdf8",
        category: "cortical",
        regionTag: "Synapse",
        headline: `Synaptic Weight Homeostasis Snapshot`,
        detail: `Σw ${event.total_norm.toFixed(2)}`,
      };

    case "sleep_consolidation":
      return {
        glyph: "☾",
        color: "#a78bfa",
        category: "limbic",
        regionTag: "SWS",
        headline: `Slow-Wave Synaptic Consolidation (${event.phase})`,
        detail: `${event.replay_pairs_sampled} ripples`,
      };

    case "cortical_modulation_state":
      return {
        glyph: "▣",
        color: "#8b5cf6",
        category: "cortical",
        regionTag: "dlPFC",
        headline: `Cortical Gain · PFC ${Math.round(event.prefrontal_contribution * 100)}%`,
        detail: `speed ${Math.round(event.processing_speed * 100)}%`,
      };

    case "vigilance":
      return {
        glyph: "◎",
        color: "#fbbf24",
        category: "autonomic",
        regionTag: "ARAS",
        headline: `Sustained Vigilance ${Math.round(event.vigilance_capacity * 100)}% (${event.state})`,
      };

    case "cognitive_fatigue":
      return {
        glyph: "●",
        color: event.fatigue_load > 0.6 ? "#ef4444" : "#34d399",
        category: "autonomic",
        regionTag: "PFC-Load",
        headline: `Cognitive Reserve ${Math.round(event.cognitive_capacity * 100)}% (${event.state})`,
      };

    case "drive_states":
      return {
        glyph: "➤",
        color: "#ec4899",
        category: "limbic",
        regionTag: "VTA-Hypo",
        headline: `Motivational Drives · Seeking ${Math.round(event.seeking_drive * 100)}% · Social ${Math.round(event.social_drive * 100)}%`,
      };

    case "error_correction":
      return {
        glyph: "⟳",
        color: "#8b5cf6",
        category: "cortical",
        regionTag: "Cereb",
        headline: `Cerebellar Prediction Calibration`,
      };

    case "theory_of_mind":
      return {
        glyph: "◎",
        color: "#ec4899",
        category: "cortical",
        regionTag: "TPJ/mPFC",
        headline: `Social Mentalizing Update (${event.phase.replace(/_/g, " ")})`,
      };

    case "cognitive_empathy":
      return {
        glyph: "♡",
        color: "#ec4899",
        category: "limbic",
        regionTag: "aIns/TPJ",
        headline: `Affective Resonance · ${event.dominant_circuit.toUpperCase()}`,
      };

    case "value_comparison":
      return {
        glyph: "⚖",
        color: "#fbbf24",
        category: "cortical",
        regionTag: "OFC",
        headline: `Orbitofrontal Value Comparison`,
        detail: `conf ${Math.round(event.decision_confidence * 100)}%`,
      };

    case "moral_reasoning":
      return {
        glyph: "⚖",
        color: "#a78bfa",
        category: "cortical",
        regionTag: "vmPFC/dlPFC",
        headline: `Normative Appraisal (${event.dominant_route})`,
      };

    case "time_perception":
      return {
        glyph: "◔",
        color: "#06b6d4",
        category: "cortical",
        regionTag: "SMA/Cereb",
        headline: `Subjective Temporal Rate ${event.subjective_rate.toFixed(2)}× (${event.feeling})`,
      };

    case "interoception_signal":
      return {
        glyph: "◐",
        color: "#f59e0b",
        category: "autonomic",
        regionTag: "Insula",
        headline: `Interoceptive Afferent Signal (pri ${event.priority})`,
      };

    default:
      return {
        glyph: "•",
        color: "#94a3b8",
        category: "cortical",
        regionTag: "CNS",
        headline: (event as { type: string }).type.replace(/_/g, " "),
      };
  }
}
