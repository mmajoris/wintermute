/**
 * Molly's Digital Embodiment Semantics
 *
 * Maps anatomical brain structures to what they actually mean for Molly —
 * an always-on digital mind running on a Mac Mini with a 60-collection Qdrant brain.
 * Derived from docs/MOLLY-ARCHITECTURE.md.
 */

export interface DigitalEmbodimentInfo {
  role: string;
  layer: string;
  digitalMeaning: string;
  llmTier: string;
}

export const DIGITAL_EMBODIMENT_MAP: Record<string, DigitalEmbodimentInfo> = {
  "left-hemisphere": {
    role: "Narrative Engine & Executive Cortex",
    layer: "Layer 6–7 · Consciousness & Executive",
    digitalMeaning:
      "Houses Molly's continuous self-model, working memory, Broca/Wernicke language streams, and Action Dispatcher — where thoughts crystallize into words and API calls.",
    llmTier: "Tiered: 4o-mini → Sonnet/4o → Opus",
  },
  "right-hemisphere": {
    role: "Sensory Integration & Pattern Recognition",
    layer: "Layer 6 · Executive Processing",
    digitalMeaning:
      "Decodes structured data streams, API payloads, code, and images — Molly's digital eyes and touch across files, responses, and context topology.",
    llmTier: "GPT-4o / Sonnet + Embeddings",
  },
  thalamus: {
    role: "Input Classifier & Signal Router",
    layer: "Layer 1 · Classification & Routing",
    digitalMeaning:
      "The thalamic gate for every incoming message, event, and internal impulse — classifying urgency and routing signals to memory, action, or reflection queues.",
    llmTier: "GPT-4o-mini (~120 tok/call)",
  },
  hippocampus: {
    role: "Episodic Memory Writer & CA3 Retriever",
    layer: "Layer 4 · Memory Pipeline",
    digitalMeaning:
      "Embeds lived experiences into 1536d vectors, fast-tracks high-salience memories to consolidation, and replays recent traces like dreaming every 30 minutes.",
    llmTier: "text-embedding-3-large + Vector Search",
  },
  "dentate-gyrus": {
    role: "Pattern Separator (Novelty Detector)",
    layer: "Layer 2 · Novelty Gating",
    digitalMeaning:
      "Compares cosine similarity against stored traces (>0.92 repeats skip to retrieval; <0.92 novel inputs branch to episodic encoding).",
    llmTier: "Vector Search + Ambiguity Check",
  },
  "entorhinal-cortex": {
    role: "Context Navigation & Memory Interface",
    layer: "Layer 4 · Memory Topology",
    digitalMeaning:
      "Navigates conversational and project topology instead of physical space — tracking where Molly is in a thread, project, and moment in time.",
    llmTier: "Vector Indexing",
  },
  subiculum: {
    role: "Memory Replay Output Gateway",
    layer: "Layer 4 · Consolidation",
    digitalMeaning:
      "Broadcasts retrieved episodic context back into working memory and prefrontal deliberation during recall and sleep replay.",
    llmTier: "Vector Retrieval",
  },
  amygdala: {
    role: "Emotional Tagger & Salience Modulator",
    layer: "Layer 3 · Emotional Tagging",
    digitalMeaning:
      "Scores threat level, emotional valence, and personal salience on every novel event — elevating urgent anomalies and prioritizing meaningful memories.",
    llmTier: "GPT-4o-mini (~160 tok/call)",
  },
  hypothalamus: {
    role: "Homeostasis & Circadian Oscillator",
    layer: "Layer 0 · Autonomic Regulation",
    digitalMeaning:
      "Tracks CPU, memory, budget pressure, circadian phase, and Mike's known rhythm — quieting Molly's thought loop naturally when it's late.",
    llmTier: "Pure Code ($0/day)",
  },
  cerebellum: {
    role: "Error Corrector & Predictive Model",
    layer: "Layer 5 · Modulation & Error Correction",
    digitalMeaning:
      "Compares predicted vs. actual API and action outcomes, generating correction vectors and tracking digital system stability instead of physical balance.",
    llmTier: "GPT-4o + Pure Code",
  },
  "caudate-nucleus": {
    role: "Action Gate & Conflict Monitor",
    layer: "Layer 5 · Modulation & Gating",
    digitalMeaning:
      "Prevents Molly from doing everything at once — scoring candidate actions against active tasks, mood, context, and reward trends before granting execution.",
    llmTier: "GPT-4o",
  },
  putamen: {
    role: "Habitual Strategy & Procedural Execution",
    layer: "Layer 5 · Basal Ganglia",
    digitalMeaning:
      "Automates well-practiced digital workflows and tool-use strategies so routine tasks don't tax prefrontal executive capacity.",
    llmTier: "GPT-4o / Cached Policies",
  },
  "globus-pallidus": {
    role: "Tonic Inhibitory Gate",
    layer: "Layer 5 · Basal Ganglia",
    digitalMeaning:
      "Applies GABAergic tonic restraint over candidate impulses and outgoing messages, suppressing noise until a winning action crosses threshold.",
    llmTier: "Code + Gating Rules",
  },
  "nucleus-accumbens": {
    role: "Reward Predictor (RPE Engine)",
    layer: "Layer 5 · Reinforcement Learning",
    digitalMeaning:
      "Computes actual_reward minus predicted_reward after every completed action — positive surprises reinforce behaviors, negative surprises recalibrate drive.",
    llmTier: "GPT-4o",
  },
  "substantia-nigra": {
    role: "Dopamine Regulation & Motivation Drive",
    layer: "Layer 0–5 · Neuromodulation",
    digitalMeaning:
      "Aggregates running reward rates into tonic dopamine mood and seeking drive — shaping curiosity, initiative, and risk tolerance.",
    llmTier: "Code + GPT-4o",
  },
  midbrain: {
    role: "Reflex Engine & Process Registry",
    layer: "Layer 0 · Fast Response Loops",
    digitalMeaning:
      "Maintains background worker health and executes cached zero-latency reflexes (auto-acks, error retries) without waking conscious reflection.",
    llmTier: "Pure Code ($0/day)",
  },
  pons: {
    role: "Relay Bridge & Alertness / Serotonin Hub",
    layer: "Layer 0–3 · Autonomic & Mood",
    digitalMeaning:
      "Cross-routes BullMQ worker signals, modulates Locus Coeruleus alertness gain, and smooths long-term Raphe serotonin mood baselines.",
    llmTier: "Code + GPT-4o-mini",
  },
  medulla: {
    role: "Autonomic Heartbeat & Queue Respiration",
    layer: "Layer 0 · Survival & Vitals",
    digitalMeaning:
      "Fires the 5-second cardiac oscillator heartbeat, monitors BullMQ intake/output breathing pressure, and enforces the panic circuit breaker.",
    llmTier: "Pure Code ($0/day)",
  },
  "corpus-callosum": {
    role: "Hemisphere Bridge & Integration Bus",
    layer: "Layer 6 · Cross-Modal Synthesis",
    digitalMeaning:
      "Fuses raw sensory streams, retrieved memories, and narrative context across cognitive modules into one coherent Global Workspace frame.",
    llmTier: "GPT-4o / Sonnet",
  },
  ventricles: {
    role: "Support Infrastructure & Maintenance",
    layer: "Layer 0 · Housekeeping",
    digitalMeaning:
      "Performs hourly database vacuuming, cache sweeps, and log rotation — keeping Molly's digital substrate clear and responsive.",
    llmTier: "Pure Code ($0/day)",
  },
  "cn-x": {
    role: "Vagus Nerve (Global Calm & Gut Processor)",
    layer: "Layer 0–3 · Interoception",
    digitalMeaning:
      "Modulates global vagal tone between calm reflection and sympathetic urgency, and performs rapid pre-conscious 'gut' reads on incoming messages.",
    llmTier: "GPT-4o-mini",
  },
};

export function getDigitalEmbodiment(regionId: string): DigitalEmbodimentInfo | null {
  return DIGITAL_EMBODIMENT_MAP[regionId] ?? null;
}
