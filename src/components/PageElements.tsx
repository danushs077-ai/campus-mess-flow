import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, Inbox } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { statusLabel } from "@/lib/mess";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, detail, icon: Icon, tone = "default" }: { label: string; value: string | number; detail: string; icon: LucideIcon; tone?: "default" | "accent" | "success" }) {
  return (
    <Card className={cn("overflow-hidden border shadow-xs", tone === "accent" && "bg-accent/55", tone === "success" && "bg-secondary")}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
            <p className="mt-3 font-display text-3xl font-bold tracking-tight">{value}</p>
          </div>
          <div className="rounded-2xl bg-background/75 p-3 text-primary shadow-xs"><Icon className="size-5" /></div>
        </div>
        <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">{detail}<ArrowUpRight className="size-3" /></p>
      </CardContent>
    </Card>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const variant = status === "paid" || status === "entered" || status === "success" || status === "not_required"
    ? "secondary"
    : status === "pending" || status === "booked"
      ? "default"
      : status === "duplicate" || status === "failed"
        ? "destructive"
        : "outline";
  return <Badge variant={variant} className="rounded-full px-2.5 font-semibold">{statusLabel(status)}</Badge>;
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }: { icon?: LucideIcon; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed bg-card/50 px-6 py-14 text-center">
      <div className="rounded-2xl bg-secondary p-4 text-primary"><Icon className="size-6" /></div>
      <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
