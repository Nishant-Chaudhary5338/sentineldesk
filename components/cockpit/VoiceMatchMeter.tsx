"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/cn";

/** Horizontal confidence bar for voiceprint match %. */
export function VoiceMatchMeter({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  const tone = v >= 85 ? "bg-safe" : v >= 60 ? "bg-caution" : "bg-critical";
  const text = v >= 85 ? "text-safe" : v >= 60 ? "text-caution" : "text-critical";

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="text-muted">Voiceprint match</span>
        <span className={cn("font-mono font-semibold tabular-nums", text)}>{v}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface-3">
        <motion.div
          className={cn("h-full rounded-full", tone)}
          initial={{ width: 0 }}
          animate={{ width: `${v}%` }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  );
}
