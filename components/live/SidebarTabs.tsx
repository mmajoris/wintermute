"use client";

import { motion } from "framer-motion";
import { useHudColor } from "@/components/ui/hud-theme";
import { TabIcon } from "@/components/live/SidebarTabIcons";
import type { PanelTab, Side } from "@/lib/panel-layout";

export default function SidebarTabs({
  side,
  tabs,
  active,
  onChange,
  onOpenSettings,
}: {
  side: Side;
  tabs: PanelTab[];
  active: string;
  onChange: (id: string) => void;
  onOpenSettings?: () => void;
}) {
  const c = useHudColor();

  return (
    <div className="flex items-center gap-1 shrink-0 mb-2.5 pb-2 border-b border-white/[0.06]">
      <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto hud-scrollbar">
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              title={tab.label}
              className="relative flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-mono transition-colors shrink-0"
              style={{
                color: isActive ? "#f8fafc" : "rgba(148, 163, 184, 0.65)",
              }}
            >
              {isActive && (
                <motion.div
                  layoutId={`sidebar-tab-pill-${side}`}
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-md"
                  style={{
                    background: c(0.16),
                    border: `1px solid ${c(0.35)}`,
                  }}
                />
              )}
              <span className="relative z-10 flex items-center opacity-90">
                <TabIcon name={tab.icon} />
              </span>
              {isActive && (
                <span className="relative z-10 font-medium tracking-wide">
                  {tab.label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {onOpenSettings && (
        <button
          onClick={onOpenSettings}
          title="Customize sidebar panels & tabs"
          className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-all"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <line x1="4" y1="21" x2="4" y2="14" />
            <line x1="4" y1="10" x2="4" y2="3" />
            <line x1="12" y1="21" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12" y2="3" />
            <line x1="20" y1="21" x2="20" y2="16" />
            <line x1="20" y1="12" x2="20" y2="3" />
            <line x1="1" y1="14" x2="7" y2="14" />
            <line x1="9" y1="8" x2="15" y2="8" />
            <line x1="17" y1="16" x2="23" y2="16" />
          </svg>
        </button>
      )}
    </div>
  );
}
