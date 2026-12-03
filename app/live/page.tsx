"use client";

import dynamic from "next/dynamic";

const LiveBrainMonitor = dynamic(
  () => import("@/components/live/LiveBrainMonitor"),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-screen w-screen flex items-center justify-center relative overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(0, 212, 235, 0.08) 0%, #030508 70%)",
        }}
      >
        <div className="flex flex-col items-center gap-5">
          <div className="relative flex items-center justify-center w-14 h-14">
            <div className="absolute inset-0 rounded-full border border-cyan-400/20 animate-ping" />
            <div className="w-11 h-11 rounded-full border-[1.5px] border-cyan-500/25 border-t-cyan-400 animate-spin" />
            <div className="absolute w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_14px_#22d3ee]" />
          </div>
          <div className="text-center space-y-1">
            <div className="text-xs font-mono tracking-[0.26em] uppercase text-cyan-300">
              WINTERMUTE · NEUROTELEMETRY
            </div>
            <div className="text-[11px] font-mono text-slate-500">
              Initializing electrophysiology &amp; neuroimaging workstation...
            </div>
          </div>
        </div>
      </div>
    ),
  }
);

export default function LivePage() {
  return <LiveBrainMonitor />;
}
