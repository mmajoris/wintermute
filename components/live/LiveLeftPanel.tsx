"use client";

import { useState } from "react";
import { usePanelLayout } from "@/lib/panel-layout";
import SidebarTabs from "./SidebarTabs";
import PanelRenderer from "./PanelRenderer";
import SidebarContextMenu from "./SidebarContextMenu";
import PanelSettingsDrawer from "./PanelSettingsDrawer";

export default function LiveLeftPanel() {
  const { left, activeLeft, setActiveTab } = usePanelLayout();
  const activeTab = left.find((t) => t.id === activeLeft) ?? left[0];
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div
      className="flex flex-col h-full min-h-0"
      onContextMenu={(e) => {
        e.preventDefault();
        setMenuPos({ x: e.clientX, y: e.clientY });
      }}
    >
      <SidebarTabs
        side="left"
        tabs={left}
        active={activeTab?.id ?? "default"}
        onChange={(id) => setActiveTab("left", id)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <div className="flex flex-col gap-2.5 flex-1 min-h-0 overflow-y-auto hud-scrollbar pr-0.5">
        {activeTab && <PanelRenderer panels={activeTab.panels} />}
      </div>
      {menuPos && (
        <SidebarContextMenu side="left" pos={menuPos} onClose={() => setMenuPos(null)} />
      )}
      {settingsOpen && (
        <PanelSettingsDrawer side="left" onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}
