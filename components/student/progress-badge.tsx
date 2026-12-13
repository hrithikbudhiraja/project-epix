import { Badge } from "@/components/ui/badge";
import { TIER_LABELS, type ProgressStatus, type Tier } from "@/lib/types/domain";

const STATUS_LABEL: Record<ProgressStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  mastered: "Mastered",
};

/** Status + tier badges for a session. Pass nothing for a session the student hasn't opened. */
export function ProgressBadge({ status = "not_started", tier }: { status?: ProgressStatus; tier?: Tier }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge variant={status === "mastered" ? "default" : status === "in_progress" ? "secondary" : "outline"}>
        {STATUS_LABEL[status]}
      </Badge>
      {tier && status !== "not_started" && <TierBadge tier={tier} />}
    </span>
  );
}

export function TierBadge({ tier }: { tier: Tier }) {
  return (
    <Badge variant="outline">
      Tier {tier} · {TIER_LABELS[tier]}
    </Badge>
  );
}
