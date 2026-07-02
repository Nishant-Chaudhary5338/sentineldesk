"use client";

import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { BAND_LABEL, bandForScore, type RiskBand } from "@/lib/domain/types";
import { cn } from "@/lib/cn";

const BAND_COLOR: Record<RiskBand, string> = {
  safe: "#10b981",
  caution: "#f5b544",
  danger: "#fb6a4a",
  critical: "#f43f5e",
};

const RADIUS = 100;
const ARC_LENGTH = Math.PI * RADIUS; // semicircle

type RiskGaugeProps = {
  score: number;
  deepfakeSuspected?: boolean;
  className?: string;
};

/** Animated semicircular risk meter — the cockpit's hero. */
export function RiskGauge({ score, deepfakeSuspected = false, className }: RiskGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const band = bandForScore(clamped);
  const color = BAND_COLOR[band];

  const mv = useMotionValue(0);
  const [display, setDisplay] = useState(0);
  const dashoffset = useTransform(mv, (v) => ARC_LENGTH * (1 - v / 100));

  useEffect(() => {
    const controls = animate(mv, clamped, { duration: 1.1, ease: [0.16, 1, 0.3, 1] });
    const unsub = mv.on("change", (v) => setDisplay(Math.round(v)));
    return () => {
      controls.stop();
      unsub();
    };
  }, [clamped, mv]);

  return (
    <div
      className={cn("relative flex flex-col items-center", className)}
      role="meter"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Fraud risk ${clamped} out of 100, ${BAND_LABEL[band]}${deepfakeSuspected ? ", synthetic voice suspected" : ""}`}
    >
      <svg viewBox="0 0 240 140" className="w-full max-w-[320px]" aria-hidden="true">
        <defs>
          <linearGradient id="riskArc" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={color} stopOpacity="0.55" />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
          <filter id="riskGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Track */}
        <path
          d="M 20 120 A 100 100 0 0 1 220 120"
          fill="none"
          stroke="var(--surface-3)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        {/* Animated progress */}
        <motion.path
          d="M 20 120 A 100 100 0 0 1 220 120"
          fill="none"
          stroke="url(#riskArc)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={ARC_LENGTH}
          style={{ strokeDashoffset: dashoffset }}
          filter="url(#riskGlow)"
        />
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center">
        <span className="font-mono text-5xl font-semibold tabular-nums" style={{ color }}>
          {display}
        </span>
        <span
          className="mt-1 rounded-full px-3 py-0.5 text-xs font-semibold uppercase tracking-wider"
          style={{ color, backgroundColor: `${color}1f` }}
        >
          {BAND_LABEL[band]}
        </span>
      </div>

      {deepfakeSuspected && (
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-critical/15 px-3 py-1 text-xs font-medium text-critical">
          <span className="h-1.5 w-1.5 rounded-full bg-critical animate-pulse-ring" />
          Synthetic voice suspected
        </span>
      )}
    </div>
  );
}
