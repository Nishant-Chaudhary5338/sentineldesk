"use client";

import { Phone, PhoneOff, Pause, Play, Mic, MicOff } from "lucide-react";
import { useCallStore } from "@/lib/store/callStore";
import { cn } from "@/lib/cn";

type ControlButtonProps = {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: "neutral" | "accept" | "danger";
  active?: boolean;
};

function ControlButton({ label, icon, onClick, disabled, tone = "neutral", active }: ControlButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "group flex flex-1 flex-col items-center gap-1.5 rounded-lg border px-3 py-3 text-xs font-medium transition-all",
        "disabled:cursor-not-allowed disabled:opacity-35",
        tone === "neutral" && "border-border bg-surface-2 text-muted hover:border-border-strong hover:text-fg",
        tone === "accept" && "border-safe/30 bg-safe/10 text-safe hover:bg-safe/20",
        tone === "danger" && "border-critical/30 bg-critical/10 text-critical hover:bg-critical/20",
        active && "border-caution/40 bg-caution/15 text-caution",
      )}
    >
      <span className="grid h-9 w-9 place-items-center rounded-full bg-black/20 transition-transform group-active:scale-90">
        {icon}
      </span>
      {label}
    </button>
  );
}

export function CallControls() {
  const status = useCallStore((s) => s.status);
  const muted = useCallStore((s) => s.muted);
  const answer = useCallStore((s) => s.answer);
  const hold = useCallStore((s) => s.hold);
  const resume = useCallStore((s) => s.resume);
  const toggleMute = useCallStore((s) => s.toggleMute);
  const end = useCallStore((s) => s.end);

  const connected = status === "connected";
  const onHold = status === "onHold";
  const live = connected || onHold;

  return (
    <div className="flex items-stretch gap-2" role="group" aria-label="Call controls">
      {status === "ringing" ? (
        <ControlButton label="Answer" tone="accept" icon={<Phone className="h-4 w-4" />} onClick={answer} />
      ) : (
        <ControlButton
          label={onHold ? "Resume" : "Hold"}
          icon={onHold ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          onClick={onHold ? resume : hold}
          disabled={!live}
          active={onHold}
        />
      )}

      <ControlButton
        label={muted ? "Unmute" : "Mute"}
        icon={muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        onClick={toggleMute}
        disabled={!live}
        active={muted}
      />

      <ControlButton
        label="End call"
        tone="danger"
        icon={<PhoneOff className="h-4 w-4" />}
        onClick={end}
        disabled={status === "idle"}
      />
    </div>
  );
}
