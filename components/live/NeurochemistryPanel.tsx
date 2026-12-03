"use client";

import { useLiveStore } from "@/lib/live-store";
import { useHudColor } from "@/components/ui/hud-theme";
import { BracketFrame, HudSectionTitle } from "./BracketFrame";

interface Molecule {
  key: string;
  label: string;
  abbr: string;
  color: string;
  getValue: (s: ReturnType<typeof useLiveStore.getState>["neurochemistryState"]) => number | undefined;
}

const PRIMARY_MOLECULES: Molecule[] = [
  { key: "cortisol", label: "Cortisol", abbr: "CORT", color: "#ef4444", getValue: (s) => s?.cortisol },
  { key: "dopamine", label: "Dopamine", abbr: "DA", color: "#6366f1", getValue: (s) => s?.dopamine_tonic },
  { key: "serotonin", label: "Serotonin", abbr: "5-HT", color: "#14b8a6", getValue: (s) => s?.serotonin },
  { key: "norepinephrine", label: "Norepinephrine", abbr: "NE", color: "#3b82f6", getValue: (s) => s?.norepinephrine_tonic },
  { key: "acetylcholine", label: "Acetylcholine", abbr: "ACh", color: "#22c55e", getValue: (s) => s?.acetylcholine },
  { key: "oxytocin", label: "Oxytocin", abbr: "OXT", color: "#ec4899", getValue: (s) => s?.oxytocin },
  { key: "endorphin", label: "Endorphin", abbr: "END", color: "#f59e0b", getValue: (s) => s?.endorphin },
];

const REGULATORY_PEPTIDES: Molecule[] = [
  { key: "orexin", label: "Orexin-A (Hypocretin)", abbr: "ORX", color: "#fbbf24", getValue: (s) => s?.orexin },
  { key: "histamine", label: "Histamine (TMN)", abbr: "HIST", color: "#f97316", getValue: (s) => s?.histamine },
  { key: "melatonin", label: "Melatonin (Pineal)", abbr: "MLT", color: "#818cf8", getValue: (s) => s?.melatonin },
  { key: "endocannabinoids", label: "Endocannabinoids", abbr: "eCB", color: "#34d399", getValue: (s) => s?.endocannabinoids },
  { key: "vasopressin", label: "Vasopressin (AVP)", abbr: "AVP", color: "#38bdf8", getValue: (s) => s?.vasopressin },
  { key: "npy", label: "Neuropeptide Y", abbr: "NPY", color: "#a78bfa", getValue: (s) => s?.npy },
];

