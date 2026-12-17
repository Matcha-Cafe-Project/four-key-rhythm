import { cn } from "../lib/cn.ts";

interface HitErrorBarProps {
  offsetMs: number | null;
  className?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const HitErrorBar = ({ offsetMs, className }: HitErrorBarProps) => {
  const hasOffset = offsetMs !== null;
  const clamped = hasOffset ? clamp(offsetMs, -140, 140) : 0;
  const percent = 50 + (clamped / 140) * 50;
  const sign = hasOffset && offsetMs > 0 ? "+" : "";
  const readout = hasOffset
    ? `${sign}${offsetMs.toFixed(1)} ms`
    : "-- ms";
  const timing = !hasOffset
    ? "No hit yet"
    : Math.abs(offsetMs) < 0.05
      ? "On time"
      : offsetMs < 0
        ? "Early"
        : "Late";

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Early</span>
        <span className="inline-flex min-w-[18ch] justify-center gap-2 font-mono tabular-nums text-foreground">
          <span>{readout}</span>
          <span className="text-muted-foreground">{timing}</span>
        </span>
        <span>Late</span>
      </div>
      <div
        role="img"
        aria-label={
          hasOffset
            ? `Last hit ${Math.abs(offsetMs).toFixed(1)} milliseconds ${timing.toLowerCase()}`
            : "Hit offset bar, no hit yet"
        }
        className="relative h-4 border border-line bg-layer"
      >
        <div className="absolute inset-y-0 left-1/2 w-px bg-line" />
        <div className="absolute inset-y-0 left-[16.43%] w-px bg-line" />
        <div className="absolute inset-y-0 left-[83.57%] w-px bg-line" />
        {hasOffset && (
          <div
            className="absolute top-0 h-full w-1 -translate-x-1/2 bg-primary motion-safe:transition-[left] motion-safe:duration-100"
            style={{ left: `${percent}%` }}
          />
        )}
      </div>
    </div>
  );
};
