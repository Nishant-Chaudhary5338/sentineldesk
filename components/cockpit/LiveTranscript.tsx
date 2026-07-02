"use client";

import { useEffect, useRef } from "react";
import type { TranscriptLine } from "@/lib/domain/types";
import { cn } from "@/lib/cn";

const SPEAKER_META: Record<TranscriptLine["speaker"], { label: string; className: string }> = {
  caller: { label: "Caller", className: "bg-surface-3 text-fg" },
  agent: { label: "You", className: "bg-accent/15 text-fg" },
  system: { label: "System", className: "bg-transparent text-subtle" },
};

export function LiveTranscript({ lines }: { lines: TranscriptLine[] }) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lines.length]);

  if (lines.length === 0) {
    return (
      <div className="grid h-full min-h-[8rem] place-items-center text-sm text-subtle">
        Transcript will appear here once the call connects.
      </div>
    );
  }

  return (
    <div className="flex max-h-64 flex-col gap-2 overflow-y-auto pr-1" aria-live="polite" aria-label="Live transcript">
      {lines.map((line) => {
        const m = SPEAKER_META[line.speaker];
        if (line.speaker === "system") {
          return (
            <p key={line.id} className="py-0.5 text-center text-xs text-subtle">
              — {line.text} —
            </p>
          );
        }
        return (
          <div
            key={line.id}
            className={cn("flex flex-col gap-0.5", line.speaker === "agent" ? "items-end" : "items-start")}
          >
            <span className="px-1 text-[0.65rem] uppercase tracking-wider text-subtle">{m.label}</span>
            <span className={cn("max-w-[85%] rounded-lg px-3 py-2 text-sm", m.className)}>{line.text}</span>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
}
