/**
 * Clinical Neuroanatomy Dossier
 *
 * Authentic hospital neuroanatomy, Brodmann areas, functional networks,
 * arterial vascular supply, primary neurotransmitter receptors, and
 * clinical correlates for every 3D brain structure in Wintermute.
 */

export interface ClinicalAnatomyDossier {
  brodmann: string;
  network: string;
  vascular: string;
  neurotransmitters: string[];
  clinicalRole: string;
  activationCorrelate: string;
  oscillatorPopIds: string[];
}

export const CLINICAL_ANATOMY_MAP: Record<string, ClinicalAnatomyDossier> = {
  "left-hemisphere": {
    brodmann: "BA 9, 10, 44, 45, 46 (dlPFC/Broca) · BA 22 (Wernicke)",
    network: "Central Executive (CEN) · Language · Left DMN",
    vascular: "Left MCA (superior/inferior divisions) · Left ACA",
    neurotransmitters: ["Glutamate", "GABA", "DA (D1/D2)", "ACh (M1)"],
    clinicalRole:
      "Dominant-hemisphere executive control, working memory maintenance, expressive/receptive syntax, and autobiographical narrative integration.",
    activationCorrelate:
      "Elevated γ/β activity reflects active executive deliberation, linguistic formulation, or top-down inhibitory control.",
    oscillatorPopIds: ["dlpfc", "vlpfc", "ofc", "mpfc", "dacc", "sgacc", "temporal_anterior", "temporal_medial"],
  },
  "right-hemisphere": {
    brodmann: "BA 7, 39, 40 (TPJ/Parietal) · BA 13 (Insula) · BA 23/31 (PCC)",
    network: "Salience Network (SN) · Dorsal Attention · Right DMN",
    vascular: "Right MCA · Right ACA · Right PCA",
    neurotransmitters: ["Glutamate", "GABA", "NE (α1/β1)", "5-HT2A"],
    clinicalRole:
      "Visuospatial attention, interoceptive salience detection (anterior insula), social mentalizing (TPJ), prosodic affect, and global gestalt integration.",
    activationCorrelate:
      "Activation spikes during salience network switching (DMN ↔ CEN), emotional prosody appraisal, and sustained vigilance.",
    oscillatorPopIds: ["anterior_insula", "pcc", "parietal_dorsal", "tpj"],
  },
  thalamus: {
    brodmann: "Diencephalon · ILN · TRN · Relay Nuclei (MD, Pulvinar, VPL)",
    network: "Thalamocortical Loop · Ascending Arousal & Gating",
    vascular: "PCA perforators (thalamoperforating & thalamogeniculate)",
    neurotransmitters: ["Glutamate (relay)", "GABA (TRN)", "ACh", "NE"],
    clinicalRole:
      "Primary sensory-cortical relay and attentional gatekeeper. The Thalamic Reticular Nucleus (TRN) paces 8–13 Hz waking α and 12–15 Hz NREM sleep spindles.",
    activationCorrelate:
      "Open gating permits cortical sensory binding; rhythmic TRN burst firing drives NREM spindle-gated memory consolidation.",
    oscillatorPopIds: ["iln", "trn", "thalamocortical_relay"],
  },
  hippocampus: {
    brodmann: "Archicortex · CA1, CA3, Subiculum (Medial Temporal Lobe)",
    network: "Episodic Memory · Default Mode Network (MTL Subsystem)",
    vascular: "Anterior choroidal artery · PCA hippocampal branches",
    neurotransmitters: ["Glutamate (NMDA/AMPA)", "ACh (septal θ)", "GABA"],
    clinicalRole:
      "Rapid episodic encoding, CA3 auto-associative pattern completion, and sharp-wave ripple (80–150 Hz) replay transferring traces to neocortex during sleep.",
    activationCorrelate:
      "4–8 Hz septal-driven θ resonance indicates active encoding/recall; NREM ripple-spindle coupling signals systems consolidation.",
    oscillatorPopIds: ["hippocampus"],
  },
  "dentate-gyrus": {
    brodmann: "Hippocampal Formation · Granule Cell Layer",
    network: "Medial Temporal Memory Circuit (Trisynaptic Loop)",
    vascular: "PCA · Anterior choroidal artery",
    neurotransmitters: ["Glutamate", "GABA", "5-HT1A", "BDNF"],
    clinicalRole:
      "Orthogonalizes overlapping experiential inputs (pattern separation) and supports adult neurogenesis modulated by enrichment and cortisol suppression.",
    activationCorrelate:
      "Firing increases during novel episodic encoding when incoming input diverges from stored engrams.",
    oscillatorPopIds: ["hippocampus"],
  },
  "entorhinal-cortex": {
    brodmann: "BA 28, 34 (Parahippocampal Gyrus)",
    network: "Perforant Pathway · Cortico-Hippocampal Interface",
    vascular: "PCA · Anterior choroidal artery",
    neurotransmitters: ["Glutamate", "ACh", "GABA"],
    clinicalRole:
      "Primary bidirectional gateway between neocortical association areas and the hippocampal trisynaptic loop; encodes temporal and relational context maps.",
    activationCorrelate:
      "Elevated coherence with hippocampus during episodic retrieval and contextual navigation.",
    oscillatorPopIds: ["temporal_medial", "hippocampus"],
  },
  subiculum: {
    brodmann: "Hippocampal Output Cortex (Subicular Complex)",
    network: "Hippocampal-Prefrontal & HPA Feedback Axis",
    vascular: "PCA hippocampal branches",
    neurotransmitters: ["Glutamate", "GABA"],
    clinicalRole:
      "Principal output relay from CA1 to prefrontal, entorhinal, and hypothalamic targets, mediating memory broadcast and glucocorticoid negative feedback.",
    activationCorrelate:
      "Active during multi-hop associative recall cascades and HPA axis cortisol dampening.",
    oscillatorPopIds: ["hippocampus"],
  },
  amygdala: {
    brodmann: "Basolateral Complex (BLA) · Central Nucleus (CeA)",
    network: "Limbic Salience · Affective Valuation · Fear/Threat Circuit",
    vascular: "Anterior choroidal artery · MCA lenticulostriate branches",
    neurotransmitters: ["Glutamate", "GABA", "CRH", "NE", "NPY", "5-HT"],
    clinicalRole:
      "Rapid emotional salience tagging, threat/valence appraisal (BLA), and autonomic/HPA effector output (CeA), modulated top-down by vmPFC.",
    activationCorrelate:
      "High BLA/CeA γ firing correlates with acute emotional salience, stress-axis recruitment, or high-arousal memory tagging.",
    oscillatorPopIds: ["bla", "cea"],
  },
  hypothalamus: {
    brodmann: "Diencephalon · PVN · SCN · Lateral & Ventromedial Nuclei",
    network: "HPA Endocrine Axis · Circadian Pacemaker · Autonomic Control",
    vascular: "Circle of Willis perforators (ACA/ACom/PCom)",
    neurotransmitters: ["CRH", "Oxytocin", "Orexin/Hypocretin", "Histamine", "GABA"],
    clinicalRole:
      "Master homeostatic integrator: Suprachiasmatic Nucleus (SCN) drives circadian rhythm, PVN initiates CRH → ACTH → Cortisol stress cascade.",
    activationCorrelate:
      "Reflects circadian phase transitions, sleep-pressure accumulation, allostatic load, or neuroendocrine stress recruitment.",
    oscillatorPopIds: ["medial_septum"],
  },
  cerebellum: {
    brodmann: "Cerebrocerebellum · Spinocerebellum · Vestibulocerebellum",
    network: "Cortico-Ponto-Cerebellar Forward-Model Loop",
    vascular: "SCA · AICA · PICA",
    neurotransmitters: ["Glutamate (mossy/climbing)", "GABA (Purkinje)"],
    clinicalRole:
      "High-frequency internal forward modeling, sensory-action prediction error calibration, temporal interval timing, and cognitive error smoothing.",
    activationCorrelate:
      "Climbing-fiber error bursts signal mismatch between predicted and observed outcomes, driving rapid model recalibration.",
    oscillatorPopIds: [],
  },
  "caudate-nucleus": {
    brodmann: "Dorsal Striatum (Associative Basal Ganglia)",
    network: "Cortico-Striato-Thalamo-Cortical Executive Loop",
    vascular: "Recurrent artery of Heubner (ACA) · Lateral lenticulostriates",
    neurotransmitters: ["GABA (MSNs)", "DA (D1 Direct / D2 Indirect)", "ACh"],
    clinicalRole:
      "Goal-directed action selection and cognitive gating via competing Direct (Go) and Indirect (NoGo) striatal pathways.",
    activationCorrelate:
      "Fires during strategy selection, conflict gating, and transition between deliberative vs. habitual control.",
    oscillatorPopIds: ["nac"],
  },
  putamen: {
    brodmann: "Dorsal Striatum (Sensorimotor / Habitual Loop)",
    network: "Sensorimotor Basal Ganglia Circuit",
    vascular: "Lateral lenticulostriate arteries (MCA)",
    neurotransmitters: ["GABA", "DA (nigrostriatal)", "ACh"],
    clinicalRole:
      "Procedural execution and consolidated stimulus-response habits, offloading well-practiced sequences from dorsolateral PFC.",
    activationCorrelate:
      "Increased dorsal striatal dominance indicates automated procedural execution with low deliberative effort.",
    oscillatorPopIds: ["nac"],
  },
  "globus-pallidus": {
    brodmann: "GPi (Internal) · GPe (External) Pallidal Segments",
    network: "Basal Ganglia Output & Tonic Thalamic Inhibition",
    vascular: "Anterior choroidal · Lenticulostriate arteries",
    neurotransmitters: ["GABA (tonic inhibitory)"],
    clinicalRole:
      "Maintains tonic GABAergic inhibition over motor/cognitive thalamus; selective disinhibition releases the winning behavioral program.",
    activationCorrelate:
      "Elevated GPi tone reflects proactive behavioral restraint and suppression of competing impulses.",
    oscillatorPopIds: [],
  },
  "nucleus-accumbens": {
    brodmann: "Ventral Striatum (Core & Shell)",
    network: "Mesolimbic Reward & SEEKING Circuit",
    vascular: "Recurrent artery of Heubner (ACA)",
    neurotransmitters: ["DA (mesolimbic)", "GABA", "Glutamate", "Opioids"],
    clinicalRole:
      "Encodes reward prediction error (RPE), incentive salience, motivational drive, and hedonic valuation guiding approach behavior.",
    activationCorrelate:
      "Phasic bursts reflect positive reward prediction error and heightened exploratory SEEKING drive.",
    oscillatorPopIds: ["nac"],
  },
  "substantia-nigra": {
    brodmann: "Ventral Midbrain · SNc / VTA Dopaminergic Complex",
    network: "Nigrostriatal & Mesocorticolimbic Dopamine Systems",
    vascular: "PCA & Basilar paramedian perforators",
    neurotransmitters: ["Dopamine (tonic & phasic)", "GABA (SNr)"],
    clinicalRole:
      "Primary source of midbrain dopamine projecting to striatum and prefrontal cortex, regulating vigor, reward learning, and synaptic plasticity.",
    activationCorrelate:
      "Tonic discharge sets baseline motivational vigor; phasic bursts encode unexpected reward or salience.",
    oscillatorPopIds: ["vta"],
  },
  "subthalamic-nucleus": {
    brodmann: "Ventral Diencephalon (Hyperdirect Pathway Node)",
    network: "Hyperdirect rIFG-STN-GPi Stopping Circuit",
    vascular: "PCA · Posterior communicating perforators",
    neurotransmitters: ["Glutamate (excitatory)"],
    clinicalRole:
      "Receives rapid hyperdirect frontal input to pause ongoing response selection ('hold your horses') during high decision conflict.",
    activationCorrelate:
      "Active during conflict braking, moral/value hesitation, and reactive expression inhibition.",
    oscillatorPopIds: [],
  },
  midbrain: {
    brodmann: "Mesencephalon · PAG · Superior Colliculus · Tegmentum",
    network: "Ascending Arousal · Defensive / Endorphin Modulation",
    vascular: "PCA · Basilar · SCA",
    neurotransmitters: ["Endorphins (PAG)", "DA (VTA)", "ACh", "GABA"],
    clinicalRole:
      "Integrates rapid orienting reflexes, periaqueductal gray (PAG) endogenous opioid analgesia/stress buffering, and midbrain arousal.",
    activationCorrelate:
      "PAG activity rises under sustained effort, threat appraisal, or endogenous opioid recovery.",
    oscillatorPopIds: ["vta"],
  },
  pons: {
    brodmann: "Metencephalon · Locus Coeruleus (LC) · Raphe Nuclei",
    network: "Noradrenergic Gain · Serotonergic Mood · REM Generator",
    vascular: "Basilar pontine perforators · AICA",
    neurotransmitters: ["Norepinephrine (LC)", "Serotonin (Raphe)", "ACh"],
    clinicalRole:
      "Houses Locus Coeruleus (adaptive arousal gain & explore/exploit switching) and Raphe Nuclei (tonic serotonin mood & affective stability).",
    activationCorrelate:
      "LC phasic bursts sharpen attentional focus; sustained high-tonic LC firing indicates hyperarousal or exploratory scanning.",
    oscillatorPopIds: [],
  },
  medulla: {
    brodmann: "Myelencephalon · NTS · RVLM · Nucleus Ambiguus",
    network: "Central Autonomic Network · Cardiorespiratory Rhythm",
    vascular: "Vertebral · PICA · Anterior spinal artery",
    neurotransmitters: ["Glutamate", "GABA", "ACh (vagal)", "NE"],
    clinicalRole:
      "Maintains vital autonomic homeostasis, vagal parasympathetic braking (Nucleus Ambiguus), and visceral interoceptive relay (NTS).",
    activationCorrelate:
      "Rhythmic baseline firing reflects intact autonomic regulation; sympathetic surge signals allostatic stress.",
    oscillatorPopIds: [],
  },
  "corpus-callosum": {
    brodmann: "Interhemispheric Commissural White Matter (Genu · Body · Splenium)",
    network: "Bilateral Cortical Synchrony & Global Workspace Bridge",
    vascular: "Pericallosal artery (ACA) · Posterior pericallosal (PCA)",
    neurotransmitters: ["Glutamate (myelinated pyramidal axons)"],
    clinicalRole:
      "Synchronizes bilateral frontal, parietal, temporal, and occipital cortices to enable unified interhemispheric conscious binding.",
    activationCorrelate:
      "High bilateral γ-coherence depends on intact callosal conduction during complex integrative cognition.",
    oscillatorPopIds: [],
  },
  ventricles: {
    brodmann: "Lateral, Third & Fourth Ventricular System (Choroid Plexus)",
    network: "CSF Circulation & Glymphatic Clearance",
    vascular: "Anterior & Posterior choroidal arteries",
    neurotransmitters: ["CSF Neuromodulatory Volume Transmission"],
    clinicalRole:
      "Cushions parenchyma and supports sleep-enhanced glymphatic clearance of interstitial metabolic byproducts during slow-wave sleep.",
    activationCorrelate:
      "Glymphatic clearance accelerates during NREM slow-wave restoration.",
    oscillatorPopIds: [],
  },
  pituitary: {
    brodmann: "Adenohypophysis & Neurohypophysis (Hypophysis)",
    network: "HPA Neuroendocrine Effector · Oxytocin Release",
    vascular: "Superior & Inferior hypophyseal arteries (ICA)",
    neurotransmitters: ["ACTH", "Oxytocin", "Vasopressin"],
    clinicalRole:
      "Translates hypothalamic CRH into systemic ACTH secretion driving adrenal cortisol release, and releases oxytocin during social bonding.",
    activationCorrelate:
      "Reflects active HPA stress-axis amplification or prosocial oxytocinergic signaling.",
    oscillatorPopIds: [],
  },
  "auditory-cortex": {
    brodmann: "BA 41, 42 (Heschl's Gyrus · Superior Temporal Plane)",
    network: "Auditory-Linguistic Perceptual Stream",
    vascular: "MCA inferior division",
    neurotransmitters: ["Glutamate", "GABA", "ACh"],
    clinicalRole:
      "Primary temporal-lobe sensory decoding of acoustic, prosodic, and sequential linguistic input streams.",
    activationCorrelate:
      "Transient γ bursts accompany incoming linguistic or auditory-symbolic stimuli.",
    oscillatorPopIds: ["temporal_anterior", "temporal_medial"],
  },
  "cn-x": {
    brodmann: "Cranial Nerve X (Vagus Nerve · Afferent NTS & Efferent Parasympathetic)",
    network: "Parasympathetic Autonomic & Gut-Brain Interoceptive Axis",
    vascular: "Vertebral / PICA medullary branches",
    neurotransmitters: ["Acetylcholine (parasympathetic)", "Glutamate (afferent)"],
    clinicalRole:
      "Primary parasympathetic conduit regulating vagal tone, social engagement safety, heart-rate variability, and interoceptive calm.",
    activationCorrelate:
      "High vagal tone buffers sympathetic reactivity and enhances prefrontal emotional regulation.",
    oscillatorPopIds: [],
  },
};

export function getClinicalAnatomy(regionId: string): ClinicalAnatomyDossier | null {
  return CLINICAL_ANATOMY_MAP[regionId] ?? null;
}
