"use client";

import { useState } from "react";
import { useLiveStore } from "@/lib/live-store";
import { WORKER_CLINICAL_MAP } from "@/lib/clinical-annotations";
import { BracketFrame, HudSectionTitle } from "./BracketFrame";
import { usePanelLayout } from "@/lib/panel-layout";
import SidebarTabs from "./SidebarTabs";
import PanelRenderer from "./PanelRenderer";
import SidebarContextMenu from "./SidebarContextMenu";
import PanelSettingsDrawer from "./PanelSettingsDrawer";

function formatDuration(ms: number): string {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

export default function LiveProcessPanel() {
  const activeWorkers = useLiveStore((s) => s.activeWorkers);
  const { right, activeRight, setActiveTab } = usePanelLayout();
  const activeTab = right.find((t) => t.id === activeRight) ?? right[0];
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div
      className="flex flex-col h-full min-h-0 overflow-hidden"
      onContextMenu={(e) => {
        e.preventDefault();
        setMenuPos({ x: e.clientX, y: e.clientY });
      }}
    >
      {/* Tab bar with discoverable layout customization */}
      <SidebarTabs
        side="right"
        tabs={right}
        active={activeTab?.id ?? "default"}
        onChange={(id) => setActiveTab("right", id)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex flex-col gap-2.5 flex-1 min-h-0 overflow-y-auto hud-scrollbar pr-0.5">
        {activeWorkers.size > 0 && (
          <BracketFrame variant="crosshair" className="pointer-events-auto p-3 shrink-0">
            <HudSectionTitle>Active Neural Circuits ({activeWorkers.size})</HudSectionTitle>
            <div className="mt-2 space-y-1.5">
              {Array.from(activeWorkers.values())
                .slice(0, 5)
                .map((circuit) => {
                  const mapped = WORKER_CLINICAL_MAP[circuit.worker];
                  return (
                    <div key={circuit.jobId} className="flex items-center gap-2 text-[10.5px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                      <span className="text-[8px] font-mono uppercase px-1 py-px rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 shrink-0">
                        {mapped?.region ?? "Cortex"}
                      </span>
                      <span className="text-slate-200 truncate">
                        {mapped?.label ?? "Associative Cortical Relay"}
                      </span>
                      <span className="text-neutral-500 font-mono tabular-nums text-[9.5px] ml-auto shrink-0">
                        {formatDuration(Date.now() - circuit.startedAt)}
                      </span>
                    </div>
                  );
                })}
            </div>
          </BracketFrame>
        )}

        {activeTab && <PanelRenderer panels={activeTab.panels} />}
      </div>

      {menuPos && (
        <SidebarContextMenu side="right" pos={menuPos} onClose={() => setMenuPos(null)} />
      )}
      {settingsOpen && (
        <PanelSettingsDrawer side="right" onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}
