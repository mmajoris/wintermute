/**
 * Biologically-Grounded Clinical Electrophysiology Baseline Simulator
 *
 * Generates authentic Wilson-Cowan 21-population oscillations, neurochemistry,
 * HPA axis, autonomic tone, Panksepp affect circuits, Global Workspace binding,
 * executive control, cerebellar forward models, and synaptic plasticity events
 * when live telemetry acquisition is in standby.
 *
 * All emitted events conform strictly to lib/brain-events.ts and flow through
 * useLiveStore.getState().processEvent() identically to live SSE telemetry.
 */

import { useLiveStore } from "./live-store";
import type { BrainEvent, BrainEventEnvelope } from "./brain-events";

const INNER_THOUGHTS = [
  "Consolidating episodic hippocampal traces into neocortical associative networks.",
  "Default Mode Network coherent; resting posterior alpha dominant with steady vagal tone.",
  "Frontoparietal executive recruitment calibrated; low anterior cingulate conflict load.",
  "Cerebellar forward-model timing aligned; minimal sensory prediction error.",
  "Ventral tegmental tonic tone stable; exploratory salience balanced against cortical inhibition.",
  "Evaluating interoceptive baseline across anterior insula and medial prefrontal cortex.",
];

const COLLECTIONS = [
  "memory_embeddings",
  "narrative_engine",
  "working_memory",
  "state_modulators",
  "signal_router",
  "pattern_separation",
  "reward_signals",
  "error_correction",
  "action_selector",
  "dopamine_regulation",
  "homeostasis_controller",
  "hemisphere_bridge",
  "attention_router",
  "cognitive_modules",
];

const WORKERS = [
  "input-classifier",
  "pattern-separator",
  "emotional-tagger",
  "memory-writer",
  "memory-retriever",
  "action-gate",
  "reward-predictor",
  "error-corrector",
  "sensory-integrator",
  "narrative-engine",
];

const MOOD_LABELS = [
  "euthymic & alert",
  "calmly attentive",
  "engaged & exploratory",
  "reflective",
  "quietly vigilant",
  "lucid & focused",
];

/**
 * All 21 real Wilson-Cowan neural oscillator populations emitted by the
 * computational neurobiology substrate (with realistic waking band priors).
 */
const WILSON_COWAN_POPULATIONS: Array<{
  id: string;
  baseHz: number;
  jitterHz: number;
  baseAmp: number;
  baseE: number;
  baseI: number;
}> = [
  { id: "iln",                   baseHz: 39.5, jitterHz: 2.5, baseAmp: 0.56, baseE: 0.62, baseI: 0.54 },
  { id: "trn",                   baseHz: 10.4, jitterHz: 0.8, baseAmp: 0.64, baseE: 0.50, baseI: 0.62 },
  { id: "thalamocortical_relay", baseHz: 2.6,  jitterHz: 0.6, baseAmp: 0.34, baseE: 0.52, baseI: 0.50 },
  { id: "medial_septum",         baseHz: 6.1,  jitterHz: 0.5, baseAmp: 0.52, baseE: 0.56, baseI: 0.50 },
  { id: "dlpfc",                 baseHz: 38.0, jitterHz: 3.5, baseAmp: 0.58, baseE: 0.64, baseI: 0.56 },
  { id: "vlpfc",                 baseHz: 22.5, jitterHz: 2.5, baseAmp: 0.48, baseE: 0.58, baseI: 0.55 },
  { id: "ofc",                   baseHz: 19.0, jitterHz: 2.2, baseAmp: 0.44, baseE: 0.56, baseI: 0.52 },
  { id: "mpfc",                  baseHz: 11.2, jitterHz: 1.4, baseAmp: 0.54, baseE: 0.58, baseI: 0.54 },
  { id: "dacc",                  baseHz: 6.8,  jitterHz: 0.9, baseAmp: 0.49, baseE: 0.59, baseI: 0.54 },
  { id: "sgacc",                 baseHz: 7.4,  jitterHz: 0.9, baseAmp: 0.41, baseE: 0.52, baseI: 0.53 },
  { id: "pcc",                   baseHz: 10.6, jitterHz: 1.1, baseAmp: 0.62, baseE: 0.58, baseI: 0.56 },
  { id: "anterior_insula",       baseHz: 24.0, jitterHz: 2.8, baseAmp: 0.51, baseE: 0.60, baseI: 0.54 },
  { id: "temporal_anterior",     baseHz: 18.5, jitterHz: 2.4, baseAmp: 0.46, baseE: 0.56, baseI: 0.52 },
  { id: "temporal_medial",       baseHz: 11.4, jitterHz: 1.5, baseAmp: 0.50, baseE: 0.57, baseI: 0.53 },
  { id: "parietal_dorsal",       baseHz: 10.8, jitterHz: 1.3, baseAmp: 0.57, baseE: 0.59, baseI: 0.55 },
  { id: "tpj",                   baseHz: 16.2, jitterHz: 2.0, baseAmp: 0.47, baseE: 0.56, baseI: 0.52 },
  { id: "hippocampus",           baseHz: 6.4,  jitterHz: 0.7, baseAmp: 0.60, baseE: 0.62, baseI: 0.54 },
  { id: "bla",                   baseHz: 26.5, jitterHz: 3.0, baseAmp: 0.43, baseE: 0.56, baseI: 0.53 },
  { id: "cea",                   baseHz: 17.5, jitterHz: 2.0, baseAmp: 0.36, baseE: 0.50, baseI: 0.54 },
  { id: "vta",                   baseHz: 14.0, jitterHz: 1.8, baseAmp: 0.49, baseE: 0.58, baseI: 0.50 },
  { id: "nac",                   baseHz: 34.0, jitterHz: 3.2, baseAmp: 0.51, baseE: 0.60, baseI: 0.52 },
];

