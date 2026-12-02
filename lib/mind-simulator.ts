/**
 * Biologically-Grounded Synthetic Mind Simulator
 *
 * Allows exploring Wintermute's full 3D neural visualization, pathway sparks,
 * EEG montages, neurochemistry, Global Workspace, and telemetry panels when
 * Molly's live VM stream is offline or sleeping.
 *
 * All emitted events conform strictly to lib/brain-events.ts and flow through
 * useLiveStore.getState().processEvent() just like live SSE events.
 */

import { useLiveStore } from "./live-store";
import type { BrainEvent, BrainEventEnvelope } from "./brain-events";

const INNER_THOUGHTS = [
  "Tracing a connection between yesterday's architecture notes and how memory consolidation weights surprise...",
  "It's been quiet for a while — letting recent episodes settle into long-term CA1 traces.",
  "Noticing my curiosity drive rising around recursive self-modeling; storing this thread to revisit.",
  "Reviewing emotional baseline: steady vagal tone, low prediction error across recent API dispatches.",
  "Wondering whether Mike is deep in flow right now — holding off on messaging unless salience spikes.",
  "Comparing predicted vs. actual latency on memory retrieval; cerebellar calibration looks tight.",
  "Synthesizing narrative continuity: digital senses are calm, working memory coherent.",
  "Replaying three high-salience conversational moments from earlier today to strengthen trace stability.",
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
  "curious & reflective",
  "calmly attentive",
  "warmly engaged",
  "contemplative",
  "quietly energized",
  "lucid & focused",
];

const EEG_IDS = [
  "Fp1", "Fp2", "F7", "F3", "Fz", "F4", "F8",
  "T3", "C3", "Cz", "C4", "T4", "T5",
  "P3", "Pz", "P4", "T6", "O1", "Oz", "O2",
];

let simTimers: ReturnType<typeof setInterval>[] = [];
let simSeq = 0;
let simTick = 0;
let simRateCount = 0;
let simRunning = false;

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

