import { BadgeCheck, CircleAlert } from "lucide-react";
import type { Customer } from "@/lib/domain/types";
import { Panel, PanelHeader } from "@/components/ui/Panel";
import { cn } from "@/lib/cn";

function Stat({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "warn" }) {
  return (
    <div className="rounded-lg bg-surface-2/60 px-3 py-2.5">
      <p className="text-[0.65rem] uppercase tracking-wider text-subtle">{label}</p>
      <p className={cn("text-sm font-semibold", tone === "warn" ? "text-caution" : "text-fg")}>{value}</p>
    </div>
  );
}

export function CustomerPanel({ customer }: { customer: Customer }) {
  const flagged = customer.priorFraudFlags > 0;
  return (
    <Panel>
      <PanelHeader eyebrow="Account of record" title={customer.name} />
      <div className="mb-4 flex items-center gap-2">
        <span className="font-mono text-xs text-muted">{customer.accountId}</span>
        {flagged ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-critical/10 px-2 py-0.5 text-xs font-medium text-critical">
            <CircleAlert className="h-3 w-3" /> {customer.priorFraudFlags} prior flags
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-safe/10 px-2 py-0.5 text-xs font-medium text-safe">
            <BadgeCheck className="h-3 w-3" /> No prior flags
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Tenure" value={`${customer.tenureYears} yrs`} />
        <Stat label="Last verified" value={customer.lastVerifiedAt} />
        <Stat label="Open disputes" value={String(customer.openDisputes)} tone={customer.openDisputes > 0 ? "warn" : "default"} />
        <Stat label="Fraud flags" value={String(customer.priorFraudFlags)} tone={flagged ? "warn" : "default"} />
      </div>
    </Panel>
  );
}