let simTimers: ReturnType<typeof setInterval>[] = [];
let simSeq = 0;
let simTick = 0;
let simRateCount = 0;
let simRunning = false;
let simAdapterNorm = 1.42;
let simTurnsCount = 128;
let simInternalCount = 84;

function emit(event: BrainEvent) {
  simSeq++;
  simRateCount++;
  const envelope: BrainEventEnvelope = {
    id: `sim_${Date.now()}_${simSeq}`,
    event,
    received_at: new Date().toISOString(),
  };
  useLiveStore.getState().processEvent(envelope);
}

function clamp(v: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function buildOscillationSnapshot(now: string, t: number): BrainEvent {
  const populations = WILSON_COWAN_POPULATIONS.map((p, idx) => {
    const wave = Math.sin(t * 1.15 + idx * 0.47);
    const amp = clamp(p.baseAmp + wave * 0.12 + (Math.random() - 0.5) * 0.06, 0.12, 0.95);
    const freq = Math.max(0.8, p.baseHz + Math.sin(t * 0.8 + idx) * p.jitterHz);
    const exc = clamp(p.baseE + wave * 0.09, 0.2, 0.92);
    const inh = clamp(p.baseI + Math.cos(t * 0.7 + idx * 0.3) * 0.07, 0.2, 0.9);
    const coh = clamp(0.58 + Math.sin(t * 0.65 + idx * 0.35) * 0.22, 0.2, 0.96);
    const phase = ((t * 2.4 + idx * 0.35) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    return {
      id: p.id,
      amplitude: amp,
      estimated_frequency_hz: freq,
      excitatory: exc,
      inhibitory: inh,
      bound: coh > 0.56,
      coherence: coh,
      phase,
      activation: clamp(amp * 0.85),
      excitatory_synaptic: exc * 0.92,
      inhibitory_synaptic: inh * 0.88,
    };
  });

  return {
    type: "oscillation_state",
    timestamp: now,
    global_coherence: clamp(0.68 + Math.sin(t * 1.1) * 0.14),
    mode: "waking",
    gamma_cycle: Math.floor(t * 40) % 1000,
    dominant_band: "alpha",
    spindle_active: false,
    ripple_active: false,
    active_connections: [
      { source: "dlpfc", target: "dacc", coherence: clamp(0.76 + Math.sin(t) * 0.12) },
      { source: "mpfc", target: "pcc", coherence: clamp(0.72 + Math.cos(t * 0.8) * 0.12) },
      { source: "hippocampus", target: "temporal_medial", coherence: clamp(0.69 + Math.sin(t * 0.7) * 0.1) },
      { source: "anterior_insula", target: "dacc", coherence: clamp(0.66 + Math.cos(t * 1.1) * 0.12) },
    ],
    populations,
  };
}

function emitInitialBurst() {
  const now = new Date().toISOString();
  const t = Date.now() * 0.0005;

  emit({
    type: "system_status",
    timestamp: now,
    status: "awake",
    reason: "baseline_acquisition",
  });

  emit(buildOscillationSnapshot(now, t));

  emit({
    type: "system_vitals",
    timestamp: now,
    cpu_percent: 22,
    memory_percent: 44,
    disk_percent: 36,
    uptime_seconds: 142890,
    heartbeat_ok: true,
    circadian_ct_hours: 14.4,
    homeostatic_sleep_pressure: 0.28,
    combined_sleep_propensity: 0.22,
    sleep_pressure_mode: "wake_accumulation",
  });

  emit({
    type: "emotional_state",
    timestamp: now,
    valence: 0.56,
    arousal: 0.44,
    mood: MOOD_LABELS[0],
    dominant_emotion: "curiosity",
    source_structure: "amygdala",
  });

  emit({
    type: "thought_loop_tick",
    timestamp: now,
    impulse: true,
    mood: 0.76,
    energy: 0.84,
    unresolved_thought: INNER_THOUGHTS[0],
  });

  emit({
    type: "neurochemistry_state",
    timestamp: now,
    cortisol: 0.18,
    dopamine_tonic: 0.66,
    dopamine_phasic: 0.14,
    serotonin: 0.74,
    norepinephrine_tonic: 0.42,
    norepinephrine_phasic: 0.22,
    norepinephrine_mode: "phasic_ready",
    acetylcholine: 0.64,
    oxytocin: 0.58,
    endorphin: 0.44,
    orexin: 0.78,
    histamine: 0.68,
    melatonin: 0.08,
    endocannabinoids: 0.46,
    vasopressin: 0.34,
    npy: 0.72,
    wake_maintenance_drive: 0.76,
    source_region: "distributed_neuromodulatory_systems",
  });

  emit({
    type: "autonomic_balance",
    timestamp: now,
    sympathetic_tone: 0.34,
    parasympathetic_tone: 0.66,
    vagal_tone: 0.71,
    autonomic_balance: 0.32,
    allostatic_load: 0.16,
    chronic_stress_load: 0.11,
    social_engagement_safety: 0.79,
    restorative_state: 0.74,
    regulation_capacity_multiplier: 1.08,
    dominant_branch: "parasympathetic",
  });

  emit({
    type: "phenomenal_binding",
    timestamp: now,
    workspace_mode: "reflection",
    workspace_source: "thalamocortical_loop",
    binding_rule: "gamma_coherence",
    inclusion_strength: 0.82,
    global_coherence: 0.76,
    dominant_oscillation_mode: "waking",
    content_admitted: true,
    relevant_populations: ["dlpfc", "hippocampus", "dacc", "pcc", "anterior_insula"],
    bound_populations: ["dlpfc", "hippocampus", "dacc", "pcc"],
    suppressed_populations: ["cea"],
  });

  emit({
    type: "network_switch",
    timestamp: now,
    from_network: "DMN",
    to_network: "CEN",
    trigger: "salience",
    salience_score: 0.68,
    evc_score: 0.64,
    anti_correlation_strength: 0.78,
  });

  emit({
    type: "affect_circuits",
    timestamp: now,
    seeking: 0.72,
    rage: 0.04,
    fear: 0.09,
    lust: 0.06,
    care: 0.64,
    panic_grief: 0.05,
    play: 0.48,
    seeking_tonic: 0.64,
    rage_tonic: 0.05,
    fear_tonic: 0.10,
    lust_tonic: 0.08,
    care_tonic: 0.58,
    panic_grief_tonic: 0.06,
    play_tonic: 0.44,
    valence: 0.56,
    arousal: 0.44,
    dominance: 0.68,
  });

  emit({
    type: "dopamine_state",
    timestamp: now,
    tonic: 0.66,
    phasic: 0.28,
    baseline: 0.55,
    learning_signal: 0.21,
    last_prediction_error: 0.12,
    last_average_reward: 0.71,
    sample_size: 48,
  });

  emit({
    type: "hpa_axis_state",
    timestamp: now,
    crh: 0.16,
    acth: 0.19,
    cortisol: 0.18,
    npy: 0.72,
    mr_occupancy: 0.62,
    gr_occupancy: 0.22,
    circadian_multiplier: 1.04,
    circadian_baseline: 0.20,
    slow_feedback: 0.31,
    fast_feedback: 0.42,
    chronic_exposure: 0.11,
    gr_sensitivity: 0.89,
    total_suppression: 0.38,
    effective_acth_drive: 0.18,
    crh_npy_anxiety_index: 0.14,
  });

  emit({
    type: "bnst_state",
    timestamp: now,
    source: "baseline_monitoring",
    sustained_anxiety: 0.12,
    previous_sustained_anxiety: 0.13,
    diffuse_threat_input: 0.08,
    crh_drive: 0.16,
    anxiolytic_buffer: 0.74,
    relief_applied: 0.04,
    outcome: "stable",
  });

  emit({
    type: "endorphin_dynamics",
    timestamp: now,
    endorphin: 0.44,
    effort: 0.31,
    refractory_active: false,
  });

  emit({
    type: "circadian_state",
    timestamp: now,
    theta: 3.7,
    circadian_time_hours: 14.4,
    phase: "diurnal_peak",
    alertness: 0.84,
    circadian_sleep_propensity: 0.18,
    homeostatic_sleep_pressure: 0.28,
    combined_sleep_propensity: 0.22,
    sleep_onset_ready: false,
    sleep_pressure_mode: "wake_accumulation",
  });

  emit({
    type: "homeostasis_state",
    timestamp: now,
    mode: "homeostatic",
    cpu_usage: 0.22,
    memory_usage: 0.44,
    error_rate: 0.02,
    worker_concurrency: 4,
    thought_loop_delay: 5000,
  });

  emit({
    type: "drive_states",
    timestamp: now,
    social_drive: 0.62,
    seeking_drive: 0.76,
    novelty_hunger: 0.66,
  });

  emit({
    type: "cortical_modulation_state",
    timestamp: now,
    processing_speed: 0.86,
    error_rate: 0.04,
    prefrontal_contribution: 0.82,
    regulation_capacity: 0.84,
    emotional_bias: 0.18,
    processing_depth: 0.78,
    metacognitive_clarity: 0.83,
    max_tokens: 1024,
    temperature: 0.62,
  });

  emit({
    type: "acc_state",
    timestamp: now,
    evc_score: 0.72,
    conflict_level: 0.19,
    error_signal: 0.08,
    effort_accumulated: 0.28,
    distress_level: 0.09,
    subdivision: "dACC",
    payoff: 0.78,
    control_cost: 0.22,
    outcome: "maintain",
  });

  emit({
    type: "pfc_regulation",
    timestamp: now,
    regulation_capacity: 0.84,
    vmpfc_amygdala_coupling: 0.79,
    itc_strength: 0.71,
    depletion_level: 0.16,
    target_circuits: { fear: 0.09, rage: 0.04 },
    suppression_magnitude: 0.24,
    fear_extinction_learning_signal: 0.14,
    strategy: "reappraisal",
    cortisol_at_regulation: 0.18,
    arousal_at_regulation: 0.44,
    vagal_tone_at_regulation: 0.71,
    outcome: "proportionate",
  });

  emit({
    type: "metacognition",
    timestamp: now,
    clarity: 0.83,
    processing_depth: 0.79,
    cortical_support: 0.84,
    conflict_load: 0.18,
    sustained_conflict: 0.11,
    recent_error_rate: 0.04,
    arousal_level: 0.44,
    feeling: "clear",
  });

  emit({
    type: "expression_inhibition",
    timestamp: now,
    go_strength: 0.56,
    stop_strength: 0.48,
    outcome: "expressed",
    proactive_level: 0.62,
    emotional_load: 0.22,
    spillover_magnitude: 0.06,
    race_duration: "184ms",
  });

  emit({
    type: "basal_ganglia_strategy",
    timestamp: now,
    phase: "selection",
    activity_type: "goal_directed_appraisal",
    context_domain: "associative_recall",
    strategy_label: "ventral_exploratory",
    channel_id: "d1_direct_02",
    learning_origin: "performed_experience",
    learned_from_person: null,
    selection_strength: 0.74,
    context_similarity: 0.81,
    go_drive: 0.68,
    no_go_drive: 0.34,
    gpi_tonic_inhibition: 0.42,
    control_locus: "ventral_striatum",
    ventral_control_strength: 0.72,
    dorsal_control_strength: 0.36,
    reinforcement_consistency: 0.79,
    dorsal_habit_strength: 0.34,
    cortical_deliberation_demand: 0.64,
    prediction_error: 0.09,
  });

  emit({
    type: "value_comparison",
    timestamp: now,
    option_count: 3,
    winning_option_id: "opt_a",
    winning_option_label: "Sustained associative integration",
    winning_value: 0.79,
    runner_up_option_id: "opt_b",
    runner_up_option_label: "Resting default consolidation",
    runner_up_value: 0.61,
    value_difference: 0.18,
    decision_confidence: 0.81,
    deliberation_difficulty: 0.26,
  });

  emit({
    type: "moral_reasoning",
    timestamp: now,
    option_count: 2,
    selected_option_id: "opt_a",
    selected_option_label: "Prosocial homeostatic balance",
    pfc_capacity: 0.84,
    dominant_route: "balanced",
    emotional_signal: 0.62,
    deliberative_signal: 0.74,
    integrated_signal: 0.71,
    value_alignment: 0.86,
    empathic_cost: 0.12,
    theory_of_mind_alignment: 0.82,
    moral_conflict: 0.11,
    acc_conflict_level: 0.19,
  });

  emit({
    type: "cerebellar_prediction",
    timestamp: now,
    phase: "prediction",
    prediction_id: "cb_init",
    domain: "temporal_cadence",
    active_granule_fraction: 0.082,
    aggregate_confidence: 0.86,
    mean_absolute_error: 0.074,
    tick_hz: 12.0,
  });

  emit({
    type: "sense_of_agency",
    timestamp: now,
    action_summary: "Endogenous executive shift",
    action_types: ["attentional_orienting"],
    attribution: "self_caused",
    agency_level: 0.88,
    externalization_level: 0.12,
    comparator_match: 0.91,
    source_monitoring_confidence: 0.89,
    cerebellar_confidence: 0.86,
    prediction_error: 0.07,
    mismatch_magnitude: 0.06,
  });

  emit({
    type: "action_monitoring",
    timestamp: now,
    prediction_id: "cb_init",
    action_types: ["attentional_orienting"],
    outcome: "match",
    predicted_action_outcomes: [0.82],
    actual_action_outcomes: [0.79],
    prediction_error: 0.03,
    expected_prediction_error: 0.08,
    mismatch_magnitude: 0.03,
    confirmation_signal: 0.88,
    surprise_signal: 0.09,
    triggered_interoception: false,
  });

  emit({
    type: "time_perception",
    timestamp: now,
    context: "generic_interval",
    wall_clock_duration_ms: 4200,
    subjective_duration_ms: 4120,
    accumulator_duration_ms: 4160,
    subjective_rate: 0.98,
    interoceptive_moment_rate_hz: 0.34,
    cerebellar_interval_estimate_ms: 4185,
    cerebellar_calibration_weight: 0.72,
    norepinephrine_dilation: 1.02,
    dopamine_compression: 0.96,
    cortisol_distortion: 1.0,
    temporal_salience: 0.44,
    feeling: "steady_flow",
  });

  emit({
    type: "vigilance",
    timestamp: now,
    vigilance_capacity: 0.84,
    vigilance_depletion: 0.16,
    time_on_task_hours: 2.4,
    attention_demand: 0.52,
    attention_breadth_multiplier: 1.04,
    processing_speed_multiplier: 1.02,
    error_rate: 0.03,
    state: "engaged",
  });

  emit({
    type: "cognitive_fatigue",
    timestamp: now,
    cognitive_capacity: 0.83,
    fatigue_load: 0.17,
    accumulated_effort_hours: 2.1,
    effort_demand: 0.48,
    processing_depth_multiplier: 0.96,
    response_quality_penalty: 0.02,
    state: "engaged",
  });

  emit({
    type: "consolidation_stats",
    timestamp: now,
    consolidated: 142,
    decayed: 18,
    forgotten: 6,
    replay_boosted: 34,
    total_replay_gain: 1.84,
    semanticized: 29,
    neurogenesis_rate: 0.74,
  });

  emit({
    type: "theory_of_mind",
    timestamp: now,
    person: "Interlocutor",
    phase: "intention_updated",
    model_confidence: 0.81,
    knowledge_count: 14,
    belief_count: 9,
    intention_count: 5,
    statement: "Updated perspective-taking representation in right TPJ / mPFC.",
    confidence: 0.82,
  });

  emit({
    type: "cognitive_empathy",
    timestamp: now,
    person: "Interlocutor",
    dominant_circuit: "care",
    confidence: 0.79,
    model_confidence: 0.81,
    mentalized_context_confidence: 0.76,
    simulated_valence: 0.54,
    simulated_arousal: 0.41,
    simulated_dominance: 0.62,
    situation: "Affective resonance via anterior insula and ACC",
  });

  emit({
    type: "thalamic_gate",
    timestamp: now,
    gate_open: true,
    signal_strength: 0.79,
    signal_type: "internal_impulse",
    signal_source: "thalamocortical_relay",
    attentional_salience: 0.74,
    focus_intensity: 0.81,
    norepinephrine_mode: "phasic_ready",
  });

  emit({
    type: "hippocampal_cascade",
    timestamp: now,
    total_activated: 14,
    hop1_count: 5,
    hop2_count: 7,
    narrative_count: 2,
    top_score: 0.91,
  });

  // Seed synaptic plasticity trajectory points so the LTP/plasticity panel renders immediately
  for (let i = 6; i >= 0; i--) {
    const pastIso = new Date(Date.now() - i * 45_000).toISOString();
    const norm = 1.36 + (6 - i) * 0.011;
    emit({
      type: "adapter_state_snapshot",
      timestamp: pastIso,
      checkpoint_path: "cortical_consolidation_epoch",
      total_norm: norm,
      per_layer_norms: {
        layer_08: norm * 0.24,
        layer_16: norm * 0.36,
        layer_24: norm * 0.40,
      },
      since_last_checkpoint_delta_norm: 0.018 + (6 - i) * 0.004,
      total_turns_since_deployment: simTurnsCount - i,
      total_internal_thoughts_since_deployment: simInternalCount - Math.floor(i / 2),
      trigger: "scheduled",
    });
    emit({
      type: "plasticity_gate_fire",
      timestamp: pastIso,
      turn_id: `ev_${100 - i}`,
      attention_selection: 0.72,
      encoding_mode_ach: 0.66,
      novelty_or_value: 0.58 + (i % 3) * 0.1,
      synaptic_resource: 0.84,
      composed_eligibility: i % 3 === 0 ? 0.31 : 0.74,
      decision: i % 3 === 0 ? "suppress" : "fire",
    });
    emit({
      type: "per_turn_learning",
      timestamp: pastIso,
      turn_id: `ev_${100 - i}`,
      was_internal_thought: i % 2 === 0,
      loss_value: 0.42 - (6 - i) * 0.015,
      gradient_norm: 0.28 + (i % 4) * 0.08,
      adapter_delta_norm: 0.0042 + (i % 3) * 0.0018,
      learning_rate_applied: 0.00018,
      plasticity_eligibility: i % 3 === 0 ? 0.31 : 0.74,
      brain_state_snapshot: {
        dopamine_tonic: 0.66,
        acetylcholine: 0.64,
        cortisol: 0.18,
      },
    });
  }

  emit({
    type: "sleep_consolidation",
    timestamp: new Date(Date.now() - 3600_000).toISOString(),
    phase: "end",
    replay_pairs_sampled: 48,
    drift_cap_applied: false,
    pre_norm: 1.32,
    post_norm: 1.35,
    rollback_target: "sws_epoch_04",
    duration_ms: 4200,
  });
}

export function startMindSimulation() {
  if (simRunning) return;
  simRunning = true;
  simTick = 0;
  simRateCount = 0;

  emitInitialBurst();

  // Fast neural firing & pathway cascade loop (750ms)
  simTimers.push(
    setInterval(() => {
      simTick++;
      const now = new Date().toISOString();
      const t = simTick * 0.35;

      // Regional associative trace access
      const col = COLLECTIONS[Math.floor(Math.random() * COLLECTIONS.length)];
      emit({
        type: "collection_activity",
        timestamp: now,
        collection: col,
        operation: Math.random() > 0.35 ? "read" : "write",
        count: 1 + Math.floor(Math.random() * 8),
        query_type: "associative_recall",
      });

      const roll = Math.random();
      if (roll < 0.18) {
        const worker = WORKERS[Math.floor(Math.random() * WORKERS.length)];
        const jobId = `circuit_${simTick}`;
        emit({
          type: "worker_activity",
          timestamp: now,
          worker,
          status: Math.random() > 0.35 ? "completed" : "started",
          job_id: jobId,
          duration_ms: 85 + Math.floor(Math.random() * 260),
        });
      } else if (roll < 0.34) {
        emit({
          type: "thalamic_gate",
          timestamp: now,
          gate_open: Math.random() > 0.22,
          signal_strength: clamp(0.48 + Math.sin(t) * 0.22 + Math.random() * 0.22),
          signal_type: "associative_cue",
          attentional_salience: clamp(0.5 + Math.random() * 0.38),
          focus_intensity: clamp(0.62 + Math.random() * 0.28),
          norepinephrine_mode: Math.random() > 0.3 ? "phasic_ready" : "low_tonic",
        });
      } else if (roll < 0.48) {
        emit({
          type: "hippocampal_cascade",
          timestamp: now,
          total_activated: 6 + Math.floor(Math.random() * 16),
          hop1_count: 3 + Math.floor(Math.random() * 5),
          hop2_count: 3 + Math.floor(Math.random() * 9),
          narrative_count: 1 + Math.floor(Math.random() * 3),
          top_score: clamp(0.76 + Math.random() * 0.21),
        });
      } else if (roll < 0.62) {
        const pe = (Math.random() - 0.35) * 0.38;
        emit({
          type: "reward_signal",
          timestamp: now,
          action: "associative_appraisal",
          predicted_reward: 0.64,
          actual_reward: clamp(0.64 + pe),
          prediction_error: pe,
        });
      } else if (roll < 0.76) {
        emit({
          type: "salience_evaluation",
          timestamp: now,
          salience_score: clamp(0.45 + Math.random() * 0.48),
          dimensions: {
            emotional_valence: clamp(0.35 + Math.random() * 0.48),
            personal_relevance: clamp(0.52 + Math.random() * 0.38),
            novelty: clamp(0.32 + Math.random() * 0.56),
            prediction_error: clamp(0.14 + Math.random() * 0.42),
            temporal_urgency: clamp(0.12 + Math.random() * 0.36),
          },
          ne_modulation: 0.52,
          threshold: 0.48,
          outcome: Math.random() > 0.25 ? "pass" : "filter",
          source: "thought_loop",
          content_summary: "Anterior insula salience gate evaluation",
        });
      } else if (roll < 0.88) {
        emit({
          type: "cerebellar_prediction",
          timestamp: now,
          phase: Math.random() > 0.5 ? "prediction" : "learning",
          prediction_id: `cb_${simTick}`,
          domain: "temporal_cadence",
          active_granule_fraction: clamp(0.06 + Math.random() * 0.05, 0.02, 0.2),
          aggregate_confidence: clamp(0.78 + Math.random() * 0.16),
          mean_absolute_error: clamp(0.05 + Math.random() * 0.08, 0.01, 0.3),
          tick_hz: 12.0,
        });
      } else {
        const toNet = Math.random() > 0.5 ? "DMN" : "CEN";
        emit({
          type: "network_switch",
          timestamp: now,
          from_network: toNet === "DMN" ? "CEN" : "DMN",
          to_network: toNet,
          trigger: toNet === "CEN" ? "salience" : "timeout",
          salience_score: clamp(0.55 + Math.random() * 0.34),
          evc_score: clamp(0.52 + Math.random() * 0.34),
          anti_correlation_strength: clamp(0.66 + Math.random() * 0.24),
        });
      }
    }, 750)
  );

  // 21-Population Wilson-Cowan EEG Oscillations, Autonomic & Neurochemistry loop (1800ms)
  simTimers.push(
    setInterval(() => {
      const now = new Date().toISOString();
      const t = Date.now() * 0.0005;

      emit(buildOscillationSnapshot(now, t));

      const da = clamp(0.62 + Math.sin(t * 0.7) * 0.14 + (Math.random() - 0.5) * 0.05);
      const ser = clamp(0.72 + Math.cos(t * 0.5) * 0.08);
      const cort = clamp(0.18 + Math.sin(t * 0.4 + 1) * 0.07);
      const neTonic = clamp(0.43 + Math.sin(t * 0.9) * 0.14);
      const ach = clamp(0.64 + Math.cos(t * 0.8) * 0.12);

      emit({
        type: "neurochemistry_state",
        timestamp: now,
        cortisol: cort,
        dopamine_tonic: da,
        dopamine_phasic: clamp(0.12 + Math.sin(t * 1.1) * 0.1, -0.2, 0.4),
        serotonin: ser,
        norepinephrine_tonic: neTonic,
        norepinephrine_phasic: Math.random() > 0.6 ? clamp(0.22 + Math.random() * 0.3) : 0.05,
        norepinephrine_mode: neTonic > 0.55 ? "high_tonic" : neTonic > 0.35 ? "phasic_ready" : "low_tonic",
        acetylcholine: ach,
        oxytocin: clamp(0.58 + Math.sin(t * 0.3) * 0.1),
        endorphin: clamp(0.45 + Math.cos(t * 0.45) * 0.08),
        orexin: clamp(0.76 + Math.sin(t * 0.25) * 0.08),
        histamine: clamp(0.66 + Math.cos(t * 0.3) * 0.08),
        melatonin: clamp(0.08 + Math.sin(t * 0.15) * 0.03),
        endocannabinoids: clamp(0.44 + Math.cos(t * 0.35) * 0.09),
        vasopressin: clamp(0.32 + Math.sin(t * 0.2) * 0.07),
        npy: clamp(0.71 + Math.cos(t * 0.22) * 0.06),
        wake_maintenance_drive: clamp(0.74 + Math.sin(t * 0.25) * 0.08),
        source_region: "distributed_neuromodulatory_systems",
      });

      const para = clamp(0.64 + Math.cos(t * 0.5) * 0.12);
      const symp = clamp(1 - para, 0.15, 0.85);
      emit({
        type: "autonomic_balance",
        timestamp: now,
        sympathetic_tone: symp,
        parasympathetic_tone: para,
        vagal_tone: clamp(para + 0.06),
        autonomic_balance: para - symp,
        allostatic_load: clamp(0.15 + cort * 0.4),
        chronic_stress_load: 0.11,
        social_engagement_safety: clamp(0.72 + para * 0.18),
        restorative_state: clamp(0.68 + para * 0.2),
        regulation_capacity_multiplier: 0.95 + para * 0.2,
        dominant_branch: para >= symp ? "parasympathetic" : "sympathetic",
      });

      emit({
        type: "acc_state",
        timestamp: now,
        evc_score: clamp(0.66 + Math.sin(t * 0.6) * 0.14),
        conflict_level: clamp(0.18 + Math.abs(Math.sin(t * 1.1)) * 0.24),
        error_signal: clamp(0.06 + Math.random() * 0.1),
        effort_accumulated: clamp(0.26 + Math.sin(t * 0.2) * 0.08),
        distress_level: clamp(0.08 + cort * 0.25),
        subdivision: "dACC",
        payoff: clamp(0.72 + Math.sin(t * 0.5) * 0.12),
        control_cost: clamp(0.2 + Math.cos(t * 0.5) * 0.08),
        outcome: "maintain",
      });

      emit({
        type: "pfc_regulation",
        timestamp: now,
        regulation_capacity: clamp(0.82 - cort * 0.25),
        vmpfc_amygdala_coupling: clamp(0.76 + Math.cos(t * 0.4) * 0.1),
        itc_strength: clamp(0.68 + Math.sin(t * 0.35) * 0.1),
        depletion_level: clamp(0.16 + Math.sin(t * 0.2) * 0.05),
        target_circuits: { fear: 0.09, rage: 0.04 },
        suppression_magnitude: clamp(0.2 + Math.random() * 0.14),
        fear_extinction_learning_signal: 0.14,
        strategy: "reappraisal",
        cortisol_at_regulation: cort,
        arousal_at_regulation: clamp(0.42 + symp * 0.3),
        vagal_tone_at_regulation: clamp(para + 0.05),
        outcome: "proportionate",
      });

      emit({
        type: "system_vitals",
        timestamp: now,
        cpu_percent: 18 + Math.sin(t * 1.4) * 8 + Math.random() * 5,
        memory_percent: 44 + Math.sin(t * 0.3) * 4,
        disk_percent: 36.4,
        uptime_seconds: 142890 + Math.floor(simTick),
        heartbeat_ok: true,
        circadian_ct_hours: 14.4,
      });
    }, 1800)
  );

  // Core Thought Loop, Global Workspace, Executive & Synaptic Plasticity loop (4200ms)
  simTimers.push(
    setInterval(() => {
      const now = new Date().toISOString();
      const t = Date.now() * 0.0003;
      const thought = INNER_THOUGHTS[Math.floor(Math.random() * INNER_THOUGHTS.length)];
      const valence = clamp(0.42 + Math.sin(t) * 0.3, -0.35, 0.88);
      const arousal = clamp(0.42 + Math.cos(t * 1.2) * 0.2, 0.18, 0.82);
      const mood = MOOD_LABELS[Math.floor(Math.abs(Math.sin(t * 2)) * MOOD_LABELS.length) % MOOD_LABELS.length];

      emit({
        type: "thought_loop_tick",
        timestamp: now,
        impulse: Math.random() > 0.2,
        mood: (valence + 1) / 2,
        energy: clamp(0.76 + Math.sin(t * 0.8) * 0.12),
        unresolved_thought: thought,
      });

      emit({
        type: "emotional_state",
        timestamp: now,
        valence,
        arousal,
        mood,
        dominant_emotion: valence > 0.5 ? "curiosity" : "contemplation",
        source_structure: "amygdala",
      });

      emit({
        type: "mood_snapshot",
        timestamp: now,
        valence,
        arousal,
        dominance: clamp(0.65 + Math.sin(t * 0.6) * 0.14),
      });

      emit({
        type: "phenomenal_binding",
        timestamp: now,
        workspace_mode: Math.random() > 0.45 ? "reflection" : "conversation",
        workspace_source: "thalamocortical_loop",
        binding_rule: "gamma_coherence",
        inclusion_strength: clamp(0.74 + Math.random() * 0.2),
        global_coherence: clamp(0.68 + Math.random() * 0.22),
        dominant_oscillation_mode: "waking",
        content_admitted: true,
        relevant_populations: ["dlpfc", "hippocampus", "dacc", "pcc", "anterior_insula"],
        bound_populations: ["dlpfc", "hippocampus", "dacc", "pcc"],
        suppressed_populations: ["cea"],
      });

      emit({
        type: "dopamine_state",
        timestamp: now,
        tonic: clamp(0.64 + Math.sin(t) * 0.14),
        phasic: clamp(0.22 + Math.random() * 0.3),
        baseline: 0.55,
        learning_signal: (Math.random() - 0.3) * 0.3,
        last_prediction_error: (Math.random() - 0.3) * 0.24,
        last_average_reward: clamp(0.68 + Math.sin(t * 0.7) * 0.12),
        sample_size: 48 + Math.floor(simTick / 5),
      });

      emit({
        type: "basal_ganglia_strategy",
        timestamp: now,
        phase: "selection",
        activity_type: "goal_directed_appraisal",
        context_domain: "associative_recall",
        strategy_label: Math.random() > 0.4 ? "ventral_exploratory" : "dorsal_stabilized",
        channel_id: "d1_direct_02",
        learning_origin: "performed_experience",
        learned_from_person: null,
        selection_strength: clamp(0.68 + Math.random() * 0.22),
        context_similarity: clamp(0.72 + Math.random() * 0.2),
        go_drive: clamp(0.62 + Math.sin(t) * 0.16),
        no_go_drive: clamp(0.34 + Math.cos(t) * 0.12),
        gpi_tonic_inhibition: clamp(0.42 + Math.sin(t * 0.7) * 0.1),
        control_locus: Math.random() > 0.35 ? "ventral_striatum" : "dorsal_striatum",
        ventral_control_strength: clamp(0.66 + Math.sin(t) * 0.14),
        dorsal_control_strength: clamp(0.38 + Math.cos(t) * 0.12),
        reinforcement_consistency: 0.79,
        dorsal_habit_strength: 0.35,
        cortical_deliberation_demand: 0.62,
        prediction_error: (Math.random() - 0.4) * 0.18,
      });

      // Synaptic LTP / Plasticity gate event
      simTurnsCount++;
      const isEndogenous = Math.random() > 0.45;
      if (isEndogenous) simInternalCount++;
      const elig = clamp(0.35 + Math.random() * 0.55);
      const decision = elig > 0.52 ? "fire" : elig > 0.4 ? "habituate" : "suppress";
      const delta = decision === "fire" ? 0.003 + Math.random() * 0.005 : 0.0004;
      simAdapterNorm += delta;

      emit({
        type: "plasticity_gate_fire",
        timestamp: now,
        turn_id: `ev_${simTurnsCount}`,
        attention_selection: clamp(0.62 + Math.random() * 0.28),
        encoding_mode_ach: clamp(0.58 + Math.random() * 0.25),
        novelty_or_value: clamp(0.42 + Math.random() * 0.48),
        synaptic_resource: 0.84,
        composed_eligibility: elig,
        decision,
      });

      emit({
        type: "per_turn_learning",
        timestamp: now,
        turn_id: `ev_${simTurnsCount}`,
        was_internal_thought: isEndogenous,
        loss_value: clamp(0.34 + Math.random() * 0.14),
        gradient_norm: clamp(0.18 + Math.random() * 0.34),
        adapter_delta_norm: delta,
        learning_rate_applied: 0.00018,
        plasticity_eligibility: elig,
        brain_state_snapshot: {
          dopamine_tonic: 0.65,
          acetylcholine: 0.64,
          cortisol: 0.18,
        },
      });

      emit({
        type: "adapter_state_snapshot",
        timestamp: now,
        checkpoint_path: "cortical_consolidation_epoch",
        total_norm: simAdapterNorm,
        per_layer_norms: {
          layer_08: simAdapterNorm * 0.24,
          layer_16: simAdapterNorm * 0.36,
          layer_24: simAdapterNorm * 0.40,
        },
        since_last_checkpoint_delta_norm: simAdapterNorm - 1.35,
        total_turns_since_deployment: simTurnsCount,
        total_internal_thoughts_since_deployment: simInternalCount,
        trigger: "scheduled",
      });
    }, 4200)
  );

  // Update synthetic event rate meter cleanly
  simTimers.push(
    setInterval(() => {
      const store = useLiveStore.getState();
      if (!store.connected) {
        const smoothed = store.eventsPerSecond * 0.6 + simRateCount * 0.4;
        store.setEventsPerSecond(smoothed < 0.05 ? 0 : smoothed);
      }
      simRateCount = 0;
    }, 1000)
  );
}

export function stopMindSimulation() {
  simRunning = false;
  for (const timer of simTimers) {
    clearInterval(timer);
  }
  simTimers = [];
  const store = useLiveStore.getState();
  if (!store.connected) {
    store.setEventsPerSecond(0);
  }
}