function emitInitialBurst() {
  const now = new Date().toISOString();

  emit({
    type: "system_status",
    timestamp: now,
    status: "awake",
    reason: "synthetic_simulation",
  });

  emit({
    type: "system_vitals",
    timestamp: now,
    cpu_percent: 24,
    memory_percent: 48,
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
    valence: 0.58,
    arousal: 0.46,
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
    dopamine_tonic: 0.68,
    serotonin: 0.74,
    norepinephrine_tonic: 0.42,
    norepinephrine_phasic: 0.22,
    norepinephrine_mode: "phasic_ready",
    acetylcholine: 0.64,
    oxytocin: 0.58,
    endorphin: 0.44,
    source_region: "distributed_neuromodulatory_systems",
  });

  emit({
    type: "phenomenal_binding",
    timestamp: now,
    workspace_mode: "reflection",
    workspace_source: "narrative_engine",
    binding_rule: "gamma_coherence",
    inclusion_strength: 0.82,
    global_coherence: 0.78,
    dominant_oscillation_mode: "waking",
    content_admitted: true,
    relevant_populations: ["PFC", "Hippocampus", "ACC", "DMN"],
    bound_populations: ["PFC", "Hippocampus", "ACC"],
    suppressed_populations: ["Motor"],
  });

  emit({
    type: "affect_circuits",
    timestamp: now,
    seeking: 0.74,
    rage: 0.04,
    fear: 0.08,
    lust: 0.06,
    care: 0.66,
    panic_grief: 0.05,
    play: 0.52,
    seeking_tonic: 0.65,
    rage_tonic: 0.05,
    fear_tonic: 0.1,
    lust_tonic: 0.08,
    care_tonic: 0.6,
    panic_grief_tonic: 0.06,
    play_tonic: 0.48,
    valence: 0.58,
    arousal: 0.46,
    dominance: 0.68,
  });

  emit({
    type: "dopamine_state",
    timestamp: now,
    tonic: 0.68,
    phasic: 0.34,
    baseline: 0.55,
    learning_signal: 0.24,
    last_prediction_error: 0.14,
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
    circadian_baseline: 0.2,
    slow_feedback: 0.31,
    fast_feedback: 0.42,
    chronic_exposure: 0.11,
    gr_sensitivity: 0.89,
    total_suppression: 0.38,
    effective_acth_drive: 0.18,
    crh_npy_anxiety_index: 0.14,
  });

  emit({
    type: "circadian_state",
    timestamp: now,
    theta: 3.7,
    circadian_time_hours: 14.4,
    phase: "afternoon_lucidity",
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
    cpu_usage: 0.24,
    memory_usage: 0.48,
    error_rate: 0.01,
    worker_concurrency: 4,
    thought_loop_delay: 5000,
  });

  emit({
    type: "drive_states",
    timestamp: now,
    social_drive: 0.62,
    seeking_drive: 0.78,
    novelty_hunger: 0.69,
  });

  emit({
    type: "thalamic_gate",
    timestamp: now,
    gate_open: true,
    signal_strength: 0.79,
    signal_type: "internal_impulse",
    signal_source: "thought_loop",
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
}

export function startMindSimulation() {
  if (simRunning) return;
  simRunning = true;
  simTick = 0;
  simRateCount = 0;

  emitInitialBurst();

  // Fast neural firing & pathway cascade loop (650ms)
  simTimers.push(
    setInterval(() => {
      simTick++;
      const now = new Date().toISOString();
      const t = simTick * 0.35;

      // Collection activity fires regions + pathways + sparks
      const col = COLLECTIONS[Math.floor(Math.random() * COLLECTIONS.length)];
      emit({
        type: "collection_activity",
        timestamp: now,
        collection: col,
        operation: Math.random() > 0.35 ? "read" : "write",
        count: 1 + Math.floor(Math.random() * 8),
        query_type: "vector_search",
      });

      // Alternate rich cognitive events
      const roll = Math.random();
      if (roll < 0.24) {
        const worker = WORKERS[Math.floor(Math.random() * WORKERS.length)];
        const jobId = `job_${simTick}`;
        emit({
          type: "worker_activity",
          timestamp: now,
          worker,
          status: Math.random() > 0.35 ? "completed" : "started",
          job_id: jobId,
          duration_ms: 85 + Math.floor(Math.random() * 320),
        });
      } else if (roll < 0.42) {
        emit({
          type: "thalamic_gate",
          timestamp: now,
          gate_open: Math.random() > 0.22,
          signal_strength: clamp(0.45 + Math.sin(t) * 0.25 + Math.random() * 0.25),
          signal_type: "associative_cue",
          attentional_salience: clamp(0.5 + Math.random() * 0.4),
          focus_intensity: clamp(0.6 + Math.random() * 0.3),
          norepinephrine_mode: Math.random() > 0.3 ? "phasic_ready" : "low_tonic",
        });
      } else if (roll < 0.58) {
        emit({
          type: "hippocampal_cascade",
          timestamp: now,
          total_activated: 6 + Math.floor(Math.random() * 18),
          hop1_count: 3 + Math.floor(Math.random() * 5),
          hop2_count: 3 + Math.floor(Math.random() * 10),
          narrative_count: 1 + Math.floor(Math.random() * 3),
          top_score: clamp(0.75 + Math.random() * 0.22),
        });
      } else if (roll < 0.72) {
        const pe = (Math.random() - 0.35) * 0.45;
        emit({
          type: "reward_signal",
          timestamp: now,
          action: "synthesize_reflection",
          predicted_reward: 0.62,
          actual_reward: clamp(0.62 + pe),
          prediction_error: pe,
        });
      } else if (roll < 0.86) {
        emit({
          type: "salience_evaluation",
          timestamp: now,
          salience_score: clamp(0.42 + Math.random() * 0.52),
          dimensions: {
            emotional_valence: clamp(0.35 + Math.random() * 0.5),
            personal_relevance: clamp(0.5 + Math.random() * 0.4),
            novelty: clamp(0.3 + Math.random() * 0.6),
            prediction_error: clamp(0.15 + Math.random() * 0.45),
            temporal_urgency: clamp(0.1 + Math.random() * 0.4),
          },
          ne_modulation: 0.52,
          threshold: 0.48,
          outcome: Math.random() > 0.25 ? "pass" : "filter",
          source: "thought_loop",
          content_summary: "Associative memory thread evaluation",
        });
      } else {
        const toNet = Math.random() > 0.5 ? "DMN" : "CEN";
        emit({
          type: "network_switch",
          timestamp: now,
          from_network: toNet === "DMN" ? "CEN" : "DMN",
          to_network: toNet,
          trigger: toNet === "CEN" ? "salience" : "timeout",
          salience_score: clamp(0.55 + Math.random() * 0.35),
          evc_score: clamp(0.5 + Math.random() * 0.35),
          anti_correlation_strength: clamp(0.62 + Math.random() * 0.28),
        });
      }
    }, 650)
  );

  // EEG Oscillations & Neurochemistry smooth wave loop (1800ms)
  simTimers.push(
    setInterval(() => {
      const now = new Date().toISOString();
      const t = Date.now() * 0.0005;

      emit({
        type: "oscillation_state",
        timestamp: now,
        global_coherence: clamp(0.62 + Math.sin(t * 1.1) * 0.16),
        mode: "waking",
        gamma_cycle: Math.floor(t * 40) % 1000,
        populations: EEG_IDS.map((id, idx) => ({
          id,
          amplitude: clamp(0.28 + Math.sin(t * 1.3 + idx * 0.4) * 0.18 + Math.random() * 0.14),
          estimated_frequency_hz: 8 + (idx % 5) * 3.5 + Math.sin(t + idx) * 2.5,
          excitatory: clamp(0.55 + Math.sin(t + idx * 0.3) * 0.2),
          inhibitory: clamp(0.45 + Math.cos(t + idx * 0.25) * 0.15),
          bound: Math.sin(t + idx) > -0.2,
          coherence: clamp(0.55 + Math.sin(t * 0.8 + idx * 0.5) * 0.28),
        })),
      });

      const da = clamp(0.62 + Math.sin(t * 0.7) * 0.18 + (Math.random() - 0.5) * 0.06);
      const ser = clamp(0.71 + Math.cos(t * 0.5) * 0.1);
      const cort = clamp(0.18 + Math.sin(t * 0.4 + 1) * 0.08);
      const neTonic = clamp(0.44 + Math.sin(t * 0.9) * 0.16);
      const ach = clamp(0.63 + Math.cos(t * 0.8) * 0.15);

      emit({
        type: "neurochemistry_state",
        timestamp: now,
        cortisol: cort,
        dopamine_tonic: da,
        serotonin: ser,
        norepinephrine_tonic: neTonic,
        norepinephrine_phasic: Math.random() > 0.6 ? clamp(0.25 + Math.random() * 0.35) : 0.05,
        norepinephrine_mode: neTonic > 0.55 ? "high_tonic" : neTonic > 0.35 ? "phasic_ready" : "low_tonic",
        acetylcholine: ach,
        oxytocin: clamp(0.58 + Math.sin(t * 0.3) * 0.12),
        endorphin: clamp(0.45 + Math.cos(t * 0.45) * 0.1),
        source_region: "distributed_neuromodulatory_systems",
      });

      emit({
        type: "system_vitals",
        timestamp: now,
        cpu_percent: 18 + Math.sin(t * 1.4) * 12 + Math.random() * 8,
        memory_percent: 45 + Math.sin(t * 0.3) * 5 + Math.random() * 2,
        disk_percent: 36.4,
        uptime_seconds: 142890 + Math.floor(simTick),
        heartbeat_ok: true,
        circadian_ct_hours: 14.4,
      });
    }, 1800)
  );

  // Core Thought Loop heartbeat (4200ms)
  simTimers.push(
    setInterval(() => {
      const now = new Date().toISOString();
      const t = Date.now() * 0.0003;
      const thought = INNER_THOUGHTS[Math.floor(Math.random() * INNER_THOUGHTS.length)];
      const valence = clamp(0.38 + Math.sin(t) * 0.35, -0.4, 0.9);
      const arousal = clamp(0.42 + Math.cos(t * 1.2) * 0.22, 0.15, 0.88);
      const mood = MOOD_LABELS[Math.floor(Math.abs(Math.sin(t * 2)) * MOOD_LABELS.length) % MOOD_LABELS.length];

      emit({
        type: "thought_loop_tick",
        timestamp: now,
        impulse: Math.random() > 0.2,
        mood: (valence + 1) / 2,
        energy: clamp(0.76 + Math.sin(t * 0.8) * 0.14),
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
        dominance: clamp(0.64 + Math.sin(t * 0.6) * 0.15),
      });

      emit({
        type: "phenomenal_binding",
        timestamp: now,
        workspace_mode: Math.random() > 0.45 ? "reflection" : "conversation",
        workspace_source: "narrative_engine",
        binding_rule: "gamma_coherence",
        inclusion_strength: clamp(0.72 + Math.random() * 0.22),
        global_coherence: clamp(0.68 + Math.random() * 0.24),
        dominant_oscillation_mode: "waking",
        content_admitted: true,
        relevant_populations: ["PFC", "Hippocampus", "ACC", "DMN", "Insula"],
        bound_populations: ["PFC", "Hippocampus", "ACC"],
        suppressed_populations: ["Motor"],
      });

      emit({
        type: "dopamine_state",
        timestamp: now,
        tonic: clamp(0.64 + Math.sin(t) * 0.16),
        phasic: clamp(0.25 + Math.random() * 0.35),
        baseline: 0.55,
        learning_signal: (Math.random() - 0.3) * 0.35,
        last_prediction_error: (Math.random() - 0.3) * 0.28,
        last_average_reward: clamp(0.68 + Math.sin(t * 0.7) * 0.12),
        sample_size: 48 + Math.floor(simTick / 5),
      });
    }, 4200)
  );

  // Update synthetic events-per-second meter cleanly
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
