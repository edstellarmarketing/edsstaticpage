"use client";

import { STEPS, useProjectStore, type Step } from "@/store/project";
import { cn } from "@/lib/utils";

const LABELS: Record<Step, string> = {
  upload: "Upload",
  summary: "Summary",
  map: "Map",
  generate: "Generate",
  preview: "Preview",
  download: "Download",
};

export function Stepper() {
  const step = useProjectStore((s) => s.step);
  const setStep = useProjectStore((s) => s.setStep);
  const currentIndex = STEPS.indexOf(step);

  return (
    <nav aria-label="Progress" className="w-full">
      <ol className="flex items-center gap-2">
        {STEPS.map((s, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          return (
            <li key={s} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => i <= currentIndex && setStep(s)}
                disabled={i > currentIndex}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition",
                  active && "bg-foreground text-background",
                  done && "text-foreground hover:bg-muted",
                  !active && !done && "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border text-xs",
                    active && "border-background",
                    done && "border-foreground bg-foreground text-background",
                    !active && !done && "border-muted-foreground/40",
                  )}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span className="hidden sm:inline">{LABELS[s]}</span>
              </button>
              {i < STEPS.length - 1 && (
                <span
                  className={cn(
                    "h-px flex-1",
                    i < currentIndex ? "bg-foreground" : "bg-border",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