function MoleculeBar({
  mol,
  value,
  extra,
  compact,
}: {
  mol: Molecule;
  value: number;
  extra?: string;
  compact?: boolean;
}) {
  const c = useHudColor();
  const pct = Math.max(0, Math.min(value * 100, 100));

  return (
    <div className={`flex items-center gap-2 ${compact ? "py-1" : "py-1.5"}`} title={mol.label}>
      <div className="w-10 shrink-0 text-right">
        <div className={`${compact ? "text-[9px]" : "text-[10px]"} font-semibold font-mono`} style={{ color: mol.color }}>
          {mol.abbr}
        </div>
      </div>
      <div className={`flex-1 ${compact ? "h-1.5" : "h-2"} rounded-sm overflow-hidden`} style={{ background: c(0.05) }}>
        <div
          className="h-full rounded-sm"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${mol.color}30, ${mol.color}95)`,
            boxShadow: `0 0 6px ${mol.color}40`,
            transition: "width 1.0s cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        />
      </div>
      <div className="w-8 shrink-0 text-right">
        <span className={`${compact ? "text-[9px]" : "text-[10px]"} font-mono tabular-nums`} style={{ color: `${mol.color}cc` }}>
          {(value * 100).toFixed(0)}
        </span>
      </div>
      {extra && (
        <span className="text-[8px] font-mono shrink-0" style={{ color: "rgba(163,163,163,0.55)" }}>
          {extra}
        </span>
      )}
    </div>
  );
}

export default function NeurochemistryPanel() {
  const { neurochemistryState, dopamineLevel, oscillationState, mollyAwake: online } = useLiveStore();

  const eiSummary = (() => {
    const pops = oscillationState?.populations;
    if (!pops || pops.length === 0) return null;
    let sum = 0;
    for (const p of pops) {
      sum += p.inhibitory > 0.01 ? p.excitatory / p.inhibitory : 1;
    }
    const mean = sum / pops.length;
    const status =
      mean > 1.35 ? "Excitatory-Biased" : mean < 0.8 ? "GABA-Dominant" : "Homeostatic";
    return { mean, status };
  })();

  const availablePeptides = neurochemistryState
    ? REGULATORY_PEPTIDES.filter((m) => typeof m.getValue(neurochemistryState) === "number")
    : [];

  return (
    <BracketFrame variant="detail-3" className="p-3.5 flex-1 min-h-0 overflow-y-auto hud-scrollbar">
      <HudSectionTitle>Neurochemistry &amp; Assay</HudSectionTitle>

      {!online || !neurochemistryState ? (
        <div className="mt-4 text-[11px] text-neutral-600">
          {online ? "Awaiting neurochemical assay..." : "Standby"}
        </div>
      ) : (
        <div className="mt-1.5">
          {PRIMARY_MOLECULES.map((mol) => {
            const value =
              mol.key === "dopamine"
                ? (neurochemistryState.dopamine_tonic ?? dopamineLevel)
                : (mol.getValue(neurochemistryState) ?? 0);

            let extra: string | undefined;
            if (mol.key === "norepinephrine") {
              const mode = neurochemistryState.norepinephrine_mode;
              if (mode) {
                extra = mode === "low_tonic" ? "low-t" : mode === "phasic_ready" ? "phasic" : "high-t";
              }
              const phasic = neurochemistryState.norepinephrine_phasic ?? 0;
              if (phasic > 0.1) {
                extra = `${extra ?? ""} +${(phasic * 100).toFixed(0)}p`;
              }
            } else if (mol.key === "dopamine") {
              const phasic = neurochemistryState.dopamine_phasic ?? 0;
              if (Math.abs(phasic) > 0.08) {
                extra = `${phasic > 0 ? "+" : ""}${(phasic * 100).toFixed(0)}p`;
              }
            }

            return (
              <MoleculeBar
                key={mol.key}
                mol={mol}
                value={online ? value : 0}
                extra={extra}
              />
            );
          })}

          {/* Sleep-Wake & Neuromodulatory Peptides (emitted live by Molly) */}
          {availablePeptides.length > 0 && (
            <div className="mt-2.5 pt-2" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="text-[7.5px] font-mono uppercase tracking-[0.14em] text-neutral-500 mb-1">
                Sleep-Wake &amp; Regulatory Peptides
              </div>
              {availablePeptides.map((mol) => (
                <MoleculeBar
                  key={mol.key}
                  mol={mol}
                  value={online ? (mol.getValue(neurochemistryState) ?? 0) : 0}
                  compact
                />
              ))}
            </div>
          )}

          {/* Wake Maintenance Drive & Cortical E/I Ratio */}
          <div className="mt-2.5 pt-2 space-y-1 text-[9px] font-mono" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            {typeof neurochemistryState.wake_maintenance_drive === "number" && (
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Wake Maintenance Drive</span>
                <span className="text-amber-300 tabular-nums font-semibold">
                  {(neurochemistryState.wake_maintenance_drive * 100).toFixed(0)}%
                </span>
              </div>
            )}
            {eiSummary && (
              <div className="flex items-center justify-between">
                <span className="text-neutral-400">Glu / GABA (E/I Ratio)</span>
                <span className="text-emerald-300 font-semibold tabular-nums">
                  {eiSummary.mean.toFixed(2)} · <span className="text-neutral-400 font-normal">{eiSummary.status}</span>
                </span>
              </div>
            )}
          </div>

          <div className="mt-2.5 pt-2" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
            <div className="text-[9px] text-neutral-500 capitalize">
              Nucleus: {neurochemistryState.source_region?.replace(/_/g, " ") ?? "distributed neuromodulatory"}
            </div>
            <div className="text-[9px] text-neutral-600 mt-0.5 font-mono">
              Assay: {new Date(neurochemistryState.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </div>
          </div>
        </div>
      )}
    </BracketFrame>
  );
}
