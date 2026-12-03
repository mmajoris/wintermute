"use client";

import { useRef, useEffect, useCallback, useMemo, useState } from "react";
import { useLiveStore } from "@/lib/live-store";
import {
  SCALP_ELECTRODES_10_20,
  DOUBLE_BANANA_MONTAGE,
  computeQuantitativeEeg,
  synthesizeElectrodeSample,
  type QuantitativeEegSummary,
} from "@/lib/eeg-forward-model";
import { BracketFrame, HudSectionTitle } from "../BracketFrame";

type MontageMode = "bipolar" | "referential";

const SAMPLES = 320;
const LABEL_W = 46;

export default function EEGDisplay() {
  const [montage, setMontage] = useState<MontageMode>("bipolar");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  const oscState = useLiveStore((s) => s.oscillationState);
  const connected = useLiveStore((s) => s.mollyAwake);

  const qeeg = useMemo(() => computeQuantitativeEeg(oscState), [oscState]);
  const qeegRef = useRef<QuantitativeEegSummary>(qeeg);
  qeegRef.current = qeeg;

  const montageRef = useRef<MontageMode>(montage);
  montageRef.current = montage;

  const channels = useMemo(() => {
    if (montage === "bipolar") {
      return DOUBLE_BANANA_MONTAGE.map((ch, idx) => ({
        id: ch.id,
        label: ch.id,
        color: ch.color,
        chain: ch.chain,
        a: ch.a,
        b: ch.b,
        seed: idx * 1.13 + 0.4,
      }));
    }
    return SCALP_ELECTRODES_10_20.map((e, idx) => ({
      id: e.id,
      label: e.label,
      color: e.color,
      chain: e.region,
      a: e.id,
      b: null as string | null,
      seed: idx * 1.07 + 0.2,
    }));
  }, [montage]);

  const buffersRef = useRef<Float32Array[]>([]);
  const timeRef = useRef<number>(0);

  // Re-initialize channel ring buffers cleanly when montage changes
  useEffect(() => {
    buffersRef.current = channels.map(() => new Float32Array(SAMPLES));
  }, [channels]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w <= 0 || h <= 0) {
      rafRef.current = requestAnimationFrame(draw);
      return;
    }
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#050608";
    ctx.fillRect(0, 0, w, h);

    const chList = channels;
    const chCount = chList.length;
    const buffers = buffersRef.current;
    if (buffers.length !== chCount) {
      rafRef.current = requestAnimationFrame(draw);
      return;
    }

    const summary = qeegRef.current;
    const topPad = 14;
    const bottomPad = 16;
    const traceW = Math.max(40, w - LABEL_W - 10);
    const channelH = Math.max(12, (h - topPad - bottomPad) / chCount);

    // Advance simulated clinical acquisition clock (30 mm/s ≈ 10s sweep across 320 samples → ~32 Hz frame step)
    timeRef.current += 0.031;
    const tSec = timeRef.current;

    // Precompute instantaneous referential scalp samples for every 10-20 electrode
    const instantSamples = new Map<string, number>();
    let eIdx = 0;
    for (const [id, proj] of summary.electrodes) {
      eIdx++;
      instantSamples.set(
        id,
        synthesizeElectrodeSample(proj, summary.mode, tSec, eIdx * 0.87, summary.rippleActive),
      );
    }

    // 1-second clinical time-base grid lines (10s epoch at 30 mm/s)
    const timeBaseY = topPad + chCount * channelH + 3;
    ctx.font = "7px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let s = 0; s <= 10; s++) {
      const x = LABEL_W + (s / 10) * traceW;
      ctx.fillStyle = s % 5 === 0 ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.045)";
      ctx.fillRect(x, topPad, 0.75, chCount * channelH);
      ctx.fillStyle = "rgba(255,255,255,0.32)";
      ctx.fillText(`${s}s`, x, timeBaseY);
    }

    // Draw each channel waveform
    let prevChain = "";
    for (let ch = 0; ch < chCount; ch++) {
      const def = chList[ch];
      const yTop = topPad + ch * channelH;
      const yCenter = yTop + channelH / 2;

      // Subtle chain separator in bipolar montage (LT | LP | ML | RP | RT)
      if (ch > 0 && def.chain !== prevChain && montageRef.current === "bipolar") {
        ctx.strokeStyle = "rgba(255,255,255,0.10)";
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(4, yTop);
        ctx.lineTo(w - 6, yTop);
        ctx.stroke();
      }
      prevChain = def.chain;

      // Compute bipolar differential (A - B) or referential (A) sample
      const sA = instantSamples.get(def.a) ?? 0;
      const sample = def.b
        ? (sA - (instantSamples.get(def.b) ?? 0)) * 0.78
        : sA;

      const buf = buffers[ch];
      buf.copyWithin(0, 1);
      buf[SAMPLES - 1] = connected ? sample : sample * 0.12;

      // Channel montage label
      ctx.fillStyle = def.color;
      ctx.font = "600 8px 'IBM Plex Mono', monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.globalAlpha = 0.82;
      ctx.fillText(def.label, LABEL_W - 5, yCenter);
      ctx.globalAlpha = 1;

      // Isoelectric baseline
      ctx.strokeStyle = `${def.color}14`;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(LABEL_W, yCenter);
      ctx.lineTo(w - 6, yCenter);
      ctx.stroke();

      // Waveform path (clinical convention: negative upward)
      ctx.beginPath();
      const halfH = channelH * 0.44;
      for (let i = 0; i < SAMPLES; i++) {
        const x = LABEL_W + (i / (SAMPLES - 1)) * traceW;
        const clamped = Math.max(-1.45, Math.min(1.45, buf[i]));
        const y = yCenter - clamped * halfH * 1.35;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `${def.color}1c`;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.strokeStyle = connected ? def.color : `${def.color}40`;
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }

    // 50 μV calibration bracket (bottom-right)
    const calX = w - 16;
    const calYBottom = topPad + chCount * channelH - 4;
    const calHeight = Math.min(22, channelH * 1.15);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(calX - 4, calYBottom);
    ctx.lineTo(calX, calYBottom);
    ctx.lineTo(calX, calYBottom - calHeight);
    ctx.lineTo(calX - 4, calYBottom - calHeight);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "6.5px 'IBM Plex Mono', monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText("50 μV", calX - 6, calYBottom - 1);

    // Filter & paper speed header strip inside canvas
    ctx.fillStyle = "rgba(255,255,255,0.34)";
    ctx.font = "7px 'IBM Plex Mono', monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("30 mm/s · 7 μV/mm · LFF 0.5 Hz · HFF 70 Hz · 60 Hz Notch", LABEL_W, 3);

    if (!connected) {
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.font = "10px 'IBM Plex Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("STANDBY — AWAITING ACQUISITION", w / 2, h / 2);
    }

    rafRef.current = requestAnimationFrame(draw);
  }, [channels, connected]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw]);

  const modeLabel =
    qeeg.mode === "nrem" ? "NREM" : qeeg.mode === "rem" ? "REM" : "WAKE";
  const modeColor =
    qeeg.mode === "nrem" ? "#818cf8" : qeeg.mode === "rem" ? "#f472b6" : "#34d399";

  return (
    <BracketFrame variant="detail-5" className="p-2 flex flex-col overflow-hidden" style={{ minHeight: 500 }}>
      <HudSectionTitle>
        EEG · {montage === "bipolar" ? "18ch Bipolar" : "20ch 10-20"}
        <div className="ml-auto flex items-center gap-1">
          {qeeg.spindleActive && (
            <span className="px-1 py-0.5 text-[7px] rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 font-mono">
              SPINDLES
            </span>
          )}
          {qeeg.rippleActive && (
            <span className="px-1 py-0.5 text-[7px] rounded bg-teal-500/20 text-teal-300 border border-teal-400/30 font-mono">
              SWR
            </span>
          )}
          <span
            className="px-1 py-0.5 text-[7px] rounded font-mono border"
            style={{
              color: connected ? modeColor : "#737373",
              borderColor: connected ? `${modeColor}44` : "rgba(255,255,255,0.1)",
              background: connected ? `${modeColor}14` : "transparent",
            }}
          >
            {connected ? modeLabel : "STANDBY"}
          </span>
          <button
            onClick={() => setMontage((m) => (m === "bipolar" ? "referential" : "bipolar"))}
            className="px-1.5 py-0.5 text-[7px] rounded border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-white/75 font-mono transition-colors cursor-pointer"
            title="Switch ACNS Double-Banana Bipolar vs Referential 10-20 Montage"
          >
            {montage === "bipolar" ? "DB-18" : "REF-20"}
          </button>
        </div>
      </HudSectionTitle>

      {/* Live clinical qEEG metrics strip */}
      <div className="grid grid-cols-5 gap-1 mt-1 mb-1 px-1 py-1 rounded bg-white/[0.025] border border-white/[0.06] font-mono text-[8px]">
        <div className="flex flex-col">
          <span className="text-[6.5px] text-white/40 uppercase">PDR</span>
          <span className="text-emerald-300 font-semibold tabular-nums">{qeeg.pdrHz.toFixed(1)} Hz</span>
        </div>
        <div className="flex flex-col">
          <span className="text-[6.5px] text-white/40 uppercase">ADR</span>
          <span className="text-sky-300 font-semibold tabular-nums">{qeeg.adr.toFixed(2)}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-[6.5px] text-white/40 uppercase">SEF95</span>
          <span className="text-violet-300 font-semibold tabular-nums">{qeeg.sef95Hz.toFixed(0)} Hz</span>
        </div>
        <div className="flex flex-col">
          <span className="text-[6.5px] text-white/40 uppercase">γ-Coh</span>
          <span className="text-pink-300 font-semibold tabular-nums">{(qeeg.globalCoherence * 100).toFixed(0)}%</span>
        </div>
        <div className="flex flex-col">
          <span className="text-[6.5px] text-white/40 uppercase">E/I</span>
          <span className="text-amber-300 font-semibold tabular-nums">{qeeg.meanEiRatio.toFixed(2)}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="flex-1 w-full"
        style={{ imageRendering: "auto", minHeight: 420 }}
      />
    </BracketFrame>
  );
}
