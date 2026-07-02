import { cn } from "@/lib/cn";

type PanelProps = React.HTMLAttributes<HTMLDivElement> & {
  as?: "div" | "section" | "aside";
  inset?: boolean;
};

/** Glass surface container — the base of every cockpit zone. */
export function Panel({ className, as = "div", inset = false, ...props }: PanelProps) {
  const Comp = as;
  return (
    <Comp
      className={cn(
        "rounded-xl border border-border bg-surface/70 backdrop-blur-sm",
        "shadow-[0_1px_0_0_rgba(255,255,255,0.03)_inset,0_20px_40px_-24px_rgba(0,0,0,0.6)]",
        inset ? "p-0" : "p-5",
        className,
      )}
      {...props}
    />
  );
}

type PanelHeaderProps = {
  title: string;
  eyebrow?: string;
  action?: React.ReactNode;
  className?: string;
};

export function PanelHeader({ title, eyebrow, action, className }: PanelHeaderProps) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-subtle">{eyebrow}</p>
        )}
        <h2 className="truncate text-sm font-semibold text-fg">{title}</h2>
      </div>
      {action}
    </div>
  );
}
